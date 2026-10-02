import { db } from "../firebase";
import { 
  collection, doc, getDoc, onSnapshot, 
  query, orderBy, writeBatch, increment, where 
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
    updatedAt: Date.now() 
  };

  // 1. Create Purchase
  batch.set(newRef, purchase);
  
  // 2. Update Supplier Balance
  if (data.supplierId) {
    const supplierRef = doc(db, "suppliers", data.supplierId);
    batch.update(supplierRef, {
      totalBilled: increment(Number(data.grandTotal) || 0),
      pendingBalance: increment(Number(data.dueAmount) || 0),
      totalPaid: increment(Number(data.paidAmount) || 0),
      updatedAt: Date.now()
    });
  }

  // 3. Update Product Stock for each item (Inventory increases on Purchase)
  for (const item of data.items) {
    if (item.productId && item.qty > 0) {
      const productRef = doc(db, "products", item.productId);
      batch.update(productRef, {
        currentStock: increment(Number(item.qty) || 0),
        costPrice: Number(item.rate) || 0, // update cost price to latest vendor purchase price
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
      bankId: data.bankId || "",
      chequeNumber: data.chequeNumber || "",
      reference: purchase.purchaseNo,
      note: "Immediate/Advance Payment for Purchase",
      paymentDate: data.purchaseDate,
      transactionId: txRef.id,
      createdAt: Date.now(),
      updatedAt: Date.now() 
    });

    batch.set(txRef, {
      id: txRef.id,
      type: "debit", // Money going out
      sourceType: "purchase",
      sourceId: purchase.id,
      supplierId: data.supplierId,
      bankId: data.bankId || "",
      amount: data.paidAmount,
      paymentMethod: data.paymentMethod === "credit" ? "cash" : data.paymentMethod,
      reference: purchase.purchaseNo,
      note: `Purchase Payment - ${purchase.purchaseNo}`,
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
        type: "out",
        partyType: "supplier",
        partyId: data.supplierId,
        partyName: data.supplierName,
        amount: data.paidAmount,
        issueDate: data.purchaseDate,
        chequeDate: data.purchaseDate,
        status: "issued",
        reference: purchase.purchaseNo,
        notes: `Cheque issued for purchase ${purchase.purchaseNo}`,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
    }
  }

  await batch.commit();
  return purchase;
};

export const updatePurchase = async (
  id: string, 
  data: Partial<Purchase>, 
  previousPurchase: Purchase
) => {
  const batch = writeBatch(db);
  const purchaseRef = doc(db, PURCHASES_COLLECTION, id);

  // 1. Update purchase document
  batch.update(purchaseRef, {
    ...data,
    updatedAt: Date.now()
  });

  // 2. Adjust supplier balance differences
  if (previousPurchase.supplierId) {
    const prevBilled = Number(previousPurchase.grandTotal) || 0;
    const prevDue = Number(previousPurchase.dueAmount) || 0;
    const prevPaid = Number(previousPurchase.paidAmount) || 0;

    const newBilled = Number(data.grandTotal !== undefined ? data.grandTotal : prevBilled);
    const newDue = Number(data.dueAmount !== undefined ? data.dueAmount : prevDue);
    const newPaid = Number(data.paidAmount !== undefined ? data.paidAmount : prevPaid);

    const diffBilled = newBilled - prevBilled;
    const diffDue = newDue - prevDue;
    const diffPaid = newPaid - prevPaid;

    const supplierRef = doc(db, "suppliers", previousPurchase.supplierId);
    batch.update(supplierRef, {
      totalBilled: increment(diffBilled),
      pendingBalance: increment(diffDue),
      totalPaid: increment(diffPaid),
      updatedAt: Date.now()
    });
  }

  // 3. Adjust inventory differences for each product
  // Map of old quantities:
  const oldItemMap: Record<string, number> = {};
  previousPurchase.items?.forEach((it) => {
    if (it.productId) {
      oldItemMap[it.productId] = (oldItemMap[it.productId] || 0) + (Number(it.qty) || 0);
    }
  });

  // Map of new quantities:
  const newItemMap: Record<string, number> = {};
  (data.items || previousPurchase.items)?.forEach((it) => {
    if (it.productId) {
      newItemMap[it.productId] = (newItemMap[it.productId] || 0) + (Number(it.qty) || 0);
    }
  });

  // All touched product IDs
  const allProductIds = Array.from(new Set([...Object.keys(oldItemMap), ...Object.keys(newItemMap)]));

  for (const prodId of allProductIds) {
    const oldQty = oldItemMap[prodId] || 0;
    const newQty = newItemMap[prodId] || 0;
    const diffQty = newQty - oldQty;

    if (diffQty !== 0) {
      const prodRef = doc(db, "products", prodId);
      batch.update(prodRef, {
        currentStock: increment(diffQty),
        updatedAt: Date.now()
      });
    }
  }

  await batch.commit();
};

export const deletePurchase = async (purchase: Purchase) => {
  const batch = writeBatch(db);
  const purchaseRef = doc(db, PURCHASES_COLLECTION, purchase.id!);

  // 1. Delete purchase document
  batch.delete(purchaseRef);

  // 2. Revert supplier balance
  if (purchase.supplierId) {
    const supplierRef = doc(db, "suppliers", purchase.supplierId);
    batch.update(supplierRef, {
      totalBilled: increment(-(Number(purchase.grandTotal) || 0)),
      pendingBalance: increment(-(Number(purchase.dueAmount) || 0)),
      totalPaid: increment(-(Number(purchase.paidAmount) || 0)),
      updatedAt: Date.now()
    });
  }

  // 3. Revert product stock (subtract purchased quantities)
  for (const item of purchase.items || []) {
    if (item.productId && item.qty > 0) {
      const prodRef = doc(db, "products", item.productId);
      batch.update(prodRef, {
        currentStock: increment(-item.qty),
        updatedAt: Date.now()
      });
    }
  }

  await batch.commit();
};

export const getPurchase = async (id: string): Promise<Purchase | null> => {
  const ref = doc(db, PURCHASES_COLLECTION, id);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as Purchase;
};

export const listenPurchase = (id: string, callback: (purchase: Purchase | null) => void) => {
  const ref = doc(db, PURCHASES_COLLECTION, id);
  return onSnapshot(ref, (snap) => {
    if (!snap.exists()) {
      callback(null);
    } else {
      callback({ id: snap.id, ...snap.data() } as Purchase);
    }
  });
};

export const listenPurchases = (callback: (purchases: Purchase[]) => void) => {
  const q = query(collection(db, PURCHASES_COLLECTION), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snapshot) => {
    const purchases = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Purchase));
    callback(purchases);
  }, (err) => {
    console.error("listenPurchases fallback:", err);
    onSnapshot(collection(db, PURCHASES_COLLECTION), (s) => {
      const list = s.docs.map(doc => ({ id: doc.id, ...doc.data() } as Purchase))
        .sort((a,b) => (b.createdAt || 0) - (a.createdAt || 0));
      callback(list);
    });
  });
};

export const listenSupplierPurchases = (supplierId: string, callback: (purchases: Purchase[]) => void) => {
  const q = query(
    collection(db, PURCHASES_COLLECTION), 
    where("supplierId", "==", supplierId)
  );
  return onSnapshot(q, (snapshot) => {
    const purchases = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Purchase))
      .sort((a,b) => (b.createdAt || 0) - (a.createdAt || 0));
    callback(purchases);
  });
};
