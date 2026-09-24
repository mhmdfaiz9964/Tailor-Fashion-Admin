import { db } from "../firebase";
import { 
  collection, doc,  onSnapshot, 
  query, orderBy, writeBatch, increment,
  where
} from "firebase/firestore";
import { Payment } from "@/types";

const PAYMENTS_COLLECTION = "payments";

export const createPayment = async (data: Omit<Payment, "id" | "createdAt" | "updatedAt">) => {
  const batch = writeBatch(db);
  
  const newRef = doc(collection(db, PAYMENTS_COLLECTION));
  const txRef = doc(collection(db, "transactions"));
  
  const payment: Record<string, any> = { // eslint-disable-line @typescript-eslint/no-explicit-any
    ...data,
    id: newRef.id,
    amount: Number(data.amount) || 0,
    partyType: data.partyType || "customer",
    partyId: data.partyId || "",
    partyName: data.partyName || "",
    invoiceId: data.invoiceId || "",
    bankId: data.bankId || "",
    chequeNumber: data.chequeNumber || "",
    reference: data.reference || "",
    note: data.note || "",
    paymentMethod: data.paymentMethod || "cash",
    paymentDate: data.paymentDate || new Date().toISOString(),
    transactionId: txRef.id,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  // Strip any remaining undefined keys
  Object.keys(payment).forEach((key) => {
    if (payment[key] === undefined) delete payment[key];
  });

  batch.set(newRef, payment);
  
  const txRecord: Record<string, any> = { // eslint-disable-line @typescript-eslint/no-explicit-any
    id: txRef.id,
    type: data.partyType === "customer" ? "credit" : "debit", 
    sourceType: "payment",
    sourceId: newRef.id,
    bankId: data.bankId || "",
    amount: Number(data.amount) || 0,
    paymentMethod: data.paymentMethod || "cash",
    reference: data.reference || "",
    note: data.note || `Payment ${data.partyType === "customer" ? "received from" : "sent to"} ${data.partyName || ""}`,
    date: data.paymentDate || new Date().toISOString(),
    createdAt: Date.now(),
  };
  if (data.partyType === "customer" && data.partyId) {
    txRecord.customerId = data.partyId;
  }
  if (data.partyType === "supplier" && data.partyId) {
    txRecord.supplierId = data.partyId;
  }
  batch.set(txRef, txRecord);

  if (data.partyType === "customer" && data.partyId) {
    const customerRef = doc(db, "customers", data.partyId);
    batch.set(customerRef, {
      totalPaid: increment(Number(data.amount) || 0),
      pendingBalance: increment(-(Number(data.amount) || 0)),
      updatedAt: Date.now(),
    }, { merge: true });
  } else if (data.partyType === "supplier" && data.partyId) {
    const supplierRef = doc(db, "suppliers", data.partyId);
    batch.set(supplierRef, {
      totalPaid: increment(Number(data.amount) || 0),
      pendingBalance: increment(-(Number(data.amount) || 0)),
      updatedAt: Date.now(),
    }, { merge: true });
  }

  if (data.invoiceId) {
    const invoiceRef = doc(db, "invoices", data.invoiceId);
    batch.set(invoiceRef, {
      paidAmount: increment(Number(data.amount) || 0),
      dueAmount: increment(-(Number(data.amount) || 0)),
      updatedAt: Date.now(),
    }, { merge: true });
  }

  if (data.paymentMethod === "bank" && data.bankId) {
    const bankRef = doc(db, "banks", data.bankId);
    if (data.partyType === "customer") {
      batch.set(bankRef, {
        currentBalance: increment(Number(data.amount) || 0),
        totalCredit: increment(Number(data.amount) || 0),
        updatedAt: Date.now(),
      }, { merge: true });
    } else {
      batch.set(bankRef, {
        currentBalance: increment(-(Number(data.amount) || 0)),
        totalDebit: increment(Number(data.amount) || 0),
        updatedAt: Date.now(),
      }, { merge: true });
    }
  }

  await batch.commit();
  return payment as Payment;
};

export const listenPayments = (callback: (payments: Payment[]) => void) => {
  const q = query(collection(db, PAYMENTS_COLLECTION), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snapshot) => {
    const payments = snapshot.docs.map(doc => doc.data() as Payment);
    callback(payments);
  }, (err) => {
    console.error("listenPayments error:", err);
    onSnapshot(collection(db, PAYMENTS_COLLECTION), (s) => {
      const payments = s.docs.map(doc => doc.data() as Payment).sort((a,b) => (b.createdAt || 0) - (a.createdAt || 0));
      callback(payments);
    });
  });
};

export const listenCustomerPayments = (customerId: string, callback: (payments: Payment[]) => void) => {
  const q = query(
    collection(db, PAYMENTS_COLLECTION), 
    where("partyId", "==", customerId),
    where("partyType", "==", "customer")
  );
  return onSnapshot(q, (snapshot) => {
    const payments = snapshot.docs.map(doc => doc.data() as Payment).sort((a,b) => (b.createdAt || 0) - (a.createdAt || 0));
    callback(payments);
  }, (err) => {
    console.error("listenCustomerPayments error:", err);
  });
};

export const listenInvoicePayments = (invoiceId: string, callback: (payments: Payment[]) => void) => {
  const q = query(
    collection(db, PAYMENTS_COLLECTION), 
    where("invoiceId", "==", invoiceId)
  );
  return onSnapshot(q, (snapshot) => {
    const payments = snapshot.docs.map(doc => doc.data() as Payment).sort((a,b) => (b.createdAt || 0) - (a.createdAt || 0));
    callback(payments);
  }, (err) => {
    console.error("listenInvoicePayments error:", err);
  });
};

export const listenSupplierPayments = (supplierId: string, callback: (payments: Payment[]) => void) => {
  const q = query(
    collection(db, PAYMENTS_COLLECTION), 
    where("partyId", "==", supplierId),
    where("partyType", "==", "supplier")
  );
  return onSnapshot(q, (snapshot) => {
    const payments = snapshot.docs.map(doc => doc.data() as Payment).sort((a,b) => (b.createdAt || 0) - (a.createdAt || 0));
    callback(payments);
  }, (err) => {
    console.error("listenSupplierPayments error:", err);
  });
};
