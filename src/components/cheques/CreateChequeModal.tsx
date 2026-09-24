"use client";

import { useState } from "react";
import { Cheque, Customer, Supplier, BankAccount, ChequePartyType, ChequeType } from "@/types";
import { createCheque } from "@/lib/services/cheques";
import { X, Plus, Calendar, Building2, User, Globe, ArrowDownLeft, ArrowUpRight } from "lucide-react";
import toast from "react-hot-toast";

interface CreateChequeModalProps {
  customers: Customer[];
  suppliers: Supplier[];
  banks: BankAccount[];
  initialType?: ChequeType;
  initialPartyType?: ChequePartyType;
  initialPartyId?: string;
  initialPartyName?: string;
  lockParty?: boolean;
  onClose: () => void;
  onSuccess: (cheque: Cheque) => void;
}

export default function CreateChequeModal({
  customers,
  suppliers,
  banks,
  initialType = "in",
  initialPartyType = "customer",
  initialPartyId = "",
  initialPartyName = "",
  lockParty = false,
  onClose,
  onSuccess,
}: CreateChequeModalProps) {
  const [type, setType] = useState<"in" | "out">(
    initialType === "out" || (initialType as string) === "issued" ? "out" : "in"
  );
  const [partyType, setPartyType] = useState<ChequePartyType>(initialPartyType);

  const [selectedCustomerId, setSelectedCustomerId] = useState(
    initialPartyType === "customer" ? initialPartyId : ""
  );
  const [selectedSupplierId, setSelectedSupplierId] = useState(
    initialPartyType === "supplier" ? initialPartyId : ""
  );
  const [thirdPartyName, setThirdPartyName] = useState(
    initialPartyType === "third_party" ? initialPartyName : ""
  );
  const [thirdPartyPhone, setThirdPartyPhone] = useState("");
  const [thirdPartyAddress, setThirdPartyAddress] = useState("");
  const [thirdPartyReference, setThirdPartyReference] = useState("");
  const [thirdPartyNotes, setThirdPartyNotes] = useState("");

  const [chequeNo, setChequeNo] = useState("");
  const [selectedBankAccountId, setSelectedBankAccountId] = useState("");

  const [chequeDate, setChequeDate] = useState(new Date().toISOString().split("T")[0]);
  const [eventDate, setEventDate] = useState(new Date().toISOString().split("T")[0]); // received or issued date
  const [amount, setAmount] = useState<string>("");
  const [currency, setCurrency] = useState("LKR");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!chequeNo.trim()) return toast.error("Cheque Number is required.");
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) return toast.error("Please enter a valid amount.");

    let finalBank = "";
    let finalBranch = "";
    let finalAccount = "";

    if (type === "out") {
      const chosenBank = banks.find(b => b.id === selectedBankAccountId);
      if (!chosenBank) {
        return toast.error("Please select our company bank account for this out cheque.");
      }
      finalBank = chosenBank.bankName || chosenBank.name;
      finalBranch = chosenBank.branch || "";
      finalAccount = chosenBank.accountNumber || "";
    }

    let finalPartyName = "";
    let finalPartyId = "";

    if (partyType === "customer") {
      const c = customers.find(item => item.id === selectedCustomerId);
      if (!c) return toast.error("Please select a valid customer.");
      finalPartyName = c.name;
      finalPartyId = c.id!;
    } else if (partyType === "supplier") {
      const s = suppliers.find(item => item.id === selectedSupplierId);
      if (!s) return toast.error("Please select a valid supplier.");
      finalPartyName = s.name;
      finalPartyId = s.id!;
    } else {
      if (!thirdPartyName.trim()) {
        return toast.error("Please enter the third-party name.");
      }
      finalPartyName = thirdPartyName.trim();
    }

    setSubmitting(true);
    try {
      const newCheque = await createCheque({
        chequeNo: chequeNo.trim(),
        type,
        partyType,
        partyId: finalPartyId,
        partyName: finalPartyName,
        thirdPartyPhone: thirdPartyPhone.trim(),
        thirdPartyAddress: thirdPartyAddress.trim(),
        thirdPartyReference: thirdPartyReference.trim(),
        thirdPartyNotes: thirdPartyNotes.trim(),
        bankAccountId: type === "out" ? selectedBankAccountId : undefined,
        bankName: finalBank,
        branch: finalBranch,
        accountNumber: finalAccount,
        chequeDate,
        receivedDate: type === "in" ? eventDate : undefined,
        issuedDate: type === "out" ? eventDate : undefined,
        depositDate: chequeDate,
        amount: numAmount,
        currency,
        reference: reference.trim(),
        notes: notes.trim(),
        status: type === "in" ? "pending" : "issued",
      });

      toast.success(`Cheque #${newCheque.chequeNo} created successfully!`);
      onSuccess(newCheque);
      onClose();
    } catch (err: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
      toast.error(err.message || "Failed to create cheque.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-lg">Create New Cheque</h3>
              <p className="text-xs text-slate-500 font-medium">Record a new inbound or outbound cheque</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Cheque Type Selection (In Cheque vs Out Cheque) */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Cheque Type *
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setType("in")}
                className={`py-3 px-4 rounded-xl border flex items-center justify-center gap-2 font-bold text-sm transition ${
                  type === "in"
                    ? "border-emerald-500 bg-emerald-50 text-emerald-800 shadow-sm ring-1 ring-emerald-500"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
                In Cheque (Received)
              </button>
              <button
                type="button"
                onClick={() => setType("out")}
                className={`py-3 px-4 rounded-xl border flex items-center justify-center gap-2 font-bold text-sm transition ${
                  type === "out"
                    ? "border-amber-500 bg-amber-50 text-amber-800 shadow-sm ring-1 ring-amber-500"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <ArrowUpRight className="w-4 h-4 text-amber-600" />
                Out Cheque (Issued)
              </button>
            </div>
          </div>

          {/* Party Selection Section */}
          <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200/80 space-y-3">
            {lockParty ? (
              <div className="p-3 bg-white rounded-lg border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Party Type: {partyType.toUpperCase().replace("_", " ")}
                  </span>
                  <span className="font-bold text-slate-900 text-sm">
                    {partyType === "customer"
                      ? (customers.find(c => c.id === selectedCustomerId)?.name || initialPartyName)
                      : partyType === "supplier"
                      ? (suppliers.find(s => s.id === selectedSupplierId)?.name || initialPartyName)
                      : (thirdPartyName || initialPartyName)}
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-slate-100 text-slate-600">
                  Pre-Selected
                </span>
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Party Type *
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: "customer", label: "Customer", icon: User },
                      { id: "supplier", label: "Supplier", icon: Building2 },
                      { id: "third_party", label: "Third Party", icon: Globe },
                    ].map(opt => {
                      const Icon = opt.icon;
                      const isSelected = partyType === opt.id;
                      return (
                        <button
                          type="button"
                          key={opt.id}
                          onClick={() => setPartyType(opt.id as ChequePartyType)}
                          className={`py-2 px-3 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                            isSelected
                              ? "border-primary bg-primary text-white shadow-sm"
                              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Dynamic Party Selector */}
                {partyType === "customer" && (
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

                {partyType === "supplier" && (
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

                {partyType === "third_party" && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Third Party Name *
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. ABC Holdings / John Trading"
                          value={thirdPartyName}
                          onChange={e => setThirdPartyName(e.target.value)}
                          required
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-primary"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Contact Number (Optional)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. 0771234567"
                          value={thirdPartyPhone}
                          onChange={e => setThirdPartyPhone(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-primary"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Address (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Colombo / Kandy"
                        value={thirdPartyAddress}
                        onChange={e => setThirdPartyAddress(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Reference / Identity (Optional)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Customer payment / NIC / Reg"
                          value={thirdPartyReference}
                          onChange={e => setThirdPartyReference(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-primary"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Notes (Optional)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Third-party cheque"
                          value={thirdPartyNotes}
                          onChange={e => setThirdPartyNotes(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-primary"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Cheque & Bank Details */}
          <div className={`grid gap-4 ${type === "out" ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1"}`}>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Cheque Number *
              </label>
              <input
                type="text"
                placeholder="e.g. 125478"
                value={chequeNo}
                onChange={e => setChequeNo(e.target.value)}
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono bg-white focus:outline-none focus:border-primary"
              />
            </div>

            {type === "out" && (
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
            )}
          </div>

          {/* Amount & Currency */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Cheque Amount *
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                  Rs.
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  required
                  className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg text-sm font-bold text-slate-900 bg-white focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Currency
              </label>
              <select
                value={currency}
                onChange={e => setCurrency(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-primary font-medium"
              >
                <option value="LKR">LKR (Rs.)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
              </select>
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" /> Cheque Date (Due Date) *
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
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                {type === "in" ? "Received Date *" : "Issued Date *"}
              </label>
              <input
                type="date"
                value={eventDate}
                onChange={e => setEventDate(e.target.value)}
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          {/* Description & Reference */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Reference / Invoice / Bill No
              </label>
              <input
                type="text"
                placeholder="e.g. INV-1002 or Bill #980"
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
                placeholder="e.g. Deposit after 25th / 30-day PDC"
                value={notes}
                onChange={e => setNotes(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          {/* Action Buttons */}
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
              disabled={submitting}
              className="px-6 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold text-sm shadow-sm transition flex items-center gap-2 disabled:opacity-50"
            >
              {submitting ? "Saving Cheque..." : "Create Cheque"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
