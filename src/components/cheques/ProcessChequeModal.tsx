"use client";

import { useState } from "react";
import { Cheque, BankAccount } from "@/types";
import { updateChequeStatus } from "@/lib/services/cheques";
import { X, CheckCircle2, AlertOctagon, Building2, AlertCircle } from "lucide-react";
import toast from "react-hot-toast";

interface ProcessChequeModalProps {
  cheque: Cheque | null;
  banks: BankAccount[];
  mode?: "clear" | "bounce" | "cancel";
  onClose: () => void;
  onSuccess: () => void;
}

export default function ProcessChequeModal({
  cheque,
  banks,
  mode = "clear",
  onClose,
  onSuccess,
}: ProcessChequeModalProps) {
  const [targetBankId, setTargetBankId] = useState(
    cheque?.bankAccountId || cheque?.depositedBankId || ""
  );
  const [depositDate, setDepositDate] = useState(new Date().toISOString().split("T")[0]);
  const [transactionNote, setTransactionNote] = useState(
    cheque?.type === "in" ? "Deposited to company bank account" : ""
  );
  const [submitting, setSubmitting] = useState(false);

  if (!cheque) return null;

  const isInCheque = cheque.type === "in" || (cheque.type as string) === "received";

  const handleProcess = async (e: React.FormEvent) => {
    e.preventDefault();

    if (mode === "clear" && isInCheque && !targetBankId) {
      return toast.error("Please select our company bank account to deposit the cheque.");
    }

    setSubmitting(true);
    try {
      if (mode === "clear") {
        await updateChequeStatus(
          cheque.id!,
          "cleared",
          targetBankId || cheque.bankAccountId || cheque.depositedBankId,
          transactionNote,
          depositDate
        );
        toast.success(
          isInCheque
            ? `Cheque #${cheque.chequeNo} approved and deposited successfully!`
            : `Issued Cheque #${cheque.chequeNo} marked as Cleared!`
        );
      } else if (mode === "bounce") {
        await updateChequeStatus(
          cheque.id!,
          "bounced",
          undefined,
          transactionNote || "Dishonoured / Bounced",
          depositDate
        );
        toast.error(`Cheque #${cheque.chequeNo} marked as Bounced!`);
      } else if (mode === "cancel") {
        await updateChequeStatus(
          cheque.id!,
          "cancelled",
          undefined,
          transactionNote || "Cancelled",
          depositDate
        );
        toast.success(`Cheque #${cheque.chequeNo} marked as Cancelled.`);
      }

      onSuccess();
      onClose();
    } catch (err: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
      toast.error(err.message || "Failed to process cheque.");
    } finally {
      setSubmitting(false);
    }
  };

  const getTitle = () => {
    if (mode === "bounce") return "Mark Cheque Bounced";
    if (mode === "cancel") return "Cancel Cheque";
    return isInCheque ? "Approve / Deposit Cheque" : "Clear Issued Cheque";
  };

  const getSubmitLabel = () => {
    if (submitting) return "Processing...";
    if (mode === "bounce") return "Confirm Bounced";
    if (mode === "cancel") return "Confirm Cancelled";
    return isInCheque ? "Approve / Deposit" : "Clear Cheque";
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-2.5">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
              mode === "clear" ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
            }`}>
              {mode === "clear" ? <CheckCircle2 className="w-5 h-5" /> : <AlertOctagon className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-lg">
                {getTitle()}
              </h3>
              <p className="text-xs text-slate-500 font-medium">Cheque #{cheque.chequeNo}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleProcess} className="p-6 space-y-4">
          {/* Cheque Summary Card */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 uppercase font-bold tracking-wider">Cheque No:</span>
              <span className="font-mono font-bold text-slate-900 text-sm">{cheque.chequeNo}</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 uppercase font-bold tracking-wider">Amount:</span>
              <span className="text-base font-black text-primary">
                {cheque.currency || "LKR"} {cheque.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between items-center text-xs pt-1 border-t border-slate-200">
              <span className="text-slate-500 uppercase font-bold tracking-wider">Party:</span>
              <span className="font-semibold text-slate-800">{cheque.partyName}</span>
            </div>
          </div>

          {/* Bank Account Selection (Only required when depositing / clearing) */}
          {mode === "clear" && (
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-slate-500" />
                {isInCheque ? "Bank Account *" : "Bank Account"}
              </label>
              <select
                value={targetBankId}
                onChange={e => setTargetBankId(e.target.value)}
                required={isInCheque}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:border-primary font-medium"
              >
                <option value="">-- Select Bank Account --</option>
                {banks.filter(b => b.status === "active").map(b => (
                  <option key={b.id} value={b.id}>
                    {b.bankName || b.name} {b.branch ? `- ${b.branch}` : ""} {b.accountNumber ? `- ${b.accountNumber}` : ""}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500 mt-1">
                {isInCheque 
                  ? "Deposit funds directly into the selected company bank account."
                  : "Issued funds will be cleared from this bank account ledger."}
              </p>
            </div>
          )}

          {/* Deposit Date */}
          {mode === "clear" && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Deposit Date *
              </label>
              <input
                type="date"
                value={depositDate}
                onChange={e => setDepositDate(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:border-primary"
              />
            </div>
          )}

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Notes
            </label>
            <input
              type="text"
              placeholder={
                mode === "clear"
                  ? isInCheque ? "Deposited to company bank account" : "Cleared via company bank"
                  : "e.g. Insufficient funds / Signature mismatch"
              }
              value={transactionNote}
              onChange={e => setTransactionNote(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:border-primary"
            />
          </div>

          {mode === "clear" && (
            <div className="p-3 bg-blue-50/80 border border-blue-200/80 rounded-xl flex items-start gap-2.5 text-xs text-blue-900">
              <AlertCircle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <p>
                Approving this deposit will credit your selected company bank account and automatically log a ledger transaction.
              </p>
            </div>
          )}

          {mode === "bounce" && (
            <div className="p-3 bg-rose-50/80 border border-rose-200/80 rounded-xl flex items-start gap-2.5 text-xs text-rose-900">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <p>
                Marking this cheque as bounced notifies the accounting team and updates the status to dishonoured.
              </p>
            </div>
          )}

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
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
              className={`px-5 py-2.5 rounded-xl text-white font-bold text-sm shadow-sm transition disabled:opacity-50 ${
                mode === "clear" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-rose-600 hover:bg-rose-700"
              }`}
            >
              {getSubmitLabel()}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
