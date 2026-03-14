import type {FirebaseFirestoreTypes} from '@react-native-firebase/firestore';
import {
  collection,
  doc,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
} from '@react-native-firebase/firestore/lib/modular';
import {OfferBroadcast} from '../types/app';

const COLLECTION = 'broadcast_offers';

function hasFirestoreNativeModule() {
  try {
    getFirestore();
    return true;
  } catch {
    return false;
  }
}

export async function publishOfferBroadcast(offer: OfferBroadcast) {
  if (!hasFirestoreNativeModule()) return;
  const db = getFirestore();
  await setDoc(doc(collection(db, COLLECTION), offer.id), offer);
}

export function watchOfferBroadcasts(callback: (offers: OfferBroadcast[]) => void) {
  if (!hasFirestoreNativeModule()) {
    callback([]);
    return () => {};
  }

  const db = getFirestore();
  const offersQuery = query(collection(db, COLLECTION), orderBy('createdAtMs', 'desc'), limit(10));

  return onSnapshot(offersQuery, snapshot => {
    callback(
      snapshot.docs.map(
        (snapshotDoc: FirebaseFirestoreTypes.QueryDocumentSnapshot) => snapshotDoc.data() as OfferBroadcast,
      ),
    );
  });
}
