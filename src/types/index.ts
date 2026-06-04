export type PaymentMethod = "cash" | "bank" | "cheque";
export type TransactionType = "credit" | "debit";
export type SourceType = "sale" | "payment" | "invoice" | "purchase" | "expense" | "cheque" | "investor" | "bank_transfer" | "opening_balance" | "return" | "manual_cash";

export interface Transaction {
  id?: string;
  type: TransactionType;
  sourceType: SourceType;
  sourceId?: string; // ID of the related document (e.g., expenseId, invoiceId)
  
  // Foreign Keys (Optional based on transaction nature)
  customerId?: string;
  supplierId?: string;
  bankId?: string;
  investorId?: string;
  
  amount: number;
  paymentMethod?: PaymentMethod;
  reference?: string; // e.g., Cheque No, Transaction ID
  note?: string;
  
  date: string; // ISO String
  createdAt: number; // Timestamp
  createdBy?: string;
}

export interface BankAccount {
  id?: string;
  name: string;
  accountCode: string; // e.g., HDFC-001
  bankName: string;
  accountNumber: string;
  ifscCode?: string;
  openingBalance: number;
  currentBalance: number;
  
  totalCredit: number;
  totalDebit: number;
  
  status: "active" | "inactive";
  createdAt: number;
  updatedAt: number;
}

export interface Expense {
  id?: string;
  expenseNo: string;
  title: string;
  categoryId: string; // Ref to a generic category list or string if simple
  categoryName: string;
  expenseType: "daily" | "weekly" | "monthly" | "once" | "extra";
  paidTo?: string;
  amount: number;
  
  paymentMethod: PaymentMethod;
  bankId?: string; // Required if paymentMethod === 'bank'
  chequeNumber?: string; // Required if paymentMethod === 'cheque'
  
  expenseDate: string; // ISO string
  note?: string;
  attachmentUrl?: string; // Firebase Storage URL
  
  transactionId?: string; // The ID of the transaction that debited the bank
  
  createdAt: number;
  updatedAt: number;
  createdBy?: string;
}

export interface Customer {
  id?: string;
  name: string;
  companyName?: string;
  phone: string;
  email?: string;
  address?: string;
  
  // Ledger Balances
  totalOwed: number; // Total billed
  totalPaid: number; // Total collected
  pendingBalance: number; // Currently due
  creditLimit?: number;
  
  status: "active" | "inactive";
  createdAt: number;
  updatedAt: number;
}

export interface InvoiceItem {
  id: string; // React list key
  productId?: string;
  productName: string;
  productImage?: string;
  description?: string;
  code: string;
  qty: number;
  unit?: string;
  rate: number;
  amount: number;
}

export interface Invoice {
  id?: string;
  invoiceNo: string;
  prefix: string; // e.g., INV-
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerAddress: string;
  
  invoiceDate: string; // ISO String (or Timestamp)
  dueDate: string; // ISO String
  paymentTerms: "Due on Receipt" | "Net 7 Days" | "Net 14 Days" | "Net 30 Days";
  
  items: InvoiceItem[];
  
  subTotal: number;
  discountType: "percentage" | "amount";
  discountValue: number;
  discountAmount: number;
  
  advance: number;
  total: number;
  paidAmount: number;
  dueAmount: number;
  
  paymentMethod: "cash" | "bank" | "cheque" | "credit";
  bankId?: string;
  bankName?: string;
  chequeId?: string;
  chequeNumber?: string;
  
  notes?: string;
  status: "paid" | "partial" | "pending" | "overdue";
  
  isDeleted?: boolean;
  deletedAt?: number;
  deletedBy?: string;
  
  createdAt: number;
  updatedAt: number;
  createdBy?: string;
}

export interface Payment {
  id?: string;
  partyType: "customer" | "supplier";
  partyId: string;
  partyName: string;
  
  invoiceId?: string; // If tied to a specific invoice
  purchaseId?: string;
  
  amount: number;
  paymentMethod: PaymentMethod;
  bankId?: string;
  chequeNumber?: string;
  
  reference?: string;
  note?: string;
  paymentDate: string;
  
  transactionId?: string;
  
  createdAt: number;
  updatedAt: number;
  createdBy?: string;
}

export interface Supplier {
  id?: string;
  name: string;
  companyName: string;
  phone: string;
  email?: string;
  address?: string;
  
  totalBilled: number;
  totalPaid: number;
  pendingBalance: number;
  
  status: "active" | "inactive";
  createdAt: number;
  updatedAt: number;
}

export interface Product {
  id?: string;
  name: string;
  designNumber?: string;
  productCode: string; // SKU
  
  costPriceCode?: string;
  salePriceCode?: string;
  cpNumber?: string;
  
  category: string;
  supplierId?: string;
  supplierName?: string;
  unit: string;
  
  costPrice: number;
  salePrice: number;
  currentStock: number;
  alertStock: number;
  
  description?: string;
  images: string[]; // Firebase Storage URLs
  
  status: "active" | "inactive";
  createdAt: number;
  updatedAt: number;
}

export interface PurchaseItem {
  id: string;
  productId: string;
  description: string;
  qty: number;
  rate: number; // Cost Price
  amount: number;
}

export interface Purchase {
  id?: string;
  purchaseNo: string; // Bill Number from Vendor
  supplierId: string;
  supplierName: string;
  
  items: PurchaseItem[];
  subtotal: number;
  discountAmount: number;
  grandTotal: number;
  
  paidAmount: number;
  dueAmount: number;
  
  paymentMethod: "credit" | PaymentMethod;
  bankId?: string;
  chequeNumber?: string;
  
  status: "Paid" | "Partial" | "Pending";
  
  purchaseDate: string;
  note?: string;
  
  createdAt: number;
  updatedAt: number;
  createdBy?: string;
}

export interface Cheque {
  id?: string;
  chequeNo: string;
  type: "received" | "issued";
  partyType: "customer" | "supplier";
  partyId: string;
  partyName: string;
  
  bankName: string; // The bank written on the cheque
  amount: number;
  
  issueDate: string;
  depositDate: string;
  
  status: "pending" | "deposited" | "cleared" | "bounced" | "returned";
  
  // If deposited/cleared in our bank
  depositedBankId?: string;
  transactionId?: string;
  
  notes?: string;
  
  createdAt: number;
  updatedAt: number;
  createdBy?: string;
}

export interface ReturnItem {
  id: string; // original invoice item id
  productId: string;
  productName: string;
  qtyReturned: number;
  rate: number;
  amount: number;
}

export interface Return {
  id?: string;
  returnNo: string;
  invoiceId: string;
  invoiceNo: string;
  customerId: string;
  customerName: string;
  
  returnDate: string;
  items: ReturnItem[];
  
  subTotal: number;
  deduction: number;
  totalRefundAmount: number;
  
  refundMethod: "credit_note" | "cash" | "bank";
  bankId?: string; // If refund via bank
  transactionId?: string; // If cash/bank refund generated a transaction
  
  notes?: string;
  
  createdAt: number;
  updatedAt: number;
  createdBy?: string;
}


export interface NotebookNote {
  id?: string;
  title: string;
  body: string;
  status: "open" | "completed";
  createdAt: number;
  updatedAt: number;
  createdBy: string;
}
