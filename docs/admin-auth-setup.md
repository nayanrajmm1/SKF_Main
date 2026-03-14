## Admin Auth Setup

1. Enable Email/Password sign-in in Firebase Authentication.
2. Create the admin auth user:
   - email: `admin+7974288238@admin.shrikrishnafurniture.app`
   - password: your chosen admin password
3. Copy the Firebase Auth `uid`.
4. Create `admin_profiles/{uid}` in Firestore with:
   - `phone: "7974288238"`
   - `email: "admin+7974288238@admin.shrikrishnafurniture.app"`
   - `displayName: "Primary Admin"`
   - `role: "admin"`
   - `active: true`
5. Deploy Firestore rules:
   ```bash
   firebase deploy --only firestore:rules
   ```
6. Rebuild Android after native Firebase packages:
   ```bash
   cd android
   ./gradlew clean
   cd ..
   npm run android
   ```
