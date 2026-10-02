import { db } from "../firebase";
import { 
  collection, doc, setDoc, getDoc, getDocs, onSnapshot, 
  query, orderBy, updateDoc, deleteDoc 
} from "firebase/firestore";
import { Product } from "@/types";

const PRODUCTS_COLLECTION = "products";

export const createProduct = async (data: Omit<Product, "id" | "createdAt" | "updatedAt">) => {
  const newRef = doc(collection(db, PRODUCTS_COLLECTION));
  
  const product: Product = {
    ...data,
    id: newRef.id,
    currentStock: Number(data.currentStock) || Number(data.stockQty) || 0,
    costPrice: Number(data.costPrice) || 0,
    salePrice: Number(data.salePrice) || 0,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  await setDoc(newRef, product);
  return product;
};

export const updateProduct = async (id: string, data: Partial<Product>) => {
  const ref = doc(db, PRODUCTS_COLLECTION, id);
  const updateData: Record<string, unknown> = {
    ...data,
    updatedAt: Date.now()
  };
  if (data.currentStock !== undefined) {
    updateData.currentStock = Number(data.currentStock) || 0;
  }
  if (data.costPrice !== undefined) {
    updateData.costPrice = Number(data.costPrice) || 0;
  }
  if (data.salePrice !== undefined) {
    updateData.salePrice = Number(data.salePrice) || 0;
  }
  await updateDoc(ref, updateData);
};

export const deleteProduct = async (id: string) => {
  const ref = doc(db, PRODUCTS_COLLECTION, id);
  await deleteDoc(ref);
};

export const getProduct = async (id: string): Promise<Product | null> => {
  const ref = doc(db, PRODUCTS_COLLECTION, id);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as Product;
};

export const listenProduct = (id: string, callback: (product: Product | null) => void) => {
  const ref = doc(db, PRODUCTS_COLLECTION, id);
  return onSnapshot(ref, (snap) => {
    if (!snap.exists()) {
      callback(null);
    } else {
      callback({ id: snap.id, ...snap.data() } as Product);
    }
  });
};

export const listenProducts = (callback: (products: Product[]) => void) => {
  const q = query(collection(db, PRODUCTS_COLLECTION), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snapshot) => {
    const products = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Product));
    callback(products);
  }, (err) => {
    console.error("listenProducts fallback:", err);
    onSnapshot(collection(db, PRODUCTS_COLLECTION), (s) => {
      const prods = s.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product))
        .sort((a,b) => (b.createdAt || 0) - (a.createdAt || 0));
      callback(prods);
    });
  });
};

export const getProducts = async (): Promise<Product[]> => {
  const snapshot = await getDocs(query(collection(db, PRODUCTS_COLLECTION), orderBy("createdAt", "desc")));
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
};
