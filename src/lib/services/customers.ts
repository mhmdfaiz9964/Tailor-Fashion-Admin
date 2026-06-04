import { db } from "../firebase";
import { 
  collection, doc, setDoc, getDocs, onSnapshot, 
  query, orderBy, updateDoc 
} from "firebase/firestore";
import { Customer } from "@/types";

const CUSTOMERS_COLLECTION = "customers";

export const createCustomer = async (data: Omit<Customer, "id" | "createdAt" | "updatedAt" | "totalOwed" | "totalPaid" | "pendingBalance">) => {
  const newRef = doc(collection(db, CUSTOMERS_COLLECTION));
  
  const customer: Customer = {
    ...data,
    id: newRef.id,
    totalOwed: 0,
    totalPaid: 0,
    pendingBalance: 0,
    status: data.status || "active",
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  await setDoc(newRef, customer);
  return customer;
};

export const updateCustomer = async (id: string, data: Partial<Customer>) => {
  const ref = doc(db, CUSTOMERS_COLLECTION, id);
  await updateDoc(ref, {
    ...data,
    updatedAt: Date.now()
  });
};

export const listenCustomers = (callback: (customers: Customer[]) => void) => {
  const q = query(collection(db, CUSTOMERS_COLLECTION), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snapshot) => {
    const customers = snapshot.docs.map(doc => doc.data() as Customer);
    callback(customers);
  });
};

export const getCustomers = async () => {
  const snapshot = await getDocs(query(collection(db, CUSTOMERS_COLLECTION), orderBy("createdAt", "desc")));
  return snapshot.docs.map(doc => doc.data() as Customer);
};
