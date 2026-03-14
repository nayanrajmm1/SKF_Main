#!/usr/bin/env python3
"""
Rewrite product CSV image columns with real Google Drive file links.

What it does:
- scans a Google Drive folder recursively
- maps files by relative path (for example: All images/Nilkamal Chair/captain/1.webp)
- replaces local-style paths in image1..image5 and images_json with
  https://drive.google.com/uc?export=view&id=<FILE_ID>
- updates drive_folder_id and drive_folder_link when source_path matches a Drive folder

Usage:
  python3 scripts/fill_sheet_image_links.py \
    --csv-in "/path/products.csv" \
    --csv-out "/path/products.with-drive-links.csv" \
    --drive-root-id "YOUR_DRIVE_FOLDER_ID" \
    --client-secret "/path/client_secret.json"

The script uses OAuth Installed App flow on first run and stores a token next to the script.
"""

from __future__ import annotations

import argparse
import csv
import io
import json
import sys
from pathlib import Path
from typing import Dict, List, Tuple

try:
    from google.auth.transport.requests import Request
    from google.oauth2.credentials import Credentials
    from google_auth_oauthlib.flow import InstalledAppFlow
    from googleapiclient.discovery import build
except ImportError:
    print(
        "Missing Google API dependencies.\n"
        "Install them with:\n"
        "  python3 -m pip install google-api-python-client google-auth-httplib2 google-auth-oauthlib",
        file=sys.stderr,
    )
    raise


SCOPES = ["https://www.googleapis.com/auth/drive.readonly"]
IMAGE_COLUMNS = ["image1", "image2", "image3", "image4", "image5"]
FOLDER_MIME = "application/vnd.google-apps.folder"


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Fill product CSV image fields with Google Drive direct links.")
    parser.add_argument("--csv-in", required=True, help="Input CSV path.")
    parser.add_argument("--csv-out", required=True, help="Output CSV path.")
    parser.add_argument("--drive-root-id", required=True, help="Google Drive root folder id for the uploaded image tree.")
    parser.add_argument("--client-secret", required=True, help="OAuth client secret JSON from Google Cloud.")
    parser.add_argument(
        "--token-path",
        default=str(Path(__file__).with_name("drive_token.json")),
        help="Where to cache the OAuth token.",
    )
    return parser.parse_args()


def get_credentials(client_secret: str, token_path: str) -> Credentials:
    token_file = Path(token_path)
    creds = None
    if token_file.exists():
      creds = Credentials.from_authorized_user_file(str(token_file), SCOPES)
    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            creds.refresh(Request())
        else:
            flow = InstalledAppFlow.from_client_secrets_file(client_secret, SCOPES)
            creds = flow.run_local_server(port=0)
        token_file.write_text(creds.to_json(), encoding="utf-8")
    return creds


def normalize_path(value: str) -> str:
    return value.strip().replace("\\", "/").strip("/")


def uc_link(file_id: str) -> str:
    return f"https://drive.google.com/uc?export=view&id={file_id}"


def folder_link(folder_id: str) -> str:
    return f"https://drive.google.com/drive/folders/{folder_id}?usp=drive_link"


def list_children(service, folder_id: str) -> List[dict]:
    files: List[dict] = []
    page_token = None
    while True:
        response = (
            service.files()
            .list(
                q=f"'{folder_id}' in parents and trashed = false",
                fields="nextPageToken, files(id, name, mimeType)",
                pageSize=1000,
                supportsAllDrives=True,
                includeItemsFromAllDrives=True,
                pageToken=page_token,
            )
            .execute()
        )
        files.extend(response.get("files", []))
        page_token = response.get("nextPageToken")
        if not page_token:
            break
    return files


def build_drive_index(service, root_id: str) -> Tuple[Dict[str, str], Dict[str, str]]:
    file_map: Dict[str, str] = {}
    folder_map: Dict[str, str] = {}

    def walk(folder_id: str, rel_prefix: str) -> None:
        rel_folder = normalize_path(rel_prefix)
        if rel_folder:
            folder_map[rel_folder] = folder_id
        for item in list_children(service, folder_id):
            item_name = item["name"].strip()
            item_rel = normalize_path(f"{rel_prefix}/{item_name}" if rel_prefix else item_name)
            if item["mimeType"] == FOLDER_MIME:
                walk(item["id"], item_rel)
            else:
                file_map[item_rel] = item["id"]

    walk(root_id, "")
    return file_map, folder_map


def replace_image_value(value: str, file_map: Dict[str, str]) -> Tuple[str, bool]:
    raw = (value or "").strip()
    if not raw:
        return "", False
    if raw.startswith("http://") or raw.startswith("https://"):
        return raw, False
    path = normalize_path(raw)
    file_id = file_map.get(path)
    if not file_id:
        return raw, False
    return uc_link(file_id), True


def replace_images_json(value: str, file_map: Dict[str, str]) -> Tuple[str, int]:
    raw = (value or "").strip()
    if not raw:
        return "", 0
    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError:
        return raw, 0
    if not isinstance(parsed, list):
        return raw, 0
    changed = 0
    next_items = []
    for item in parsed:
        replaced, did_change = replace_image_value(str(item), file_map)
        next_items.append(replaced)
        if did_change:
            changed += 1
    return json.dumps(next_items, ensure_ascii=True), changed


def main() -> int:
    args = parse_args()
    creds = get_credentials(args.client_secret, args.token_path)
    service = build("drive", "v3", credentials=creds, cache_discovery=False)

    root_name = (
        service.files()
        .get(fileId=args.drive_root_id, fields="id, name", supportsAllDrives=True)
        .execute()
        .get("name", "")
        .strip()
    )
    file_map, folder_map = build_drive_index(service, args.drive_root_id)

    csv_in = Path(args.csv_in)
    csv_out = Path(args.csv_out)
    with csv_in.open(newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        fieldnames = reader.fieldnames or []
        rows = list(reader)

    updated_rows = 0
    updated_images = 0
    missing_paths: List[str] = []

    for row in rows:
        row_changed = False
        for column in IMAGE_COLUMNS:
            current = row.get(column, "")
            replaced, did_change = replace_image_value(current, file_map)
            if did_change:
                row[column] = replaced
                updated_images += 1
                row_changed = True
            elif current and not current.startswith("http://") and not current.startswith("https://"):
                missing_paths.append(normalize_path(current))

        next_json, json_changed = replace_images_json(row.get("images_json", ""), file_map)
        if json_changed:
            row["images_json"] = next_json
            updated_images += json_changed
            row_changed = True

        source_path = normalize_path(row.get("source_path", ""))
        if source_path:
            if source_path.startswith(root_name):
                folder_id = folder_map.get(source_path)
            else:
                prefixed = normalize_path(f"{root_name}/{source_path}")
                folder_id = folder_map.get(prefixed)
                if folder_id and not source_path.startswith(root_name):
                    source_path = prefixed
            if folder_id:
                row["drive_folder_id"] = folder_id
                row["drive_folder_link"] = folder_link(folder_id)
                row_changed = True

        if row_changed:
            updated_rows += 1

    with csv_out.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)

    unique_missing = sorted(set(path for path in missing_paths if path))
    print(f"Wrote: {csv_out}")
    print(f"Rows updated: {updated_rows}")
    print(f"Image fields updated: {updated_images}")
    print(f"Indexed Drive files: {len(file_map)}")
    print(f"Indexed Drive folders: {len(folder_map)}")
    if unique_missing:
        print("Unresolved local paths:")
        for path in unique_missing[:100]:
            print(f"  - {path}")
        if len(unique_missing) > 100:
            print(f"  ... and {len(unique_missing) - 100} more")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
