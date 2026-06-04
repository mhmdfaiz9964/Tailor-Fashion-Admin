import { collection, doc, setDoc, getDocs, query, orderBy, writeBatch, onSnapshot, increment, where } from "firebase/firestore";
import { db } from "../firebase";
import { Cheque } from "@/types";

export const listenCheques = (callback: (cheques: Cheque[]) => void) => {
  const q = query(collection(db, "cheques"), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snapshot) => {
    const data = snapshot.docs.map(doc => doc.data() as Cheque);
    callback(data);
  });
};

export const listenCustomerCheques = (customerId: string, callback: (cheques: Cheque[]) => void) => {
  const q = query(
    collection(db, "cheques"), 
    where("partyType", "==", "customer"),
    where("partyId", "==", customerId),
    orderBy("createdAt", "desc")
  );
  return onSnapshot(q, (snapshot) => {
    const data = snapshot.docs.map(doc => doc.data() as Cheque);
    callback(data);
  });
};

export const listenSupplierCheques = (supplierId: string, callback: (cheques: Cheque[]) => void) => {
  const q = query(
    collection(db, "cheques"), 
    where("partyType", "==", "supplier"),
    where("partyId", "==", supplierId),
    orderBy("createdAt", "desc")
  );
  return onSnapshot(q, (snapshot) => {
    const data = snapshot.docs.map(doc => doc.data() as Cheque);
    callback(data);
  });
};

export const getCheques = async (): Promise<Cheque[]> => {
  const q = query(collection(db, "cheques"), orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => doc.data() as Cheque);
};

export const createCheque = async (cheque: Omit<Cheque, "id" | "createdAt" | "updatedAt">): Promise<Cheque> => {
  const ref = doc(collection(db, "cheques"));
  const newCheque: Cheque = {
    ...cheque,
    id: ref.id,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  await setDoc(ref, newCheque);
  return newCheque;
};

// Advanced function to update cheque status. 
// If marking as "cleared", we must generate a transaction and update bank balances.
export const updateChequeStatus = async (
  chequeId: string, 
  newStatus: "pending" | "deposited" | "cleared" | "bounced" | "returned",
  depositedBankId?: string,
  transactionNote?: string
): Promise<void> => {
  const batch = writeBatch(db);
  const chequeRef = doc(db, "cheques", chequeId);
  
  // First, get the cheque to know amounts
  const snapshot = await getDocs(query(collection(db, "cheques"), where("id", "==", chequeId)));
  if (snapshot.empty) throw new Error("Cheque not found");
  const cheque = snapshot.docs[0].data() as Cheque;

  // Prevent multiple clearings
  if (cheque.status === "cleared" && newStatus !== "cleared") {
    throw new Error("Cannot change status of an already cleared cheque. Reverse the transaction manually.");
  }

  const updates: any /* eslint-disable-line @typescript-eslint/no-explicit-any */ = { 
    status: newStatus,
    updatedAt: Date.now() 
  };

  // If we are clearing it, generate transaction
  if (newStatus === "cleared" && cheque.status !== "cleared") {
    if (!depositedBankId && !cheque.depositedBankId) {
      throw new Error("A deposited bank ID is required to clear a cheque.");
    }
    
    const bankId = depositedBankId || cheque.depositedBankId;
    updates.depositedBankId = bankId;

    const txRef = doc(collection(db, "transactions"));
    const bankRef = doc(db, "banks", bankId!);

    if (cheque.type === "received") {
      // Customer paid us via cheque, now it cleared. Bank Balance UP.
      batch.set(txRef, {
        id: txRef.id,
        type: "credit",
        sourceType: "cheque",
        sourceId: cheque.id,
        customerId: cheque.partyType === "customer" ? cheque.partyId : undefined,
        bankId: bankId,
        amount: cheque.amount,
        paymentMethod: "cheque",
        reference: cheque.chequeNo,
        note: transactionNote || `Cheque Cleared (No. ${cheque.chequeNo})`,
        date: new Date().toISOString().split("T")[0],
        createdAt: Date.now()
      });

      batch.update(bankRef, {
        currentBalance: increment(cheque.amount),
        totalCredit: increment(cheque.amount),
        updatedAt: Date.now()
      });
      
      updates.transactionId = txRef.id;

    } else if (cheque.type === "issued") {
      // We paid supplier via cheque, now it cleared. Bank Balance DOWN.
      batch.set(txRef, {
        id: txRef.id,
        type: "debit",
        sourceType: "cheque",
        sourceId: cheque.id,
        supplierId: cheque.partyType === "supplier" ? cheque.partyId : undefined,
        bankId: bankId,
        amount: cheque.amount,
        paymentMethod: "cheque",
        reference: cheque.chequeNo,
        note: transactionNote || `Issued Cheque Cleared (No. ${cheque.chequeNo})`,
        date: new Date().toISOString().split("T")[0],
        createdAt: Date.now()
      });

      batch.update(bankRef, {
        currentBalance: increment(-cheque.amount),
        totalDebit: increment(cheque.amount),
        updatedAt: Date.now()
      });

      updates.transactionId = txRef.id;
    }
  }

  // Update cheque document
  batch.update(chequeRef, updates);

  await batch.commit();
};
