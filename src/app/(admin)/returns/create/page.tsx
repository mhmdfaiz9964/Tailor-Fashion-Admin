"use client";

import { useState, useEffect, useMemo, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { 
  ArrowLeft, RefreshCw, Loader2, FileText, 
  DollarSign 
} from "lucide-react";
import { Invoice, BankAccount, ReturnItem } from "@/types";
import { listenInvoices } from "@/lib/services/invoices";
import { listenBanks } from "@/lib/services/banks";
import { createReturn } from "@/lib/services/returns";
import Link from "next/link";
import toast from "react-hot-toast";

interface ReturnItemState {
  id: string; // original invoice item id
  productId: string;
  productName: string;
  originalQty: number;
  qtyReturned: number;
  rate: number;
  amount: number;
}

function CreateReturnContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefilledInvoiceId = searchParams.get("invoiceId") || "";

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [banks, setBanks] = useState<BankAccount[]>([]);

  // Form Fields
  const [returnNo, setReturnNo] = useState(`RET-${Date.now().toString().slice(-6)}`);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState(prefilledInvoiceId);
  const [returnDate, setReturnDate] = useState(new Date().toISOString().split("T")[0]);
  const [refundMethod, setRefundMethod] = useState<"credit_note" | "cash" | "bank">("credit_note");
  const [bankId, setBankId] = useState("");
  const [deduction, setDeduction] = useState<number | "">("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Return items for selected invoice
  const [items, setItems] = useState<ReturnItemState[]>([]);

  useEffect(() => {
    const unsubInv = listenInvoices((data) => {
      setInvoices(data.filter((i) => !i.isDeleted));
    });
    const unsubBanks = listenBanks((data) => {
      setBanks(data.filter((b) => b.status === "active"));
    });

    return () => {
      unsubInv();
      unsubBanks();
    };
  }, []);

  const selectedInvoice = useMemo(() => {
    return invoices.find((inv) => inv.id === selectedInvoiceId) || null;
  }, [invoices, selectedInvoiceId]);

  // When invoice changes, initialize return items from its invoice items
  useEffect(() => {
    if (selectedInvoice && selectedInvoice.items) {
      setItems(
        selectedInvoice.items.map((it) => ({
          id: it.id,
          productId: it.productId || "",
          productName: it.productName,
          originalQty: it.qty,
          qtyReturned: 0,
          rate: it.rate,
          amount: 0,
        }))
      );
    } else {
      setItems([]);
    }
  }, [selectedInvoice]);

  const handleQtyChange = (index: number, val: number) => {
    setItems((prev) => {
      const updated = [...prev];
      const maxAllowed = updated[index].originalQty;
      // Clamp between 0 and max allowed originally sold qty
      let safeQty = Math.max(0, val);
      if (safeQty > maxAllowed) {
        toast.error(`Cannot return more than originally sold (${maxAllowed})`);
        safeQty = maxAllowed;
      }
      updated[index].qtyReturned = safeQty;
      updated[index].amount = safeQty * updated[index].rate;
      return updated;
    });
  };

  const subTotal = useMemo(() => {
    return items.reduce((sum, it) => sum + (it.amount || 0), 0);
  }, [items]);

  const numDeduction = Number(deduction) || 0;
  const totalRefundAmount = Math.max(0, subTotal - numDeduction);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) {
      toast.error("Please select an original invoice");
      return;
    }

    const itemsToReturn = items.filter((it) => it.qtyReturned > 0);
    if (itemsToReturn.length === 0) {
      toast.error("Please enter a return quantity greater than 0 for at least one item");
      return;
    }

    if (refundMethod === "bank" && totalRefundAmount > 0 && !bankId) {
      toast.error("Please select a bank account to issue the refund from");
      return;
    }

    setSubmitting(true);
    try {
      const returnPayloadItems: ReturnItem[] = itemsToReturn.map((it) => ({
        id: it.id,
        productId: it.productId,
        productName: it.productName,
        qtyReturned: it.qtyReturned,
        rate: it.rate,
        amount: it.amount,
      }));

      await createReturn({
        returnNo: returnNo.trim(),
        invoiceId: selectedInvoice.id!,
        invoiceNo: `${selectedInvoice.prefix || ""}${selectedInvoice.invoiceNo}`,
        customerId: selectedInvoice.customerId,
        customerName: selectedInvoice.customerName,
        returnDate,
        items: returnPayloadItems,
        subTotal,
        deduction: numDeduction,
        totalRefundAmount,
        refundMethod,
        bankId: bankId || undefined,
        notes: notes.trim() || undefined,
      });

      toast.success("Sales return processed successfully! Products have been restocked.");
      router.push("/returns");
    } catch (err: unknown) {
      console.error(err);
      const msg = err instanceof Error ? err.message : "Failed to process sales return";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1100px] mx-auto pb-20 space-y-6">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/returns"
            className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 transition"
          >
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </Link>
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Create Sales Return</h1>
            <p className="text-xs text-slate-500 font-medium">Return products from a customer invoice and restock inventory</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Invoice & Return Info Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" /> Return Voucher Details
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Select Original Invoice *
              </label>
              <select
                required
                value={selectedInvoiceId}
                onChange={(e) => setSelectedInvoiceId(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-primary bg-white text-slate-800"
              >
                <option value="">-- Choose Invoice --</option>
                {invoices.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.prefix}{inv.invoiceNo} — {inv.customerName} (Rs. {(inv.total || 0).toLocaleString()})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Return Voucher No. *
              </label>
              <input
                type="text"
                required
                value={returnNo}
                onChange={(e) => setReturnNo(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-mono focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Return Date *
              </label>
              <input
                type="date"
                required
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-primary text-slate-700"
              />
            </div>
          </div>

          {selectedInvoice && (
            <div className="mt-4 p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between text-xs gap-3">
              <div>
                <span className="text-slate-500">Customer: </span>
                <strong className="text-slate-900 font-bold">{selectedInvoice.customerName}</strong>
                {selectedInvoice.customerPhone && <span className="text-slate-500 ml-2">({selectedInvoice.customerPhone})</span>}
              </div>
              <div>
                <span className="text-slate-500">Invoice Date: </span>
                <strong className="text-slate-900">{new Date(selectedInvoice.invoiceDate).toLocaleDateString()}</strong>
              </div>
              <div>
                <span className="text-slate-500">Invoice Total: </span>
                <strong className="text-slate-900">Rs. {(selectedInvoice.total || 0).toLocaleString()}</strong>
              </div>
            </div>
          )}
        </div>

        {/* Returned Items Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-primary" /> Products to Return
            </h2>
            <span className="text-xs text-slate-500 font-medium">
              Enter returned quantity for each item (cannot exceed sold quantity)
            </span>
          </div>

          {items.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-xs">
              Please select an invoice above to display its items.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap min-w-[700px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase font-semibold">
                  <tr>
                    <th className="px-5 py-3 w-10 text-center">#</th>
                    <th className="px-5 py-3">Product Name</th>
                    <th className="px-5 py-3 text-center">Originally Sold</th>
                    <th className="px-5 py-3 text-center w-36">Return Quantity</th>
                    <th className="px-5 py-3 text-right">Unit Rate</th>
                    <th className="px-5 py-3 text-right">Refund Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-800 text-xs">
                  {items.map((item, index) => (
                    <tr key={item.id} className="hover:bg-slate-50/50">
                      <td className="px-5 py-3.5 text-center text-slate-400 font-bold">{index + 1}</td>
                      <td className="px-5 py-3.5 font-bold text-slate-900">{item.productName}</td>
                      <td className="px-5 py-3.5 text-center font-bold text-slate-600">
                        {item.originalQty} units
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-center gap-1.5">
                          <input
                            type="number"
                            min="0"
                            max={item.originalQty}
                            value={item.qtyReturned || ""}
                            onChange={(e) => handleQtyChange(index, Number(e.target.value))}
                            placeholder="0"
                            className="w-20 px-2.5 py-1.5 border border-slate-300 rounded-lg text-center font-bold text-rose-600 focus:outline-none focus:border-primary text-sm"
                          />
                          <span className="text-[11px] text-slate-400">/ {item.originalQty}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right font-medium text-slate-700">
                        Rs. {item.rate.toLocaleString()}
                      </td>
                      <td className="px-5 py-3.5 text-right font-black text-rose-600 text-sm">
                        Rs. {item.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Settlement & Refund Details */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-primary" /> Refund Settlement Method
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Refund Method *
                </label>
                <select
                  value={refundMethod}
                  onChange={(e) => setRefundMethod(e.target.value as "credit_note" | "cash" | "bank")}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-primary bg-white text-slate-800"
                >
                  <option value="credit_note">Credit Note (Reduce Customer Balance / Owed)</option>
                  <option value="cash">Cash (Disburse Cash from Cashbook)</option>
                  <option value="bank">Bank Transfer (Refund via Bank Account)</option>
                </select>
                <p className="text-[11px] text-slate-400 mt-1">
                  {refundMethod === "credit_note"
                    ? "Credit Note will decrease the customer's pending debt/balance."
                    : refundMethod === "cash"
                    ? "Immediate cash payout recorded in transactions."
                    : "Immediate bank debit recorded in transactions and bank ledger."}
                </p>
              </div>

              {refundMethod === "bank" && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Select Bank Account *
                  </label>
                  <select
                    required
                    value={bankId}
                    onChange={(e) => setBankId(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-primary bg-white text-slate-800"
                  >
                    <option value="">-- Choose Bank Account --</option>
                    {banks.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.bankName} - {b.accountCode} (A/C: {b.accountNumber})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Return Reason / Notes
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="e.g. Defective stitching, wrong color delivered, customer change of mind..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-primary resize-none"
                />
              </div>
            </div>
          </div>

          {/* Refund Calculation Box */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">
              Return Summary
            </h3>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between items-center text-slate-600">
                <span>Items Subtotal:</span>
                <span className="font-bold text-slate-900">
                  Rs. {subTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-600">Handling Fee / Deduction (Optional):</span>
                <div className="w-36">
                  <input
                    type="number"
                    min="0"
                    step="any"
                    placeholder="0.00"
                    value={deduction}
                    onChange={(e) => setDeduction(e.target.value === "" ? "" : Number(e.target.value))}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-right text-xs font-semibold focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-rose-50/70 border border-rose-200 flex justify-between items-center pt-4">
                <div>
                  <span className="text-xs font-bold uppercase text-rose-700 block">Total Refund Amount</span>
                  <span className="text-[11px] text-rose-600 font-medium">Method: {refundMethod.replace("_", " ").toUpperCase()}</span>
                </div>
                <span className="text-3xl font-black text-rose-600">
                  Rs. {totalRefundAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            <div className="pt-6 flex items-center justify-end gap-3">
              <Link
                href="/returns"
                className="px-5 py-2.5 border border-slate-200 text-slate-700 rounded-xl text-sm font-semibold hover:bg-slate-50 transition"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={submitting || totalRefundAmount <= 0}
                className="px-8 py-2.5 bg-primary text-white rounded-xl text-sm font-bold hover:bg-[#003818] transition flex items-center gap-2 shadow-md disabled:opacity-50"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Confirm Return & Restock
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}

export default function CreateReturnPage() {
  return (
    <Suspense fallback={<div className="p-16 text-center text-slate-500">Loading sales return form...</div>}>
      <CreateReturnContent />
    </Suspense>
  );
}
