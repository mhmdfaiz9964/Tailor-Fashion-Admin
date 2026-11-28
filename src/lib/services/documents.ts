import { db, storage } from "../firebase";
import { 
  collection, doc, setDoc, deleteDoc, 
  onSnapshot, query, orderBy 
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";

export interface VaultDocument {
  id?: string;
  title: string;
  category: 
    | "Contract & Agreements" 
    | "Tax & Legal" 
    | "Financial & Banking" 
    | "Bills & Receipts" 
    | "Identity & Passports" 
    | "Product Specs & Certificates" 
    | "Other";
  fileName: string;
  fileUrl: string;
  storagePath?: string;
  fileSize?: number;
  fileType?: string;
  tags?: string[];
  notes?: string;
  relatedPartyType?: "customer" | "supplier" | "bank" | "general";
  relatedPartyName?: string;
  uploadedBy?: string;
  createdAt: number;
  updatedAt: number;
}

const DOCUMENTS_COLLECTION = "documents";

export const uploadVaultDocument = async (
  file: File,
  meta: Omit<VaultDocument, "id" | "fileUrl" | "fileName" | "fileSize" | "fileType" | "createdAt" | "updatedAt">
): Promise<VaultDocument> => {
  const newDocRef = doc(collection(db, DOCUMENTS_COLLECTION));
  const safeFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
  const storagePath = `vault/${Date.now()}_${safeFileName}`;
  
  let downloadUrl = "";

  try {
    const storageRef = ref(storage, storagePath);
    const snapshot = await uploadBytes(storageRef, file);
    downloadUrl = await getDownloadURL(snapshot.ref);
  } catch (err) {
    console.warn("Storage upload failed, attempting fallback storage:", err);
    // Fallback: convert file to Base64 data URL if smaller than 1MB
    if (file.size < 1024 * 1024) {
      downloadUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    } else {
      throw new Error("Failed to upload file to cloud storage. Please check storage bucket permissions.");
    }
  }

  const docData: VaultDocument = {
    ...meta,
    id: newDocRef.id,
    title: meta.title.trim() || file.name,
    category: meta.category || "Other",
    fileName: file.name,
    fileUrl: downloadUrl,
    storagePath,
    fileSize: file.size,
    fileType: file.type || file.name.split(".").pop() || "unknown",
    tags: meta.tags || [],
    notes: meta.notes || "",
    relatedPartyType: meta.relatedPartyType || "general",
    relatedPartyName: meta.relatedPartyName || "",
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  await setDoc(newDocRef, docData);
  return docData;
};

export const listenVaultDocuments = (callback: (docs: VaultDocument[]) => void) => {
  const q = query(collection(db, DOCUMENTS_COLLECTION), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snapshot) => {
    const list = snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() } as VaultDocument));
    callback(list);
  }, (err) => {
    console.error("listenVaultDocuments error:", err);
    onSnapshot(collection(db, DOCUMENTS_COLLECTION), (s) => {
      const list = s.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() } as VaultDocument))
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      callback(list);
    });
  });
};

export const deleteVaultDocument = async (docId: string, storagePath?: string): Promise<void> => {
  if (storagePath) {
    try {
      const storageRef = ref(storage, storagePath);
      await deleteObject(storageRef);
    } catch (e) {
      console.warn("Storage file delete warning:", e);
    }
  }
  const docRef = doc(db, DOCUMENTS_COLLECTION, docId);
  await deleteDoc(docRef);
};
