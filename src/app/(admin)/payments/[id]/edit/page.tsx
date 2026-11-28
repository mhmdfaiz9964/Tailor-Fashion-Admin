"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { 
  ArrowLeft, Save, Wallet, Landmark, CreditCard, 
  ArrowDownLeft, ArrowUpRight, FileText, User, Building2 
} from "lucide-react";
import { Payment, BankAccount, PaymentMethod } from "@/types";
import { getPayment, updatePayment } from "@/lib/services/payments";
import { listenBanks } from "@/lib/services/banks";

export default function EditPaymentPage() {
  const params = useParams();
  const router = useRouter();
  const paymentId = params.id as string;

  const [payment, setPayment] = useState<Payment | null>(null);
  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    amount: 0,
    paymentDate: new Date().toISOString().split("T")[0],
    category: "",
    paymentMethod: "cash" as PaymentMethod,
    bankId: "",
    chequeNumber: "",
    reference: "",
    note: "",
  });

  useEffect(() => {
    if (!paymentId) return;

    let isMounted = true;
    getPayment(paymentId).then((data) => {
      if (isMounted && data) {
        setPayment(data);
        setFormData({
          amount: Number(data.amount) || 0,
          paymentDate: data.paymentDate ? data.paymentDate.split("T")[0] : new Date().toISOString().split("T")[0],
          category: data.category || "",
          paymentMethod: (data.paymentMethod as PaymentMethod) || "cash",
          bankId: data.bankId || "",
          chequeNumber: data.chequeNumber || "",
          reference: data.reference || "",
          note: data.note || "",
        });
        setLoading(false);
      }
    });

    const unsubBanks = listenBanks(b => setBanks(b.filter(x => x.status === "active")));
    return () => {
      isMounted = false;
      unsubBanks();
    };
  }, [paymentId]);

  if (loading) {
    return (
      <div className="p-16 flex flex-col justify-center items-center text-slate-500 gap-3">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        <p className="text-sm font-medium">Loading payment record...</p>
      </div>
    );
  }

  if (!payment) {
    return (
      <div className="max-w-xl mx-auto p-12 text-center bg-white rounded-2xl border border-slate-200 mt-8 space-y-4">
        <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto">
          <FileText className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Payment Record Not Found</h2>
        <Link
          href="/payments"
          className="inline-flex items-center px-4 py-2 bg-primary text-white rounded-xl text-sm font-bold hover:bg-[#003818] transition"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Payments
        </Link>
      </div>
    );
  }

  const isPaymentIn = payment.paymentType === "in" || (!payment.paymentType && payment.partyType === "customer");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.amount <= 0) {
      alert("Please enter a valid amount greater than 0");
      return;
    }
    if (formData.paymentMethod === "bank" && !formData.bankId) {
      alert("Please select a bank account");
      return;
    }
    if (formData.paymentMethod === "cheque" && !formData.chequeNumber.trim()) {
      alert("Please enter the cheque number");
      return;
    }

    setSaving(true);
    try {
      let safeDate = new Date().toISOString();
      if (formData.paymentDate) {
        const parsed = new Date(formData.paymentDate);
        if (!isNaN(parsed.getTime())) safeDate = parsed.toISOString();
      }

      await updatePayment(payment.id!, payment, {
        amount: formData.amount,
        paymentDate: safeDate,
        category: formData.category,
        paymentMethod: formData.paymentMethod,
        bankId: formData.paymentMethod === "bank" ? formData.bankId : "",
        chequeNumber: formData.paymentMethod === "cheque" ? formData.chequeNumber : "",
        reference: formData.reference,
        note: formData.note,
      });

      router.push(`/payments/${payment.id}`);
    } catch (err) {
      console.error(err);
      alert("Failed to update payment record.");
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-16">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button 
          onClick={() => router.back()} 
          className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 transition"
        >
          <ArrowLeft className="w-5 h-5 text-slate-600" />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Edit Payment Record</h2>
          <p className="text-sm text-slate-500">
            Updating amount or method will automatically adjust customer/supplier and bank ledgers.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        {/* Read-Only Summary Banner */}
        <div className="p-5 border-b border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-xl ${isPaymentIn ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>
              {isPaymentIn ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
            </div>
            <div>
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                {isPaymentIn ? "Payment In (Received)" : "Payment Out (Disbursed)"}
              </div>
              <div className="text-base font-black text-slate-900 flex items-center gap-2">
                {payment.partyType === "customer" ? <User className="w-4 h-4 text-emerald-600" /> : <Building2 className="w-4 h-4 text-blue-600" />}
                {payment.partyName}
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-400 font-mono">ID: {payment.id?.slice(-8).toUpperCase()}</div>
            {payment.invoiceId && (
              <div className="text-xs font-semibold text-primary">Invoice: {payment.invoiceId}</div>
            )}
            {payment.purchaseId && (
              <div className="text-xs font-semibold text-blue-600">Bill: {payment.purchaseId}</div>
            )}
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                    isPaymentIn 
                      ? "text-emerald-700 focus:ring-emerald-500 focus:border-emerald-500" 
                      : "text-rose-700 focus:ring-rose-500 focus:border-rose-500"
                  }`}
                  value={formData.amount || ""}
                  onChange={e => setFormData({ ...formData, amount: Number(e.target.value) })}
                  onFocus={e => e.target.select()}
                  placeholder="0.00"
                />
              </div>
            </div>

            {/* Payment Date */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Payment Date *</label>
              <input 
                type="date" 
                required
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl outline-none text-sm focus:ring-2 focus:ring-primary focus:border-primary font-medium"
                value={formData.paymentDate}
                onChange={e => setFormData({ ...formData, paymentDate: e.target.value })}
              />
            </div>

            {/* Category */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Category *</label>
              <input 
                type="text"
                required
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl outline-none text-sm focus:ring-2 focus:ring-primary focus:border-primary font-medium"
                value={formData.category}
                onChange={e => setFormData({ ...formData, category: e.target.value })}
                placeholder="e.g. Customer Payment, Supplier Payment"
              />
            </div>

            {/* Payment Method Selector */}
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
                {formData.paymentMethod === "bank" && (
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1.5">Select Bank Account *</label>
                    <select 
                      required
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl outline-none bg-white text-sm focus:ring-2 focus:ring-primary focus:border-primary"
                      value={formData.bankId}
                      onChange={e => setFormData({ ...formData, bankId: e.target.value })}
                    >
                      <option value="">-- Choose Bank Account --</option>
                      {banks.map(b => (
                        <option key={b.id} value={b.id}>
                          {b.name} ({b.accountNumber ? `••••${b.accountNumber.slice(-4)}` : "Main"} - Bal: Rs. {(b.currentBalance || 0).toLocaleString()})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {formData.paymentMethod === "cheque" && (
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1.5">Cheque Number *</label>
                    <input 
                      type="text" 
                      required
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl outline-none font-mono text-sm focus:ring-2 focus:ring-primary focus:border-primary"
                      value={formData.chequeNumber}
                      onChange={e => setFormData({ ...formData, chequeNumber: e.target.value })}
                      placeholder="e.g. CHQ-990812"
                    />
                  </div>
                )}

                <div className={formData.paymentMethod === "cash" ? "md:col-span-2" : ""}>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">Transaction Reference</label>
                  <input 
                    type="text" 
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl outline-none text-sm font-mono focus:ring-2 focus:ring-primary focus:border-primary"
                    placeholder="e.g. UTR-192834, Slip #402"
                    value={formData.reference}
                    onChange={e => setFormData({ ...formData, reference: e.target.value })}
                  />
                </div>
              </div>
            </div>

            {/* Note / Narration */}
            <div className="md:col-span-2 pt-4 border-t border-slate-100">
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Notes & Remarks</label>
              <textarea 
                rows={2}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl outline-none resize-none text-sm focus:ring-2 focus:ring-primary focus:border-primary"
                placeholder="Optional notes or remarks..."
                value={formData.note}
                onChange={e => setFormData({ ...formData, note: e.target.value })}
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
            disabled={saving}
            className="bg-primary text-white px-8 py-2.5 rounded-xl font-bold hover:bg-[#003818] transition flex items-center shadow-md disabled:opacity-50 text-sm"
          >
            {saving ? (
              <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></span>
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            Save Changes
          </button>
        </div>
      </form>
    </div>
  );
}
