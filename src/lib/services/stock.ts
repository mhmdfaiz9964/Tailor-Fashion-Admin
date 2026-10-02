import { db } from "../firebase";
import { 
  collection, doc, getDocs, onSnapshot, 
  query, orderBy, runTransaction 
} from "firebase/firestore";
import { StockAdjustment, StockAdjustmentType } from "@/types";

const ADJUSTMENTS_COLLECTION = "stock_adjustments";

export interface CreateAdjustmentParams {
  productId: string;
  type: StockAdjustmentType;
  quantity: number;
  reason: string;
  note?: string;
  date: string; // ISO string or YYYY-MM-DD
}

export const adjustStock = async (params: CreateAdjustmentParams): Promise<StockAdjustment> => {
  const { productId, type, quantity, reason, note, date } = params;

  if (quantity <= 0) {
    throw new Error("Quantity must be greater than 0");
  }

  const productRef = doc(db, "products", productId);
  const adjustmentRef = doc(collection(db, ADJUSTMENTS_COLLECTION));

  return await runTransaction(db, async (transaction) => {
    const productSnap = await transaction.get(productRef);
    if (!productSnap.exists()) {
      throw new Error("Product not found");
    }

    const prodData = productSnap.data();
    const previousStock = Number(prodData.currentStock !== undefined ? prodData.currentStock : prodData.stockQty) || 0;

    let newStock = previousStock;
    if (type === "increase") {
      newStock = previousStock + quantity;
    } else {
      if (previousStock < quantity) {
        throw new Error(`Insufficient stock. Current stock is ${previousStock}, cannot decrease by ${quantity}.`);
      }
      newStock = previousStock - quantity;
    }

    const adjustmentNo = `ADJ-${Date.now().toString().slice(-6)}`;
    const adjustment: StockAdjustment = {
      id: adjustmentRef.id,
      adjustmentNo,
      productId,
      productName: prodData.name || "Unknown Product",
      productCode: prodData.productCode || "",
      type,
      quantity,
      reason: reason || "Manual Adjustment",
      note: note || "",
      date: date || new Date().toISOString(),
      previousStock,
      newStock,
      createdAt: Date.now(),
    };

    // Update product current stock
    transaction.update(productRef, {
      currentStock: newStock,
      updatedAt: Date.now(),
      status: newStock <= 0 ? "inactive" : "active",
    });

    // Create adjustment document
    transaction.set(adjustmentRef, adjustment);

    return adjustment;
  });
};

export const listenStockAdjustments = (callback: (adjustments: StockAdjustment[]) => void) => {
  const q = query(collection(db, ADJUSTMENTS_COLLECTION), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snapshot) => {
    const adjustments = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as StockAdjustment));
    callback(adjustments);
  }, (err) => {
    console.error("listenStockAdjustments error, fallback without orderBy:", err);
    onSnapshot(collection(db, ADJUSTMENTS_COLLECTION), (s) => {
      const items = s.docs.map(doc => ({ id: doc.id, ...doc.data() } as StockAdjustment))
        .sort((a,b) => (b.createdAt || 0) - (a.createdAt || 0));
      callback(items);
    });
  });
};

export const getStockAdjustments = async (): Promise<StockAdjustment[]> => {
  const q = query(collection(db, ADJUSTMENTS_COLLECTION), orderBy("createdAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as StockAdjustment));
};
