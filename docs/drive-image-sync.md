## Drive Image Sync Script

Use `scripts/fill_sheet_image_links.py` after uploading your cleaned image folder to Google Drive.

### What it expects

- A product CSV whose `image1..image5` / `images_json` still contain local paths such as:
  - `All images/Nilkamal Chair/captain/1.webp`
- The same folder tree uploaded to Google Drive
- The Google Drive root folder id for that uploaded tree
- A Google OAuth desktop app client secret JSON

### Install dependencies

```bash
python3 -m pip install google-api-python-client google-auth-httplib2 google-auth-oauthlib
```

### Run

```bash
python3 scripts/fill_sheet_image_links.py \
  --csv-in "/Users/nayanmaheshwari/Desktop/Skfmain list - products full with new rows.csv" \
  --csv-out "/Users/nayanmaheshwari/Desktop/Skfmain list - products drive links.csv" \
  --drive-root-id "YOUR_DRIVE_FOLDER_ID" \
  --client-secret "/absolute/path/client_secret.json"
```

On first run, the script opens a browser for Google sign-in and stores the token in:

```text
scripts/drive_token.json
```

### Output

The output CSV will contain:

- `image1..image5` as direct Drive image links
- `images_json` as direct Drive image links
- refreshed `drive_folder_id`
- refreshed `drive_folder_link`

### Important

- Upload the folder structure exactly as used in the CSV.
- The Drive root should be the folder that contains `All images/...`
- If folder names differ between local and Drive, those rows will remain unresolved.
