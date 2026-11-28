"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { invoiceFormSchema, InvoiceFormValues } from "@/lib/validations/invoice";
import { createInvoice } from "@/lib/services/invoices";
import { listenCustomers } from "@/lib/services/customers";
import { listenProducts } from "@/lib/services/products";
import { listenBanks } from "@/lib/services/banks";
import { Customer, Product, BankAccount } from "@/types";
import {
  Plus, Trash2, Copy, Calendar,
  MapPin, Phone, Mail, FileText, CheckCircle, RotateCcw, Save, Eye,
  AlertCircle
} from "lucide-react";
import CustomerDropdown from "@/components/invoices/CustomerDropdown";
import ProductDropdown from "@/components/invoices/ProductDropdown";

export default function InvoiceCreatePage() {
  const router = useRouter();

  // Data State
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [loading, setLoading] = useState(false);
  const [showCompanyHeader, setShowCompanyHeader] = useState(false);
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [showPreview, setShowPreview] = useState(false);

  // Form Setup
  const form = useForm<InvoiceFormValues>({
    resolver: zodResolver(invoiceFormSchema) as any, // eslint-disable-line @typescript-eslint/no-explicit-any
    defaultValues: {
      invoiceNo: "",
      prefix: "INV-",
      customerId: "",
      customerName: "",
      customerPhone: "",
      customerEmail: "",
      customerAddress: "",
      invoiceDate: new Date().toISOString().split("T")[0],
      dueDate: "",
      paymentTerms: "Due on Receipt",
      items: [
        { id: "1", code: "", productName: "", qty: 1, rate: 0, amount: 0 },
        { id: "2", code: "", productName: "", qty: 1, rate: 0, amount: 0 },
        { id: "3", code: "", productName: "", qty: 1, rate: 0, amount: 0 },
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
      notes: "",
    },
  });

  const { control, handleSubmit, watch, setValue, getValues, formState: { errors } } = form;

  const { fields, append, remove, insert } = useFieldArray({
    control,
    name: "items",
  });

  // useWatch for REAL-TIME reactivity on items (triggers re-render on every keystroke)
  const watchedItems = useWatch({ control, name: "items" });
  const watchedDiscountType = useWatch({ control, name: "discountType" });
  const watchedDiscountValue = useWatch({ control, name: "discountValue" });
  const watchedAdvance = useWatch({ control, name: "advance" });

  // Load Initial Data
  useEffect(() => {
    const unsubC = listenCustomers(setCustomers);
    const unsubP = listenProducts(setProducts);
    const unsubB = listenBanks((b) => setBanks(b.filter((x) => x.status === "active")));

    return () => { unsubC(); unsubP(); unsubB(); };
  }, []);

  // REAL-TIME Auto-calculation computed instantaneously on every render frame
  const computedSubTotal = (watchedItems || []).reduce((sum, item) => {
    return sum + (Number(item?.qty) || 0) * (Number(item?.rate) || 0);
  }, 0);

  const dv = Number(watchedDiscountValue) || 0;
  let computedDiscountAmount = 0;
  if (watchedDiscountType === "percentage") {
    computedDiscountAmount = computedSubTotal * (dv / 100);
  } else {
    computedDiscountAmount = dv;
  }
  if (computedDiscountAmount > computedSubTotal) computedDiscountAmount = computedSubTotal;

  const computedTotal = Math.max(0, computedSubTotal - computedDiscountAmount);
  const adv = Number(watchedAdvance) || 0;
  const computedPaidAmount = Math.min(adv, computedTotal);
  const computedDueAmount = Math.max(0, computedTotal - computedPaidAmount);

  // Sync to form state so validation and data submission always match
  useEffect(() => {
    const curSub = getValues("subTotal");
    const curDisc = getValues("discountAmount");
    const curTot = getValues("total");
    const curPaid = getValues("paidAmount");
    const curDue = getValues("dueAmount");

    if (curSub !== computedSubTotal) setValue("subTotal", computedSubTotal);
    if (curDisc !== computedDiscountAmount) setValue("discountAmount", computedDiscountAmount);
    if (curTot !== computedTotal) setValue("total", computedTotal);
    if (curPaid !== computedPaidAmount) setValue("paidAmount", computedPaidAmount);
    if (curDue !== computedDueAmount) setValue("dueAmount", computedDueAmount);
  }, [computedSubTotal, computedDiscountAmount, computedTotal, computedPaidAmount, computedDueAmount, setValue, getValues]);

  // Handlers
  const handleCustomerChange = (customerId: string) => {
    const cust = customers.find((c) => c.id === customerId);
    if (cust) {
      setValue("customerId", cust.id!);
      setValue("customerName", cust.companyName || cust.name);
      setValue("customerPhone", cust.phone || "");
      setValue("customerEmail", cust.email || "");
      setValue("customerAddress", cust.address || "");
    }
  };

  const handleProductSelect = (index: number, productId: string) => {
    const prod = products.find((p) => p.id === productId);
    if (prod) {
      const salePrice = Number(prod.salePrice) || 0;
      const currentQty = Number(getValues(`items.${index}.qty`)) || 1;
      const rowAmount = currentQty * salePrice;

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
      setValue(`items.${index}.amount`, rowAmount, { shouldDirty: true });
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

  const handlePaymentMethodChange = (method: string) => {
    setValue("paymentMethod", method as any); // eslint-disable-line @typescript-eslint/no-explicit-any
    if (method !== "bank") setValue("bankId", "");
    if (method !== "cheque") setValue("chequeNumber", "");
  };

  // SAVE handler with proper error logging
  const onSubmit = async (data: InvoiceFormValues) => {
    setFormErrors([]);

    // Filter empty rows (rows without product name)
    const validItems = data.items.filter((item) => item.productName && item.productName.trim() !== "");
    if (validItems.length === 0) {
      setFormErrors(["Please add at least one item with a product name."]);
      return;
    }
    data.items = validItems;

    let status: "paid" | "partial" | "pending" | "overdue" = "pending";
    if (Number(computedDueAmount) <= 0) status = "paid";
    else if (Number(computedPaidAmount) > 0) status = "partial";

    if (data.paymentMethod === "bank" && data.bankId) {
      const b = banks.find((x) => x.id === data.bankId);
      if (b) data.bankName = b.name;
    }

    setLoading(true);
    try {
      await createInvoice({
        ...data,
        subTotal: computedSubTotal,
        discountValue: Number(data.discountValue) || 0,
        discountAmount: computedDiscountAmount,
        advance: Number(data.advance) || 0,
        total: computedTotal,
        paidAmount: computedPaidAmount,
        dueAmount: computedDueAmount,
        items: data.items.map(item => ({
          ...item,
          qty: Number(item.qty) || 1,
          rate: Number(item.rate) || 0,
          amount: (Number(item.qty) || 1) * (Number(item.rate) || 0),
        })),
        status,
        showCompanyHeader,
        isDeleted: false,
      } as any); // eslint-disable-line @typescript-eslint/no-explicit-any

      router.push("/invoices");
    } catch (e) {
      console.error("Invoice creation error:", e);
      setFormErrors(["Failed to create invoice: " + (e instanceof Error ? e.message : "Unknown error")]);
      setLoading(false);
    }
  };

  // Error handler — shows which fields failed validation
  const onFormError = (errors: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    console.log("Form validation errors:", errors);
    const msgs: string[] = [];
    if (errors.invoiceNo) msgs.push("Invoice number is required");
    if (errors.customerId) msgs.push("Please select a customer");
    if (errors.invoiceDate) msgs.push("Invoice date is required");
    if (errors.items) msgs.push("Check your items — make sure at least one has a product name");
    if (errors.bankId) msgs.push(errors.bankId.message || "Bank is required");
    if (errors.chequeNumber) msgs.push(errors.chequeNumber.message || "Cheque number required");
    setFormErrors(msgs.length > 0 ? msgs : ["Please fill in all required fields"]);
  };

  // Preview handler — opens preview modal directly
  const handlePreview = () => {
    setShowPreview(true);
  };

  // Computed values for display aliases
  const displaySubTotal = computedSubTotal;
  const displayDiscountAmount = computedDiscountAmount;
  const displayTotal = computedTotal;
  const displayDueAmount = computedDueAmount;

  return (
    <div className="max-w-[1200px] mx-auto pb-20">
      {/* Top Header Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Create Invoice</h2>
        </div>
        <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => { form.reset(); setFormErrors([]); }}
            className="flex-1 sm:flex-initial px-3 sm:px-4 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl text-sm font-medium hover:bg-slate-50 transition flex items-center justify-center"
          >
            <RotateCcw className="w-4 h-4 mr-1.5" /> Reset
          </button>
          <button
            type="button"
            onClick={handlePreview}
            className="flex-1 sm:flex-initial px-3 sm:px-4 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl text-sm font-medium hover:bg-slate-50 transition flex items-center justify-center"
          >
            <Eye className="w-4 h-4 mr-1.5" /> Preview
          </button>
          <button
            type="button"
            onClick={handleSubmit(onSubmit, onFormError)}
            disabled={loading}
            className="flex-1 sm:flex-initial px-4 sm:px-6 py-2.5 bg-primary text-white rounded-xl text-sm font-bold hover:bg-[#003818] transition flex items-center justify-center shadow-md disabled:opacity-50"
          >
            {loading ? (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></span>
            ) : (
              <Save className="w-4 h-4 mr-1.5" />
            )}
            {loading ? "Saving..." : "Save Invoice"}
          </button>
        </div>
      </div>

      {/* Form Errors Display */}
      {formErrors.length > 0 && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-xl">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-red-700 text-sm">Please fix the following errors:</p>
              <ul className="mt-1 list-disc list-inside text-red-600 text-sm space-y-0.5">
                {formErrors.map((err, i) => <li key={i}>{err}</li>)}
              </ul>
            </div>
          </div>
        </div>
      )}

      <form className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-visible" onSubmit={(e) => e.preventDefault()}>
        {/* Invoice Header Section */}
        <div className="p-5 sm:p-8 md:p-10 border-b border-slate-200 flex flex-col md:flex-row justify-between items-start gap-6 md:gap-8">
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
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">Tailor Fashion</h1>
                <p className="text-slate-600 font-medium text-xs sm:text-sm">
                  Tailor Fashion | No-123/9 - 2nd Cross Street, Pettah Colombo-11
                </p>
                <p className="text-slate-600 font-medium text-xs sm:text-sm">
                  +92 300 1234567 | <a href="mailto:info@tailorfashion.com" className="text-primary hover:underline">info@tailorfashion.com</a>
                </p>
              </div>
            ) : (
              <div className="p-3 border border-dashed border-slate-200 rounded-xl bg-slate-50/60 print:hidden text-xs text-slate-400">
                Company header removed by default (stationery format). Toggle above to show company name.
              </div>
            )}
          </div>

          <div className="w-full md:w-[420px]">
            <h2 className="text-3xl sm:text-5xl font-bold text-primary text-right mb-4 sm:mb-6 tracking-tight">INVOICE</h2>
            <div className="space-y-2 sm:space-y-3">
              {/* Invoice No */}
              <div className="flex items-center">
                <div className="w-28 sm:w-40 flex items-center justify-between text-slate-600 font-bold text-xs sm:text-sm bg-primary/5 px-2 sm:px-3 py-2 rounded-l-lg border border-r-0 border-primary/20">
                  <div className="flex items-center gap-1 sm:gap-2"><FileText className="w-3 h-3 sm:w-4 sm:h-4 text-primary" /> Invoice No.</div>
                  <span>:</span>
                </div>
                <div className="flex-1 flex relative">
                  <span className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 text-xs sm:text-sm font-bold text-primary z-10">INV-</span>
                  <input type="text" {...form.register("invoiceNo")}
                    className={`w-full pl-10 sm:pl-12 pr-3 py-2 border rounded-r-lg text-sm font-medium focus:outline-none focus:ring-1 focus:ring-primary ${errors.invoiceNo ? "border-red-500" : "border-slate-300"}`}
                    placeholder="e.g. 001"
                  />
                </div>
              </div>
              {/* Invoice Date */}
              <div className="flex items-center">
                <div className="w-28 sm:w-40 flex items-center justify-between text-slate-600 font-bold text-xs sm:text-sm bg-primary/5 px-2 sm:px-3 py-2 rounded-l-lg border border-r-0 border-primary/20">
                  <div className="flex items-center gap-1 sm:gap-2"><Calendar className="w-3 h-3 sm:w-4 sm:h-4 text-primary" /> Invoice Date</div>
                  <span>:</span>
                </div>
                <div className="flex-1">
                  <input type="date" {...form.register("invoiceDate")} className="w-full px-3 py-2 border border-slate-300 rounded-r-lg text-sm font-medium focus:outline-none focus:ring-1 focus:ring-primary text-slate-700" />
                </div>
              </div>
              {/* Due Date */}
              <div className="flex items-center">
                <div className="w-28 sm:w-40 flex items-center justify-between text-slate-600 font-bold text-xs sm:text-sm bg-primary/5 px-2 sm:px-3 py-2 rounded-l-lg border border-r-0 border-primary/20">
                  <div className="flex items-center gap-1 sm:gap-2"><Calendar className="w-3 h-3 sm:w-4 sm:h-4 text-primary" /> Due Date (Opt)</div>
                  <span>:</span>
                </div>
                <div className="flex-1">
                  <input type="date" {...form.register("dueDate")} className="w-full px-3 py-2 border border-slate-300 rounded-r-lg text-sm font-medium focus:outline-none focus:ring-1 focus:ring-primary text-slate-700" />
                </div>
              </div>
              {/* Terms */}
              <div className="flex items-center">
                <div className="w-28 sm:w-40 flex items-center justify-between text-slate-600 font-bold text-xs sm:text-sm bg-primary/5 px-2 sm:px-3 py-2 rounded-l-lg border border-r-0 border-primary/20">
                  <div className="flex items-center gap-1 sm:gap-2"><CheckCircle className="w-3 h-3 sm:w-4 sm:h-4 text-primary" /> Terms</div>
                  <span>:</span>
                </div>
                <div className="flex-1">
                  <select {...form.register("paymentTerms")} className="w-full px-3 py-2 border border-slate-300 rounded-r-lg text-sm font-medium focus:outline-none focus:ring-1 focus:ring-primary text-slate-700 bg-white">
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
        <div className="p-5 sm:p-8 md:p-10 border-b border-slate-200 bg-slate-50/50">
          <div className="flex flex-col md:flex-row gap-6 md:gap-8">
            <div className="flex-1 max-w-md">
              <label className="block text-sm font-bold text-primary mb-3">Customer</label>
              <CustomerDropdown customers={customers} value={watch("customerId")} onChange={handleCustomerChange} error={errors.customerId?.message} />
            </div>
            {watch("customerId") && (
              <div className="flex-1 md:pl-8 md:border-l border-slate-200">
                <div className="space-y-2 sm:space-y-3 mt-2 md:mt-8">
                  {watch("customerPhone") && <div className="flex items-center gap-3 text-sm text-slate-600"><Phone className="w-4 h-4 text-primary shrink-0" /> {watch("customerPhone")}</div>}
                  {watch("customerEmail") && <div className="flex items-center gap-3 text-sm text-slate-600"><Mail className="w-4 h-4 text-primary shrink-0" /> {watch("customerEmail")}</div>}
                  {watch("customerAddress") && <div className="flex items-center gap-3 text-sm text-slate-600"><MapPin className="w-4 h-4 text-primary shrink-0" /> {watch("customerAddress")}</div>}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Items Section */}
        <div className="p-5 sm:p-8 md:p-10">
          {/* Desktop Table */}
          <div className="hidden sm:block">
            <div className="rounded-xl border border-slate-200 overflow-visible">
              <table className="w-full text-left text-sm min-w-[760px]">
                <thead>
                  <tr className="bg-primary text-white">
                    <th className="px-3 py-3 font-bold w-10 text-center">#</th>
                    <th className="px-3 py-3 font-bold">Product</th>
                    <th className="px-3 py-3 font-bold w-28">Code / SKU</th>
                    <th className="px-3 py-3 font-bold w-36 text-center">Qty</th>
                    <th className="px-3 py-3 font-bold w-32 text-right">Rate</th>
                    <th className="px-3 py-3 font-bold w-36 text-right">Amount</th>
                    <th className="px-3 py-3 font-bold w-14 text-center"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {fields.map((field, index) => {
                    const rowAmount = (Number(watchedItems?.[index]?.qty) || 0) * (Number(watchedItems?.[index]?.rate) || 0);
                    return (
                      <tr key={field.id} className="hover:bg-slate-50/50 transition group focus-within:z-30 relative">
                        <td className="px-3 py-3 text-center font-medium text-slate-400 text-xs">{index + 1}</td>
                        <td className="px-3 py-3 relative focus-within:z-40 overflow-visible">
                          <div className="flex items-start gap-2.5">
                            <div className="w-10 h-10 rounded-lg border border-slate-200 overflow-hidden bg-white shrink-0 flex items-center justify-center text-[10px] text-slate-400 mt-0.5 shadow-2xs">
                              {watch(`items.${index}.productImage`) ? (
                                <img src={watch(`items.${index}.productImage`)} className="w-full h-full object-cover" alt="" />
                              ) : (
                                "IMG"
                              )}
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
                        <td className="px-3 py-3 align-top pt-3.5">
                          <input
                            {...form.register(`items.${index}.code`)}
                            className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 font-mono focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition shadow-2xs"
                            placeholder="SKU"
                          />
                        </td>
                        <td className="px-3 py-3 align-top pt-3.5">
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
                            >
                              -
                            </button>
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
                            >
                              +
                            </button>
                          </div>
                          <div className="text-center mt-1">
                            <span className="text-[10px] font-medium text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                              {watch(`items.${index}.unit`) || "Unit"}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-3 align-top pt-3.5">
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
                        <td className="px-3 py-3 align-top pt-3.5">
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
                        <td className="px-3 py-3 text-center align-top pt-4">
                          <div className="flex items-center justify-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => insert(index + 1, { ...getValues(`items.${index}`), id: Date.now().toString() })}
                              className="text-primary hover:bg-primary/10 p-1.5 rounded-lg transition"
                              title="Duplicate row"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => fields.length > 1 && remove(index)}
                              className="text-red-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded-lg transition"
                              title="Delete row"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card View */}
          <div className="sm:hidden space-y-3">
            {fields.map((field, index) => {
              const rowAmount = (Number(watchedItems?.[index]?.qty) || 0) * (Number(watchedItems?.[index]?.rate) || 0);
              return (
                <div key={field.id} className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500">Item #{index + 1}</span>
                    <button type="button" onClick={() => fields.length > 1 && remove(index)} className="text-red-400 hover:bg-red-50 p-1.5 rounded transition"><Trash2 className="w-4 h-4" /></button>
                  </div>
                  <div className="relative overflow-visible">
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
                      className="w-full text-xs text-slate-600 bg-white border border-slate-200 rounded-md px-2 py-1 focus:border-slate-300 focus:outline-none placeholder:text-slate-400 placeholder:italic transition mt-1.5"
                      placeholder="+ Add item note / description (optional)"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 mb-1 block">QTY</label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        {...form.register(`items.${index}.qty`)}
                        onChange={(e) => handleQtyChange(index, e.target.value === "" ? 0 : Number(e.target.value))}
                        onFocus={(e) => e.target.select()}
                        className="w-full px-2 py-1.5 border border-slate-300 bg-white rounded-lg text-sm text-center font-bold focus:outline-none focus:border-primary [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 mb-1 block">RATE</label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        {...form.register(`items.${index}.rate`)}
                        onChange={(e) => handleRateChange(index, e.target.value === "" ? 0 : Number(e.target.value))}
                        onFocus={(e) => e.target.select()}
                        className="w-full px-2 py-1.5 border border-slate-300 bg-white rounded-lg text-sm text-right font-semibold focus:outline-none focus:border-primary [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 mb-1 block">AMOUNT</label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={rowAmount ? Number(rowAmount.toFixed(2)) : ""}
                        onChange={(e) => handleAmountChange(index, e.target.value === "" ? 0 : Number(e.target.value))}
                        onFocus={(e) => e.target.select()}
                        placeholder="0.00"
                        className="w-full px-2 py-1.5 bg-primary/5 border border-primary/20 rounded-lg text-sm text-right font-bold text-primary focus:bg-white focus:outline-none focus:border-primary [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <button type="button" onClick={() => append({ id: Date.now().toString(), code: "", productName: "", qty: 1, rate: 0, amount: 0 })} className="mt-4 px-4 py-2 border border-primary text-primary rounded-xl text-sm font-bold hover:bg-primary/5 transition flex items-center">
            <Plus className="w-4 h-4 mr-1" /> Add Row
          </button>
        </div>

        {/* Bottom Section: Notes & Totals */}
        <div className="p-5 sm:p-8 md:p-10 border-t border-slate-200 bg-slate-50 flex flex-col lg:flex-row gap-6 lg:gap-10">
          {/* Notes & Payment Method */}
          <div className="flex-1 space-y-6">
            <div>
              <label className="block text-sm font-bold text-slate-900 mb-2">Notes</label>
              <textarea {...form.register("notes")} rows={3} className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none text-sm bg-white transition" placeholder="Enter notes (optional)..." />
            </div>
            <div>
              <label className="block text-sm font-bold text-primary mb-3">Payment Method</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[{ id: "cash", label: "Cash" }, { id: "bank", label: "Bank" }, { id: "cheque", label: "Cheque" }, { id: "credit", label: "Credit" }].map((m) => (
                  <label key={m.id} className={`relative flex items-center justify-center p-3 border-2 rounded-xl cursor-pointer transition-all ${watch("paymentMethod") === m.id ? "border-primary bg-primary/5 text-primary" : "border-slate-200 bg-white hover:border-primary/40 text-slate-500"}`}>
                    <input type="radio" name="paymentMethod" value={m.id} checked={watch("paymentMethod") === m.id} onChange={() => handlePaymentMethodChange(m.id)} className="sr-only" />
                    <span className="text-xs font-bold">{m.label}</span>
                    {watch("paymentMethod") === m.id && <CheckCircle className="absolute top-1 right-1 w-3 h-3 text-primary" />}
                  </label>
                ))}
              </div>
              {watch("paymentMethod") === "bank" && (
                <div className="mt-3 bg-white p-3 rounded-xl border border-slate-200">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Select Bank *</label>
                  <select {...form.register("bankId")} className={`w-full px-3 py-2 border rounded-lg text-sm bg-white focus:outline-none focus:border-primary ${errors.bankId ? "border-red-500" : "border-slate-300"}`}>
                    <option value="">-- Choose Bank --</option>
                    {banks.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
              )}
              {watch("paymentMethod") === "cheque" && (
                <div className="mt-3 bg-white p-3 rounded-xl border border-slate-200">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Cheque Number *</label>
                  <input {...form.register("chequeNumber")} type="text" placeholder="e.g. 000123" className={`w-full px-3 py-2 border rounded-lg text-sm bg-white focus:outline-none focus:border-primary ${errors.chequeNumber ? "border-red-500" : "border-slate-300"}`} />
                </div>
              )}
            </div>
          </div>

          {/* Totals Box */}
          <div className="w-full lg:w-[380px]">
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
              <div className="p-4 sm:p-5 space-y-3 text-sm font-medium text-slate-700">
                <div className="flex justify-between items-center">
                  <span>Sub Total</span>
                  <span className="font-bold text-slate-900">Rs. {displaySubTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 sm:gap-3">
                  <span className="shrink-0">Discount</span>
                  <div className="flex flex-1 w-full gap-0 border border-slate-200 rounded-lg overflow-hidden bg-white focus-within:border-primary">
                    <select {...form.register("discountType")} className="px-2 py-1.5 bg-slate-50 border-r border-slate-200 text-slate-700 focus:outline-none text-xs w-14">
                      <option value="percentage">%</option>
                      <option value="amount">Rs</option>
                    </select>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      {...form.register("discountValue")}
                      onFocus={(e) => e.target.select()}
                      className="w-full px-2 py-1.5 focus:outline-none text-right text-sm font-semibold text-slate-900 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                  </div>
                  <span className="text-danger font-medium text-xs whitespace-nowrap">- Rs. {displayDiscountAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 sm:gap-3">
                  <span className="shrink-0">Advance</span>
                  <div className="flex flex-1 w-full border border-slate-200 rounded-lg overflow-hidden bg-white focus-within:border-primary px-2">
                    <span className="text-slate-400 py-1.5 text-xs self-center">Rs.</span>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      {...form.register("advance")}
                      onFocus={(e) => e.target.select()}
                      className="w-full py-1.5 focus:outline-none text-right text-sm font-semibold text-slate-900 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                  </div>
                  <span className="w-20"></span>
                </div>
                <div className="pt-3 border-t border-slate-200 flex justify-between items-center text-base">
                  <span className="font-bold text-slate-900">Total</span>
                  <span className="text-xl font-bold text-primary">Rs. {displayTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
              </div>
              <div className="bg-primary/5 p-4 sm:p-5 border-t border-primary/10">
                <span className="text-xs font-bold text-primary block mb-1">Amount Due</span>
                <span className="text-2xl font-black text-primary">Rs. {displayDueAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* Preview Modal */}
      {showPreview && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-[100] p-4 backdrop-blur-sm" onClick={() => setShowPreview(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-8" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-slate-900">Invoice Preview</h3>
              <button onClick={() => setShowPreview(false)} className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition text-sm font-medium">Close ✕</button>
            </div>
            <div className="space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="font-black text-lg text-slate-900">Tailor Fashion</h4>
                  <p className="text-xs text-slate-500">Trimming Store</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-primary text-lg">INV-{watch("invoiceNo")}</p>
                  <p className="text-xs text-slate-500">{watch("invoiceDate")}</p>
                </div>
              </div>
              <div className="bg-slate-50 p-3 rounded-lg"><p className="font-bold text-sm">{watch("customerName") || "No customer selected"}</p><p className="text-xs text-slate-500">{watch("customerPhone")}</p></div>
              <table className="w-full text-sm">
                <thead><tr className="border-b"><th className="text-left py-2 font-bold">Item</th><th className="text-center py-2 font-bold">Qty</th><th className="text-right py-2 font-bold">Rate</th><th className="text-right py-2 font-bold">Amount</th></tr></thead>
                <tbody>
                  {(watchedItems || []).filter(i => i.productName).map((item, i) => (
                    <tr key={i} className="border-b border-slate-100">
                      <td className="py-2 font-medium">{item.productName}</td>
                      <td className="py-2 text-center">{item.qty}</td>
                      <td className="py-2 text-right">Rs. {Number(item.rate).toLocaleString()}</td>
                      <td className="py-2 text-right font-bold text-primary">Rs. {(Number(item.qty) * Number(item.rate)).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="border-t pt-3 space-y-2 text-sm">
                <div className="flex justify-between"><span>Sub Total</span><span className="font-bold">Rs. {displaySubTotal.toLocaleString()}</span></div>
                {displayDiscountAmount > 0 && <div className="flex justify-between text-danger"><span>Discount</span><span>- Rs. {displayDiscountAmount.toLocaleString()}</span></div>}
                <div className="flex justify-between text-lg font-bold border-t pt-2"><span>Total</span><span className="text-primary">Rs. {displayTotal.toLocaleString()}</span></div>
                <div className="flex justify-between font-bold text-primary"><span>Amount Due</span><span className="text-xl">Rs. {displayDueAmount.toLocaleString()}</span></div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
