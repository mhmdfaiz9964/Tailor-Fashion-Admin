import { db } from "../firebase";
import { 
  collection, doc, setDoc, getDocs, onSnapshot, 
  query, orderBy, updateDoc 
} from "firebase/firestore";
import { Product } from "@/types";

const PRODUCTS_COLLECTION = "products";

export const createProduct = async (data: Omit<Product, "id" | "createdAt" | "updatedAt">) => {
  const newRef = doc(collection(db, PRODUCTS_COLLECTION));
  
  const product: Product = {
    ...data,
    id: newRef.id,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  await setDoc(newRef, product);
  return product;
};

export const updateProduct = async (id: string, data: Partial<Product>) => {
  const ref = doc(db, PRODUCTS_COLLECTION, id);
  await updateDoc(ref, {
    ...data,
    updatedAt: Date.now()
  });
};

export const listenProducts = (callback: (products: Product[]) => void) => {
  const q = query(collection(db, PRODUCTS_COLLECTION), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snapshot) => {
    const products = snapshot.docs.map(doc => doc.data() as Product);
    callback(products);
  });
};

export const getProducts = async () => {
  const snapshot = await getDocs(query(collection(db, PRODUCTS_COLLECTION), orderBy("createdAt", "desc")));
  return snapshot.docs.map(doc => doc.data() as Product);
};
