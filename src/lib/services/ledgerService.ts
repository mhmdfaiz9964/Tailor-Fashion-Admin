import { collection, doc, setDoc, getDocs, query, orderBy, where,  onSnapshot } from "firebase/firestore";
import { db } from "../firebase";
import { Transaction } from "@/types";

export const getTransactions = async (): Promise<Transaction[]> => {
  const q = query(collection(db, "transactions"), orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => doc.data() as Transaction);
};

export const listenTransactions = (callback: (transactions: Transaction[]) => void) => {
  const q = query(collection(db, "transactions"), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snapshot) => {
    const data = snapshot.docs.map(doc => doc.data() as Transaction);
    callback(data);
  });
};

export const getTransactionsByCustomer = async (customerId: string): Promise<Transaction[]> => {
  const q = query(
    collection(db, "transactions"),
    where("customerId", "==", customerId),
    orderBy("createdAt", "desc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => doc.data() as Transaction);
};

export const getTransactionsBySupplier = async (supplierId: string): Promise<Transaction[]> => {
  const q = query(
    collection(db, "transactions"),
    where("supplierId", "==", supplierId),
    orderBy("createdAt", "desc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => doc.data() as Transaction);
};

export const listenTransactionsByBank = (bankId: string, callback: (transactions: Transaction[]) => void) => {
  const q = query(
    collection(db, "transactions"),
    where("bankId", "==", bankId),
    orderBy("createdAt", "desc")
  );
  return onSnapshot(q, (snapshot) => {
    const data = snapshot.docs.map(doc => doc.data() as Transaction);
    callback(data);
  });
};

export const listenTransactionsByCustomer = (customerId: string, callback: (transactions: Transaction[]) => void) => {
  const q = query(
    collection(db, "transactions"),
    where("customerId", "==", customerId)
  );
  return onSnapshot(q, (snapshot) => {
    const data = snapshot.docs
      .map(doc => ({ id: doc.id, ...doc.data() } as Transaction))
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    callback(data);
  }, (err) => {
    console.error("listenTransactionsByCustomer error:", err);
  });
};

export const listenTransactionsBySupplier = (supplierId: string, callback: (transactions: Transaction[]) => void) => {
  const q = query(
    collection(db, "transactions"),
    where("supplierId", "==", supplierId)
  );
  return onSnapshot(q, (snapshot) => {
    const data = snapshot.docs
      .map(doc => ({ id: doc.id, ...doc.data() } as Transaction))
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    callback(data);
  }, (err) => {
    console.error("listenTransactionsBySupplier error:", err);
  });
};

export const getTransactionsByBank = async (bankId: string): Promise<Transaction[]> => {
  const q = query(
    collection(db, "transactions"),
    where("bankId", "==", bankId),
    orderBy("createdAt", "desc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => doc.data() as Transaction);
};

// Helper for generic transaction logging outside of complex batches. 
// However, most modules should write their own transaction doc directly inside their respective ``.
export const createTransaction = async (tx: Omit<Transaction, "id" | "createdAt">): Promise<string> => {
  const ref = doc(collection(db, "transactions"));
  const transaction: Transaction = {
    ...tx,
    id: ref.id,
    createdAt: Date.now()
  };
  await setDoc(ref, transaction);
  return ref.id;
};
