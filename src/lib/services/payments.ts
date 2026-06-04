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
  
  const payment: Payment = {
    ...data,
    id: newRef.id,
    transactionId: txRef.id,
    createdAt: Date.now(),
    updatedAt: Date.now() };

  batch.set(newRef, payment);
  
  batch.set(txRef, {
    id: txRef.id,
    type: data.partyType === "customer" ? "credit" : "debit", 
    sourceType: "payment",
    sourceId: newRef.id,
    customerId: data.partyType === "customer" ? data.partyId : undefined,
    supplierId: data.partyType === "supplier" ? data.partyId : undefined,
    bankId: data.bankId,
    amount: data.amount,
    paymentMethod: data.paymentMethod,
    reference: data.reference,
    note: data.note,
    date: data.paymentDate,
    createdAt: Date.now()
  });

  if (data.partyType === "customer") {
    const customerRef = doc(db, "customers", data.partyId);
    batch.update(customerRef, {
      totalPaid: increment(data.amount),
      pendingBalance: increment(-data.amount),
      updatedAt: Date.now()
    });
  } else {
    const supplierRef = doc(db, "suppliers", data.partyId);
    batch.update(supplierRef, {
      totalPaid: increment(data.amount),
      pendingBalance: increment(-data.amount),
      updatedAt: Date.now()
    });
  }

  if (data.invoiceId) {
    const invoiceRef = doc(db, "invoices", data.invoiceId);
    // Ideally we'd calculate status here or on a cloud function, for now we just adjust numbers
    batch.update(invoiceRef, {
      paidAmount: increment(data.amount),
      dueAmount: increment(-data.amount),
      updatedAt: Date.now()
    });
  }

  if (data.paymentMethod === "bank" && data.bankId) {
    const bankRef = doc(db, "banks", data.bankId);
    if (data.partyType === "customer") {
      batch.update(bankRef, {
        currentBalance: increment(data.amount),
        totalCredit: increment(data.amount),
        updatedAt: Date.now()
      });
    } else {
      batch.update(bankRef, {
        currentBalance: increment(-data.amount),
        totalDebit: increment(data.amount),
        updatedAt: Date.now()
      });
    }
  }

  await batch.commit();
  return payment;
};

export const listenPayments = (callback: (payments: Payment[]) => void) => {
  const q = query(collection(db, PAYMENTS_COLLECTION), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snapshot) => {
    const payments = snapshot.docs.map(doc => doc.data() as Payment);
    callback(payments);
  });
};

export const listenCustomerPayments = (customerId: string, callback: (payments: Payment[]) => void) => {
  const q = query(
    collection(db, PAYMENTS_COLLECTION), 
    where("partyId", "==", customerId),
    where("partyType", "==", "customer"),
    orderBy("createdAt", "desc")
  );
  return onSnapshot(q, (snapshot) => {
    const payments = snapshot.docs.map(doc => doc.data() as Payment);
    callback(payments);
  });
};

export const listenInvoicePayments = (invoiceId: string, callback: (payments: Payment[]) => void) => {
  const q = query(
    collection(db, PAYMENTS_COLLECTION), 
    where("invoiceId", "==", invoiceId),
    orderBy("createdAt", "desc")
  );
  return onSnapshot(q, (snapshot) => {
    const payments = snapshot.docs.map(doc => doc.data() as Payment);
    callback(payments);
  });
};

export const listenSupplierPayments = (supplierId: string, callback: (payments: Payment[]) => void) => {
  const q = query(
    collection(db, PAYMENTS_COLLECTION), 
    where("partyId", "==", supplierId),
    where("partyType", "==", "supplier"),
    orderBy("createdAt", "desc")
  );
  return onSnapshot(q, (snapshot) => {
    const payments = snapshot.docs.map(doc => doc.data() as Payment);
    callback(payments);
  });
};
