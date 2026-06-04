import { db } from "../firebase";
import { 
  collection, doc,  onSnapshot, 
  query, orderBy, writeBatch, increment 
} from "firebase/firestore";
import { Expense } from "@/types";

const EXPENSES_COLLECTION = "expenses";

export const createExpense = async (data: Omit<Expense, "id" | "createdAt" | "updatedAt"> & { chequeBankName?: string }) => {
  const batch = writeBatch(db);
  
  const newRef = doc(collection(db, EXPENSES_COLLECTION));
  let transactionId = undefined;

  // If paid via bank, we MUST create a debit transaction and update the bank balance
  if (data.paymentMethod === "bank" && data.bankId) {
    const txRef = doc(collection(db, "transactions"));
    transactionId = txRef.id;

    batch.set(txRef, {
      id: txRef.id,
      type: "debit",
      sourceType: "expense",
      sourceId: newRef.id,
      bankId: data.bankId,
      amount: data.amount,
      paymentMethod: "bank",
      reference: data.expenseNo,
      note: data.title,
      date: data.expenseDate,
      createdAt: Date.now()
    });

    const bankRef = doc(db, "banks", data.bankId);
    batch.update(bankRef, {
      currentBalance: increment(-data.amount),
      totalDebit: increment(data.amount),
      updatedAt: Date.now()
    });
  }

  // If paid via cheque, create a cheque document
  if (data.paymentMethod === "cheque" && data.chequeNumber) {
    const chequeRef = doc(collection(db, "cheques"));
    batch.set(chequeRef, {
      id: chequeRef.id,
      chequeNo: data.chequeNumber,
      type: "issued",
      partyType: "supplier", // Technically an expense vendor
      partyId: data.categoryId, 
      partyName: data.categoryName || "Expense Vendor",
      bankName: data.chequeBankName || "TBD", // Normally would be selected
      amount: data.amount,
      issueDate: data.expenseDate,
      depositDate: data.expenseDate, // Default to same day
      status: "pending",
      createdAt: Date.now(),
      updatedAt: Date.now()
    });
  }

  // If paid via cash, create a cash transaction
  if (data.paymentMethod === "cash") {
    const txRef = doc(collection(db, "transactions"));
    transactionId = txRef.id;

    batch.set(txRef, {
      id: txRef.id,
      type: "debit",
      sourceType: "expense",
      sourceId: newRef.id,
      amount: data.amount,
      paymentMethod: "cash",
      reference: data.expenseNo,
      note: data.title,
      date: data.expenseDate,
      createdAt: Date.now()
    });
  }

  const {  ...expenseData } = data;
  
  const expense: Expense = {
    ...expenseData,
    id: newRef.id,
    transactionId,
    createdAt: Date.now(),
    updatedAt: Date.now() };

  batch.set(newRef, expense);
  
  await batch.commit();
  return expense;
};

export const listenExpenses = (callback: (expenses: Expense[]) => void) => {
  const q = query(collection(db, EXPENSES_COLLECTION), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snapshot) => {
    const expenses = snapshot.docs.map(doc => doc.data() as Expense);
    callback(expenses);
  });
};
