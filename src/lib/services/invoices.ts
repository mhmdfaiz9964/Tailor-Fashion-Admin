import { db } from "../firebase";
import { 
  collection, doc, onSnapshot, 
  query, writeBatch, increment,
  where
} from "firebase/firestore";
import { Invoice } from "@/types";

const INVOICES_COLLECTION = "invoices";

export const createInvoice = async (data: Omit<Invoice, "id" | "createdAt" | "updatedAt">) => {
  const batch = writeBatch(db);
  const newRef = doc(collection(db, INVOICES_COLLECTION));
  
  // Clean all items so no undefined values are written to Firestore
  const cleanItems = (data.items || []).map((item, idx) => ({
    id: item.id || String(idx + 1),
    productId: item.productId || "",
    productName: item.productName || "",
    productImage: item.productImage || "",
    description: item.description || "",
    code: item.code || "",
    qty: Number(item.qty) || 0,
    unit: item.unit || "",
    rate: Number(item.rate) || 0,
    amount: (Number(item.qty) || 0) * (Number(item.rate) || 0),
  }));

  const invoice: Record<string, any> = { // eslint-disable-line @typescript-eslint/no-explicit-any
    id: newRef.id,
    invoiceNo: String(data.invoiceNo || "").trim(),
    prefix: data.prefix || "INV-",
    customerId: data.customerId || "",
    customerName: data.customerName || "",
    customerPhone: data.customerPhone || "",
    customerEmail: data.customerEmail || "",
    customerAddress: data.customerAddress || "",
    invoiceDate: data.invoiceDate || new Date().toISOString().split("T")[0],
    dueDate: data.dueDate || new Date().toISOString().split("T")[0],
    paymentTerms: data.paymentTerms || "Net 14 Days",
    items: cleanItems,
    subTotal: Number(data.subTotal) || 0,
    discountType: data.discountType || "percentage",
    discountValue: Number(data.discountValue) || 0,
    discountAmount: Number(data.discountAmount) || 0,
    advance: Number(data.advance) || 0,
    total: Number(data.total) || 0,
    paidAmount: Number(data.paidAmount) || 0,
    dueAmount: Number(data.dueAmount) || 0,
    paymentMethod: data.paymentMethod || "cash",
    bankId: data.bankId || "",
    bankName: data.bankName || "",
    chequeNumber: data.chequeNumber || "",
    chequeId: data.chequeId || "",
    notes: data.notes || "",
    status: data.status || (Number(data.dueAmount) <= 0 ? "paid" : Number(data.advance) > 0 ? "partial" : "pending"),
    showCompanyHeader: data.showCompanyHeader ?? false,
    isDeleted: false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  // Strip any remaining undefined keys
  Object.keys(invoice).forEach((k) => {
    if (invoice[k] === undefined) delete invoice[k];
  });

  // 1. Create Invoice Document
  batch.set(newRef, invoice);
  
  // 2. Update Customer Balance safely using set with merge
  if (data.customerId) {
    const customerRef = doc(db, "customers", data.customerId);
    batch.set(customerRef, {
      totalOwed: increment(Number(data.total) || 0),
      pendingBalance: increment(Number(data.dueAmount) || 0),
      totalPaid: increment(Number(data.paidAmount) || 0),
      updatedAt: Date.now(),
    }, { merge: true });
  }

  // 3. If there is an advance payment, log a payment and transaction
  const advanceAmount = Number(data.advance) || 0;
  if (advanceAmount > 0) {
    const paymentRef = doc(collection(db, "payments"));
    const txRef = doc(collection(db, "transactions"));
    const methodForTx = data.paymentMethod === "credit" ? "cash" : (data.paymentMethod || "cash");

    batch.set(paymentRef, {
      id: paymentRef.id,
      partyType: "customer",
      partyId: data.customerId || "",
      partyName: data.customerName || "",
      invoiceId: invoice.id,
      amount: advanceAmount,
      paymentMethod: methodForTx,
      bankId: data.bankId || "",
      chequeNumber: data.chequeNumber || "",
      reference: invoice.invoiceNo,
      note: `Advance Payment for Invoice ${invoice.prefix}${invoice.invoiceNo}`,
      paymentDate: data.invoiceDate,
      transactionId: txRef.id,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    batch.set(txRef, {
      id: txRef.id,
      type: "credit",
      sourceType: "invoice",
      sourceId: invoice.id,
      customerId: data.customerId || "",
      bankId: data.bankId || "",
      amount: advanceAmount,
      paymentMethod: methodForTx,
      reference: invoice.invoiceNo,
      note: `Advance Payment received for ${invoice.prefix}${invoice.invoiceNo}`,
      date: data.invoiceDate,
      createdAt: Date.now(),
    });

    // 4. Update Bank if bank transfer
    if (data.paymentMethod === "bank" && data.bankId) {
      const bankRef = doc(db, "banks", data.bankId);
      batch.set(bankRef, {
        currentBalance: increment(advanceAmount),
        totalCredit: increment(advanceAmount),
        updatedAt: Date.now(),
      }, { merge: true });
    }
    
    // 5. Create Cheque record if cheque payment
    if (data.paymentMethod === "cheque" && data.chequeNumber) {
      const chequeRef = doc(collection(db, "cheques"));
      batch.set(chequeRef, {
        id: chequeRef.id,
        type: "in",
        chequeNumber: data.chequeNumber,
        bankName: data.bankName || "Unknown Bank",
        amount: advanceAmount,
        customerId: data.customerId || "",
        customerName: data.customerName || "",
        invoiceId: invoice.id,
        status: "pending",
        chequeDate: data.invoiceDate,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
      batch.set(newRef, { chequeId: chequeRef.id }, { merge: true });
    }
  }

  await batch.commit();
  return invoice as Invoice;
};

// Listen to invoices — safe from composite index requirements
export const listenInvoices = (callback: (invoices: Invoice[]) => void) => {
  const colRef = collection(db, INVOICES_COLLECTION);
  return onSnapshot(colRef, (snapshot) => {
    const invoices = snapshot.docs
      .map(d => ({ id: d.id, ...d.data() } as Invoice))
      .filter(i => !i.isDeleted)
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    callback(invoices);
  }, (err) => {
    console.error("listenInvoices error:", err);
  });
};

export const listenCustomerInvoices = (customerId: string, callback: (invoices: Invoice[]) => void) => {
  const q = query(
    collection(db, INVOICES_COLLECTION), 
    where("customerId", "==", customerId)
  );
  return onSnapshot(q, (snapshot) => {
    let invoices = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Invoice));
    invoices = invoices.filter(i => !i.isDeleted).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    callback(invoices);
  }, (err) => {
    console.error("listenCustomerInvoices error:", err);
  });
};
