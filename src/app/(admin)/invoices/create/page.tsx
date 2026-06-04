"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { invoiceFormSchema, InvoiceFormValues } from "@/lib/validations/invoice";
import { createInvoice } from "@/lib/services/invoices";
import { listenCustomers } from "@/lib/services/customers";
import { listenProducts } from "@/lib/services/products";
import { listenBanks } from "@/lib/services/banks";
import { getDoc, doc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Customer, Product, BankAccount } from "@/types";
import { 
  Plus, Trash2, Copy,  Calendar, 
  MapPin, Phone, Mail, FileText, CheckCircle, RotateCcw, Save, Eye 
} from "lucide-react";
import CustomerDropdown from "@/components/invoices/CustomerDropdown";
import ProductDropdown from "@/components/invoices/ProductDropdown";

export default function InvoiceCreatePage() {
  const router = useRouter();
  
  // Data State
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [ setCompanyProfile] = useState<any>(null);
  
  const [loading, setLoading] = useState(false);
  const [ setFetchingCompany] = useState(true);

  // Form Setup
  const form = useForm<InvoiceFormValues>({
    resolver: zodResolver(invoiceFormSchema),
    defaultValues: {
      invoiceNo: "",
      prefix: "INV-",
      customerId: "",
      customerName: "",
      customerPhone: "",
      customerEmail: "",
      customerAddress: "",
      invoiceDate: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // +14 days
      paymentTerms: "Net 14 Days",
      items: [
        { id: "1", code: "", productName: "", qty: 1, rate: 0, amount: 0 },
        { id: "2", code: "", productName: "", qty: 1, rate: 0, amount: 0 },
        { id: "3", code: "", productName: "", qty: 1, rate: 0, amount: 0 }
      ],
      subTotal: 0,
      discountType: "percentage",
      discountValue: 0,
      discountAmount: 0,
      advance: 0,
      total: 0,
      paidAmount: 0,
      dueAmount: 0,
      paymentMethod: "cash",
      bankId: "",
      bankName: "",
      chequeNumber: "",
      notes: "" }
  });

  const { control, handleSubmit, watch, setValue, formState: { errors } } = form;
  
  const { fields, append, remove, insert } = useFieldArray({
    control,
    name: "items"
  });

  // Load Initial Data
  useEffect(() => {
    const unsubC = listenCustomers(setCustomers);
    const unsubP = listenProducts(setProducts);
    const unsubB = listenBanks(b => setBanks(b.filter(x => x.status === "active")));
    
    const fetchCompany = async () => {
      try {
        const snap = await getDoc(doc(db, "settings", "company_profile"));
        if (snap.exists()) setCompanyProfile(snap.data());
      } catch (e) { console.error(e); }
      setFetchingCompany(false);
    };
    fetchCompany();

    return () => { unsubC(); unsubP(); unsubB(); };
  }, []);

  // Live Calculations
  const watchItems = watch("items");
  const watchDiscountType = watch("discountType");
  const watchDiscountValue = watch("discountValue");
  const watchAdvance = watch("advance");

  useEffect(() => {
    const subTotal = watchItems.reduce((sum, item) => sum + (Number(item.qty || 0) * Number(item.rate || 0)), 0);
    
    let discountAmount = 0;
    if (watchDiscountType === "percentage") {
      discountAmount = subTotal * ((Number(watchDiscountValue) || 0) / 100);
    } else {
      discountAmount = Number(watchDiscountValue) || 0;
    }
    
    // Clamp discount
    if (discountAmount > subTotal) discountAmount = subTotal;
    
    const total = subTotal - discountAmount;
    
    let advance = Number(watchAdvance) || 0;
    if (advance > total) advance = total; // Clamp advance

    const dueAmount = total - advance;

    setValue("subTotal", subTotal, { shouldValidate: true });
    setValue("discountAmount", discountAmount);
    setValue("total", total, { shouldValidate: true });
    setValue("dueAmount", dueAmount, { shouldValidate: true });
    setValue("paidAmount", advance);
  }, [watchItems, watchDiscountType, watchDiscountValue, watchAdvance, setValue]);

  // Handlers
  const handleCustomerChange = (customerId: string) => {
    const cust = customers.find(c => c.id === customerId);
    if (cust) {
      setValue("customerId", cust.id!);
      setValue("customerName", cust.companyName || cust.name);
      setValue("customerPhone", cust.phone || "");
      setValue("customerEmail", cust.email || "");
      setValue("customerAddress", cust.address || "");
    }
  };

  const handleProductSelect = (index: number, productId: string) => {
    const prod = products.find(p => p.id === productId);
    if (prod) {
      setValue(`items.${index}.productId`, prod.id);
      setValue(`items.${index}.productName`, prod.name);
      setValue(`items.${index}.code`, prod.productCode || "");
      setValue(`items.${index}.rate`, prod.salePrice || 0);
      setValue(`items.${index}.unit`, prod.unit || "");
      setValue(`items.${index}.productImage`, prod.images?.[0] || "");
      setValue(`items.${index}.description`, prod.description || "");
      
      const qty = watch(`items.${index}.qty`) || 1;
      setValue(`items.${index}.amount`, qty * (prod.salePrice || 0));
    }
  };

  const calculateRowAmount = (index: number) => {
    const qty = watch(`items.${index}.qty`) || 0;
    const rate = watch(`items.${index}.rate`) || 0;
    setValue(`items.${index}.amount`, qty * rate);
  };

  const handlePaymentMethodChange = (method: any /* eslint-disable-line @typescript-eslint/no-explicit-any */) => {
    setValue("paymentMethod", method);
    if (method !== 'bank') setValue("bankId", "");
    if (method !== 'cheque') setValue("chequeNumber", "");
  };

  const onSubmit = async (data: InvoiceFormValues) => {
    // Filter empty rows
    const validItems = data.items.filter(item => item.productName && item.qty > 0 && item.rate >= 0);
    if (validItems.length === 0) return alert("Please add at least one valid item.");
    
    data.items = validItems;

    let status: "paid" | "partial" | "pending" | "overdue" = "pending";
    if (data.dueAmount <= 0) status = "paid";
    else if (data.advance > 0) status = "partial";
    
    // Check if cheque, technically cheque is pending until cleared, but UI wants status partial/pending based on amount.
    
    if (data.paymentMethod === 'bank' && data.bankId) {
       const b = banks.find(x => x.id === data.bankId);
       if (b) data.bankName = b.name;
    }

    setLoading(true);
    try {
      await createInvoice({
        ...data,
        status,
        isDeleted: false } as any /* eslint-disable-line @typescript-eslint/no-explicit-any */); // using any for now to bypass strict mapped type, the schema validation ensures safety
      
      alert("Invoice created successfully!");
      router.push("/invoices");
    } catch (e) {
      console.error(e);
      alert("Failed to create invoice.");
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto pb-20">
      
      {/* Top Header Actions */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Create Invoice</h2>
        </div>
        <div className="flex items-center gap-3">
          <button 
            type="button"
            onClick={() => form.reset()}
            className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition flex items-center"
          >
            <RotateCcw className="w-4 h-4 mr-2" /> Reset
          </button>
          <button 
            type="button"
            className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition flex items-center"
          >
            <Eye className="w-4 h-4 mr-2" /> Preview
          </button>
          <button 
            onClick={handleSubmit(onSubmit)}
            disabled={loading}
            className="px-6 py-2 bg-primary text-white rounded-lg text-sm font-bold hover:bg-[#003818] transition flex items-center shadow-md disabled:opacity-50"
          >
            {loading ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></span> : <Save className="w-4 h-4 mr-2" />}
            Save Invoice
          </button>
        </div>
      </div>

      <form className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden" onSubmit={handleSubmit(onSubmit)}>
        
        {/* Invoice Header Section */}
        <div className="p-8 md:p-10 border-b border-slate-200 flex flex-col md:flex-row justify-between items-start gap-8">
          
          {/* Company Details (2-Line Text Format) */}
          <div className="flex-1 space-y-1">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Tailor Fashion</h1>
            <p className="text-slate-600 font-medium text-sm">
              Tailor Fashion | No-123/9 - 2nd Cross Street, Pettah Colombo-11
            </p>
            <p className="text-slate-600 font-medium text-sm">
              +92 300 1234567 | <a href="mailto:info@tailorfashion.com" className="text-primary hover:underline">info@tailorfashion.com</a>
            </p>
          </div>

          {/* Invoice Details */}
          <div className="w-full md:w-[450px]">
            <h2 className="text-5xl font-bold text-primary text-right mb-6 tracking-tight">INVOICE</h2>
            
            <div className="space-y-3">
              <div className="flex items-center">
                <div className="w-40 flex items-center justify-between text-slate-600 font-bold text-sm bg-primary/5 px-3 py-2 rounded-l-lg border border-r-0 border-primary/20">
                  <div className="flex items-center gap-2"><FileText className="w-4 h-4 text-primary" /> Invoice No.</div>
                  <span>:</span>
                </div>
                <div className="flex-1 flex relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-primary z-10">INV-</span>
                  <input 
                    type="text" 
                    {...form.register("invoiceNo")}
                    className={`w-full pl-12 pr-3 py-2 border rounded-r-lg text-sm font-medium focus:outline-none focus:ring-1 focus:ring-primary ${errors.invoiceNo ? 'border-red-500' : 'border-slate-300'}`}
                    placeholder="Enter invoice number"
                  />
                </div>
              </div>

              <div className="flex items-center">
                <div className="w-40 flex items-center justify-between text-slate-600 font-bold text-sm bg-primary/5 px-3 py-2 rounded-l-lg border border-r-0 border-primary/20">
                  <div className="flex items-center gap-2"><Calendar className="w-4 h-4 text-primary" /> Invoice Date</div>
                  <span>:</span>
                </div>
                <div className="flex-1">
                  <input 
                    type="date" 
                    {...form.register("invoiceDate")}
                    className="w-full px-3 py-2 border border-slate-300 rounded-r-lg text-sm font-medium focus:outline-none focus:ring-1 focus:ring-primary text-slate-700"
                  />
                </div>
              </div>

              <div className="flex items-center">
                <div className="w-40 flex items-center justify-between text-slate-600 font-bold text-sm bg-primary/5 px-3 py-2 rounded-l-lg border border-r-0 border-primary/20">
                  <div className="flex items-center gap-2"><Calendar className="w-4 h-4 text-primary" /> Due Date</div>
                  <span>:</span>
                </div>
                <div className="flex-1">
                  <input 
                    type="date" 
                    {...form.register("dueDate")}
                    className="w-full px-3 py-2 border border-slate-300 rounded-r-lg text-sm font-medium focus:outline-none focus:ring-1 focus:ring-primary text-slate-700"
                  />
                </div>
              </div>

              <div className="flex items-center">
                <div className="w-40 flex items-center justify-between text-slate-600 font-bold text-sm bg-primary/5 px-3 py-2 rounded-l-lg border border-r-0 border-primary/20">
                  <div className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-primary" /> Payment Terms</div>
                  <span>:</span>
                </div>
                <div className="flex-1">
                  <select 
                    {...form.register("paymentTerms")}
                    className="w-full px-3 py-2 border border-slate-300 rounded-r-lg text-sm font-medium focus:outline-none focus:ring-1 focus:ring-primary text-slate-700 bg-white"
                  >
                    <option value="Due on Receipt">Due on Receipt</option>
                    <option value="Net 7 Days">Net 7 Days</option>
                    <option value="Net 14 Days">Net 14 Days</option>
                    <option value="Net 30 Days">Net 30 Days</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Customer Section */}
        <div className="p-8 md:p-10 border-b border-slate-200 bg-slate-50/50">
          <div className="flex flex-col md:flex-row gap-8">
            <div className="flex-1 max-w-md">
              <label className="block text-sm font-bold text-primary mb-3">Customer</label>
              <CustomerDropdown 
                customers={customers} 
                value={watch("customerId")} 
                onChange={handleCustomerChange} 
                error={errors.customerId?.message}
              />
            </div>

            {watch("customerId") && (
              <div className="flex-1 md:pl-8 md:border-l border-slate-200">
                <div className="space-y-3 mt-8 md:mt-0">
                  {watch("customerPhone") && (
                    <div className="flex items-center gap-3 text-sm text-slate-600">
                      <Phone className="w-4 h-4 text-primary" /> {watch("customerPhone")}
                    </div>
                  )}
                  {watch("customerEmail") && (
                    <div className="flex items-center gap-3 text-sm text-slate-600">
                      <Mail className="w-4 h-4 text-primary" /> {watch("customerEmail")}
                    </div>
                  )}
                  {watch("customerAddress") && (
                    <div className="flex items-center gap-3 text-sm text-slate-600">
                      <MapPin className="w-4 h-4 text-primary" /> {watch("customerAddress")}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Items Table */}
        <div className="p-8 md:p-10">
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-sm min-w-[800px]">
              <thead>
                <tr className="bg-primary text-white">
                  <th className="px-4 py-3 font-bold w-12 text-center">No.</th>
                  <th className="px-4 py-3 font-bold">Product</th>
                  <th className="px-4 py-3 font-bold w-32">Code</th>
                  <th className="px-4 py-3 font-bold w-24 text-center">Qty</th>
                  <th className="px-4 py-3 font-bold w-32 text-right">Rate</th>
                  <th className="px-4 py-3 font-bold w-32 text-right">Amount</th>
                  <th className="px-4 py-3 font-bold w-16 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {fields.map((field, index) => (
                  <tr key={field.id} className="hover:bg-slate-50 transition group">
                    <td className="px-4 py-4 text-center font-medium text-slate-500">{index + 1}</td>
                    
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded border border-slate-200 overflow-hidden bg-white shrink-0 flex items-center justify-center text-xs text-slate-400">
                          {watch(`items.${index}.productImage`) ? (
                            <img src={watch(`items.${index}.productImage`)} className="w-full h-full object-cover" alt="Thumb" />
                          ) : "Img"}
                        </div>
                        <div className="flex-1">
                          <ProductDropdown 
                            products={products}
                            value={watch(`items.${index}.productName`)}
                            onChange={(name, id) => {
                              setValue(`items.${index}.productName`, name);
                              if (id) setValue(`items.${index}.productId`, id);
                            }}
                            onSelect={(p) => handleProductSelect(index, p.id!)}
                          />
                          <input 
                            {...form.register(`items.${index}.description`)}
                            className="w-full text-xs text-slate-500 bg-transparent border-b border-transparent focus:border-slate-300 focus:outline-none py-1 placeholder:text-slate-300 mt-1"
                            placeholder="Description (optional)"
                          />
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <input 
                        {...form.register(`items.${index}.code`)}
                        className="w-full px-2 py-1.5 bg-transparent border border-transparent hover:border-slate-300 focus:border-slate-300 rounded focus:outline-none font-medium text-slate-700"
                        placeholder="SKU"
                      />
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <button 
                          type="button"
                          onClick={() => {
                            const current = Number(watch(`items.${index}.qty`)) || 0;
                            if (current > 1) {
                              setValue(`items.${index}.qty`, current - 1);
                              calculateRowAmount(index);
                            }
                          }}
                          className="w-6 h-6 flex items-center justify-center bg-slate-100 hover:bg-slate-200 rounded text-slate-600 font-bold"
                        >-</button>
                        <input 
                          type="number"
                          step="any"
                          {...form.register(`items.${index}.qty`)}
                          onChange={(e) => {
                            form.register(`items.${index}.qty`).onChange(e);
                            calculateRowAmount(index);
                          }}
                          className="w-12 text-center bg-transparent border-b border-slate-300 focus:outline-none focus:border-primary font-medium text-slate-700"
                        />
                        <button 
                          type="button"
                          onClick={() => {
                            const current = Number(watch(`items.${index}.qty`)) || 0;
                            setValue(`items.${index}.qty`, current + 1);
                            calculateRowAmount(index);
                          }}
                          className="w-6 h-6 flex items-center justify-center bg-slate-100 hover:bg-slate-200 rounded text-slate-600 font-bold"
                        >+</button>
                      </div>
                      <div className="text-center mt-1">
                        <span className="text-[10px] text-slate-400 font-medium">{watch(`items.${index}.unit`) || "Unit"}</span>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex items-center gap-1 bg-white border border-slate-300 rounded px-2 focus-within:border-primary overflow-hidden">
                        <span className="text-slate-400 text-xs font-medium">Rs.</span>
                        <input 
                          type="number"
                          step="0.01"
                          {...form.register(`items.${index}.rate`)}
                          onChange={(e) => {
                            form.register(`items.${index}.rate`).onChange(e);
                            calculateRowAmount(index);
                          }}
                          className="w-full py-1.5 text-right bg-transparent focus:outline-none font-medium text-slate-700"
                        />
                      </div>
                    </td>

                    <td className="px-4 py-4 text-right font-bold text-primary">
                      Rs. {(watch(`items.${index}.amount`) || 0).toLocaleString(undefined, {minimumFractionDigits: 2})}
                    </td>

                    <td className="px-4 py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button 
                          type="button" 
                          onClick={() => {
                            const current = watch(`items.${index}`);
                            insert(index + 1, { ...current, id: Date.now().toString() });
                          }}
                          className="text-primary hover:bg-primary/10 p-1.5 rounded transition"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button 
                          type="button"
                          onClick={() => remove(index)}
                          className="text-red-500 hover:bg-red-50 p-1.5 rounded transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button 
            type="button" 
            onClick={() => append({ id: Date.now().toString(), code: "", productName: "", qty: 1, rate: 0, amount: 0 })}
            className="mt-4 px-4 py-2 border border-primary text-primary rounded-lg text-sm font-bold hover:bg-primary/5 transition flex items-center"
          >
            <Plus className="w-4 h-4 mr-1" /> Add Row
          </button>
        </div>

        {/* Bottom Section: Notes & Totals */}
        <div className="p-8 md:p-10 border-t border-slate-200 bg-slate-50 flex flex-col lg:flex-row gap-10">
          
          {/* Notes & Payment Method */}
          <div className="flex-1 space-y-8">
            <div>
              <label className="block text-sm font-bold text-slate-900 mb-3">Notes</label>
              <textarea 
                {...form.register("notes")}
                rows={4}
                className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary resize-none text-sm bg-white"
                placeholder="Enter notes (optional)..."
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-900 mb-3 text-primary">Payment Method</label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { id: 'cash', label: 'Cash' },
                  { id: 'bank', label: 'Bank Transfer' },
                  { id: 'cheque', label: 'Cheque' },
                  { id: 'credit', label: 'Credit (Unpaid)' }
                ].map(method => (
                  <label key={method.id} className={`
                    relative flex flex-col items-center justify-center p-4 border rounded-xl cursor-pointer transition-all
                    ${watch("paymentMethod") === method.id 
                      ? 'border-primary bg-primary/5 shadow-sm text-primary ring-1 ring-primary' 
                      : 'border-slate-200 bg-white hover:border-primary/50 text-slate-600'}
                  `}>
                    <input 
                      type="radio" 
                      name="paymentMethod" 
                      value={method.id} 
                      checked={watch("paymentMethod") === method.id}
                      onChange={() => handlePaymentMethodChange(method.id)}
                      className="sr-only" 
                    />
                    <span className="text-sm font-bold mt-1 text-center">{method.label}</span>
                    {watch("paymentMethod") === method.id && (
                      <CheckCircle className="absolute top-2 right-2 w-4 h-4 text-primary" />
                    )}
                  </label>
                ))}
              </div>

              {/* Conditional Bank/Cheque Fields */}
              <div className="mt-4">
                {watch("paymentMethod") === 'bank' && (
                  <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <label className="block text-sm font-medium text-slate-700 mb-1">Select Bank *</label>
                    <select 
                      {...form.register("bankId")}
                      className={`w-full px-3 py-2 border rounded-lg text-sm bg-white focus:outline-none focus:border-primary ${errors.bankId ? 'border-red-500' : 'border-slate-300'}`}
                    >
                      <option value="">-- Choose Bank --</option>
                      {banks.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                    {errors.bankId && <p className="text-red-500 text-xs mt-1">{errors.bankId.message}</p>}
                  </div>
                )}
                {watch("paymentMethod") === 'cheque' && (
                  <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <label className="block text-sm font-medium text-slate-700 mb-1">Cheque Number *</label>
                    <input 
                      {...form.register("chequeNumber")}
                      type="text"
                      placeholder="e.g. 000123"
                      className={`w-full px-3 py-2 border rounded-lg text-sm bg-white focus:outline-none focus:border-primary ${errors.chequeNumber ? 'border-red-500' : 'border-slate-300'}`}
                    />
                    {errors.chequeNumber && <p className="text-red-500 text-xs mt-1">{errors.chequeNumber.message}</p>}
                  </div>
                )}
              </div>

            </div>
          </div>

          {/* Totals Box */}
          <div className="w-full lg:w-[400px]">
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
              <div className="p-6 space-y-4 text-sm font-medium text-slate-700">
                
                <div className="flex justify-between items-center">
                  <span>Sub Total</span>
                  <span className="font-bold text-slate-900">Rs. {watch("subTotal").toLocaleString(undefined, {minimumFractionDigits:2})}</span>
                </div>

                <div className="flex justify-between items-center gap-4">
                  <span className="w-24">Discount</span>
                  <div className="flex flex-1 gap-2 border border-slate-300 rounded-lg overflow-hidden bg-white focus-within:border-primary">
                    <select 
                      {...form.register("discountType")}
                      className="px-2 py-1.5 bg-slate-50 border-r border-slate-300 text-slate-700 focus:outline-none"
                    >
                      <option value="percentage">%</option>
                      <option value="amount">Rs</option>
                    </select>
                    <input 
                      type="number" 
                      step="0.01"
                      {...form.register("discountValue")}
                      className="w-full px-2 py-1.5 focus:outline-none text-right"
                    />
                  </div>
                  <span className="w-24 text-right text-danger font-medium">- Rs. {(watch("discountAmount") || 0).toLocaleString(undefined, {minimumFractionDigits:2})}</span>
                </div>

                <div className="flex justify-between items-center gap-4">
                  <span className="w-24">Advance</span>
                  <div className="flex flex-1 gap-2 border border-slate-300 rounded-lg overflow-hidden bg-white focus-within:border-primary px-2">
                    <span className="text-slate-400 py-1.5 text-xs self-center">Rs.</span>
                    <input 
                      type="number" 
                      step="0.01"
                      {...form.register("advance")}
                      className="w-full py-1.5 focus:outline-none text-right"
                    />
                  </div>
                  <span className="w-24 text-right"></span>
                </div>

                <div className="pt-4 border-t border-slate-200 flex justify-between items-center text-base">
                  <span className="font-bold text-slate-900">Total</span>
                  <span className="text-2xl font-bold text-primary">Rs. {(watch("total") || 0).toLocaleString(undefined, {minimumFractionDigits:2})}</span>
                </div>
              </div>
              
              <div className="bg-primary/5 p-6 border-t border-primary/10">
                <span className="text-sm font-bold text-primary mb-1 block">Amount Due</span>
                <span className="text-3xl font-black text-primary">Rs. {(watch("dueAmount") || 0).toLocaleString(undefined, {minimumFractionDigits:2})}</span>
              </div>

            </div>
          </div>

        </div>

      </form>
    </div>
  );
}
