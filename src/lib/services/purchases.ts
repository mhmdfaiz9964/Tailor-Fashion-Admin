import { db } from "../firebase";
import { 
  collection, doc,  onSnapshot, 
  query, orderBy, writeBatch, increment,
  where
} from "firebase/firestore";
import { Purchase } from "@/types";

const PURCHASES_COLLECTION = "purchases";

export const createPurchase = async (data: Omit<Purchase, "id" | "createdAt" | "updatedAt">) => {
  const batch = writeBatch(db);
  
  const newRef = doc(collection(db, PURCHASES_COLLECTION));
  
  const purchase: Purchase = {
    ...data,
    id: newRef.id,
    createdAt: Date.now(),
    updatedAt: Date.now() };

  // 1. Create Purchase
  batch.set(newRef, purchase);
  
  // 2. Update Supplier Balance
  const supplierRef = doc(db, "suppliers", data.supplierId);
  batch.update(supplierRef, {
    totalBilled: increment(data.grandTotal),
    pendingBalance: increment(data.dueAmount),
    totalPaid: increment(data.paidAmount),
    updatedAt: Date.now()
  });

  // 3. Update Product Stock for each item
  for (const item of data.items) {
    if (item.productId) {
      const productRef = doc(db, "products", item.productId);
      batch.update(productRef, {
        currentStock: increment(item.qty),
        updatedAt: Date.now()
      });
    }
  }

  // 4. If there is an immediate payment (advance or full cash), log a payment and transaction
  if (data.paidAmount > 0) {
    const paymentRef = doc(collection(db, "payments"));
    const txRef = doc(collection(db, "transactions"));
    
    batch.set(paymentRef, {
      id: paymentRef.id,
      partyType: "supplier",
      partyId: data.supplierId,
      partyName: data.supplierName,
      purchaseId: purchase.id,
      amount: data.paidAmount,
      paymentMethod: data.paymentMethod === "credit" ? "cash" : data.paymentMethod,
      bankId: data.bankId,
      chequeNumber: data.chequeNumber,
      reference: purchase.purchaseNo,
      note: "Advance/Immediate Payment for Purchase",
      paymentDate: data.purchaseDate,
      transactionId: txRef.id,
      createdAt: Date.now(),
      updatedAt: Date.now() });

    batch.set(txRef, {
      id: txRef.id,
      type: "debit", // Money going out
      sourceType: "purchase",
      sourceId: purchase.id,
      supplierId: data.supplierId,
      bankId: data.bankId,
      amount: data.paidAmount,
      paymentMethod: data.paymentMethod === "credit" ? "cash" : data.paymentMethod,
      reference: purchase.purchaseNo,
      note: "Purchase Payment",
      date: data.purchaseDate,
      createdAt: Date.now()
    });

    // 5. Update Bank if bank transfer
    if (data.paymentMethod === "bank" && data.bankId) {
      const bankRef = doc(db, "banks", data.bankId);
      batch.update(bankRef, {
        currentBalance: increment(-data.paidAmount),
        totalDebit: increment(data.paidAmount),
        updatedAt: Date.now()
      });
    }

    // 6. If paid via cheque, create pending cheque document
    if (data.paymentMethod === "cheque" && data.chequeNumber) {
      const chequeRef = doc(collection(db, "cheques"));
      batch.set(chequeRef, {
        id: chequeRef.id,
        chequeNo: data.chequeNumber,
        type: "issued",
        partyType: "supplier",
        partyId: data.supplierId,
        partyName: data.supplierName,
        bankName: "TBD", // To be filled later or added to form
        amount: data.paidAmount,
        issueDate: data.purchaseDate,
        depositDate: data.purchaseDate,
        status: "pending",
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
    }
  }

  await batch.commit();
  return purchase;
};

export const listenPurchases = (callback: (purchases: Purchase[]) => void) => {
  const q = query(collection(db, PURCHASES_COLLECTION), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snapshot) => {
    const purchases = snapshot.docs.map(doc => doc.data() as Purchase);
    callback(purchases);
  });
};

export const listenSupplierPurchases = (supplierId: string, callback: (purchases: Purchase[]) => void) => {
  const q = query(
    collection(db, PURCHASES_COLLECTION), 
    where("supplierId", "==", supplierId),
    orderBy("createdAt", "desc")
  );
  return onSnapshot(q, (snapshot) => {
    const purchases = snapshot.docs.map(doc => doc.data() as Purchase);
    callback(purchases);
  });
};
