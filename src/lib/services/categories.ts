import { db } from "../firebase";
import { 
  collection, doc, setDoc, getDocs, onSnapshot, 
  query, orderBy, updateDoc, deleteDoc, where 
} from "firebase/firestore";
import { Category } from "@/types";

const CATEGORIES_COLLECTION = "categories";

export const listenCategories = (callback: (categories: Category[]) => void) => {
  const q = query(collection(db, CATEGORIES_COLLECTION), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snapshot) => {
    const categories = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Category));
    callback(categories);
  }, (err) => {
    console.error("listenCategories fallback:", err);
    onSnapshot(collection(db, CATEGORIES_COLLECTION), (s) => {
      const categories = s.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as Category)).sort((a,b) => (b.createdAt || 0) - (a.createdAt || 0));
      callback(categories);
    });
  });
};

export const getCategories = async (): Promise<Category[]> => {
  const snapshot = await getDocs(query(collection(db, CATEGORIES_COLLECTION), orderBy("createdAt", "desc")));
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category));
};

export const createCategory = async (data: { name: string; description?: string }): Promise<Category> => {
  const newRef = doc(collection(db, CATEGORIES_COLLECTION));
  const category: Category = {
    id: newRef.id,
    name: data.name.trim(),
    description: data.description?.trim() || "",
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  await setDoc(newRef, category);
  return category;
};

export const updateCategory = async (id: string, data: { name: string; description?: string }): Promise<void> => {
  const ref = doc(db, CATEGORIES_COLLECTION, id);
  await updateDoc(ref, {
    name: data.name.trim(),
    description: data.description?.trim() || "",
    updatedAt: Date.now()
  });
};

export const checkCategoryUsage = async (categoryName: string): Promise<number> => {
  const q = query(collection(db, "products"), where("category", "==", categoryName));
  const snap = await getDocs(q);
  return snap.size;
};

export const deleteCategory = async (id: string, categoryName: string): Promise<{ success: boolean; message?: string }> => {
  const usageCount = await checkCategoryUsage(categoryName);
  if (usageCount > 0) {
    return {
      success: false,
      message: `Cannot delete "${categoryName}" because ${usageCount} product(s) are currently assigned to it. Please reassign or delete those products first.`
    };
  }

  await deleteDoc(doc(db, CATEGORIES_COLLECTION, id));
  return { success: true };
};
