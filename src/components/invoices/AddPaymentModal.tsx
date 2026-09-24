"use client";

import { useState, useEffect } from "react";
import { X, CheckCircle, Banknote, Building2, FileCheck } from "lucide-react";
import { BankAccount, Invoice } from "@/types";
import { collection, doc, writeBatch, increment } from "firebase/firestore";
import { db } from "@/lib/firebase";

interface Props {
  invoice: Invoice;
  banks: BankAccount[];
  onClose: () => void;
  onSuccess: () => void;
}

export default function AddPaymentModal({ invoice, banks, onClose, onSuccess }: Props) {
  const [amount, setAmount] = useState<number>(invoice.dueAmount);
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split("T")[0]);
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "bank" | "cheque">("cash");
  const [bankId, setBankId] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setAmount(invoice.dueAmount);
  }, [invoice.dueAmount]);

  const handleSave = async () => {
    setError("");

    if (!amount || amount <= 0) {
      setError("Amount must be greater than 0");
      return;
    }
    if (amount > invoice.dueAmount) {
      setError("Amount cannot exceed the due amount");
      return;
    }
    if (paymentMethod === "bank" && !bankId) {
      setError("Please select a bank account");
      return;
    }

    setLoading(true);
    try {
      const batch = writeBatch(db);

      const paymentRef = doc(collection(db, "payments"));
      const txRef = doc(collection(db, "transactions"));
      const invRef = doc(db, "invoices", invoice.id!);

      const invoiceLabel = `${invoice.prefix || "INV-"}${invoice.invoiceNo}`;

      // 1. Create Payment record
      batch.set(paymentRef, {
        id: paymentRef.id,
        partyType: "customer",
        partyId: invoice.customerId || "",
        partyName: invoice.customerName || "Customer",
        invoiceId: invoice.id || "",
        amount: Number(amount),
        paymentMethod,
        bankId: bankId || "",
        reference: invoice.invoiceNo || "",
        note: note || `Payment for Invoice ${invoiceLabel}`,
        paymentDate,
        transactionId: txRef.id,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });

      // 2. Create Transaction record
      const txData: Record<string, any> = { // eslint-disable-line @typescript-eslint/no-explicit-any
        id: txRef.id,
        type: "credit",
        sourceType: "payment",
        sourceId: paymentRef.id,
        bankId: bankId || "",
        amount: Number(amount),
        paymentMethod,
        reference: invoice.invoiceNo || "",
        note: `Payment received for Invoice ${invoiceLabel}`,
        date: paymentDate,
        createdAt: Date.now(),
      };
      if (invoice.customerId) {
        txData.customerId = invoice.customerId;
      }
      batch.set(txRef, txData);

      // 3. Update Invoice balances safely using set with merge
      const newPaid = (Number(invoice.paidAmount) || 0) + Number(amount);
      const newDue = (Number(invoice.dueAmount) || 0) - Number(amount);
      const newStatus = newDue <= 0 ? "paid" : "partial";

      batch.set(invRef, {
        paidAmount: newPaid,
        dueAmount: Math.max(0, newDue),
        status: newStatus,
        updatedAt: Date.now(),
      }, { merge: true });

      // 4. Update Customer balances safely using set with merge
      if (invoice.customerId) {
        const custRef = doc(db, "customers", invoice.customerId);
        batch.set(custRef, {
          totalPaid: increment(Number(amount)),
          pendingBalance: increment(-Number(amount)),
          updatedAt: Date.now(),
        }, { merge: true });
      }

      // 5. Update Bank if bank transfer
      if (paymentMethod === "bank" && bankId) {
        const bankRef = doc(db, "banks", bankId);
        batch.set(bankRef, {
          currentBalance: increment(Number(amount)),
          totalCredit: increment(Number(amount)),
          updatedAt: Date.now(),
        }, { merge: true });
      }

      await batch.commit();
      onSuccess();
    } catch (e) {
      console.error("Payment recording error:", e);
      setError("Failed to record payment: " + (e instanceof Error ? e.message : "Unknown error. Check console."));
    }
    setLoading(false);
  };

  // Display label for invoice number — handles missing prefix gracefully
  const invoiceLabel = `${invoice.prefix || "INV-"}${invoice.invoiceNo}`;

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-[100] p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-primary/5 to-transparent">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Record Payment</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Invoice Number: <span className="font-semibold text-primary">{invoiceLabel}</span> • Due: <span className="font-semibold text-danger">Rs. {(invoice.dueAmount || 0).toLocaleString()}</span>
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700 transition p-1 rounded-lg hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Error Display */}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm font-medium">
              {error}
            </div>
          )}

          {/* Explicit Invoice Number Field */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Invoice Number</label>
              <div className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-primary">
                {invoiceLabel}
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Customer Name</label>
              <div className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 truncate">
                {invoice.customerName || "Customer"}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Amount (Rs) *</label>
              <input
                type="number"
                max={invoice.dueAmount}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full px-3 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-bold text-slate-900 bg-primary/5 border-primary/20 transition"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Date *</label>
              <input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">Payment Method *</label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { id: "cash", label: "Cash", icon: Banknote },
                { id: "bank", label: "Bank Transfer", icon: Building2 },
                { id: "cheque", label: "Cheque", icon: FileCheck },
              ].map((method) => {
                const Icon = method.icon;
                return (
                  <label
                    key={method.id}
                    className={`relative flex flex-col items-center justify-center p-3.5 border-2 rounded-xl cursor-pointer transition-all ${
                      paymentMethod === method.id
                        ? "border-primary bg-primary/5 text-primary shadow-sm"
                        : "border-slate-200 bg-white hover:border-primary/40 text-slate-500"
                    }`}
                  >
                    <input
                      type="radio"
                      name="modalPaymentMethod"
                      value={method.id}
                      checked={paymentMethod === method.id}
                      onChange={() => setPaymentMethod(method.id as "cash" | "bank" | "cheque")}
                      className="sr-only"
                    />
                    <Icon className="w-5 h-5 mb-1" />
                    <span className="text-xs font-bold text-center">{method.label}</span>
                    {paymentMethod === method.id && (
                      <CheckCircle className="absolute top-1.5 right-1.5 w-3.5 h-3.5 text-primary" />
                    )}
                  </label>
                );
              })}
            </div>
          </div>

          {paymentMethod === "bank" && (
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Select Bank Account *</label>
              <select
                value={bankId}
                onChange={(e) => setBankId(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
              >
                <option value="">-- Choose Bank --</option>
                {banks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} - {b.accountNumber}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Notes</label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition resize-none"
              placeholder="Any additional notes..."
            />
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/80 flex flex-col sm:flex-row justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={loading}
            className="px-6 py-2.5 bg-primary text-white rounded-xl text-sm font-bold hover:bg-[#003818] transition disabled:opacity-50 shadow-sm flex items-center justify-center gap-2"
          >
            {loading && <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>}
            {loading ? "Processing..." : "Confirm Payment"}
          </button>
        </div>
      </div>
    </div>
  );
}
