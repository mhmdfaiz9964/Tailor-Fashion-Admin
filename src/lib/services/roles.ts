import { db } from "../firebase";
import { 
  collection, doc, setDoc, updateDoc, deleteDoc, 
  onSnapshot 
} from "firebase/firestore";

export interface RolePermission {
  list: boolean;
  create: boolean;
  edit: boolean;
  delete: boolean;
  [key: string]: boolean;
}

export interface CustomRole {
  id?: string;
  name: string;
  description?: string;
  isSystem?: boolean;
  permissions: Record<string, RolePermission>;
  createdAt: number;
  updatedAt: number;
}

export interface ManagedUser {
  id?: string;
  uid?: string;
  fullName: string;
  email: string;
  mobile?: string;
  role: string; // matches Role name
  status: "Active" | "Inactive";
  profileImage?: string;
  permissions?: Record<string, RolePermission>;
  createdAt: number;
  updatedAt: number;
}

export const SYSTEM_MODULES = [
  { id: "pos", name: "POS / Counter", actions: ["access", "discount"] },
  { id: "invoices", name: "Invoices & Billing", actions: ["list", "create", "edit", "delete"] },
  { id: "payments", name: "Payments & Receipts", actions: ["list", "create", "edit", "delete"] },
  { id: "customers", name: "Customers Management", actions: ["list", "create", "edit", "delete"] },
  { id: "suppliers", name: "Suppliers Management", actions: ["list", "create", "edit", "delete"] },
  { id: "products", name: "Products & Stock", actions: ["list", "create", "edit", "delete"] },
  { id: "purchases", name: "Purchases & Bills", actions: ["list", "create", "edit", "delete"] },
  { id: "cheques", name: "Cheques Management", actions: ["list", "create", "edit", "delete", "transfer"] },
  { id: "returns", name: "Sales Returns", actions: ["list", "create", "edit", "delete"] },
  { id: "expenses", name: "Business Expenses", actions: ["list", "create", "edit", "delete"] },
  { id: "banks", name: "Bank Accounts", actions: ["list", "create", "edit", "delete"] },
  { id: "documents", name: "Document Vault", actions: ["list", "create", "delete"] },
  { id: "reports", name: "Financial & Reports", actions: ["view", "export"] },
  { id: "users", name: "Users & Staff", actions: ["list", "create", "edit", "delete"] },
  { id: "roles", name: "Roles & Permissions", actions: ["list", "create", "edit", "delete"] },
  { id: "settings", name: "System Settings", actions: ["view", "edit"] },
];

export const DEFAULT_ROLES: CustomRole[] = [
  {
    name: "Super Admin",
    description: "Full, unrestricted access across all modules, configurations, and deletions.",
    isSystem: true,
    permissions: SYSTEM_MODULES.reduce((acc, m) => {
      acc[m.id] = m.actions.reduce((actAcc, a) => ({ ...actAcc, [a]: true }), {} as Record<string, boolean>) as unknown as RolePermission;
      return acc;
    }, {} as Record<string, RolePermission>),
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    name: "Admin",
    description: "Full administrative operations except critical database reset.",
    isSystem: true,
    permissions: SYSTEM_MODULES.reduce((acc, m) => {
      acc[m.id] = m.actions.reduce((actAcc, a) => ({ ...actAcc, [a]: a !== "critical" }), {} as Record<string, boolean>) as unknown as RolePermission;
      return acc;
    }, {} as Record<string, RolePermission>),
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    name: "Cashier / Counter",
    description: "Handles POS billing, customer invoice creation, payments received, and cheques.",
    isSystem: false,
    permissions: {
      pos: { access: true, discount: true, list: true, create: true, edit: false, delete: false },
      invoices: { list: true, create: true, edit: false, delete: false },
      payments: { list: true, create: true, edit: false, delete: false },
      customers: { list: true, create: true, edit: false, delete: false },
      products: { list: true, create: false, edit: false, delete: false },
      cheques: { list: true, create: true, edit: false, delete: false },
      returns: { list: true, create: true, edit: false, delete: false },
      documents: { list: true, create: false, edit: false, delete: false },
      reports: { view: false, export: false, list: false, create: false, edit: false, delete: false },
      users: { list: false, create: false, edit: false, delete: false },
      roles: { list: false, create: false, edit: false, delete: false },
      settings: { view: false, edit: false, list: false, create: false, delete: false },
    },
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    name: "Accountant",
    description: "Full financial management, expenses, bank ledgers, reports, and payments.",
    isSystem: false,
    permissions: {
      pos: { access: false, discount: false, list: false, create: false, edit: false, delete: false },
      invoices: { list: true, create: true, edit: true, delete: false },
      payments: { list: true, create: true, edit: true, delete: false },
      customers: { list: true, create: true, edit: true, delete: false },
      suppliers: { list: true, create: true, edit: true, delete: false },
      purchases: { list: true, create: true, edit: true, delete: false },
      expenses: { list: true, create: true, edit: true, delete: false },
      banks: { list: true, create: true, edit: true, delete: false },
      cheques: { list: true, create: true, edit: true, delete: false, transfer: true },
      reports: { view: true, export: true, list: true, create: false, edit: false, delete: false },
      documents: { list: true, create: true, edit: false, delete: false },
      users: { list: false, create: false, edit: false, delete: false },
      roles: { list: false, create: false, edit: false, delete: false },
      settings: { view: false, edit: false, list: false, create: false, delete: false },
    },
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
];

const ROLES_COLLECTION = "roles";
const USERS_COLLECTION = "users";

export const listenRoles = (callback: (roles: CustomRole[]) => void) => {
  return onSnapshot(collection(db, ROLES_COLLECTION), async (snapshot) => {
    if (snapshot.empty) {
      // Seed default system roles
      for (const role of DEFAULT_ROLES) {
        const docRef = doc(collection(db, ROLES_COLLECTION));
        await setDoc(docRef, { ...role, id: docRef.id });
      }
      return;
    }
    const roles = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CustomRole));
    callback(roles);
  });
};

export const createRole = async (data: Omit<CustomRole, "id" | "createdAt" | "updatedAt">): Promise<CustomRole> => {
  const newRef = doc(collection(db, ROLES_COLLECTION));
  const newRole: CustomRole = {
    ...data,
    id: newRef.id,
    isSystem: false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  await setDoc(newRef, newRole);
  return newRole;
};

export const updateRole = async (id: string, data: Partial<CustomRole>): Promise<void> => {
  const ref = doc(db, ROLES_COLLECTION, id);
  await updateDoc(ref, {
    ...data,
    updatedAt: Date.now(),
  });
};

export const deleteRole = async (id: string): Promise<void> => {
  const ref = doc(db, ROLES_COLLECTION, id);
  await deleteDoc(ref);
};

export const listenUsers = (callback: (users: ManagedUser[]) => void) => {
  return onSnapshot(collection(db, USERS_COLLECTION), (snapshot) => {
    const users = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ManagedUser));
    callback(users);
  });
};

export const createManagedUser = async (data: Omit<ManagedUser, "id" | "createdAt" | "updatedAt">): Promise<ManagedUser> => {
  const newRef = doc(collection(db, USERS_COLLECTION));
  const userRecord: ManagedUser = {
    ...data,
    id: newRef.id,
    uid: newRef.id,
    status: data.status || "Active",
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  await setDoc(newRef, userRecord);
  return userRecord;
};

export const updateManagedUser = async (id: string, data: Partial<ManagedUser>): Promise<void> => {
  const ref = doc(db, USERS_COLLECTION, id);
  await updateDoc(ref, {
    ...data,
    updatedAt: Date.now(),
  });
};

export const deleteManagedUser = async (id: string): Promise<void> => {
  const ref = doc(db, USERS_COLLECTION, id);
  await deleteDoc(ref);
};
