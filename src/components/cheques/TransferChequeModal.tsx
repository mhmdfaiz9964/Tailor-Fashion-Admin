"use client";

import { useState } from "react";
import { Cheque, Customer, Supplier, ChequePartyType } from "@/types";
import { transferCheque } from "@/lib/services/cheques";
import { ArrowRightLeft, X, AlertCircle, Calendar, FileText } from "lucide-react";
import toast from "react-hot-toast";

interface TransferChequeModalProps {
  cheque: Cheque | null;
  customers: Customer[];
  suppliers: Supplier[];
  onClose: () => void;
  onSuccess: () => void;
}

export default function TransferChequeModal({
  cheque,
  customers,
  suppliers,
  onClose,
  onSuccess,
}: TransferChequeModalProps) {
  const [toPartyType, setToPartyType] = useState<ChequePartyType>("supplier");
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [selectedSupplierId, setSelectedSupplierId] = useState("");
  const [thirdPartyName, setThirdPartyName] = useState("");
  const [transferDate, setTransferDate] = useState(new Date().toISOString().split("T")[0]);
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!cheque) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    let targetName = "";
    let targetId = "";

    if (toPartyType === "customer") {
      const c = customers.find(item => item.id === selectedCustomerId);
      if (!c) return toast.error("Please select a valid customer.");
      targetName = c.name;
      targetId = c.id!;
    } else if (toPartyType === "supplier") {
      const s = suppliers.find(item => item.id === selectedSupplierId);
      if (!s) return toast.error("Please select a valid supplier.");
      targetName = s.name;
      targetId = s.id!;
    } else {
      if (!thirdPartyName.trim()) {
        return toast.error("Please enter the third-party name.");
      }
      targetName = thirdPartyName.trim();
    }

    if (!transferDate) {
      return toast.error("Please specify a transfer date.");
    }

    setSubmitting(true);
    try {
      await transferCheque(cheque.id!, {
        toPartyType,
        toPartyId: targetId,
        toPartyName: targetName,
        transferDate,
        reference: reference.trim(),
        notes: notes.trim(),
      });

      toast.success(`Cheque #${cheque.chequeNo} transferred to ${targetName}`);
      onSuccess();
      onClose();
    } catch (err: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
      toast.error(err.message || "Failed to transfer cheque");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
              <ArrowRightLeft className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-lg">Transfer Cheque</h3>
              <p className="text-xs text-slate-500">Endorse and transfer this cheque to another party</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cheque Summary Card */}
        <div className="p-6 bg-slate-50 border-b border-slate-100 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Cheque No: <strong className="text-slate-900 font-mono text-sm">{cheque.chequeNo}</strong></span>
            <span>Bank: <strong className="text-slate-800">{cheque.bankName}</strong></span>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] text-slate-400 uppercase font-bold tracking-wider">Original Payer</p>
              <p className="font-bold text-slate-900 text-sm">{cheque.partyName}</p>
              <p className="text-xs text-slate-500 capitalize">({cheque.partyType.replace("_", " ")})</p>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-slate-400 uppercase font-bold tracking-wider">Amount</p>
              <p className="text-xl font-black text-primary">
                {cheque.currency || "Rs."} {cheque.amount.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        {/* Transfer Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Party Type Radio Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Transfer To (Party Type) *
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "supplier", label: "Supplier" },
                { id: "customer", label: "Customer" },
                { id: "third_party", label: "Third Party" },
              ].map(opt => (
                <button
                  type="button"
                  key={opt.id}
                  onClick={() => setToPartyType(opt.id as ChequePartyType)}
                  className={`py-2 px-3 text-xs font-bold rounded-lg border transition text-center ${
                    toPartyType === opt.id
                      ? "border-primary bg-primary/10 text-primary shadow-sm"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Target Party Picker */}
          {toPartyType === "customer" && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Select Customer *
              </label>
              <select
                value={selectedCustomerId}
                onChange={e => setSelectedCustomerId(e.target.value)}
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-primary"
              >
                <option value="">-- Choose Customer --</option>
                {customers.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.companyName ? `(${c.companyName})` : ""} - {c.phone}
                  </option>
                ))}
              </select>
            </div>
          )}

          {toPartyType === "supplier" && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Select Supplier *
              </label>
              <select
                value={selectedSupplierId}
                onChange={e => setSelectedSupplierId(e.target.value)}
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-primary"
              >
                <option value="">-- Choose Supplier --</option>
                {suppliers.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name} {s.companyName ? `(${s.companyName})` : ""} - {s.phone}
                  </option>
                ))}
              </select>
            </div>
          )}

          {toPartyType === "third_party" && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Third Party Name *
              </label>
              <input
                type="text"
                placeholder="e.g. John Trading / Transporter Name"
                value={thirdPartyName}
                onChange={e => setThirdPartyName(e.target.value)}
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-primary"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                You do not need to create a customer/supplier profile.
              </p>
            </div>
          )}

          {/* Transfer Date */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400" /> Transfer Date *
            </label>
            <input
              type="date"
              value={transferDate}
              onChange={e => setTransferDate(e.target.value)}
              required
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-primary"
            />
          </div>

          {/* Reference */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Reference (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. PUR-2026-0085 / Bill No"
              value={reference}
              onChange={e => setReference(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-primary"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-slate-400" /> Transfer Notes / Reason
            </label>
            <textarea
              placeholder="e.g. Payment for outstanding supplier invoice #PUR-1049"
              rows={2}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-primary resize-none"
            />
          </div>

          <div className="p-3 bg-amber-50/70 border border-amber-200/70 rounded-xl flex items-start gap-2.5 text-xs text-amber-900">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p>
              Transferring will preserve the original cheque details while endorsing it to the recipient. This will mark the cheque status as <strong>Transferred</strong> and link to the recipient&apos;s ledger.
            </p>
          </div>

          {/* Buttons */}
          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-900 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm shadow-sm transition flex items-center gap-2 disabled:opacity-50"
            >
              {submitting ? "Transferring..." : "Confirm Transfer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
