import * as z from "zod";

// Item schema — relaxed validation so empty rows can exist but get filtered before save
export const invoiceItemSchema = z.object({
  id: z.string(),
  productId: z.string().optional(),
  productName: z.string(), // Allow empty — we filter empty rows before submission
  productImage: z.string().optional(),
  description: z.string().optional(),
  code: z.string().optional().default(""), // SKU is optional — not all products have codes
  qty: z.coerce.number().min(0).default(1),
  unit: z.string().optional(),
  rate: z.coerce.number().min(0).default(0),
  amount: z.coerce.number().default(0), // Use coerce since values might be strings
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

  subTotal: z.coerce.number().min(0),
  discountType: z.enum(["percentage", "amount"]),
  discountValue: z.coerce.number().min(0),
  discountAmount: z.coerce.number().min(0),

  advance: z.coerce.number().min(0),
  total: z.coerce.number().min(0),
  paidAmount: z.coerce.number().min(0),
  dueAmount: z.coerce.number().min(0),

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
