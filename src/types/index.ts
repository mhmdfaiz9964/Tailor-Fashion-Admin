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
  branch?: string;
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
  dueDate?: string; // Optional ISO String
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
  showCompanyHeader?: boolean;
  
  isDeleted?: boolean;
  deletedAt?: number;
  deletedBy?: string;
  
  createdAt: number;
  updatedAt: number;
  createdBy?: string;
}

export interface Payment {
  id?: string;
  paymentType?: "in" | "out"; // "in" = Money coming into business, "out" = Money going out
  partyType: "customer" | "supplier" | "other";
  partyId: string;
  partyName: string;
  category?: string; // e.g. Customer Payment, Supplier Payment, Customer Refund, Business Expense, Other Income
  status?: string; // completed, pending, cancelled
  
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
  country?: string;
  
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
  costCode?: string;
  cpNumber?: string;
  
  category: string;
  supplierId?: string;
  supplierName?: string;
  supplier?: string;
  unit: string;
  
  costPrice: number;
  salePrice: number;
  currentStock: number;
  stockQty?: number;
  alertStock?: number;
  
  notes?: string;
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

export type ChequeType = "in" | "out" | "received" | "issued";
export type ChequePartyType = "customer" | "supplier" | "third_party";
export type ChequeStatus = 
  | "pending" 
  | "received"
  | "issued"
  | "deposited" 
  | "cleared" 
  | "bounced" 
  | "cancelled" 
  | "transferred"
  | "returned";

export interface ChequeTransferHistory {
  id: string;
  transferredAt: number;
  transferredDate: string;
  fromPartyType: ChequePartyType;
  fromPartyId?: string;
  fromPartyName: string;
  toPartyType: ChequePartyType;
  toPartyId?: string;
  toPartyName: string;
  amount: number;
  reference?: string;
  notes?: string;
  transferredBy?: string;
}

export interface Cheque {
  id?: string;
  chequeNo: string;
  chequeNumber?: string; // Backwards compatible alias
  type: ChequeType;
  partyType: ChequePartyType;
  partyId?: string;
  partyName: string;
  paidBy?: string; // Legacy compatibility
  holderName?: string; // Legacy compatibility
  
  // Third party fields
  thirdPartyPhone?: string;
  thirdPartyAddress?: string;
  thirdPartyReference?: string;
  thirdPartyNotes?: string;

  // Bank & Account details
  bankName?: string;
  branch?: string;
  accountNumber?: string;
  bankAccountId?: string;
  
  // Amounts & Currency
  amount: number;
  currency?: string; // Default: "LKR"
  
  // Dates
  chequeDate?: string; // Due date / maturity date
  dueDate?: string; // Legacy alias
  issueDate?: string;
  depositDate?: string;
  receivedDate?: string;
  issuedDate?: string;

  // Reference & Documentation
  description?: string;
  reference?: string;
  notes?: string;
  attachmentUrl?: string;

  // Status
  status: ChequeStatus;

  // Transfer specific details
  isTransferred?: boolean;
  transferredToPartyType?: ChequePartyType;
  transferredToPartyId?: string;
  transferredToPartyName?: string;
  transferredDate?: string;
  transferredReference?: string;
  transferredNotes?: string;
  transferHistory?: ChequeTransferHistory[];

  // Bank clearing & ledger
  depositedBankId?: string;
  transactionId?: string;

  // Soft delete & tracking
  isDeleted?: boolean;
  deletedAt?: number;
  deletedBy?: string;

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
  content?: string; // Legacy alias
  status: "open" | "completed";
  createdAt: number;
  updatedAt: number;
  createdBy: string;
}

export interface NotebookPageItem {
  pageNumber: number;
  content: string;
  createdAt: number;
  updatedAt: number;
}

export interface UserNotebook {
  userId: string;
  pages: NotebookPageItem[];
  activePageIndex?: number;
  createdAt: number;
  updatedAt: number;
}

export interface Category {
  id?: string;
  name: string;
  description?: string;
  count?: number;
  createdAt: number;
  updatedAt: number;
}

export type StockAdjustmentType = "increase" | "decrease";

export interface StockAdjustment {
  id?: string;
  adjustmentNo: string;
  productId: string;
  productName: string;
  productCode?: string;
  type: StockAdjustmentType;
  quantity: number;
  reason: string;
  note?: string;
  date: string; // ISO string
  previousStock: number;
  newStock: number;
  createdAt: number;
  createdBy?: string;
}

