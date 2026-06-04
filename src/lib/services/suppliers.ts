import { db } from "../firebase";
import { 
  collection, doc, setDoc, getDocs, onSnapshot, 
  query, orderBy, updateDoc 
} from "firebase/firestore";
import { Supplier } from "@/types";

const SUPPLIERS_COLLECTION = "suppliers";

export const createSupplier = async (data: Omit<Supplier, "id" | "createdAt" | "updatedAt" | "totalBilled" | "totalPaid" | "pendingBalance">) => {
  const newRef = doc(collection(db, SUPPLIERS_COLLECTION));
  
  const supplier: Supplier = {
    ...data,
    id: newRef.id,
    totalBilled: 0,
    totalPaid: 0,
    pendingBalance: 0,
    status: data.status || "active",
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  await setDoc(newRef, supplier);
  return supplier;
};

export const updateSupplier = async (id: string, data: Partial<Supplier>) => {
  const ref = doc(db, SUPPLIERS_COLLECTION, id);
  await updateDoc(ref, {
    ...data,
    updatedAt: Date.now()
  });
};

export const listenSuppliers = (callback: (suppliers: Supplier[]) => void) => {
  const q = query(collection(db, SUPPLIERS_COLLECTION), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snapshot) => {
    const suppliers = snapshot.docs.map(doc => doc.data() as Supplier);
    callback(suppliers);
  });
};

export const getSuppliers = async () => {
  const snapshot = await getDocs(query(collection(db, SUPPLIERS_COLLECTION), orderBy("createdAt", "desc")));
  return snapshot.docs.map(doc => doc.data() as Supplier);
};
