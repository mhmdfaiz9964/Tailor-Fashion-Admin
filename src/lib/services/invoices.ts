import { db } from "../firebase";
import { 
  collection, doc,  onSnapshot, 
  query, orderBy, writeBatch, increment,
  where
} from "firebase/firestore";
import { Invoice } from "@/types";

const INVOICES_COLLECTION = "invoices";

export const createInvoice = async (data: Omit<Invoice, "id" | "createdAt" | "updatedAt">) => {
  const batch = writeBatch(db);
  
  const newRef = doc(collection(db, INVOICES_COLLECTION));
  
  const invoice: Invoice = {
    ...data,
    id: newRef.id,
    createdAt: Date.now(),
    updatedAt: Date.now() };

  // 1. Create Invoice
  batch.set(newRef, invoice);
  
  // 2. Update Customer Balance
  const customerRef = doc(db, "customers", data.customerId);
  batch.update(customerRef, {
    totalOwed: increment(data.total),
    pendingBalance: increment(data.dueAmount),
    totalPaid: increment(data.paidAmount),
    updatedAt: Date.now()
  });

  // 3. If there is an advance payment, we log a payment and transaction
  if (data.advance > 0) {
    const paymentRef = doc(collection(db, "payments"));
    const txRef = doc(collection(db, "transactions"));
    
    const methodForTx = data.paymentMethod === "credit" ? "cash" : data.paymentMethod;

    batch.set(paymentRef, {
      id: paymentRef.id,
      partyType: "customer",
      partyId: data.customerId,
      partyName: data.customerName,
      invoiceId: invoice.id,
      amount: data.advance,
      paymentMethod: methodForTx, 
      bankId: data.bankId,
      chequeNumber: data.chequeNumber,
      reference: invoice.invoiceNo,
      note: "Advance Payment for Invoice",
      paymentDate: data.invoiceDate,
      transactionId: txRef.id,
      createdAt: Date.now(),
      updatedAt: Date.now() });

    batch.set(txRef, {
      id: txRef.id,
      type: "credit", // Money coming in
      sourceType: "invoice",
      sourceId: invoice.id,
      customerId: data.customerId,
      bankId: data.bankId,
      amount: data.advance,
      paymentMethod: methodForTx,
      reference: invoice.invoiceNo,
      note: "Invoice Payment",
      date: data.invoiceDate,
      createdAt: Date.now()
    });

    // 4. Update Bank if bank transfer
    if (data.paymentMethod === "bank" && data.bankId) {
      const bankRef = doc(db, "banks", data.bankId);
      batch.update(bankRef, {
        currentBalance: increment(data.advance),
        totalCredit: increment(data.advance),
        updatedAt: Date.now()
      });
    }
    
    // 5. Create Cheque record if cheque payment
    if (data.paymentMethod === "cheque" && data.chequeNumber) {
      const chequeRef = doc(collection(db, "cheques"));
      batch.set(chequeRef, {
        id: chequeRef.id,
        type: "in",
        chequeNumber: data.chequeNumber,
        bankName: data.bankName || "Unknown Bank",
        amount: data.advance,
        customerId: data.customerId,
        customerName: data.customerName,
        invoiceId: invoice.id,
        status: "pending", // Default status for new cheques
        chequeDate: data.invoiceDate,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      // Important: Invoice is updated with this chequeId in UI before calling this or we don't strictly link back
      // Since it's batched, the UI should ideally pass chequeId if we pre-gen, but here we can just update invoice
      batch.update(newRef, { chequeId: chequeRef.id });
    }
  }

  await batch.commit();
  return invoice;
};

// We don't implement updateInvoice here for now because editing an invoice 
// that already touched balances requires complex diff logic. We will handle that 
// in a specialized server action or transaction block in the UI.

export const listenInvoices = (callback: (invoices: Invoice[]) => void) => {
  const q = query(
    collection(db, INVOICES_COLLECTION), 
    where("isDeleted", "!=", true),
    orderBy("isDeleted"),
    orderBy("createdAt", "desc")
  );
  return onSnapshot(q, (snapshot) => {
    const invoices = snapshot.docs.map(doc => doc.data() as Invoice);
    callback(invoices);
  });
};

export const listenCustomerInvoices = (customerId: string, callback: (invoices: Invoice[]) => void) => {
  const q = query(
    collection(db, INVOICES_COLLECTION), 
    where("customerId", "==", customerId),
    where("isDeleted", "!=", true),
    // Firestore requires compound indices for where + where + orderBy
    // We will just do equality where, and filter soft-deleted client side if needed, 
    // or set up index. For now, simple where.
  );
  return onSnapshot(q, (snapshot) => {
    let invoices = snapshot.docs.map(doc => doc.data() as Invoice);
    invoices = invoices.filter(i => !i.isDeleted).sort((a,b) => b.createdAt - a.createdAt);
    callback(invoices);
  });
};
