"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { invoiceFormSchema, InvoiceFormValues } from "@/lib/validations/invoice";
import { listenCustomers } from "@/lib/services/customers";
import { listenProducts } from "@/lib/services/products";
import { listenBanks } from "@/lib/services/banks";
import { getDoc, doc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Customer, Product, BankAccount, Invoice } from "@/types";
import { 
  Plus, Trash2,   Calendar, 
     FileText, CheckCircle, Save, ArrowLeft 
} from "lucide-react";
import Link from "next/link";
import CustomerDropdown from "@/components/invoices/CustomerDropdown";
import ProductDropdown from "@/components/invoices/ProductDropdown";

export default function InvoiceEditPage() {
  const router = useRouter();
  const params = useParams();
  const invoiceId = params.id as string;
  
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [originalInvoice, setOriginalInvoice] = useState<Invoice | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showCompanyHeader, setShowCompanyHeader] = useState(false);

  const form = useForm<InvoiceFormValues>({
    resolver: zodResolver(invoiceFormSchema) as any, // eslint-disable-line @typescript-eslint/no-explicit-any
  });

  const { control, handleSubmit, watch, setValue, getValues, formState: { errors } } = form;
  const { fields, append, remove } = useFieldArray({ control, name: "items" });

  useEffect(() => {
    const unsubC = listenCustomers(setCustomers);
    const unsubP = listenProducts(setProducts);
    const unsubB = listenBanks(b => setBanks(b.filter(x => x.status === "active")));
    
    const fetchData = async () => {
      try {
        const invSnap = await getDoc(doc(db, "invoices", invoiceId));
        
        if (invSnap.exists()) {
          const inv = invSnap.data() as Invoice;
          setOriginalInvoice(inv);
          if (inv.showCompanyHeader !== undefined) {
            setShowCompanyHeader(inv.showCompanyHeader);
          }
          form.reset({
            invoiceNo: inv.invoiceNo,
            prefix: inv.prefix,
            customerId: inv.customerId,
            customerName: inv.customerName,
            customerPhone: inv.customerPhone,
            customerEmail: inv.customerEmail,
            customerAddress: inv.customerAddress,
            invoiceDate: inv.invoiceDate,
            dueDate: inv.dueDate || "",
            paymentTerms: inv.paymentTerms,
            items: inv.items,
            subTotal: inv.subTotal,
            discountType: inv.discountType,
            discountValue: inv.discountValue,
            discountAmount: inv.discountAmount,
            advance: inv.paidAmount, // advance behaves as initial paid amount conceptually in the form
            total: inv.total,
            paidAmount: inv.paidAmount,
            dueAmount: inv.dueAmount,
            paymentMethod: inv.paymentMethod,
            bankId: inv.bankId || "",
            bankName: inv.bankName || "",
            chequeNumber: inv.chequeNumber || "",
            notes: inv.notes || "" });
        }
      } catch (e) { 
        console.error(e); 
      }
      setLoading(false);
    };
    
    fetchData();
    return () => { unsubC(); unsubP(); unsubB(); };
  }, [invoiceId, form]);

  const watchItems = watch("items");
  const watchDiscountType = watch("discountType");
  const watchDiscountValue = watch("discountValue");
  const watchAdvance = watch("advance");

  useEffect(() => {
    if (!originalInvoice) return; // Prevent calc overriding on mount
    const subTotal = (watchItems || []).reduce((sum, item) => sum + (Number(item.qty || 0) * Number(item.rate || 0)), 0);
    
    let discountAmount = 0;
    if (watchDiscountType === "percentage") {
      discountAmount = subTotal * ((Number(watchDiscountValue) || 0) / 100);
    } else {
      discountAmount = Number(watchDiscountValue) || 0;
    }
    if (discountAmount > subTotal) discountAmount = subTotal;
    
    const total = subTotal - discountAmount;
    
    let advance = Number(watchAdvance) || 0;
    // We cannot let advance be less than what they already paid if there are real payments
    // But for simplicity, we assume advance is the only payment if editing. 
    // Ideally editing invoices with payments is complex. 
    if (advance > total) advance = total;

    const dueAmount = total - advance;

    setValue("subTotal", subTotal, { shouldValidate: true });
    setValue("discountAmount", discountAmount);
    setValue("total", total, { shouldValidate: true });
    setValue("dueAmount", dueAmount, { shouldValidate: true });
  }, [watchItems, watchDiscountType, watchDiscountValue, watchAdvance, setValue, originalInvoice]);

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
      const salePrice = Number(prod.salePrice) || 0;
      const currentQty = Number(getValues(`items.${index}.qty`)) || 1;
      const amount = currentQty * salePrice;

      setValue(`items.${index}.productId`, prod.id, { shouldDirty: true });
      setValue(`items.${index}.productName`, prod.name, { shouldDirty: true });
      setValue(`items.${index}.code`, prod.productCode || "", { shouldDirty: true });
      setValue(`items.${index}.rate`, salePrice, { shouldDirty: true });
      setValue(`items.${index}.unit`, prod.unit || "Meter", { shouldDirty: true });
      setValue(`items.${index}.productImage`, prod.images?.[0] || "", { shouldDirty: true });
      if (!getValues(`items.${index}.description`)) {
        setValue(`items.${index}.description`, prod.description || "", { shouldDirty: true });
      }
      setValue(`items.${index}.qty`, currentQty, { shouldDirty: true });
      setValue(`items.${index}.amount`, amount, { shouldDirty: true });
    }
  };

  const handleProductClear = (index: number) => {
    setValue(`items.${index}.productId`, "", { shouldDirty: true });
    setValue(`items.${index}.productName`, "", { shouldDirty: true });
    setValue(`items.${index}.code`, "", { shouldDirty: true });
    setValue(`items.${index}.rate`, 0, { shouldDirty: true });
    setValue(`items.${index}.unit`, "", { shouldDirty: true });
    setValue(`items.${index}.productImage`, "", { shouldDirty: true });
    setValue(`items.${index}.amount`, 0, { shouldDirty: true });
  };

  const handleQtyChange = (index: number, qtyVal: number) => {
    const validQty = Math.max(0, qtyVal);
    setValue(`items.${index}.qty`, validQty, { shouldDirty: true });
    const currentRate = Number(getValues(`items.${index}.rate`)) || 0;
    setValue(`items.${index}.amount`, validQty * currentRate, { shouldDirty: true });
  };

  const handleRateChange = (index: number, rateVal: number) => {
    const validRate = Math.max(0, rateVal);
    setValue(`items.${index}.rate`, validRate, { shouldDirty: true });
    const currentQty = Number(getValues(`items.${index}.qty`)) || 0;
    setValue(`items.${index}.amount`, currentQty * validRate, { shouldDirty: true });
  };

  const handleAmountChange = (index: number, amountVal: number) => {
    const validAmount = Math.max(0, amountVal);
    setValue(`items.${index}.amount`, validAmount, { shouldDirty: true });
    const currentQty = Number(getValues(`items.${index}.qty`)) || 1;
    if (currentQty > 0) {
      const calculatedRate = Math.round((validAmount / currentQty) * 100) / 100;
      setValue(`items.${index}.rate`, calculatedRate, { shouldDirty: true });
    }
  };

  const handlePaymentMethodChange = (method: any /* eslint-disable-line @typescript-eslint/no-explicit-any */) => {
    setValue("paymentMethod", method);
    if (method !== 'bank') setValue("bankId", "");
    if (method !== 'cheque') setValue("chequeNumber", "");
  };

  const onSubmit = async (data: InvoiceFormValues) => {
    const validItems = data.items.filter(item => item.productName && item.qty > 0 && item.rate >= 0);
    if (validItems.length === 0) return alert("Please add at least one valid item.");
    data.items = validItems;

    let status: "paid" | "partial" | "pending" | "overdue" = "pending";
    if (data.dueAmount <= 0) status = "paid";
    else if (data.advance > 0) status = "partial";
    
    if (data.paymentMethod === 'bank' && data.bankId) {
       const b = banks.find(x => x.id === data.bankId);
       if (b) data.bankName = b.name;
    }

    setSaving(true);
    try {
      // NOTE: We do not do full batch ledger adjustments for updates in this simple version
      // because reversing old ledgers and applying new is complex. 
      // We will only update the invoice document.
      
      const ref = doc(db, "invoices", invoiceId);
      await updateDoc(ref, {
        ...data,
        status,
        showCompanyHeader,
        updatedAt: Date.now()
      });
      
      alert("Invoice updated successfully!");
      router.push(`/invoices/${invoiceId}`);
    } catch (e) {
      console.error(e);
      alert("Failed to update invoice.");
      setSaving(false);
    }
  };

  if (loading) return <div className="p-12 flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>;

  return (
    <div className="max-w-[1200px] mx-auto pb-20">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Link href={`/invoices/${invoiceId}`} className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 transition">
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </Link>
          <h2 className="text-2xl font-bold text-slate-900">Edit Invoice</h2>
        </div>
        <button 
          onClick={handleSubmit(onSubmit)}
          disabled={saving}
          className="px-6 py-2 bg-primary text-white rounded-lg text-sm font-bold hover:bg-[#003818] transition flex items-center shadow-md disabled:opacity-50"
        >
          {saving ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></span> : <Save className="w-4 h-4 mr-2" />}
          Update Invoice
        </button>
      </div>

      <form className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden" onSubmit={handleSubmit(onSubmit)}>
        {/* Invoice Header Section */}
        <div className="p-8 md:p-10 border-b border-slate-200 flex flex-col md:flex-row justify-between items-start gap-8">
          
          {/* Company Details (2-Line Text Format) */}
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2 mb-2 print:hidden">
              <label className="relative inline-flex items-center cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showCompanyHeader}
                  onChange={(e) => setShowCompanyHeader(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"></div>
                <span className="ml-2.5 text-xs font-bold text-slate-700">
                  {showCompanyHeader ? "Company Header: Enabled" : "Company Header: Removed (Default)"}
                </span>
              </label>
            </div>

            {showCompanyHeader ? (
              <div className="space-y-1">
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">Tailor Fashion</h1>
                <p className="text-slate-600 font-medium text-sm">
                  Tailor Fashion | No-123/9 - 2nd Cross Street, Pettah Colombo-11
                </p>
                <p className="text-slate-600 font-medium text-sm">
                  +92 300 1234567 | <a href="mailto:info@tailorfashion.com" className="text-primary hover:underline">info@tailorfashion.com</a>
                </p>
              </div>
            ) : (
              <div className="p-3 border border-dashed border-slate-200 rounded-xl bg-slate-50/60 print:hidden text-xs text-slate-400">
                Company header removed by default (pre-printed stationery format). Enable toggle above to display.
              </div>
            )}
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
                  <div className="flex items-center gap-2"><Calendar className="w-4 h-4 text-primary" /> Due Date (Opt)</div>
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
          </div>
        </div>

        <div className="p-8 md:p-10">
          <div className="overflow-visible rounded-xl border border-slate-200">
            <table className="w-full text-left text-sm min-w-[760px]">
              <thead>
                <tr className="bg-primary text-white">
                  <th className="px-4 py-3 font-bold w-12 text-center">No.</th>
                  <th className="px-4 py-3 font-bold">Product</th>
                  <th className="px-4 py-3 font-bold w-28">Code / SKU</th>
                  <th className="px-4 py-3 font-bold w-36 text-center">Qty</th>
                  <th className="px-4 py-3 font-bold w-32 text-right">Rate</th>
                  <th className="px-4 py-3 font-bold w-36 text-right">Amount</th>
                  <th className="px-4 py-3 font-bold w-16 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {fields.map((field, index) => {
                  const rowAmount = (Number(watch(`items.${index}.qty`)) || 0) * (Number(watch(`items.${index}.rate`)) || 0);
                  return (
                    <tr key={field.id} className="hover:bg-slate-50 transition group focus-within:z-30 relative">
                      <td className="px-4 py-4 text-center font-medium text-slate-500">{index + 1}</td>
                      <td className="px-4 py-4 relative focus-within:z-40 overflow-visible">
                        <div className="flex items-start gap-2.5">
                          <div className="w-10 h-10 rounded-lg border border-slate-200 overflow-hidden bg-white shrink-0 flex items-center justify-center text-[10px] text-slate-400 mt-0.5 shadow-2xs">
                            {watch(`items.${index}.productImage`) ? (
                              <img src={watch(`items.${index}.productImage`)} className="w-full h-full object-cover" alt="Thumb" />
                            ) : "IMG"}
                          </div>
                          <div className="flex-1 min-w-0">
                            <ProductDropdown 
                              products={products}
                              value={watch(`items.${index}.productName`)}
                              onChange={(name, id) => {
                                setValue(`items.${index}.productName`, name, { shouldDirty: true });
                                if (id) {
                                  setValue(`items.${index}.productId`, id, { shouldDirty: true });
                                } else if (!name) {
                                  handleProductClear(index);
                                }
                              }}
                              onSelect={(p) => handleProductSelect(index, p.id!)}
                            />
                            <input 
                              {...form.register(`items.${index}.description`)}
                              className="w-full text-xs text-slate-600 bg-slate-50/80 hover:bg-slate-50 border border-slate-200/80 rounded-md px-2 py-1 focus:bg-white focus:border-slate-300 focus:outline-none placeholder:text-slate-400 placeholder:italic transition mt-1.5"
                              placeholder="+ Add item note / description (optional)"
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 align-top pt-4">
                        <input
                          {...form.register(`items.${index}.code`)}
                          className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 font-mono focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition shadow-2xs"
                          placeholder="SKU"
                        />
                      </td>
                      <td className="px-4 py-4 align-top pt-4">
                        <div className="flex items-center justify-center gap-1">
                          <button 
                            type="button"
                            onClick={() => {
                              const current = Number(getValues(`items.${index}.qty`)) || 1;
                              if (current > 1) {
                                handleQtyChange(index, current - 1);
                              }
                            }}
                            className="w-7 h-7 flex items-center justify-center bg-slate-100 hover:bg-slate-200 active:bg-slate-300 rounded-lg text-slate-700 font-bold text-sm transition select-none shadow-2xs"
                            title="Decrease quantity"
                          >-</button>
                          <input 
                            type="number"
                            step="any"
                            min="0"
                            {...form.register(`items.${index}.qty`)}
                            onChange={(e) => {
                              const val = e.target.value === "" ? 0 : Number(e.target.value);
                              handleQtyChange(index, val);
                            }}
                            onFocus={(e) => e.target.select()}
                            className="w-14 text-center bg-white border border-slate-200 rounded-lg py-1 font-bold text-slate-800 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none transition shadow-2xs"
                          />
                          <button 
                            type="button"
                            onClick={() => {
                              const current = Number(getValues(`items.${index}.qty`)) || 0;
                              handleQtyChange(index, current + 1);
                            }}
                            className="w-7 h-7 flex items-center justify-center bg-slate-100 hover:bg-slate-200 active:bg-slate-300 rounded-lg text-slate-700 font-bold text-sm transition select-none shadow-2xs"
                            title="Increase quantity"
                          >+</button>
                        </div>
                        <div className="text-center mt-1">
                          <span className="text-[10px] font-medium text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                            {watch(`items.${index}.unit`) || "Unit"}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-4 align-top pt-4">
                        <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg px-2 py-1 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/20 transition shadow-2xs">
                          <span className="text-slate-400 text-xs font-semibold select-none">Rs.</span>
                          <input
                            type="number"
                            step="any"
                            min="0"
                            {...form.register(`items.${index}.rate`)}
                            onChange={(e) => {
                              const val = e.target.value === "" ? 0 : Number(e.target.value);
                              handleRateChange(index, val);
                            }}
                            onFocus={(e) => e.target.select()}
                            className="w-full text-right bg-transparent focus:outline-none font-semibold text-slate-900 text-sm [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          />
                        </div>
                      </td>
                      <td className="px-4 py-4 align-top pt-4">
                        <div
                          className="flex items-center gap-1 bg-primary/5 border border-primary/25 rounded-lg px-2 py-1 focus-within:border-primary focus-within:bg-white focus-within:ring-1 focus-within:ring-primary/20 transition shadow-2xs"
                          title="Line total amount (Edit directly to adjust unit rate)"
                        >
                          <span className="text-primary/70 text-xs font-semibold select-none">Rs.</span>
                          <input
                            type="number"
                            step="any"
                            min="0"
                            value={rowAmount ? Number(rowAmount.toFixed(2)) : ""}
                            onChange={(e) => {
                              const val = e.target.value === "" ? 0 : Number(e.target.value);
                              handleAmountChange(index, val);
                            }}
                            onFocus={(e) => e.target.select()}
                            placeholder="0.00"
                            className="w-full text-right bg-transparent focus:outline-none font-black text-primary text-sm [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none placeholder:text-primary/40"
                          />
                        </div>
                      </td>
                      <td className="px-4 py-4 text-center align-top pt-4">
                        <button type="button" onClick={() => remove(index)} className="text-red-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded-lg transition" title="Delete row">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <button type="button" onClick={() => append({ id: Date.now().toString(), code: "", productName: "", qty: 1, rate: 0, amount: 0 })} className="mt-4 px-4 py-2 border border-primary text-primary rounded-lg text-sm font-bold hover:bg-primary/5 transition flex items-center">
            <Plus className="w-4 h-4 mr-1" /> Add Row
          </button>
        </div>

        <div className="p-8 md:p-10 border-t border-slate-200 bg-slate-50 flex flex-col lg:flex-row gap-10">
          <div className="flex-1 space-y-8">
            <div>
              <label className="block text-sm font-bold text-slate-900 mb-3">Notes</label>
              <textarea {...form.register("notes")} rows={4} className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary resize-none text-sm bg-white" placeholder="Enter notes..." />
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
                  <label key={method.id} className={`relative flex flex-col items-center justify-center p-4 border rounded-xl cursor-pointer transition-all ${watch("paymentMethod") === method.id ? 'border-primary bg-primary/5 shadow-sm text-primary ring-1 ring-primary' : 'border-slate-200 bg-white hover:border-primary/50 text-slate-600'}`}>
                    <input type="radio" value={method.id} checked={watch("paymentMethod") === method.id} onChange={() => handlePaymentMethodChange(method.id)} className="sr-only" />
                    <span className="text-sm font-bold mt-1 text-center">{method.label}</span>
                    {watch("paymentMethod") === method.id && <CheckCircle className="absolute top-2 right-2 w-4 h-4 text-primary" />}
                  </label>
                ))}
              </div>
            </div>
          </div>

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
                    <select {...form.register("discountType")} className="px-2 py-1.5 bg-slate-50 border-r border-slate-300 text-slate-700 focus:outline-none">
                      <option value="percentage">%</option>
                      <option value="amount">Rs</option>
                    </select>
                    <input type="number" step="0.01" {...form.register("discountValue")} className="w-full px-2 py-1.5 focus:outline-none text-right" />
                  </div>
                  <span className="w-24 text-right text-danger font-medium">- Rs. {(watch("discountAmount") || 0).toLocaleString(undefined, {minimumFractionDigits:2})}</span>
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
