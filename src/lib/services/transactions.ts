import { collection, doc, setDoc, getDocs, query, orderBy, where, onSnapshot, QueryConstraint, deleteDoc, updateDoc, getDoc } from "firebase/firestore";
import { db } from "../firebase";
import { Transaction } from "@/types";

const TRANSACTIONS_COLLECTION = "transactions";

export const createTransaction = async (data: Omit<Transaction, "id" | "createdAt">): Promise<string> => {
  const ref = doc(collection(db, TRANSACTIONS_COLLECTION));
  const t: Transaction = {
    ...data,
    id: ref.id,
    createdAt: Date.now()
  };
  await setDoc(ref, t);
  return ref.id;
};

export const updateTransaction = async (id: string, updates: Partial<Transaction>): Promise<void> => {
  const ref = doc(db, TRANSACTIONS_COLLECTION, id);
  await updateDoc(ref, updates);
};

export const deleteTransaction = async (id: string): Promise<void> => {
  const ref = doc(db, TRANSACTIONS_COLLECTION, id);
  await deleteDoc(ref);
};

// Listen to all transactions with optional constraints (for central table or cash book)
export const listenTransactions = (constraints: QueryConstraint[], callback: (transactions: Transaction[]) => void) => {
  const q = query(
    collection(db, TRANSACTIONS_COLLECTION),
    ...constraints,
    orderBy("createdAt", "desc")
  );
  return onSnapshot(q, (snapshot) => {
    const data = snapshot.docs.map(doc => doc.data() as Transaction);
    callback(data);
  });
};

export const getTransactions = async (constraints: QueryConstraint[]): Promise<Transaction[]> => {
  const q = query(
    collection(db, TRANSACTIONS_COLLECTION),
    ...constraints,
    orderBy("createdAt", "asc")
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => d.data() as Transaction);
};
