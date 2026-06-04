import { collection, doc, setDoc, updateDoc, deleteDoc, query, orderBy, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";
import { NotebookNote } from "@/types";

const NOTEBOOK_COLLECTION = "notebook";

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
