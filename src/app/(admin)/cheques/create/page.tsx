"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Customer, Supplier, BankAccount, ChequePartyType } from "@/types";
import { getCustomers } from "@/lib/services/customers";
import { getSuppliers } from "@/lib/services/suppliers";
import { getBanks } from "@/lib/services/banks";
import { createCheque } from "@/lib/services/cheques";
import { ArrowLeft, ArrowDownLeft, ArrowUpRight, User, Building2, Globe, Calendar, Plus } from "lucide-react";
import Link from "next/link";
import toast from "react-hot-toast";
import RealChequePreview from "@/components/cheques/RealChequePreview";

function CreateChequeForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const initialTypeParam = searchParams.get("type");
  const [type, setType] = useState<"in" | "out">(
    initialTypeParam === "out" ? "out" : "in"
  );
  const [partyType, setPartyType] = useState<ChequePartyType>("customer");

  const [selectedCustomerId, setSelectedCustomerId] = useState(searchParams.get("customerId") || "");
  const [selectedSupplierId, setSelectedSupplierId] = useState(searchParams.get("supplierId") || "");
  const [thirdPartyName, setThirdPartyName] = useState("");
  const [thirdPartyPhone, setThirdPartyPhone] = useState("");
  const [thirdPartyAddress, setThirdPartyAddress] = useState("");
  const [thirdPartyReference, setThirdPartyReference] = useState("");
  const [thirdPartyNotes, setThirdPartyNotes] = useState("");

  const [chequeNo, setChequeNo] = useState("");
  const [selectedBankAccountId, setSelectedBankAccountId] = useState("");

  const [chequeDate, setChequeDate] = useState(new Date().toISOString().split("T")[0]);
  const [eventDate, setEventDate] = useState(new Date().toISOString().split("T")[0]);
  const [amount, setAmount] = useState<string>("");
  const [currency, setCurrency] = useState("LKR");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const [cList, sList, bList] = await Promise.all([
          getCustomers(),
          getSuppliers(),
          getBanks(),
        ]);
        setCustomers(cList);
        setSuppliers(sList);
        setBanks(bList);
      } catch (err) {
        console.error("Error loading cheque dependencies:", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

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
      if (!c) return toast.error("Please select a customer.");
      finalPartyName = c.name;
      finalPartyId = c.id!;
    } else if (partyType === "supplier") {
      const s = suppliers.find(item => item.id === selectedSupplierId);
      if (!s) return toast.error("Please select a supplier.");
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

      toast.success(`Cheque #${newCheque.chequeNo} recorded successfully!`);
      router.push("/cheques");
    } catch (err: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
      toast.error(err.message || "Failed to create cheque.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 flex justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          href="/cheques"
          className="p-2 border border-slate-200 rounded-xl hover:bg-slate-100 text-slate-600 transition"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Create Cheque</h1>
          <p className="text-sm text-slate-500 font-medium mt-0.5">
            Record a new incoming or outgoing cheque in the management system
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
        {/* Live Physical Cheque Preview */}
        <div className="bg-slate-100/70 p-4 rounded-2xl border border-slate-200/90 space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Live Physical Cheque Preview
            </span>
            <span className="text-[11px] font-mono text-slate-400">Sri Lankan Standard Security Leaflet</span>
          </div>
          <RealChequePreview
            chequeNo={chequeNo}
            bankName={type === "out" ? (banks.find(b => b.id === selectedBankAccountId)?.bankName || "Company Bank") : "Commercial Bank of Ceylon"}
            branch={type === "out" ? (banks.find(b => b.id === selectedBankAccountId)?.branch || "Main Branch") : "Pettah Branch"}
            chequeDate={chequeDate}
            payeeName={type === "out" ? (partyType === "supplier" ? (suppliers.find(s => s.id === selectedSupplierId)?.name || "Supplier Payee") : thirdPartyName || "Payee") : "TAILOR FASHION"}
            drawerName={type === "in" ? (partyType === "customer" ? (customers.find(c => c.id === selectedCustomerId)?.name || "Customer Drawer") : thirdPartyName || "Drawer") : "TAILOR FASHION (Authorized)"}
            amount={parseFloat(amount) || 0}
            type={type}
            status="pending"
            isAccountPayee={true}
          />
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Cheque Type */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Cheque Type *
            </label>
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setType("in")}
                className={`py-3.5 px-4 rounded-xl border flex items-center justify-center gap-2.5 font-bold text-sm transition ${
                  type === "in"
                    ? "border-emerald-500 bg-emerald-50 text-emerald-800 shadow-sm ring-1 ring-emerald-500"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <ArrowDownLeft className="w-5 h-5 text-emerald-600" />
                In Cheque (Received)
              </button>
              <button
                type="button"
                onClick={() => setType("out")}
                className={`py-3.5 px-4 rounded-xl border flex items-center justify-center gap-2.5 font-bold text-sm transition ${
                  type === "out"
                    ? "border-amber-500 bg-amber-50 text-amber-800 shadow-sm ring-1 ring-amber-500"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <ArrowUpRight className="w-5 h-5 text-amber-600" />
                Out Cheque (Issued)
              </button>
            </div>
          </div>

          {/* Party Selection Section */}
          <div className="bg-slate-50/80 p-5 rounded-2xl border border-slate-200 space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Party Type *
              </label>
              <div className="grid grid-cols-3 gap-3">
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
                      className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition ${
                        isSelected
                          ? "border-primary bg-primary text-white shadow-sm"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dynamic Party Selector */}
            {partyType === "customer" && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Select Existing Customer *
                </label>
                <select
                  value={selectedCustomerId}
                  onChange={e => setSelectedCustomerId(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:border-primary"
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
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Select Existing Supplier *
                </label>
                <select
                  value={selectedSupplierId}
                  onChange={e => setSelectedSupplierId(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:border-primary"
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
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Third Party Name *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. John Trading / Transporter"
                      value={thirdPartyName}
                      onChange={e => setThirdPartyName(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Contact Phone (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. +94 77 123 4567"
                      value={thirdPartyPhone}
                      onChange={e => setThirdPartyPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Address (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Colombo / Kandy"
                    value={thirdPartyAddress}
                    onChange={e => setThirdPartyAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:border-primary"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Reference / Identity (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. NIC or Business Registration"
                      value={thirdPartyReference}
                      onChange={e => setThirdPartyReference(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Notes (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Endorsed payer / Cashier note"
                      value={thirdPartyNotes}
                      onChange={e => setThirdPartyNotes(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Cheque & Bank Information */}
          <div className={`grid gap-4 ${type === "out" ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1"}`}>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Cheque Number *
              </label>
              <input
                type="text"
                placeholder="e.g. 125478"
                value={chequeNo}
                onChange={e => setChequeNo(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-mono bg-white focus:outline-none focus:border-primary"
              />
            </div>

            {type === "out" && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Our Bank Account *
                </label>
                <select
                  value={selectedBankAccountId}
                  onChange={e => setSelectedBankAccountId(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:border-primary"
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
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Cheque Amount *
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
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
                  className="w-full pl-11 pr-4 py-2.5 border border-slate-300 rounded-xl text-base font-bold text-slate-900 bg-white focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Currency
              </label>
              <select
                value={currency}
                onChange={e => setCurrency(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:border-primary font-medium"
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
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-slate-400" /> Cheque Date (Due Date) *
              </label>
              <input
                type="date"
                value={chequeDate}
                onChange={e => setChequeDate(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-slate-400" />
                {type === "in" ? "Received Date *" : "Issued Date *"}
              </label>
              <input
                type="date"
                value={eventDate}
                onChange={e => setEventDate(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          {/* Description & Notes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Reference / Invoice / Bill No
              </label>
              <input
                type="text"
                placeholder="e.g. INV-1002 or Bill #980"
                value={reference}
                onChange={e => setReference(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Notes
              </label>
              <input
                type="text"
                placeholder="e.g. Deposit after 25th / 30-day PDC"
                value={notes}
                onChange={e => setNotes(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          {/* Action buttons */}
          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
            <Link
              href="/cheques"
              className="px-5 py-2.5 text-sm font-semibold text-slate-600 hover:text-slate-900 transition"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="px-7 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold text-sm shadow-sm transition flex items-center gap-2 disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              {submitting ? "Saving Cheque..." : "Create Cheque"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function CreateChequePage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-slate-500">Loading cheque creator...</div>}>
      <CreateChequeForm />
    </Suspense>
  );
}
