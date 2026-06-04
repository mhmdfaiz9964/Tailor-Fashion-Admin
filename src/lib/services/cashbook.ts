import { where, getDocs, query, collection, QueryConstraint } from "firebase/firestore";
import { db } from "../firebase";
import { Transaction } from "@/types";

/**
 * Get all cash transactions (paymentMethod == "cash")
 * Optionally filtered by additional constraints (e.g. date range)
 */
export const getCashTransactions = async (extraConstraints: QueryConstraint[] = []): Promise<Transaction[]> => {
  const q = query(
    collection(db, "transactions"),
    where("paymentMethod", "==", "cash"),
    ...extraConstraints
  );
  
  const snap = await getDocs(q);
  // Manual sort because we might not have a composite index for paymentMethod + createdAt
  const data = snap.docs.map(d => d.data() as Transaction);
  return data.sort((a, b) => b.createdAt - a.createdAt); 
};

/**
 * Get Cash Book Summary (Opening Balance, Total In, Total Out, Current Balance)
 * This will fetch all cash transactions and calculate totals.
 */
export const getCashBookSummary = async () => {
  const transactions = await getCashTransactions();
  
  let totalIn = 0;
  let totalOut = 0;
  
  transactions.forEach(t => {
    if (t.type === "credit") {
      totalIn += t.amount;
    } else if (t.type === "debit") {
      totalOut += t.amount;
    }
  });
  
  // Assuming opening cash balance is 0 for now, or could be fetched from a settings doc
  const openingBalance = 0;
  const currentBalance = openingBalance + totalIn - totalOut;
  
  return {
    openingBalance,
    totalIn,
    totalOut,
    currentBalance
  };
};
