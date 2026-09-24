import { collection, doc, setDoc, updateDoc, deleteDoc, query, orderBy, onSnapshot, getDoc } from "firebase/firestore";
import { db } from "../firebase";
import { NotebookNote, UserNotebook, NotebookPageItem } from "@/types";

const NOTEBOOK_COLLECTION = "notebook";
const USER_NOTEBOOKS_COLLECTION = "user_notebooks";

/**
 * Fetch or initialize a user's physical notebook
 */
export const getUserNotebook = async (userId: string): Promise<UserNotebook> => {
  const ref = doc(db, USER_NOTEBOOKS_COLLECTION, userId);
  const snap = await getDoc(ref);

  if (snap.exists()) {
    return snap.data() as UserNotebook;
  }

  // Create default first page if notebook doesn't exist
  const initialData: UserNotebook = {
    userId,
    pages: [
      {
        pageNumber: 1,
        content: "",
        createdAt: Date.now(),
        updatedAt: Date.now()
      }
    ],
    activePageIndex: 0,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };

  await setDoc(ref, initialData);
  return initialData;
};

/**
 * Save user notebook with automatic debounced timestamp
 */
export const saveUserNotebook = async (
  userId: string, 
  updates: Partial<UserNotebook>
): Promise<void> => {
  const ref = doc(db, USER_NOTEBOOKS_COLLECTION, userId);
  await setDoc(ref, {
    ...updates,
    userId,
    updatedAt: Date.now()
  }, { merge: true });
};

/**
 * Real-time listener for the user's notebook
 */
export const listenUserNotebook = (
  userId: string, 
  callback: (notebook: UserNotebook | null) => void
) => {
  const ref = doc(db, USER_NOTEBOOKS_COLLECTION, userId);
  return onSnapshot(ref, (snap) => {
    if (snap.exists()) {
      callback(snap.data() as UserNotebook);
    } else {
      callback(null);
    }
  }, (err) => {
    console.error("Error listening to user notebook:", err);
  });
};

/* --- Backwards Compatibility functions for existing table/notes if needed --- */
export const createNote = async (data: Omit<NotebookNote, "id" | "createdAt" | "updatedAt">): Promise<string> => {
  const ref = doc(collection(db, NOTEBOOK_COLLECTION));
  const note: NotebookNote = {
    ...data,
    id: ref.id,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  await setDoc(ref, note);
  return ref.id;
};

export const updateNote = async (id: string, updates: Partial<NotebookNote>): Promise<void> => {
  const ref = doc(db, NOTEBOOK_COLLECTION, id);
  await updateDoc(ref, {
    ...updates,
    updatedAt: Date.now()
  });
};

export const deleteNote = async (id: string): Promise<void> => {
  const ref = doc(db, NOTEBOOK_COLLECTION, id);
  await deleteDoc(ref);
};

export const listenNotes = (callback: (notes: NotebookNote[]) => void) => {
  const q = query(collection(db, NOTEBOOK_COLLECTION), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snapshot) => {
    const data = snapshot.docs.map(doc => doc.data() as NotebookNote);
    callback(data);
  });
};

