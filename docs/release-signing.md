# Release Signing

## Keystore

Generate a release keystore:

```bash
keytool -genkeypair -v -storetype PKCS12 -keystore android/app/shrikrishna-release-key.keystore -alias shrikrishna-key-alias -keyalg RSA -keysize 2048 -validity 10000
```

## Gradle Properties

Add these to `android/gradle.properties`:

```properties
MYAPP_UPLOAD_STORE_FILE=shrikrishna-release-key.keystore
MYAPP_UPLOAD_KEY_ALIAS=shrikrishna-key-alias
MYAPP_UPLOAD_STORE_PASSWORD=your_store_password
MYAPP_UPLOAD_KEY_PASSWORD=your_key_password
```

## App Build Gradle

Configure `android/app/build.gradle` release signing to use the upload key and enable:

- `minifyEnabled true`
- `shrinkResources true`

## Build

Testing APK:

```bash
cd android
./gradlew assembleRelease
```

Play Store bundle:

```bash
cd android
./gradlew bundleRelease
```
