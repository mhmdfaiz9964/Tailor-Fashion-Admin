import { db } from "../firebase";
import { 
  collection, doc, setDoc, getDocs, onSnapshot, 
  query, orderBy, writeBatch } from "firebase/firestore";
import { BankAccount } from "@/types";

const BANKS_COLLECTION = "banks";

export const createBank = async (data: Omit<BankAccount, "id" | "createdAt" | "updatedAt">) => {
  const newRef = doc(collection(db, BANKS_COLLECTION));
  
  const bank: BankAccount = {
    ...data,
    id: newRef.id,
    currentBalance: data.openingBalance,
    totalCredit: 0,
    totalDebit: 0,
    createdAt: Date.now(),
    updatedAt: Date.now() };

  await setDoc(newRef, bank);
  
  // Create an opening balance transaction
  if (bank.openingBalance > 0) {
    const batch = writeBatch(db);
    const txRef = doc(collection(db, "transactions"));
    batch.set(txRef, {
      id: txRef.id,
      type: "credit",
      sourceType: "opening_balance",
      sourceId: bank.id,
      bankId: bank.id,
      amount: bank.openingBalance,
      paymentMethod: "bank",
      reference: "Opening Balance",
      date: new Date().toISOString(),
      createdAt: Date.now()
    });
    batch.set(newRef, bank);
    await batch.commit();
  }
  
  return bank;
};

export const listenBanks = (callback: (banks: BankAccount[]) => void) => {
  const q = query(collection(db, BANKS_COLLECTION), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snapshot) => {
    const banks = snapshot.docs.map(doc => doc.data() as BankAccount);
    callback(banks);
  });
};

export const getBanks = async () => {
  const snapshot = await getDocs(query(collection(db, BANKS_COLLECTION), orderBy("createdAt", "desc")));
  return snapshot.docs.map(doc => doc.data() as BankAccount);
};
