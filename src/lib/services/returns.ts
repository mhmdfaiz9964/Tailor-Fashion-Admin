import { 
  collection, doc, getDoc, getDocs, query, orderBy, 
  writeBatch, onSnapshot, increment, where 
} from "firebase/firestore";
import { db } from "../firebase";
import { Return } from "@/types";

const RETURNS_COLLECTION = "returns";

export const listenReturns = (callback: (returns: Return[]) => void) => {
  const q = query(collection(db, RETURNS_COLLECTION), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snapshot) => {
    const data = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Return));
    callback(data);
  }, (err) => {
    console.error("listenReturns fallback:", err);
    onSnapshot(collection(db, RETURNS_COLLECTION), (s) => {
      const data = s.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as Return)).sort((a,b) => (b.createdAt || 0) - (a.createdAt || 0));
      callback(data);
    });
  });
};

export const listenCustomerReturns = (customerId: string, callback: (returns: Return[]) => void) => {
  const q = query(
    collection(db, RETURNS_COLLECTION), 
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
  const q = query(collection(db, RETURNS_COLLECTION), orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Return));
};

export const getReturnById = async (id: string): Promise<Return | null> => {
  const ref = doc(db, RETURNS_COLLECTION, id);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as Return;
};

// Create Return with complete stock and ledger updates
export const createReturn = async (returnData: Omit<Return, "id" | "createdAt" | "updatedAt">): Promise<Return> => {
  const batch = writeBatch(db);
  const ref = doc(collection(db, RETURNS_COLLECTION));
  
  const newReturn: Return = {
    ...returnData,
    id: ref.id,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };

  batch.set(ref, newReturn);

  // 1. Adjust Customer Ledger
  if (newReturn.customerId) {
    const custRef = doc(db, "customers", newReturn.customerId);
    
    // A return reduces the total billed / owed by the customer
    batch.update(custRef, {
      totalOwed: increment(-newReturn.totalRefundAmount),
      updatedAt: Date.now()
    });

    // If credit note, it also reduces pending balance
    if (newReturn.refundMethod === "credit_note") {
      batch.update(custRef, {
        pendingBalance: increment(-newReturn.totalRefundAmount)
      });
    }
  }

  // 2. Adjust Stock: items returned are added back to product currentStock
  newReturn.items.forEach(item => {
    if (item.productId && item.qtyReturned > 0) {
      const prodRef = doc(db, "products", item.productId);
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
      bankId: newReturn.bankId || "",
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

// Safe Deletion: revert customer balance, inventory increment, and bank deduction
export const deleteReturn = async (returnObj: Return): Promise<void> => {
  const batch = writeBatch(db);
  const returnRef = doc(db, RETURNS_COLLECTION, returnObj.id!);

  // 1. Delete return document
  batch.delete(returnRef);

  // 2. Revert Customer Ledger
  if (returnObj.customerId) {
    const custRef = doc(db, "customers", returnObj.customerId);
    batch.update(custRef, {
      totalOwed: increment(returnObj.totalRefundAmount),
      updatedAt: Date.now()
    });

    if (returnObj.refundMethod === "credit_note") {
      batch.update(custRef, {
        pendingBalance: increment(returnObj.totalRefundAmount)
      });
    }
  }

  // 3. Revert Stock: subtract returned quantities from products
  for (const item of returnObj.items || []) {
    if (item.productId && item.qtyReturned > 0) {
      const prodRef = doc(db, "products", item.productId);
      batch.update(prodRef, {
        currentStock: increment(-item.qtyReturned),
        updatedAt: Date.now()
      });
    }
  }

  // 4. Revert Bank if bank refund
  if (returnObj.refundMethod === "bank" && returnObj.bankId) {
    const bankRef = doc(db, "banks", returnObj.bankId);
    batch.update(bankRef, {
      currentBalance: increment(returnObj.totalRefundAmount),
      totalDebit: increment(-returnObj.totalRefundAmount),
      updatedAt: Date.now()
    });
  }

  await batch.commit();
};
