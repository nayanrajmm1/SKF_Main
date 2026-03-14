import type {FirebaseFirestoreTypes} from '@react-native-firebase/firestore';
import {
  collection,
  doc,
  getDocs,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  where,
} from '@react-native-firebase/firestore/lib/modular';
import {OrderRecord} from '../types/app';

const COLLECTION = 'orders';

function hasFirestoreNativeModule() {
  try {
    getFirestore();
    return true;
  } catch {
    return false;
  }
}

export async function saveOrder(order: OrderRecord) {
  if (!hasFirestoreNativeModule()) return;
  const db = getFirestore();
  await setDoc(doc(collection(db, COLLECTION), order.id), order);
}

export async function loadOrdersByPhone(phone: string) {
  if (!hasFirestoreNativeModule()) return [];
  const db = getFirestore();
  const ordersQuery = query(collection(db, COLLECTION), where('phone', '==', phone), orderBy('createdAtMs', 'desc'));
  const snapshot = await getDocs(ordersQuery);

  return snapshot.docs.map((snapshotDoc: FirebaseFirestoreTypes.QueryDocumentSnapshot) => snapshotDoc.data() as OrderRecord);
}

export function watchOrdersByPhone(phone: string, callback: (orders: OrderRecord[]) => void) {
  if (!hasFirestoreNativeModule()) {
    callback([]);
    return () => {};
  }
  const db = getFirestore();
  const ordersQuery = query(collection(db, COLLECTION), where('phone', '==', phone), orderBy('createdAtMs', 'desc'));

  return onSnapshot(ordersQuery, snapshot => {
    callback(snapshot.docs.map((snapshotDoc: FirebaseFirestoreTypes.QueryDocumentSnapshot) => snapshotDoc.data() as OrderRecord));
  });
}
