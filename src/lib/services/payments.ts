import { db } from "../firebase";
import { 
  collection, doc, getDoc, onSnapshot, 
  query, orderBy, writeBatch, increment,
  where
} from "firebase/firestore";
import { Payment } from "@/types";

const PAYMENTS_COLLECTION = "payments";

export const getPayment = async (id: string): Promise<Payment | null> => {
  try {
    const docRef = doc(db, PAYMENTS_COLLECTION, id);
    const snap = await getDoc(docRef);
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() } as Payment;
  } catch (err) {
    console.error("getPayment error:", err);
    return null;
  }
};

export const listenPayment = (id: string, callback: (payment: Payment | null) => void) => {
  const docRef = doc(db, PAYMENTS_COLLECTION, id);
  return onSnapshot(docRef, (snap) => {
    if (snap.exists()) {
      callback({ id: snap.id, ...snap.data() } as Payment);
    } else {
      callback(null);
    }
  }, (err) => {
    console.error("listenPayment error:", err);
    callback(null);
  });
};

export const createPayment = async (data: Omit<Payment, "id" | "createdAt" | "updatedAt">) => {
  const batch = writeBatch(db);
  
  const newRef = doc(collection(db, PAYMENTS_COLLECTION));
  const txRef = doc(collection(db, "transactions"));
  
  const isPaymentIn = data.paymentType === "in" || (!data.paymentType && data.partyType === "customer");
  const paymentType: "in" | "out" = isPaymentIn ? "in" : "out";
  const amount = Math.max(0, Number(data.amount) || 0);

  // Safe ISO payment date
  let safePaymentDate = new Date().toISOString();
  if (data.paymentDate) {
    const parsed = new Date(data.paymentDate);
    if (!isNaN(parsed.getTime())) {
      safePaymentDate = parsed.toISOString();
    }
  }

  const payment: Record<string, any> = { // eslint-disable-line @typescript-eslint/no-explicit-any
    ...data,
    id: newRef.id,
    paymentType,
    category: data.category || (isPaymentIn ? "Customer Payment" : "Supplier Payment"),
    status: data.status || "completed",
    amount,
    partyType: data.partyType || (isPaymentIn ? "customer" : "supplier"),
    partyId: data.partyId || "",
    partyName: (data.partyName || "").trim() || (isPaymentIn ? "Customer" : "Supplier"),
    invoiceId: data.invoiceId || "",
    purchaseId: data.purchaseId || "",
    bankId: data.bankId || "",
    chequeNumber: data.chequeNumber || "",
    reference: data.reference || "",
    note: data.note || "",
    paymentMethod: data.paymentMethod || "cash",
    paymentDate: safePaymentDate,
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
    note: data.note || `Payment ${isPaymentIn ? "received from" : "sent to"} ${payment.partyName}`,
    date: safePaymentDate,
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

  // Invoice settlement
  if (data.invoiceId) {
    try {
      const invoiceRef = doc(db, "invoices", data.invoiceId);
      const invSnap = await getDoc(invoiceRef);
      if (invSnap.exists()) {
        const invData = invSnap.data();
        const newPaid = (Number(invData.paidAmount) || 0) + amount;
        const total = Number(invData.total) || 0;
        const newDue = Math.max(0, total - newPaid);
        const newStatus = newDue <= 0 ? "paid" : newPaid > 0 ? "partial" : "pending";
        batch.set(invoiceRef, {
          paidAmount: increment(amount),
          dueAmount: increment(-amount),
          status: newStatus,
          updatedAt: Date.now(),
        }, { merge: true });
      }
    } catch (e) {
      console.warn("Could not inspect invoice for payment link:", e);
    }
  }

  // Purchase settlement
  if (data.purchaseId) {
    try {
      const purchaseRef = doc(db, "purchases", data.purchaseId);
      const purSnap = await getDoc(purchaseRef);
      if (purSnap.exists()) {
        const purData = purSnap.data();
        const newPaid = (Number(purData.paidAmount) || 0) + amount;
        const total = Number(purData.totalAmount || purData.total) || 0;
        const newDue = Math.max(0, total - newPaid);
        const newStatus = newDue <= 0 ? "paid" : newPaid > 0 ? "partial" : "pending";
        batch.set(purchaseRef, {
          paidAmount: increment(amount),
          dueAmount: increment(-amount),
          status: newStatus,
          updatedAt: Date.now(),
        }, { merge: true });
      }
    } catch (e) {
      console.warn("Could not inspect purchase for payment link:", e);
    }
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

export const updatePayment = async (
  id: string,
  oldPayment: Payment,
  updatedData: Partial<Payment>
) => {
  const batch = writeBatch(db);
  const paymentRef = doc(db, PAYMENTS_COLLECTION, id);

  const oldAmount = Number(oldPayment.amount) || 0;
  const newAmount = updatedData.amount !== undefined ? Math.max(0, Number(updatedData.amount)) : oldAmount;
  
  const oldIsPaymentIn = oldPayment.paymentType === "in" || (!oldPayment.paymentType && oldPayment.partyType === "customer");
  const newIsPaymentIn = updatedData.paymentType !== undefined 
    ? updatedData.paymentType === "in" 
    : oldIsPaymentIn;

  // 1. Rollback old party balance
  if (oldPayment.partyType === "customer" && oldPayment.partyId) {
    const customerRef = doc(db, "customers", oldPayment.partyId);
    if (oldIsPaymentIn) {
      batch.set(customerRef, {
        totalPaid: increment(-oldAmount),
        pendingBalance: increment(oldAmount),
        updatedAt: Date.now(),
      }, { merge: true });
    } else {
      batch.set(customerRef, {
        totalPaid: increment(oldAmount),
        pendingBalance: increment(-oldAmount),
        updatedAt: Date.now(),
      }, { merge: true });
    }
  } else if (oldPayment.partyType === "supplier" && oldPayment.partyId) {
    const supplierRef = doc(db, "suppliers", oldPayment.partyId);
    if (!oldIsPaymentIn) {
      batch.set(supplierRef, {
        totalPaid: increment(-oldAmount),
        pendingBalance: increment(oldAmount),
        updatedAt: Date.now(),
      }, { merge: true });
    } else {
      batch.set(supplierRef, {
        totalPaid: increment(oldAmount),
        pendingBalance: increment(-oldAmount),
        updatedAt: Date.now(),
      }, { merge: true });
    }
  }

  // 2. Rollback old invoice / purchase
  if (oldPayment.invoiceId) {
    const invRef = doc(db, "invoices", oldPayment.invoiceId);
    batch.set(invRef, {
      paidAmount: increment(-oldAmount),
      dueAmount: increment(oldAmount),
      updatedAt: Date.now(),
    }, { merge: true });
  }
  if (oldPayment.purchaseId) {
    const purRef = doc(db, "purchases", oldPayment.purchaseId);
    batch.set(purRef, {
      paidAmount: increment(-oldAmount),
      dueAmount: increment(oldAmount),
      updatedAt: Date.now(),
    }, { merge: true });
  }

  // 3. Rollback old bank account
  if (oldPayment.paymentMethod === "bank" && oldPayment.bankId) {
    const bankRef = doc(db, "banks", oldPayment.bankId);
    if (oldIsPaymentIn) {
      batch.set(bankRef, {
        currentBalance: increment(-oldAmount),
        totalCredit: increment(-oldAmount),
        updatedAt: Date.now(),
      }, { merge: true });
    } else {
      batch.set(bankRef, {
        currentBalance: increment(oldAmount),
        totalDebit: increment(-oldAmount),
        updatedAt: Date.now(),
      }, { merge: true });
    }
  }

  // 4. Determine new party info
  const newPartyType = updatedData.partyType || oldPayment.partyType || (newIsPaymentIn ? "customer" : "supplier");
  const newPartyId = updatedData.partyId !== undefined ? updatedData.partyId : (oldPayment.partyId || "");
  const newPartyName = (updatedData.partyName !== undefined ? updatedData.partyName : oldPayment.partyName || "").trim();
  const newPaymentMethod = updatedData.paymentMethod || oldPayment.paymentMethod || "cash";
  const newBankId = updatedData.bankId !== undefined ? updatedData.bankId : (oldPayment.bankId || "");
  const newInvoiceId = updatedData.invoiceId !== undefined ? updatedData.invoiceId : (oldPayment.invoiceId || "");
  const newPurchaseId = updatedData.purchaseId !== undefined ? updatedData.purchaseId : (oldPayment.purchaseId || "");

  // Safe new payment date
  let safePaymentDate = oldPayment.paymentDate || new Date().toISOString();
  if (updatedData.paymentDate) {
    const parsed = new Date(updatedData.paymentDate);
    if (!isNaN(parsed.getTime())) {
      safePaymentDate = parsed.toISOString();
    }
  }

  // 5. Apply new party balance
  if (newPartyType === "customer" && newPartyId) {
    const customerRef = doc(db, "customers", newPartyId);
    if (newIsPaymentIn) {
      batch.set(customerRef, {
        totalPaid: increment(newAmount),
        pendingBalance: increment(-newAmount),
        updatedAt: Date.now(),
      }, { merge: true });
    } else {
      batch.set(customerRef, {
        totalPaid: increment(-newAmount),
        pendingBalance: increment(newAmount),
        updatedAt: Date.now(),
      }, { merge: true });
    }
  } else if (newPartyType === "supplier" && newPartyId) {
    const supplierRef = doc(db, "suppliers", newPartyId);
    if (!newIsPaymentIn) {
      batch.set(supplierRef, {
        totalPaid: increment(newAmount),
        pendingBalance: increment(-newAmount),
        updatedAt: Date.now(),
      }, { merge: true });
    } else {
      batch.set(supplierRef, {
        totalPaid: increment(-newAmount),
        pendingBalance: increment(newAmount),
        updatedAt: Date.now(),
      }, { merge: true });
    }
  }

  // 6. Apply new invoice / purchase
  if (newInvoiceId) {
    const invRef = doc(db, "invoices", newInvoiceId);
    batch.set(invRef, {
      paidAmount: increment(newAmount),
      dueAmount: increment(-newAmount),
      updatedAt: Date.now(),
    }, { merge: true });
  }
  if (newPurchaseId) {
    const purRef = doc(db, "purchases", newPurchaseId);
    batch.set(purRef, {
      paidAmount: increment(newAmount),
      dueAmount: increment(-newAmount),
      updatedAt: Date.now(),
    }, { merge: true });
  }

  // 7. Apply new bank balance
  if (newPaymentMethod === "bank" && newBankId) {
    const bankRef = doc(db, "banks", newBankId);
    if (newIsPaymentIn) {
      batch.set(bankRef, {
        currentBalance: increment(newAmount),
        totalCredit: increment(newAmount),
        updatedAt: Date.now(),
      }, { merge: true });
    } else {
      batch.set(bankRef, {
        currentBalance: increment(-newAmount),
        totalDebit: increment(newAmount),
        updatedAt: Date.now(),
      }, { merge: true });
    }
  }

  // 8. Update Transaction
  if (oldPayment.transactionId) {
    const txRef = doc(db, "transactions", oldPayment.transactionId);
    const txUpdate: Record<string, any> = { // eslint-disable-line @typescript-eslint/no-explicit-any
      type: newIsPaymentIn ? "credit" : "debit",
      amount: newAmount,
      paymentMethod: newPaymentMethod,
      bankId: newBankId,
      date: safePaymentDate,
      reference: updatedData.reference !== undefined ? updatedData.reference : (oldPayment.reference || ""),
      note: updatedData.note !== undefined ? updatedData.note : (oldPayment.note || `Payment ${newIsPaymentIn ? "received from" : "sent to"} ${newPartyName}`),
      customerId: newPartyType === "customer" ? newPartyId : "",
      supplierId: newPartyType === "supplier" ? newPartyId : "",
    };
    batch.set(txRef, txUpdate, { merge: true });
  }

  // 9. Update Payment document
  const paymentClean: Record<string, any> = { // eslint-disable-line @typescript-eslint/no-explicit-any
    ...updatedData,
    amount: newAmount,
    partyType: newPartyType,
    partyId: newPartyId,
    partyName: newPartyName,
    paymentMethod: newPaymentMethod,
    bankId: newBankId,
    invoiceId: newInvoiceId,
    purchaseId: newPurchaseId,
    paymentDate: safePaymentDate,
    updatedAt: Date.now(),
  };
  Object.keys(paymentClean).forEach(k => {
    if (paymentClean[k] === undefined) delete paymentClean[k];
  });
  batch.set(paymentRef, paymentClean, { merge: true });

  await batch.commit();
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
