import { db } from "../firebase";
import { 
  collection, doc, setDoc, getDoc, getDocs, onSnapshot, 
  query, orderBy, updateDoc 
} from "firebase/firestore";
import { Supplier } from "@/types";

const SUPPLIERS_COLLECTION = "suppliers";

export const createSupplier = async (data: Omit<Supplier, "id" | "createdAt" | "updatedAt" | "totalBilled" | "totalPaid" | "pendingBalance">) => {
  const newRef = doc(collection(db, SUPPLIERS_COLLECTION));
  
  const supplier: Supplier = {
    ...data,
    id: newRef.id,
    country: data.country || "Sri Lanka",
    totalBilled: 0,
    totalPaid: 0,
    pendingBalance: 0,
    status: data.status || "active",
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  // Strip any undefined values to avoid Firestore runtime errors
  const cleanData = Object.fromEntries(
    Object.entries(supplier).filter(([, v]) => v !== undefined)
  );

  await setDoc(newRef, cleanData);
  return supplier;
};

export const updateSupplier = async (id: string, data: Partial<Supplier>) => {
  const ref = doc(db, SUPPLIERS_COLLECTION, id);
  const cleanData = Object.fromEntries(
    Object.entries(data).filter(([, v]) => v !== undefined)
  );
  await updateDoc(ref, {
    ...cleanData,
    updatedAt: Date.now()
  });
};

export const getSupplier = async (id: string): Promise<Supplier | null> => {
  const ref = doc(db, SUPPLIERS_COLLECTION, id);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return snap.data() as Supplier;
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
