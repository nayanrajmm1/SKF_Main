## Production Security QA

### Security

- Deploy `firestore.rules`
- Verify Firebase Auth admin login works
- Verify only admin can update orders
- Verify local storage does not persist sensitive admin secrets
- Verify admin profile documents exist for every live admin account
- Rotate release credentials outside the repo

### QA Matrix

- Android 12, 13, 14, 15
- small phone, normal phone, tall phone
- Wi-Fi and mobile data
- follow `docs/qa-matrix.md`

### Core Flows

- Google Sheet product load
- cart and checkout
- UPI launch
- WhatsApp order link
- contact actions
- admin login and banner management

### Recovery

- app relaunch after force close
- no-network startup
- cached products fallback
- location denied flow
- deep link launch

### Release

- create release keystore
- configure release signing
- generate release APK and AAB
- verify crashlytics and push in release build
- follow `docs/release-signing.md`
