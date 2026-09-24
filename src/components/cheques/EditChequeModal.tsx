"use client";

import { useState, useEffect } from "react";
import { Cheque, Customer, Supplier, BankAccount, ChequePartyType, ChequeStatus } from "@/types";
import { updateCheque } from "@/lib/services/cheques";
import { X, Edit, AlertCircle, Building2, User, Globe, Calendar } from "lucide-react";
import toast from "react-hot-toast";

interface EditChequeModalProps {
  cheque: Cheque | null;
  customers: Customer[];
  suppliers: Supplier[];
  banks: BankAccount[];
  onClose: () => void;
  onSuccess: () => void;
}

export default function EditChequeModal({
  cheque,
  customers,
  suppliers,
  banks,
  onClose,
  onSuccess,
}: EditChequeModalProps) {
  const [chequeNo, setChequeNo] = useState("");
  const [partyType, setPartyType] = useState<ChequePartyType>("customer");
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [selectedSupplierId, setSelectedSupplierId] = useState("");
  const [thirdPartyName, setThirdPartyName] = useState("");
  const [thirdPartyPhone, setThirdPartyPhone] = useState("");
  const [thirdPartyAddress, setThirdPartyAddress] = useState("");
  const [thirdPartyReference, setThirdPartyReference] = useState("");
  const [thirdPartyNotes, setThirdPartyNotes] = useState("");

  const [bankName, setBankName] = useState("");
  const [branch, setBranch] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [selectedBankAccountId, setSelectedBankAccountId] = useState("");

  const [chequeDate, setChequeDate] = useState("");
  const [amount, setAmount] = useState<string>("");
  const [currency, setCurrency] = useState("LKR");
  const [status, setStatus] = useState<ChequeStatus>("pending");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!cheque) return;
    setChequeNo(cheque.chequeNo || "");
    setPartyType(cheque.partyType || "customer");
    if (cheque.partyType === "customer") {
      setSelectedCustomerId(cheque.partyId || "");
    } else if (cheque.partyType === "supplier") {
      setSelectedSupplierId(cheque.partyId || "");
    } else {
      setThirdPartyName(cheque.partyName || "");
      setThirdPartyPhone(cheque.thirdPartyPhone || "");
      setThirdPartyAddress(cheque.thirdPartyAddress || "");
      setThirdPartyReference(cheque.thirdPartyReference || "");
      setThirdPartyNotes(cheque.thirdPartyNotes || "");
    }

    setSelectedBankAccountId(cheque.bankAccountId || cheque.depositedBankId || "");
    setBankName(cheque.bankName || "");
    setBranch(cheque.branch || "");
    setAccountNumber(cheque.accountNumber || "");
    setChequeDate(cheque.chequeDate || cheque.issueDate || "");
    setAmount(cheque.amount?.toString() || "");
    setCurrency(cheque.currency || "LKR");
    setStatus(cheque.status || "pending");
    setReference(cheque.reference || "");
    setNotes(cheque.notes || "");
  }, [cheque]);

  if (!cheque) return null;

  const isOutCheque = cheque.type === "out" || (cheque.type as string) === "issued";
  const isTransferred = cheque.status === "transferred" || cheque.isTransferred;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!chequeNo.trim()) return toast.error("Cheque Number is required.");
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) return toast.error("Please enter a valid amount.");

    let finalBank = bankName.trim();
    let finalBranch = branch.trim();
    let finalAccount = accountNumber.trim();
    let finalBankAccountId = selectedBankAccountId;

    if (isOutCheque) {
      const chosenBank = banks.find(b => b.id === selectedBankAccountId);
      if (!chosenBank && !finalBank) {
        return toast.error("Our company bank account is required for an issued cheque.");
      }
      if (chosenBank) {
        finalBank = chosenBank.bankName || chosenBank.name;
        finalBranch = chosenBank.branch || "";
        finalAccount = chosenBank.accountNumber || "";
        finalBankAccountId = chosenBank.id!;
      }
    }

    let finalPartyName = cheque.partyName;
    let finalPartyId = cheque.partyId;

    // Only allow updating party if not transferred
    if (!isTransferred) {
      if (partyType === "customer") {
        const c = customers.find(item => item.id === selectedCustomerId);
        if (!c) return toast.error("Please select a customer.");
        finalPartyName = c.name;
        finalPartyId = c.id!;
      } else if (partyType === "supplier") {
        const s = suppliers.find(item => item.id === selectedSupplierId);
        if (!s) return toast.error("Please select a supplier.");
        finalPartyName = s.name;
        finalPartyId = s.id!;
      } else {
        if (!thirdPartyName.trim()) return toast.error("Third-party name is required.");
        finalPartyName = thirdPartyName.trim();
        finalPartyId = "";
      }
    }

    setSaving(true);
    try {
      await updateCheque(cheque.id!, {
        chequeNo: chequeNo.trim(),
        partyType: isTransferred ? cheque.partyType : partyType,
        partyId: isTransferred ? cheque.partyId : finalPartyId,
        partyName: isTransferred ? cheque.partyName : finalPartyName,
        thirdPartyPhone: thirdPartyPhone.trim(),
        thirdPartyAddress: thirdPartyAddress.trim(),
        thirdPartyReference: thirdPartyReference.trim(),
        thirdPartyNotes: thirdPartyNotes.trim(),
        bankAccountId: finalBankAccountId || undefined,
        bankName: finalBank,
        branch: finalBranch,
        accountNumber: finalAccount,
        chequeDate,
        amount: numAmount,
        currency,
        status: isTransferred ? "transferred" : status,
        reference: reference.trim(),
        notes: notes.trim(),
      });

      toast.success("Cheque updated successfully!");
      onSuccess();
      onClose();
    } catch (err: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
      toast.error(err.message || "Failed to update cheque.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden border border-slate-200">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
              <Edit className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-lg">Edit Cheque</h3>
              <p className="text-xs text-slate-500 font-medium">Update details for Cheque #{cheque.chequeNo}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {isTransferred && (
            <div className="p-3 bg-purple-50 border border-purple-200 rounded-xl flex items-start gap-2.5 text-xs text-purple-900">
              <AlertCircle className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
              <p>
                This cheque has been transferred to <strong>{cheque.transferredToPartyName}</strong>. Original party and transfer destination fields are locked to preserve historical audit integrity.
              </p>
            </div>
          )}

          {/* Cheque No & Amount */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Cheque Number *
              </label>
              <input
                type="text"
                value={chequeNo}
                onChange={e => setChequeNo(e.target.value)}
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono bg-white focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Amount ({currency}) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-bold bg-white focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          {/* Party (Locked if transferred) */}
          <div className="p-4 bg-slate-50/80 rounded-xl border border-slate-200/80 space-y-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Party Information {isTransferred && "(Locked)"}
            </span>

            {isTransferred ? (
              <div className="text-xs text-slate-800">
                <p>Original Party: <strong className="text-sm">{cheque.partyName}</strong> ({cheque.partyType})</p>
                <p className="text-purple-700 mt-1">Transferred To: <strong>{cheque.transferredToPartyName}</strong> on {cheque.transferredDate}</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "customer", label: "Customer", icon: User },
                    { id: "supplier", label: "Supplier", icon: Building2 },
                    { id: "third_party", label: "Third Party", icon: Globe },
                  ].map(opt => {
                    const Icon = opt.icon;
                    return (
                      <button
                        type="button"
                        key={opt.id}
                        onClick={() => setPartyType(opt.id as ChequePartyType)}
                        className={`py-1.5 px-2 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                          partyType === opt.id
                            ? "border-primary bg-primary text-white"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {partyType === "customer" && (
                  <select
                    value={selectedCustomerId}
                    onChange={e => setSelectedCustomerId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-primary"
                  >
                    <option value="">-- Choose Customer --</option>
                    {customers.map(c => (
                      <option key={c.id} value={c.id}>{c.name} - {c.phone}</option>
                    ))}
                  </select>
                )}

                {partyType === "supplier" && (
                  <select
                    value={selectedSupplierId}
                    onChange={e => setSelectedSupplierId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-primary"
                  >
                    <option value="">-- Choose Supplier --</option>
                    {suppliers.map(s => (
                      <option key={s.id} value={s.id}>{s.name} - {s.phone}</option>
                    ))}
                  </select>
                )}

                {partyType === "third_party" && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Third Party Name *"
                        value={thirdPartyName}
                        onChange={e => setThirdPartyName(e.target.value)}
                        required
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-primary"
                      />
                      <input
                        type="text"
                        placeholder="Contact Phone (Optional)"
                        value={thirdPartyPhone}
                        onChange={e => setThirdPartyPhone(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-primary"
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Address (Optional)"
                      value={thirdPartyAddress}
                      onChange={e => setThirdPartyAddress(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-primary"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Reference / Identity (Optional)"
                        value={thirdPartyReference}
                        onChange={e => setThirdPartyReference(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-primary"
                      />
                      <input
                        type="text"
                        placeholder="Notes (Optional)"
                        value={thirdPartyNotes}
                        onChange={e => setThirdPartyNotes(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Bank Information */}
          {isOutCheque ? (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Our Bank Account *
              </label>
              <select
                value={selectedBankAccountId}
                onChange={e => setSelectedBankAccountId(e.target.value)}
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-primary"
              >
                <option value="">-- Select Our Bank Account --</option>
                {banks.filter(b => b.status === "active").map(b => (
                  <option key={b.id} value={b.id}>
                    {b.bankName || b.name} {b.branch ? `- ${b.branch}` : ""} {b.accountNumber ? `- ${b.accountNumber}` : ""}
                  </option>
                ))}
              </select>
            </div>
          ) : cheque.status === "cleared" || cheque.status === "deposited" ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Deposited Bank
                </label>
                <input
                  type="text"
                  value={bankName}
                  disabled
                  className="w-full px-3 py-2 border border-slate-200 bg-slate-100 rounded-lg text-sm text-slate-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Branch
                </label>
                <input
                  type="text"
                  value={branch}
                  disabled
                  className="w-full px-3 py-2 border border-slate-200 bg-slate-100 rounded-lg text-sm text-slate-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Account Number
                </label>
                <input
                  type="text"
                  value={accountNumber}
                  disabled
                  className="w-full px-3 py-2 border border-slate-200 bg-slate-100 rounded-lg text-sm font-mono text-slate-600"
                />
              </div>
            </div>
          ) : (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 flex items-center gap-2.5">
              <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
              <span>
                Company bank account is not required for received cheques until the <strong>Approve / Deposit</strong> stage.
              </span>
            </div>
          )}

          {/* Dates & Status */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" /> Cheque Date *
              </label>
              <input
                type="date"
                value={chequeDate}
                onChange={e => setChequeDate(e.target.value)}
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Status
              </label>
              <select
                value={status}
                disabled={isTransferred || cheque.status === "cleared"}
                onChange={e => setStatus(e.target.value as ChequeStatus)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-primary capitalize disabled:bg-slate-100"
              >
                <option value="pending">Pending</option>
                <option value="received">Received</option>
                <option value="issued">Issued</option>
                <option value="deposited">Deposited</option>
                <option value="cleared">Cleared</option>
                <option value="bounced">Bounced</option>
                <option value="cancelled">Cancelled</option>
                {isTransferred && <option value="transferred">Transferred</option>}
              </select>
            </div>
          </div>

          {/* Notes & Ref */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Reference
              </label>
              <input
                type="text"
                value={reference}
                onChange={e => setReference(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Notes
              </label>
              <input
                type="text"
                value={notes}
                onChange={e => setNotes(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          {/* Buttons */}
          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-900 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm shadow-sm transition flex items-center gap-2 disabled:opacity-50"
            >
              {saving ? "Saving Changes..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
