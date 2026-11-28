"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { 
  Save, ArrowLeft, ArrowDownLeft, ArrowUpRight, 
  User, Building2, Wallet, Landmark, CreditCard
} from "lucide-react";

import { createPayment } from "@/lib/services/payments";
import { listenCustomers } from "@/lib/services/customers";
import { listenBanks } from "@/lib/services/banks";
import { listenSuppliers } from "@/lib/services/suppliers";
import { Customer, BankAccount, PaymentMethod, Supplier } from "@/types";

function CreatePaymentForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefilledInvoiceId = searchParams.get('invoiceId') || '';
  const prefilledCustomerId = searchParams.get('customerId') || '';
  const prefilledSupplierId = searchParams.get('supplierId') || '';
  const prefilledPurchaseId = searchParams.get('purchaseId') || '';
  const prefilledType = searchParams.get('type') || (prefilledSupplierId || prefilledPurchaseId ? 'out' : 'in');

  const [loading, setLoading] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [suppliersList, setSuppliersList] = useState<Supplier[]>([]);
  const [banks, setBanks] = useState<BankAccount[]>([]);
  
  const [paymentType, setPaymentType] = useState<"in" | "out">(prefilledType === "out" ? "out" : "in");
  const [category, setCategory] = useState<string>(prefilledType === "out" ? "Supplier Payment" : "Customer Payment");
  
  const [formData, setFormData] = useState({
    partyType: (prefilledType === "out" ? "supplier" : "customer") as "customer" | "supplier" | "other",
    partyId: prefilledCustomerId || prefilledSupplierId || "",
    partyName: "",
    invoiceId: prefilledInvoiceId,
    purchaseId: prefilledPurchaseId,
    amount: 0,
    paymentMethod: "cash" as PaymentMethod,
    bankId: "",
    chequeNumber: "",
    reference: "",
    note: "",
    paymentDate: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    const unsubC = listenCustomers(setCustomers);
    const unsubS = listenSuppliers(setSuppliersList);
    const unsubB = listenBanks(b => setBanks(b.filter(x => x.status === 'active')));
    return () => { unsubC(); unsubS(); unsubB(); };
  }, []);

  // Update defaults when switching payment type
  const handleTypeChange = (newType: "in" | "out") => {
    setPaymentType(newType);
    if (newType === "in") {
      setFormData(prev => ({
        ...prev,
        partyType: "customer",
        partyId: prefilledCustomerId || "",
        purchaseId: "",
      }));
      setCategory("Customer Payment");
    } else {
      setFormData(prev => ({
        ...prev,
        partyType: "supplier",
        partyId: prefilledSupplierId || "",
        invoiceId: "",
      }));
      setCategory("Supplier Payment");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.amount <= 0) {
      alert("Please enter a valid amount greater than 0");
      return;
    }
    if (formData.paymentMethod === 'bank' && !formData.bankId) {
      alert("Please select a bank account");
      return;
    }
    if (formData.paymentMethod === 'cheque' && !formData.chequeNumber) {
      alert("Please enter the cheque number");
      return;
    }

    setLoading(true);
    try {
      let finalPartyName = formData.partyName.trim();
      if (formData.partyType === "customer") {
        const c = customers.find(x => x.id === formData.partyId);
        if (c) {
          finalPartyName = c.name || c.companyName || "Customer";
        }
        if (!finalPartyName && !formData.partyId) {
          alert("Please select a customer");
          setLoading(false);
          return;
        }
      } else if (formData.partyType === "supplier") {
        const s = suppliersList.find(x => x.id === formData.partyId);
        if (s) {
          finalPartyName = s.companyName || s.name || "Supplier";
        }
        if (!finalPartyName && !formData.partyId) {
          alert("Please select a supplier");
          setLoading(false);
          return;
        }
      } else {
        if (!finalPartyName) {
          alert("Please specify the party or payee name");
          setLoading(false);
          return;
        }
      }

      let validDate = new Date().toISOString();
      if (formData.paymentDate) {
        const p = new Date(formData.paymentDate);
        if (!isNaN(p.getTime())) validDate = p.toISOString();
      }

      const created = await createPayment({
        ...formData,
        paymentType,
        category,
        partyName: finalPartyName,
        paymentDate: validDate,
      });

      if (created?.id) {
        router.push(`/payments/${created.id}`);
      } else {
        router.push("/payments");
      }
    } catch (error) {
      console.error(error);
      alert("Failed to record payment. Please check your inputs.");
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-16">
      <div className="flex items-center gap-4">
        <button 
          onClick={() => router.back()} 
          className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 transition"
        >
          <ArrowLeft className="w-5 h-5 text-slate-600" />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Record Payment</h2>
          <p className="text-sm text-slate-500">Record money coming in or going out of the business</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        {/* Type Selector (Payment In vs Payment Out) */}
        <div className="p-6 border-b border-slate-100 bg-slate-50/50">
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
            Payment Direction *
          </label>
          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => handleTypeChange("in")}
              className={`p-4 rounded-xl border text-left flex items-start gap-3 transition ${
                paymentType === "in"
                  ? "border-emerald-600 bg-emerald-50/50 shadow-sm ring-2 ring-emerald-600/20"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className={`p-2 rounded-lg ${paymentType === "in" ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-600"}`}>
                <ArrowDownLeft className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-slate-900 text-sm">Payment In</div>
                <div className="text-xs text-slate-500 mt-0.5">Money received by the business (Customer, Income)</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleTypeChange("out")}
              className={`p-4 rounded-xl border text-left flex items-start gap-3 transition ${
                paymentType === "out"
                  ? "border-rose-600 bg-rose-50/50 shadow-sm ring-2 ring-rose-600/20"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className={`p-2 rounded-lg ${paymentType === "out" ? "bg-rose-600 text-white" : "bg-slate-100 text-slate-600"}`}>
                <ArrowUpRight className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-slate-900 text-sm">Payment Out</div>
                <div className="text-xs text-slate-500 mt-0.5">Money paid out (Supplier, Refund, Expense)</div>
              </div>
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Category / Purpose */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Payment Category *</label>
              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  if (e.target.value === "Customer Refund") {
                    setFormData(prev => ({ ...prev, partyType: "customer" }));
                  } else if (e.target.value === "Supplier Payment") {
                    setFormData(prev => ({ ...prev, partyType: "supplier" }));
                  } else if (e.target.value === "Business Expense" || e.target.value === "Other Income") {
                    setFormData(prev => ({ ...prev, partyType: "other" }));
                  }
                }}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl outline-none bg-white text-sm focus:ring-2 focus:ring-primary focus:border-primary font-medium"
              >
                {paymentType === "in" ? (
                  <>
                    <option value="Customer Payment">Customer Payment (Invoice / Order)</option>
                    <option value="Sales Return Settlement">Sales Return Settlement</option>
                    <option value="Other Income">Other Income / Payment Received</option>
                  </>
                ) : (
                  <>
                    <option value="Supplier Payment">Supplier Payment (Purchase Bill)</option>
                    <option value="Customer Refund">Customer Refund</option>
                    <option value="Business Expense">Business Operating Expense</option>
                    <option value="Other Outgoing">Other Legitimate Outgoing</option>
                  </>
                )}
              </select>
            </div>

            {/* Payment Date */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Payment Date *</label>
              <input 
                type="date" 
                required
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl outline-none text-sm focus:ring-2 focus:ring-primary focus:border-primary font-medium"
                value={formData.paymentDate}
                onChange={e => setFormData({...formData, paymentDate: e.target.value})}
              />
            </div>

            {/* Party Selection */}
            {formData.partyType === 'customer' && (
              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Select Customer *</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <select 
                    required
                    className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-xl outline-none bg-white text-sm focus:ring-2 focus:ring-primary focus:border-primary"
                    value={formData.partyId}
                    onChange={e => setFormData({...formData, partyId: e.target.value})}
                    disabled={!!prefilledCustomerId}
                  >
                    <option value="">-- Choose Customer --</option>
                    {customers.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.phone ? `(${c.phone})` : ""} - Pending Due: Rs. {(c.pendingBalance || 0).toLocaleString()}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
            
            {formData.partyType === 'supplier' && (
              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Select Supplier *</label>
                <div className="relative">
                  <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <select 
                    required 
                    className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-xl outline-none bg-white text-sm focus:ring-2 focus:ring-primary focus:border-primary"
                    value={formData.partyId}
                    onChange={e => setFormData({...formData, partyId: e.target.value})}
                    disabled={!!prefilledSupplierId}
                  >
                    <option value="">-- Choose Supplier --</option>
                    {suppliersList.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.companyName || s.name} - Payable Due: Rs. {(s.pendingBalance || 0).toLocaleString()}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {formData.partyType === 'other' && (
              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Party / Recipient / Description *</label>
                <input 
                  type="text" 
                  required
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl outline-none text-sm focus:ring-2 focus:ring-primary focus:border-primary"
                  value={formData.partyName}
                  onChange={e => setFormData({...formData, partyName: e.target.value})}
                  placeholder="e.g. Electricity Bill, Shop Rent, Miscellaneous Vendor"
                />
              </div>
            )}

            {/* Related Invoice / Purchase Bill */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Invoice Number (Optional)</label>
              <input 
                type="text" 
                className={`w-full px-3.5 py-2.5 border border-slate-300 rounded-xl outline-none text-sm font-mono ${prefilledInvoiceId ? 'bg-slate-50 text-slate-500' : ''}`}
                value={formData.invoiceId}
                onChange={e => setFormData({...formData, invoiceId: e.target.value})}
                placeholder="e.g. INV-123456"
                readOnly={!!prefilledInvoiceId}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Purchase Bill ID (Optional)</label>
              <input 
                type="text" 
                className={`w-full px-3.5 py-2.5 border border-slate-300 rounded-xl outline-none text-sm font-mono ${prefilledPurchaseId ? 'bg-slate-50 text-slate-500' : ''}`}
                value={formData.purchaseId}
                onChange={e => setFormData({...formData, purchaseId: e.target.value})}
                placeholder="e.g. PUR-123456"
                readOnly={!!prefilledPurchaseId}
              />
            </div>
            
            {/* Amount */}
            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Payment Amount (Rs.) *</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-slate-400">Rs.</span>
                <input 
                  type="number" 
                  required
                  min="1"
                  step="any"
                  className={`w-full pl-12 pr-4 py-3 border border-slate-300 rounded-xl outline-none font-black text-2xl focus:ring-2 ${
                    paymentType === "in" 
                      ? "text-emerald-700 focus:ring-emerald-500 focus:border-emerald-500" 
                      : "text-rose-700 focus:ring-rose-500 focus:border-rose-500"
                  }`}
                  value={formData.amount || ''}
                  onChange={e => setFormData({...formData, amount: Number(e.target.value)})}
                  placeholder="0.00"
                />
              </div>
            </div>

            {/* Payment Method section */}
            <div className="md:col-span-2 pt-4 border-t border-slate-100">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
                Payment Method & Details *
              </label>
              
              <div className="grid grid-cols-3 gap-3 mb-4">
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, paymentMethod: "cash" })}
                  className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition ${
                    formData.paymentMethod === "cash"
                      ? "border-primary bg-primary/5 text-primary font-bold shadow-sm ring-1 ring-primary"
                      : "border-slate-200 text-slate-600 hover:border-slate-300"
                  }`}
                >
                  <Wallet className="w-5 h-5" />
                  <span className="text-xs">Cash</span>
                </button>

                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, paymentMethod: "bank" })}
                  className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition ${
                    formData.paymentMethod === "bank"
                      ? "border-primary bg-primary/5 text-primary font-bold shadow-sm ring-1 ring-primary"
                      : "border-slate-200 text-slate-600 hover:border-slate-300"
                  }`}
                >
                  <Landmark className="w-5 h-5" />
                  <span className="text-xs">Bank Transfer</span>
                </button>

                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, paymentMethod: "cheque" })}
                  className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition ${
                    formData.paymentMethod === "cheque"
                      ? "border-primary bg-primary/5 text-primary font-bold shadow-sm ring-1 ring-primary"
                      : "border-slate-200 text-slate-600 hover:border-slate-300"
                  }`}
                >
                  <CreditCard className="w-5 h-5" />
                  <span className="text-xs">Cheque</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {formData.paymentMethod === 'bank' && (
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1.5">Select Bank Account *</label>
                    <select 
                      required
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl outline-none bg-white text-sm focus:ring-2 focus:ring-primary focus:border-primary"
                      value={formData.bankId}
                      onChange={e => setFormData({...formData, bankId: e.target.value})}
                    >
                      <option value="">-- Choose Bank Account --</option>
                      {banks.map(b => (
                        <option key={b.id} value={b.id}>
                          {b.name} ({b.accountNumber ? `••••${b.accountNumber.slice(-4)}` : 'Main'} - Bal: Rs. {(b.currentBalance || 0).toLocaleString()})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {formData.paymentMethod === 'cheque' && (
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1.5">Cheque Number *</label>
                    <input 
                      type="text" 
                      required
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl outline-none font-mono text-sm focus:ring-2 focus:ring-primary focus:border-primary"
                      value={formData.chequeNumber}
                      onChange={e => setFormData({...formData, chequeNumber: e.target.value})}
                      placeholder="e.g. CHQ-990812"
                    />
                  </div>
                )}

                <div className={formData.paymentMethod === 'cash' ? 'md:col-span-2' : ''}>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">Transaction Reference</label>
                  <input 
                    type="text" 
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl outline-none text-sm font-mono focus:ring-2 focus:ring-primary focus:border-primary"
                    placeholder="e.g. UTR-192834, Slip #402"
                    value={formData.reference}
                    onChange={e => setFormData({...formData, reference: e.target.value})}
                  />
                </div>
              </div>
            </div>

            {/* Note / Memo */}
            <div className="md:col-span-2 pt-4 border-t border-slate-100">
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Notes & Remarks</label>
              <textarea 
                rows={2}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl outline-none resize-none text-sm focus:ring-2 focus:ring-primary focus:border-primary"
                placeholder="Optional notes, terms, or remarks..."
                value={formData.note}
                onChange={e => setFormData({...formData, note: e.target.value})}
              />
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="p-4 sm:p-5 border-t border-slate-200/80 bg-slate-50 flex items-center justify-between">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-4 py-2 border border-slate-300 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
          >
            Cancel
          </button>
          
          <button 
            type="submit" 
            disabled={loading}
            className="bg-primary text-white px-8 py-2.5 rounded-xl font-bold hover:bg-[#003818] transition flex items-center shadow-md disabled:opacity-50 text-sm"
          >
            {loading ? (
              <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></span>
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            Save Payment Record
          </button>
        </div>
      </form>
    </div>
  );
}

export default function CreatePaymentPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-slate-500">Loading payment form...</div>}>
      <CreatePaymentForm />
    </Suspense>
  );
}
