import { 
  collection, 
  doc, 
  setDoc, 
  getDoc,
  getDocs, 
  query, 
  orderBy, 
  writeBatch, 
  onSnapshot, 
  increment, 
  updateDoc 
} from "firebase/firestore";
import { db } from "../firebase";
import { Cheque, ChequePartyType, ChequeStatus, ChequeTransferHistory } from "@/types";

/**
 * Normalizes any legacy or inconsistent cheque document fields into the standard Cheque model.
 */
export function normalizeCheque(data: any, docId?: string): Cheque { // eslint-disable-line @typescript-eslint/no-explicit-any
  const id = data?.id || docId || "";
  const chequeNo = (data?.chequeNo || data?.chequeNumber || "").trim();
  
  // Standardize type to "in" or "out"
  const rawType = (data?.type || "").toString().toLowerCase().trim();
  const type: "in" | "out" = (rawType === "out" || rawType === "issued") ? "out" : "in";

  // Determine party type
  let partyType: ChequePartyType = "customer";
  if (data?.partyType === "supplier" || data?.partyType === "customer" || data?.partyType === "third_party") {
    partyType = data.partyType;
  } else if (data?.supplierId || data?.holderName) {
    partyType = "supplier";
  } else if (data?.customerId || data?.customerName) {
    partyType = "customer";
  }

  const partyId = data?.partyId || data?.customerId || data?.supplierId || "";
  const partyName = (data?.partyName || data?.customerName || data?.supplierName || data?.paidBy || data?.holderName || "Unknown Party").trim();

  // Status mapping
  let status: ChequeStatus = data?.status || "pending";
  if (data?.isTransferred && status !== "transferred") {
    status = "transferred";
  }

  // Dates
  const chequeDate = data?.chequeDate || data?.issueDate || data?.depositDate || (data?.createdAt ? new Date(Number(data.createdAt)).toISOString().split("T")[0] : new Date().toISOString().split("T")[0]);
  const receivedDate = data?.receivedDate || (type === "in" ? chequeDate : undefined);
  const issuedDate = data?.issuedDate || (type === "out" ? chequeDate : undefined);
  const depositDate = data?.depositDate || chequeDate;

  // History parsing
  const transferHistory: ChequeTransferHistory[] = Array.isArray(data?.transferHistory) 
    ? data.transferHistory 
    : [];

  return {
    ...data,
    id,
    chequeNo: chequeNo || "CHQ-UNKNOWN",
    chequeNumber: chequeNo || "CHQ-UNKNOWN",
    type,
    partyType,
    partyId,
    partyName,
    thirdPartyPhone: data?.thirdPartyPhone || "",
    thirdPartyAddress: data?.thirdPartyAddress || "",
    thirdPartyReference: data?.thirdPartyReference || "",
    thirdPartyNotes: data?.thirdPartyNotes || "",
    bankName: data?.bankName || "",
    branch: data?.branch || "",
    accountNumber: data?.accountNumber || data?.accountRef || "",
    bankAccountId: data?.bankAccountId || data?.depositedBankId || "",
    amount: Number(data?.amount) || 0,
    currency: data?.currency || "LKR",
    chequeDate,
    issueDate: data?.issueDate || chequeDate,
    depositDate,
    receivedDate,
    issuedDate,
    description: data?.description || "",
    reference: data?.reference || "",
    notes: data?.notes || "",
    attachmentUrl: data?.attachmentUrl || "",
    status,
    isTransferred: Boolean(data?.isTransferred || status === "transferred"),
    transferredToPartyType: data?.transferredToPartyType,
    transferredToPartyId: data?.transferredToPartyId || "",
    transferredToPartyName: data?.transferredToPartyName || "",
    transferredDate: data?.transferredDate || "",
    transferredReference: data?.transferredReference || "",
    transferredNotes: data?.transferredNotes || "",
    transferHistory,
    depositedBankId: data?.depositedBankId,
    transactionId: data?.transactionId,
    isDeleted: Boolean(data?.isDeleted),
    createdAt: data?.createdAt?.seconds ? data.createdAt.seconds * 1000 : (Number(data?.createdAt) || Date.now()),
    updatedAt: data?.updatedAt?.seconds ? data.updatedAt.seconds * 1000 : (Number(data?.updatedAt) || Date.now()),
  };
}

/**
 * Real-time listener for all cheques (excluding soft-deleted)
 */
export const listenCheques = (callback: (cheques: Cheque[]) => void) => {
  const q = query(collection(db, "cheques"), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snapshot) => {
    const data = snapshot.docs
      .map(docSnap => normalizeCheque(docSnap.data(), docSnap.id))
      .filter(c => !c.isDeleted);
    callback(data);
  }, (err) => {
    console.error("listenCheques error:", err);
  });
};

/**
 * Real-time listener for customer-related cheques:
 * 1) Cheques received from this customer
 * 2) Cheques issued to this customer
 * 3) Cheques transferred related to this customer (originally received from them, or transferred to them)
 */
export const listenCustomerCheques = (
  customerId: string, 
  callback: (cheques: Cheque[]) => void, 
  customerName?: string
) => {
  return onSnapshot(collection(db, "cheques"), (snapshot) => {
    const cName = (customerName || "").trim().toLowerCase();
    const list = snapshot.docs
      .map(docSnap => normalizeCheque(docSnap.data(), docSnap.id))
      .filter(c => {
        if (c.isDeleted) return false;
        
        // Direct link as party
        if (c.partyId === customerId || (c.partyType === "customer" && c.partyId === customerId)) return true;
        // Transferred to this customer
        if (c.transferredToPartyType === "customer" && c.transferredToPartyId === customerId) return true;
        // In transfer history
        if (c.transferHistory?.some(h => (h.toPartyId === customerId && h.toPartyType === "customer") || (h.fromPartyId === customerId && h.fromPartyType === "customer"))) return true;
        // Legacy name match
        if (cName && (c.partyName.toLowerCase().includes(cName) || c.transferredToPartyName?.toLowerCase().includes(cName))) return true;
        
        return false;
      })
      .sort((a, b) => b.createdAt - a.createdAt);

    callback(list);
  }, (err) => {
    console.error("listenCustomerCheques error:", err);
  });
};

/**
 * Real-time listener for supplier-related cheques:
 * 1) Cheques issued directly to this supplier
 * 2) Cheques received from this supplier
 * 3) Cheques transferred to this supplier
 */
export const listenSupplierCheques = (
  supplierId: string, 
  callback: (cheques: Cheque[]) => void, 
  supplierName?: string
) => {
  return onSnapshot(collection(db, "cheques"), (snapshot) => {
    const sName = (supplierName || "").trim().toLowerCase();
    const list = snapshot.docs
      .map(docSnap => normalizeCheque(docSnap.data(), docSnap.id))
      .filter(c => {
        if (c.isDeleted) return false;
        
        // Direct link as party
        if (c.partyId === supplierId || (c.partyType === "supplier" && c.partyId === supplierId)) return true;
        // Transferred to this supplier
        if (c.transferredToPartyType === "supplier" && c.transferredToPartyId === supplierId) return true;
        // In transfer history
        if (c.transferHistory?.some(h => (h.toPartyId === supplierId && h.toPartyType === "supplier") || (h.fromPartyId === supplierId && h.fromPartyType === "supplier"))) return true;
        // Legacy name match
        if (sName && (c.partyName.toLowerCase().includes(sName) || c.transferredToPartyName?.toLowerCase().includes(sName))) return true;
        
        return false;
      })
      .sort((a, b) => b.createdAt - a.createdAt);

    callback(list);
  }, (err) => {
    console.error("listenSupplierCheques error:", err);
  });
};

/**
 * Fetch all cheques once
 */
export const getCheques = async (): Promise<Cheque[]> => {
  const q = query(collection(db, "cheques"), orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);
  return snapshot.docs
    .map(docSnap => normalizeCheque(docSnap.data(), docSnap.id))
    .filter(c => !c.isDeleted);
};

/**
 * Fetch a single cheque by ID
 */
export const getChequeById = async (id: string): Promise<Cheque | null> => {
  const docRef = doc(db, "cheques", id);
  const docSnap = await getDoc(docRef);
  if (!docSnap.exists()) return null;
  const cheque = normalizeCheque(docSnap.data(), docSnap.id);
  return cheque.isDeleted ? null : cheque;
};

export const listenCheque = (id: string, callback: (cheque: Cheque | null) => void) => {
  const docRef = doc(db, "cheques", id);
  return onSnapshot(docRef, (docSnap) => {
    if (!docSnap.exists()) {
      callback(null);
      return;
    }
    const cheque = normalizeCheque(docSnap.data(), docSnap.id);
    callback(cheque.isDeleted ? null : cheque);
  });
};

/**
 * Recursively remove undefined values from an object to ensure Firestore compatibility.
 * Firestore throws a runtime error if any property has value undefined.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function stripUndefined<T extends Record<string, any>>(obj: T): T {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result: any = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val !== undefined) {
      if (val !== null && typeof val === "object" && !Array.isArray(val) && !(val instanceof Date)) {
        result[key] = stripUndefined(val);
      } else {
        result[key] = val;
      }
    }
  }
  return result as T;
}

/**
 * Create a new cheque document (In or Out, supporting Customer, Supplier, or Third Party)
 */
export const createCheque = async (data: Partial<Cheque>): Promise<Cheque> => {
  if (!data.chequeNo?.trim()) {
    throw new Error("Cheque Number is required.");
  }
  if (!data.amount || data.amount <= 0) {
    throw new Error("Amount must be greater than zero.");
  }
  if (!data.partyName?.trim()) {
    throw new Error("Party name is required.");
  }

  const rawType = (data.type || "in").toLowerCase();
  const type: "in" | "out" = (rawType === "out" || rawType === "issued") ? "out" : "in";

  if (type === "out" && !data.bankName?.trim() && !data.bankAccountId?.trim()) {
    throw new Error("Our Company Bank Account is required for issued (out) cheques.");
  }

  const ref = doc(collection(db, "cheques"));
  const now = Date.now();
  const chequeDate = data.chequeDate || data.issueDate || new Date().toISOString().split("T")[0];

  const newCheque: Cheque = {
    id: ref.id,
    chequeNo: data.chequeNo.trim(),
    chequeNumber: data.chequeNo.trim(),
    type,
    partyType: data.partyType || "customer",
    partyId: data.partyId || "",
    partyName: data.partyName.trim(),
    thirdPartyPhone: data.thirdPartyPhone?.trim() || "",
    thirdPartyAddress: data.thirdPartyAddress?.trim() || "",
    thirdPartyReference: data.thirdPartyReference?.trim() || "",
    thirdPartyNotes: data.thirdPartyNotes?.trim() || "",
    bankName: data.bankName?.trim() || "",
    branch: data.branch?.trim() || "",
    accountNumber: data.accountNumber?.trim() || "",
    bankAccountId: data.bankAccountId?.trim() || "",
    depositedBankId: type === "out" ? (data.bankAccountId || "") : (data.depositedBankId || ""),
    amount: Number(data.amount),
    currency: data.currency || "LKR",
    chequeDate,
    issueDate: data.issueDate || chequeDate,
    depositDate: data.depositDate || chequeDate,
    receivedDate: type === "in" ? (data.receivedDate || chequeDate) : (data.receivedDate || ""),
    issuedDate: type === "out" ? (data.issuedDate || chequeDate) : (data.issuedDate || ""),
    description: data.description?.trim() || "",
    reference: data.reference?.trim() || "",
    notes: data.notes?.trim() || "",
    attachmentUrl: data.attachmentUrl || "",
    status: data.status || (type === "in" ? "pending" : "issued"),
    isTransferred: false,
    transferHistory: [],
    isDeleted: false,
    createdAt: now,
    updatedAt: now,
    createdBy: data.createdBy || "",
  };

  const cleanData = stripUndefined(newCheque);
  await setDoc(ref, cleanData);
  return newCheque;
};

/**
 * Edit an existing cheque.
 * If the cheque is transferred, protects transfer history and destination party from being corrupted.
 */
export const updateCheque = async (chequeId: string, updates: Partial<Cheque>): Promise<void> => {
  const chequeRef = doc(db, "cheques", chequeId);
  const snap = await getDoc(chequeRef);
  if (!snap.exists()) {
    throw new Error("Cheque not found.");
  }

  const existing = normalizeCheque(snap.data(), snap.id);

  // Validate editable fields
  const safeUpdates: Partial<Cheque> = {
    ...updates,
    updatedAt: Date.now(),
  };

  // If cheque was already transferred, preserve transfer details & history
  if (existing.status === "transferred" || existing.isTransferred) {
    safeUpdates.status = "transferred";
    safeUpdates.isTransferred = true;
    safeUpdates.transferredToPartyType = existing.transferredToPartyType;
    safeUpdates.transferredToPartyId = existing.transferredToPartyId;
    safeUpdates.transferredToPartyName = existing.transferredToPartyName;
    safeUpdates.transferredDate = existing.transferredDate;
    safeUpdates.transferredReference = existing.transferredReference;
    safeUpdates.transferredNotes = existing.transferredNotes;
    safeUpdates.transferHistory = existing.transferHistory;
  }

  // Ensure chequeNo / chequeNumber stay synchronized
  if (safeUpdates.chequeNo) {
    safeUpdates.chequeNumber = safeUpdates.chequeNo;
  } else if (safeUpdates.chequeNumber) {
    safeUpdates.chequeNo = safeUpdates.chequeNumber;
  }

  const cleanedUpdates = stripUndefined(safeUpdates);
  await updateDoc(chequeRef, cleanedUpdates as any); // eslint-disable-line @typescript-eslint/no-explicit-any
};

/**
 * Transfer an incoming cheque to another party (Supplier, Customer, or Third Party).
 * Preserves the original cheque record while adding a transfer record and history event.
 */
export const transferCheque = async (
  chequeId: string,
  transferData: {
    toPartyType: ChequePartyType;
    toPartyId?: string;
    toPartyName: string;
    transferDate: string;
    reference?: string;
    notes?: string;
    transferredBy?: string;
  }
): Promise<void> => {
  const chequeRef = doc(db, "cheques", chequeId);
  const snap = await getDoc(chequeRef);
  if (!snap.exists()) {
    throw new Error("Cheque not found.");
  }

  const cheque = normalizeCheque(snap.data(), snap.id);

  // Eligibility checks
  if (cheque.type !== "in") {
    throw new Error("Only inbound (received) cheques can be transferred.");
  }
  if (cheque.status === "transferred" || cheque.isTransferred) {
    throw new Error("This cheque has already been transferred.");
  }
  if (cheque.status === "cleared") {
    throw new Error("Cannot transfer an already cleared cheque.");
  }
  if (cheque.status === "bounced") {
    throw new Error("Cannot transfer a bounced cheque.");
  }
  if (cheque.status === "cancelled") {
    throw new Error("Cannot transfer a cancelled cheque.");
  }
  if (!transferData.toPartyName?.trim()) {
    throw new Error("Transferred party name is required.");
  }

  const now = Date.now();
  const transferEvent: ChequeTransferHistory = {
    id: `tx_${now}_${Math.random().toString(36).substring(2, 7)}`,
    transferredAt: now,
    transferredDate: transferData.transferDate || new Date().toISOString().split("T")[0],
    fromPartyType: cheque.partyType,
    fromPartyId: cheque.partyId,
    fromPartyName: cheque.partyName,
    toPartyType: transferData.toPartyType,
    toPartyId: transferData.toPartyId || "",
    toPartyName: transferData.toPartyName.trim(),
    amount: cheque.amount,
    reference: transferData.reference?.trim() || "",
    notes: transferData.notes?.trim() || "",
    transferredBy: transferData.transferredBy || "",
  };

  const updatedHistory = [...(cheque.transferHistory || []), transferEvent];

  const updateData = stripUndefined({
    status: "transferred",
    isTransferred: true,
    transferredToPartyType: transferData.toPartyType,
    transferredToPartyId: transferData.toPartyId || "",
    transferredToPartyName: transferData.toPartyName.trim(),
    transferredDate: transferData.transferDate || new Date().toISOString().split("T")[0],
    transferredReference: transferData.reference?.trim() || "",
    transferredNotes: transferData.notes?.trim() || "",
    transferHistory: updatedHistory,
    updatedAt: now,
  });

  await updateDoc(chequeRef, updateData);
};

/**
 * Safely delete a cheque (soft delete with audit timestamp)
 */
export const deleteCheque = async (chequeId: string, deletedBy?: string): Promise<void> => {
  const chequeRef = doc(db, "cheques", chequeId);
  const snap = await getDoc(chequeRef);
  if (!snap.exists()) {
    throw new Error("Cheque not found.");
  }

  await updateDoc(chequeRef, {
    isDeleted: true,
    deletedAt: Date.now(),
    deletedBy: deletedBy || "Admin",
    updatedAt: Date.now(),
  });
};

/**
 * Advanced function to update cheque status.
 * If marking as "cleared", generates a transaction and updates bank balances.
 */
export const updateChequeStatus = async (
  chequeId: string, 
  newStatus: ChequeStatus,
  depositedBankId?: string,
  transactionNote?: string,
  depositDate?: string
): Promise<void> => {
  const batch = writeBatch(db);
  const chequeRef = doc(db, "cheques", chequeId);
  
  const snap = await getDoc(chequeRef);
  if (!snap.exists()) throw new Error("Cheque not found");
  const cheque = normalizeCheque(snap.data(), snap.id);

  // Prevent multiple clearings
  if (cheque.status === "cleared" && newStatus !== "cleared") {
    throw new Error("Cannot change status of an already cleared cheque. Reverse the transaction manually.");
  }

  // Prevent clearing directly from bounced or cancelled without reset
  if ((cheque.status === "bounced" || cheque.status === "cancelled") && newStatus === "cleared") {
    throw new Error(`Cannot clear a ${cheque.status} cheque directly. Please re-open it to pending first.`);
  }

  const updates: any = { // eslint-disable-line @typescript-eslint/no-explicit-any
    status: newStatus,
    updatedAt: Date.now() 
  };

  if (transactionNote?.trim()) {
    updates.notes = transactionNote.trim();
  }

  if (depositDate?.trim()) {
    updates.depositDate = depositDate.trim();
  }

  const bankId = depositedBankId || cheque.depositedBankId;

  if (bankId) {
    updates.depositedBankId = bankId;
    const bankRef = doc(db, "banks", bankId);
    const bankSnap = await getDoc(bankRef);
    if (bankSnap.exists()) {
      const bData = bankSnap.data();
      updates.bankName = bData.bankName || bData.name || "";
      updates.branch = bData.branch || "";
      updates.accountNumber = bData.accountNumber || "";
    }
  }

  // If clearing it, generate transaction
  if (newStatus === "cleared" && cheque.status !== "cleared") {
    if (!bankId) {
      throw new Error("A company Bank Account is required to deposit/clear a cheque.");
    }

    const txRef = doc(collection(db, "transactions"));
    const bankRef = doc(db, "banks", bankId);

    if (cheque.type === "in") {
      // Inbound cheque cleared: Bank Balance UP (Credit)
      batch.set(txRef, {
        id: txRef.id,
        type: "credit",
        sourceType: "cheque",
        sourceId: cheque.id,
        customerId: cheque.partyType === "customer" ? cheque.partyId : undefined,
        bankId: bankId,
        amount: cheque.amount,
        paymentMethod: "cheque",
        reference: cheque.chequeNo,
        note: transactionNote || `Cheque Cleared (No. ${cheque.chequeNo} from ${cheque.partyName})`,
        date: depositDate || new Date().toISOString().split("T")[0],
        createdAt: Date.now()
      });

      batch.update(bankRef, {
        currentBalance: increment(cheque.amount),
        totalCredit: increment(cheque.amount),
        updatedAt: Date.now()
      });
      
      updates.transactionId = txRef.id;

    } else if (cheque.type === "out") {
      // Outbound cheque cleared: Bank Balance DOWN (Debit)
      batch.set(txRef, {
        id: txRef.id,
        type: "debit",
        sourceType: "cheque",
        sourceId: cheque.id,
        supplierId: cheque.partyType === "supplier" ? cheque.partyId : undefined,
        bankId: bankId,
        amount: cheque.amount,
        paymentMethod: "cheque",
        reference: cheque.chequeNo,
        note: transactionNote || `Issued Cheque Cleared (No. ${cheque.chequeNo} to ${cheque.partyName})`,
        date: new Date().toISOString().split("T")[0],
        createdAt: Date.now()
      });

      batch.update(bankRef, {
        currentBalance: increment(-cheque.amount),
        totalDebit: increment(cheque.amount),
        updatedAt: Date.now()
      });

      updates.transactionId = txRef.id;
    }
  }

  batch.update(chequeRef, updates);
  await batch.commit();
};
