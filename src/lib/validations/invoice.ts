import * as z from "zod";

export const invoiceItemSchema = z.object({
  id: z.string(), // local id for react key
  productId: z.string().optional(),
  productName: z.string().min(1, "Product name is required"),
  productImage: z.string().optional(),
  description: z.string().optional(),
  code: z.string().min(1, "Code is required"),
  qty: z.coerce.number().min(0.01, "Qty must be greater than 0"),
  unit: z.string().optional(),
  rate: z.coerce.number().min(0, "Rate must be positive"),
  amount: z.number()
});

export const invoiceFormSchema = z.object({
  invoiceNo: z.string().min(1, "Invoice number is required"),
  prefix: z.string().default("INV-"),
  customerId: z.string().min(1, "Customer is required"),
  customerName: z.string(),
  customerPhone: z.string().optional(),
  customerEmail: z.string().optional(),
  customerAddress: z.string().optional(),
  
  invoiceDate: z.string().min(1, "Date is required"),
  dueDate: z.string().min(1, "Due date is required"),
  paymentTerms: z.enum(["Due on Receipt", "Net 7 Days", "Net 14 Days", "Net 30 Days"]),
  
  items: z.array(invoiceItemSchema).min(1, "At least one item is required"),
  
  subTotal: z.number().min(0),
  discountType: z.enum(["percentage", "amount"]),
  discountValue: z.coerce.number().min(0),
  discountAmount: z.number().min(0),
  
  advance: z.coerce.number().min(0),
  total: z.number().min(0),
  paidAmount: z.number().min(0),
  dueAmount: z.number().min(0),
  
  paymentMethod: z.enum(["cash", "bank", "cheque", "credit"]),
  bankId: z.string().optional(),
  bankName: z.string().optional(),
  chequeNumber: z.string().optional(),
  
  notes: z.string().optional(),
}).refine(data => {
  if (data.paymentMethod === 'bank' && data.advance > 0 && !data.bankId) {
    return false;
  }
  return true;
}, {
  message: "Bank account is required when advance payment is via bank transfer",
  path: ["bankId"]
}).refine(data => {
  if (data.paymentMethod === 'cheque' && data.advance > 0 && !data.chequeNumber) {
    return false;
  }
  return true;
}, {
  message: "Cheque number is required for cheque payments",
  path: ["chequeNumber"]
});

export type InvoiceFormValues = z.infer<typeof invoiceFormSchema>;
