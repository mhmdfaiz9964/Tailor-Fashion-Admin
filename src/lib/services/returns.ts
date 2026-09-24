import { collection, doc, getDocs, query, orderBy, writeBatch, onSnapshot, increment, where } from "firebase/firestore";
import { db } from "../firebase";
import { Return } from "@/types";

export const listenReturns = (callback: (returns: Return[]) => void) => {
  const q = query(collection(db, "returns"), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snapshot) => {
    const data = snapshot.docs.map(doc => doc.data() as Return);
    callback(data);
  });
};

export const listenCustomerReturns = (customerId: string, callback: (returns: Return[]) => void) => {
  const q = query(
    collection(db, "returns"), 
    where("customerId", "==", customerId)
  );
  return onSnapshot(q, (snapshot) => {
    const data = snapshot.docs
      .map(doc => ({ id: doc.id, ...doc.data() } as Return))
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    callback(data);
  }, (err) => {
    console.error("listenCustomerReturns error:", err);
  });
};

export const getReturns = async (): Promise<Return[]> => {
  const q = query(collection(db, "returns"), orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => doc.data() as Return);
};

// Extremely robust Return logic processing
export const createReturn = async (returnData: Omit<Return, "id" | "createdAt" | "updatedAt">): Promise<Return> => {
  const batch = writeBatch(db);
  const ref = doc(collection(db, "returns"));
  
  const newReturn: Return = {
    ...returnData,
    id: ref.id,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };

  batch.set(ref, newReturn);

  // 1. Adjust Customer Ledger
  const custRef = doc(db, "customers", newReturn.customerId);
  
  // A return reduces the total owed by the customer
  batch.update(custRef, {
    totalOwed: increment(-newReturn.totalRefundAmount),
    updatedAt: Date.now()
  });

  // If credit note, it reduces pending balance. 
  // If cash/bank, we gave them money back, so their balance doesn't reduce here, it's settled.
  if (newReturn.refundMethod === "credit_note") {
    batch.update(custRef, {
      pendingBalance: increment(-newReturn.totalRefundAmount)
    });
  }

  // 2. Adjust Stock
  newReturn.items.forEach(item => {
    if (item.productId && item.qtyReturned > 0) {
      const prodRef = doc(db, "products", item.productId);
      // Item returned to stock, increment stock
      batch.update(prodRef, {
        currentStock: increment(item.qtyReturned),
        updatedAt: Date.now()
      });
    }
  });

  // 3. Generate Transaction if Cash/Bank refund
  if (newReturn.refundMethod === "cash" || newReturn.refundMethod === "bank") {
    const txRef = doc(collection(db, "transactions"));
    batch.set(txRef, {
      id: txRef.id,
      type: "debit", // Money leaving our business
      sourceType: "return",
      sourceId: newReturn.id,
      customerId: newReturn.customerId,
      bankId: newReturn.bankId,
      amount: newReturn.totalRefundAmount,
      paymentMethod: newReturn.refundMethod,
      reference: newReturn.returnNo,
      note: `Refund for Sales Return ${newReturn.returnNo}`,
      date: newReturn.returnDate,
      createdAt: Date.now()
    });

    if (newReturn.refundMethod === "bank" && newReturn.bankId) {
      const bankRef = doc(db, "banks", newReturn.bankId);
      batch.update(bankRef, {
        currentBalance: increment(-newReturn.totalRefundAmount),
        totalDebit: increment(newReturn.totalRefundAmount),
        updatedAt: Date.now()
      });
    }
  }

  await batch.commit();
  return newReturn;
};
