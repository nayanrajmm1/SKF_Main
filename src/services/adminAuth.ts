import {NativeModules} from 'react-native';
import type {FirebaseAuthTypes} from '@react-native-firebase/auth';
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from '@react-native-firebase/auth/lib/modular';
import {collection, doc, getDoc, getFirestore} from '@react-native-firebase/firestore/lib/modular';

const ADMIN_EMAIL_DOMAIN = 'admin.shrikrishnafurniture.app';

function hasAuthNativeModule() {
  return Boolean(NativeModules.RNFBAuthModule);
}

export function adminPhoneToEmail(phone: string) {
  const digits = phone.replace(/\D/g, '');
  return `admin+${digits}@${ADMIN_EMAIL_DOMAIN}`;
}

export async function signInAdmin(phone: string, password: string) {
  if (!hasAuthNativeModule()) {
    throw new Error('Firebase Auth native module is unavailable');
  }
  let authInstance;
  try {
    authInstance = getAuth();
  } catch {
    throw new Error('Firebase Auth native module is unavailable');
  }
  const email = adminPhoneToEmail(phone);
  const credential = await signInWithEmailAndPassword(authInstance, email, password);
  return credential.user;
}

export function watchAdminAuth(
  callback: (user: FirebaseAuthTypes.User | null) => void,
) {
  if (!hasAuthNativeModule()) {
    callback(null);
    return () => {};
  }
  try {
    const authInstance = getAuth();
    return onAuthStateChanged(authInstance, callback);
  } catch {
    callback(null);
    return () => {};
  }
}

export async function signOutAdmin() {
  if (!hasAuthNativeModule()) return;
  try {
    const authInstance = getAuth();
    await signOut(authInstance);
  } catch {}
}

export async function ensureAdminProfile(uid: string) {
  const db = getFirestore();
  const snapshot = await getDoc(doc(collection(db, 'admin_profiles'), uid));
  if (!snapshot.exists) return false;
  const data = (snapshot.data() ?? {}) as {active?: boolean; role?: string};
  return Boolean(data?.active && data?.role === 'admin');
}
