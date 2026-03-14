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
  updateDoc,
  where,
} from '@react-native-firebase/firestore/lib/modular';
import {ProductQuestion} from '../types/app';

const COLLECTION = 'product_questions';

function hasFirestoreNativeModule() {
  try {
    getFirestore();
    return true;
  } catch {
    return false;
  }
}

export async function saveProductQuestion(question: ProductQuestion) {
  if (!hasFirestoreNativeModule()) return;
  const db = getFirestore();
  await setDoc(doc(collection(db, COLLECTION), question.id), question);
}

export async function answerProductQuestion(questionId: string, answer: string, answeredBy: string) {
  if (!hasFirestoreNativeModule()) return;
  const db = getFirestore();
  const now = Date.now();
  await updateDoc(doc(collection(db, COLLECTION), questionId), {
    answer: answer.trim(),
    answeredBy: answeredBy.trim(),
    answeredAt: new Date(now).toISOString(),
    answeredAtMs: now,
  });
}

export function watchProductQuestions(productId: string, callback: (questions: ProductQuestion[]) => void) {
  if (!hasFirestoreNativeModule() || !productId) {
    callback([]);
    return () => {};
  }

  const db = getFirestore();
  const questionsQuery = query(collection(db, COLLECTION), where('productId', '==', productId), limit(25));

  return onSnapshot(questionsQuery, snapshot => {
    callback(
      snapshot.docs
        .map((snapshotDoc: FirebaseFirestoreTypes.QueryDocumentSnapshot) => snapshotDoc.data() as ProductQuestion)
        .sort((a: ProductQuestion, b: ProductQuestion) => b.createdAtMs - a.createdAtMs),
    );
  });
}

export function watchAllProductQuestions(callback: (questions: ProductQuestion[]) => void) {
  if (!hasFirestoreNativeModule()) {
    callback([]);
    return () => {};
  }

  const db = getFirestore();
  const questionsQuery = query(collection(db, COLLECTION), orderBy('createdAtMs', 'desc'), limit(100));

  return onSnapshot(questionsQuery, snapshot => {
    callback(
      snapshot.docs.map(
        (snapshotDoc: FirebaseFirestoreTypes.QueryDocumentSnapshot) => snapshotDoc.data() as ProductQuestion,
      ),
    );
  });
}
