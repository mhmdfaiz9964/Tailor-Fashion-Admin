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
  
  const isPaymentIn = data.paymentType === "in" || (!data.paymentType && data.partyType === "customer");
  const paymentType: "in" | "out" = isPaymentIn ? "in" : "out";
  const amount = Number(data.amount) || 0;

  const payment: Record<string, any> = { // eslint-disable-line @typescript-eslint/no-explicit-any
    ...data,
    id: newRef.id,
    paymentType,
    category: data.category || (isPaymentIn ? "Customer Payment" : "Supplier Payment"),
    status: data.status || "completed",
    amount,
    partyType: data.partyType || (isPaymentIn ? "customer" : "supplier"),
    partyId: data.partyId || "",
    partyName: data.partyName || "",
    invoiceId: data.invoiceId || "",
    purchaseId: data.purchaseId || "",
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
    type: isPaymentIn ? "credit" : "debit", 
    sourceType: "payment",
    sourceId: newRef.id,
    bankId: data.bankId || "",
    amount,
    paymentMethod: data.paymentMethod || "cash",
    reference: data.reference || "",
    note: data.note || `Payment ${isPaymentIn ? "received from" : "sent to"} ${data.partyName || ""}`,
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

  // Customer or Supplier balance effect
  if (data.partyType === "customer" && data.partyId) {
    const customerRef = doc(db, "customers", data.partyId);
    if (isPaymentIn) {
      batch.set(customerRef, {
        totalPaid: increment(amount),
        pendingBalance: increment(-amount),
        updatedAt: Date.now(),
      }, { merge: true });
    } else {
      // Customer Refund
      batch.set(customerRef, {
        totalPaid: increment(-amount),
        pendingBalance: increment(amount),
        updatedAt: Date.now(),
      }, { merge: true });
    }
  } else if (data.partyType === "supplier" && data.partyId) {
    const supplierRef = doc(db, "suppliers", data.partyId);
    if (!isPaymentIn) {
      // Outgoing payment to supplier
      batch.set(supplierRef, {
        totalPaid: increment(amount),
        pendingBalance: increment(-amount),
        updatedAt: Date.now(),
      }, { merge: true });
    } else {
      // Refund received from supplier
      batch.set(supplierRef, {
        totalPaid: increment(-amount),
        pendingBalance: increment(amount),
        updatedAt: Date.now(),
      }, { merge: true });
    }
  }

  // Invoice / Purchase settlement
  if (data.invoiceId) {
    const invoiceRef = doc(db, "invoices", data.invoiceId);
    batch.set(invoiceRef, {
      paidAmount: increment(amount),
      dueAmount: increment(-amount),
      updatedAt: Date.now(),
    }, { merge: true });
  }

  if (data.purchaseId) {
    const purchaseRef = doc(db, "purchases", data.purchaseId);
    batch.set(purchaseRef, {
      paidAmount: increment(amount),
      dueAmount: increment(-amount),
      updatedAt: Date.now(),
    }, { merge: true });
  }

  // Bank account balance
  if (data.paymentMethod === "bank" && data.bankId) {
    const bankRef = doc(db, "banks", data.bankId);
    if (isPaymentIn) {
      batch.set(bankRef, {
        currentBalance: increment(amount),
        totalCredit: increment(amount),
        updatedAt: Date.now(),
      }, { merge: true });
    } else {
      batch.set(bankRef, {
        currentBalance: increment(-amount),
        totalDebit: increment(amount),
        updatedAt: Date.now(),
      }, { merge: true });
    }
  }

  await batch.commit();
  return payment as Payment;
};

export const deletePayment = async (payment: Payment) => {
  if (!payment.id) return;
  const batch = writeBatch(db);
  const isPaymentIn = payment.paymentType === "in" || (!payment.paymentType && payment.partyType === "customer");
  const amount = Number(payment.amount) || 0;

  // Rollback party ledger
  if (payment.partyType === "customer" && payment.partyId) {
    const customerRef = doc(db, "customers", payment.partyId);
    if (isPaymentIn) {
      batch.set(customerRef, {
        totalPaid: increment(-amount),
        pendingBalance: increment(amount),
        updatedAt: Date.now(),
      }, { merge: true });
    } else {
      batch.set(customerRef, {
        totalPaid: increment(amount),
        pendingBalance: increment(-amount),
        updatedAt: Date.now(),
      }, { merge: true });
    }
  } else if (payment.partyType === "supplier" && payment.partyId) {
    const supplierRef = doc(db, "suppliers", payment.partyId);
    if (!isPaymentIn) {
      batch.set(supplierRef, {
        totalPaid: increment(-amount),
        pendingBalance: increment(amount),
        updatedAt: Date.now(),
      }, { merge: true });
    } else {
      batch.set(supplierRef, {
        totalPaid: increment(amount),
        pendingBalance: increment(-amount),
        updatedAt: Date.now(),
      }, { merge: true });
    }
  }

  // Rollback invoice if tied
  if (payment.invoiceId) {
    const invoiceRef = doc(db, "invoices", payment.invoiceId);
    batch.set(invoiceRef, {
      paidAmount: increment(-amount),
      dueAmount: increment(amount),
      updatedAt: Date.now(),
    }, { merge: true });
  }

  // Rollback purchase if tied
  if (payment.purchaseId) {
    const purchaseRef = doc(db, "purchases", payment.purchaseId);
    batch.set(purchaseRef, {
      paidAmount: increment(-amount),
      dueAmount: increment(amount),
      updatedAt: Date.now(),
    }, { merge: true });
  }

  // Rollback bank balance if applicable
  if (payment.paymentMethod === "bank" && payment.bankId) {
    const bankRef = doc(db, "banks", payment.bankId);
    if (isPaymentIn) {
      batch.set(bankRef, {
        currentBalance: increment(-amount),
        totalCredit: increment(-amount),
        updatedAt: Date.now(),
      }, { merge: true });
    } else {
      batch.set(bankRef, {
        currentBalance: increment(amount),
        totalDebit: increment(-amount),
        updatedAt: Date.now(),
      }, { merge: true });
    }
  }

  // Delete transaction if exists
  if (payment.transactionId) {
    const txRef = doc(db, "transactions", payment.transactionId);
    batch.delete(txRef);
  }

  // Delete payment document
  const paymentRef = doc(db, PAYMENTS_COLLECTION, payment.id);
  batch.delete(paymentRef);

  await batch.commit();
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
