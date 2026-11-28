"use client";

import { useState } from "react";
import { Cheque, Customer, Supplier, BankAccount, ChequePartyType } from "@/types";
import { createCheque, transferCheque } from "@/lib/services/cheques";
import { createCustomer } from "@/lib/services/customers";
import { createSupplier } from "@/lib/services/suppliers";
import RealChequePreview from "./RealChequePreview";
import { 
  X, Plus, Building2, User, Globe, 
  ArrowDownLeft, ArrowUpRight, ArrowRightLeft, Eye, EyeOff, Check
} from "lucide-react";
import toast from "react-hot-toast";

interface CreateChequeModalProps {
  customers: Customer[];
  suppliers: Supplier[];
  banks: BankAccount[];
  availableInCheques?: Cheque[];
  initialType?: "in" | "out" | "transfer";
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
  availableInCheques = [],
  initialType = "in",
  initialPartyType = "customer",
  initialPartyId = "",
  initialPartyName = "",
  lockParty = false,
  onClose,
  onSuccess,
}: CreateChequeModalProps) {
  // Mode: In | Out | Transfer
  const [type, setType] = useState<"in" | "out" | "transfer">(initialType);

  // Transfer specific states
  const [selectedChequeIdToTransfer, setSelectedChequeIdToTransfer] = useState("");
  const [transferTargetPartyType, setTransferTargetPartyType] = useState<"supplier" | "third_party">("supplier");
  const [transferTargetSupplierId, setTransferTargetSupplierId] = useState("");
  const [transferTargetThirdPartyName, setTransferTargetThirdPartyName] = useState("");
  const [transferDate, setTransferDate] = useState(new Date().toISOString().split("T")[0]);

  // General Cheque Party States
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

  // New Party Inline Registration Mode
  const [isRegisteringNewParty, setIsRegisteringNewParty] = useState(false);
  const [newPartyName, setNewPartyName] = useState("");
  const [newPartyPhone, setNewPartyPhone] = useState("");
  const [newPartyAddress, setNewPartyAddress] = useState("");
  const [savingNewParty, setSavingNewParty] = useState(false);

  // Cheque Fields
  const [chequeNo, setChequeNo] = useState("");
  const [selectedBankAccountId, setSelectedBankAccountId] = useState(banks[0]?.id || "");
  const [manualBankName, setManualBankName] = useState("Commercial Bank of Ceylon");
  const [branch, setBranch] = useState("Main City Branch");
  const [accountNumber, setAccountNumber] = useState("");
  const [chequeDate, setChequeDate] = useState(new Date().toISOString().split("T")[0]);
  const [eventDate, setEventDate] = useState(new Date().toISOString().split("T")[0]);
  const [amount, setAmount] = useState<string>("");
  const [currency] = useState("LKR");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [isAccountPayee, setIsAccountPayee] = useState(true);

  // Toggle Live Preview
  const [showPreview, setShowPreview] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Handle Quick Registration of Customer or Supplier
  const handleQuickRegisterParty = async () => {
    if (!newPartyName.trim()) {
      return toast.error("Please enter a name for the new party.");
    }

    setSavingNewParty(true);
    try {
      if (partyType === "customer") {
        const created = await createCustomer({
          name: newPartyName.trim(),
          phone: newPartyPhone.trim(),
          address: newPartyAddress.trim(),
          email: "",
          status: "active",
        });
        setSelectedCustomerId(created.id || "");
        toast.success(`Customer "${created.name}" registered and selected!`);
      } else if (partyType === "supplier" || type === "transfer") {
        const created = await createSupplier({
          name: newPartyName.trim(),
          companyName: newPartyName.trim(),
          phone: newPartyPhone.trim(),
          address: newPartyAddress.trim(),
          email: "",
          status: "active",
        });
        if (type === "transfer") {
          setTransferTargetSupplierId(created.id || "");
        } else {
          setSelectedSupplierId(created.id || "");
        }
        toast.success(`Supplier "${created.name}" registered and selected!`);
      }
      setIsRegisteringNewParty(false);
      setNewPartyName("");
      setNewPartyPhone("");
      setNewPartyAddress("");
    } catch (err: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
      console.error(err);
      toast.error(err.message || "Failed to register party.");
    } finally {
      setSavingNewParty(false);
    }
  };

  // Find selected transferable cheque
  const chequeToTransfer = availableInCheques.find((c) => c.id === selectedChequeIdToTransfer);

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // 1. TRANSFER MODE SUBMISSION
    if (type === "transfer") {
      if (!selectedChequeIdToTransfer) {
        return toast.error("Please select a received cheque to transfer.");
      }

      let toPartyName = "";
      let toPartyId = "";

      if (transferTargetPartyType === "supplier") {
        const s = suppliers.find((x) => x.id === transferTargetSupplierId);
        if (!s) return toast.error("Please select a valid supplier to endorse this cheque to.");
        toPartyName = s.name;
        toPartyId = s.id!;
      } else {
        if (!transferTargetThirdPartyName.trim()) {
          return toast.error("Please enter the name of the party receiving this cheque.");
        }
        toPartyName = transferTargetThirdPartyName.trim();
      }

      setSubmitting(true);
      try {
        await transferCheque(selectedChequeIdToTransfer, {
          toPartyType: transferTargetPartyType,
          toPartyId,
          toPartyName,
          transferDate,
          reference: reference.trim(),
          notes: notes.trim(),
        });
        toast.success(`Cheque endorsed and transferred to ${toPartyName} successfully!`);
        onSuccess(chequeToTransfer!);
        onClose();
      } catch (err: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
        console.error(err);
        toast.error(err.message || "Failed to transfer cheque.");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // 2. IN / OUT CHEQUE SUBMISSION
    if (!chequeNo.trim()) return toast.error("Cheque Number is required.");
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) return toast.error("Please enter a valid amount.");

    let finalBank = manualBankName.trim() || "Commercial Bank of Ceylon";
    let finalBranch = branch.trim();
    let finalAccount = accountNumber.trim();

    if (type === "out") {
      const chosenBank = banks.find((b) => b.id === selectedBankAccountId);
      if (!chosenBank) {
        return toast.error("Please select company bank account for this out cheque.");
      }
      finalBank = chosenBank.bankName || chosenBank.name;
      finalBranch = chosenBank.branch || "";
      finalAccount = chosenBank.accountNumber || "";
    }

    let finalPartyName = "";
    let finalPartyId = "";

    if (partyType === "customer") {
      const c = customers.find((item) => item.id === selectedCustomerId);
      if (!c) return toast.error("Please select or register a valid customer.");
      finalPartyName = c.name;
      finalPartyId = c.id!;
    } else if (partyType === "supplier") {
      const s = suppliers.find((item) => item.id === selectedSupplierId);
      if (!s) return toast.error("Please select or register a valid supplier.");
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
        thirdPartyReference: reference.trim(),
        thirdPartyNotes: notes.trim(),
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

  // Preview data calculation
  const previewPayee = type === "out" 
    ? (partyType === "supplier" ? (suppliers.find(s => s.id === selectedSupplierId)?.name || "Supplier Payee") : thirdPartyName || "Payee")
    : type === "transfer"
    ? (transferTargetPartyType === "supplier" ? (suppliers.find(s => s.id === transferTargetSupplierId)?.name || "Supplier Payee") : transferTargetThirdPartyName || "Payee")
    : "TAILOR FASHION";

  const previewDrawer = type === "in"
    ? (partyType === "customer" ? (customers.find(c => c.id === selectedCustomerId)?.name || "Customer Drawer") : thirdPartyName || "Drawer")
    : "TAILOR FASHION (Authorized)";

  const previewAmount = type === "transfer" && chequeToTransfer ? chequeToTransfer.amount : (parseFloat(amount) || 0);
  const previewBank = type === "out"
    ? (banks.find(b => b.id === selectedBankAccountId)?.bankName || banks.find(b => b.id === selectedBankAccountId)?.name || "Company Bank")
    : type === "transfer" && chequeToTransfer
    ? chequeToTransfer.bankName
    : manualBankName;

  const previewBranch = type === "out"
    ? (banks.find(b => b.id === selectedBankAccountId)?.branch || "Main Branch")
    : type === "transfer" && chequeToTransfer
    ? (chequeToTransfer.branch || "Branch")
    : branch;

  const previewChequeNo = type === "transfer" && chequeToTransfer ? chequeToTransfer.chequeNo : chequeNo;
  const previewDate = type === "transfer" && chequeToTransfer ? (chequeToTransfer.chequeDate || transferDate) : chequeDate;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full overflow-hidden border border-slate-200 flex flex-col my-auto max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-lg">Cheque Management</h3>
              <p className="text-xs text-slate-500 font-medium">Record IN, OUT or TRANSFER cheques with live physical preview</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPreview(!showPreview)}
              className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-100 transition flex items-center gap-1.5"
            >
              {showPreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {showPreview ? "Hide Cheque Preview" : "Show Cheque Preview"}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Container with Split View */}
        <div className="overflow-y-auto flex-1 p-5 sm:p-6 space-y-6">
          {/* Real Cheque Live Preview Box */}
          {showPreview && (
            <div className="bg-slate-100/70 p-4 rounded-2xl border border-slate-200/90 space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  Live Physical Cheque Preview
                </span>
                <span className="text-[11px] font-mono text-slate-400">Sri Lankan Standard Security Leaflet</span>
              </div>
              <RealChequePreview
                chequeNo={previewChequeNo}
                bankName={previewBank}
                branch={previewBranch}
                accountNumber={accountNumber}
                chequeDate={previewDate}
                payeeName={previewPayee}
                drawerName={previewDrawer}
                amount={previewAmount}
                type={type}
                status={type === "transfer" ? "transferred" : "pending"}
                isAccountPayee={isAccountPayee}
              />
            </div>
          )}

          {/* Form Controls */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Cheque Operation Mode Tabs */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Select Operation Type *
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setType("in")}
                  className={`py-3 px-3 rounded-xl border flex items-center justify-center gap-2 font-bold text-xs sm:text-sm transition ${
                    type === "in"
                      ? "border-emerald-600 bg-emerald-50 text-emerald-800 shadow-sm ring-1 ring-emerald-600"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <ArrowDownLeft className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>IN (From Customer)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setType("out")}
                  className={`py-3 px-3 rounded-xl border flex items-center justify-center gap-2 font-bold text-xs sm:text-sm transition ${
                    type === "out"
                      ? "border-amber-600 bg-amber-50 text-amber-800 shadow-sm ring-1 ring-amber-600"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <ArrowUpRight className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>OUT (To Supplier)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setType("transfer")}
                  className={`py-3 px-3 rounded-xl border flex items-center justify-center gap-2 font-bold text-xs sm:text-sm transition ${
                    type === "transfer"
                      ? "border-purple-600 bg-purple-50 text-purple-800 shadow-sm ring-1 ring-purple-600"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <ArrowRightLeft className="w-4 h-4 text-purple-600 shrink-0" />
                  <span>TRANSFER (Endorse Cheque)</span>
                </button>
              </div>
            </div>

            {/* TRANSFER MODE SECTION */}
            {type === "transfer" ? (
              <div className="bg-purple-50/60 p-4 sm:p-5 rounded-2xl border border-purple-200 space-y-4">
                <div className="flex items-center gap-2 text-purple-900 font-bold text-sm">
                  <ArrowRightLeft className="w-4 h-4 text-purple-700" />
                  Endorse / Transfer an Inward Customer Cheque to a Supplier
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
                    1. Select Received Cheque to Transfer *
                  </label>
                  {availableInCheques.length === 0 ? (
                    <div className="p-3 bg-white rounded-xl border border-dashed border-purple-300 text-xs text-slate-500 text-center">
                      No pending received customer cheques available in portfolio to transfer.
                    </div>
                  ) : (
                    <select
                      value={selectedChequeIdToTransfer}
                      onChange={(e) => setSelectedChequeIdToTransfer(e.target.value)}
                      required
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-xs font-semibold bg-white outline-none focus:ring-1 focus:ring-purple-600"
                    >
                      <option value="">-- Choose Cheque from Portfolio --</option>
                      {availableInCheques.map((c) => (
                        <option key={c.id} value={c.id}>
                          CHQ #{c.chequeNo} | Rs. {c.amount.toLocaleString()} | {c.bankName} | From: {c.partyName} (Date: {c.chequeDate})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {chequeToTransfer && (
                  <div className="p-3 bg-white rounded-xl border border-purple-200 text-xs grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Cheque #</span>
                      <span className="font-mono font-bold text-slate-900">{chequeToTransfer.chequeNo}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Amount</span>
                      <span className="font-black text-emerald-700">Rs. {chequeToTransfer.amount.toLocaleString()}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Bank</span>
                      <span className="font-medium text-slate-800">{chequeToTransfer.bankName}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Drawer Customer</span>
                      <span className="font-bold text-slate-900">{chequeToTransfer.partyName}</span>
                    </div>
                  </div>
                )}

                {/* Target Supplier Selector or Instant Registration */}
                <div className="pt-2 border-t border-purple-200">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold text-slate-700 uppercase">
                      2. Endorse To Party *
                    </label>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setTransferTargetPartyType("supplier")}
                        className={`px-2 py-0.5 rounded text-[11px] font-bold transition ${
                          transferTargetPartyType === "supplier" ? "bg-purple-700 text-white" : "bg-slate-200 text-slate-700 hover:bg-slate-300"
                        }`}
                      >
                        Supplier
                      </button>
                      <button
                        type="button"
                        onClick={() => setTransferTargetPartyType("third_party")}
                        className={`px-2 py-0.5 rounded text-[11px] font-bold transition ${
                          transferTargetPartyType === "third_party" ? "bg-purple-700 text-white" : "bg-slate-200 text-slate-700 hover:bg-slate-300"
                        }`}
                      >
                        Third Party
                      </button>
                    </div>
                  </div>

                  {transferTargetPartyType === "supplier" ? (
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[11px] text-slate-500">Choose or register supplier</span>
                        <button
                          type="button"
                          onClick={() => setIsRegisteringNewParty(!isRegisteringNewParty)}
                          className="text-xs font-bold text-purple-700 hover:underline flex items-center gap-1"
                        >
                          {isRegisteringNewParty ? "Select Existing Supplier" : "+ Register New Supplier"}
                        </button>
                      </div>

                      {isRegisteringNewParty ? (
                        <div className="p-3.5 bg-white rounded-xl border border-purple-300 space-y-2.5">
                          <p className="font-bold text-slate-800 text-xs">Register New Supplier On-the-Fly</p>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-0.5">Supplier Name *</label>
                            <input
                              type="text"
                              placeholder="e.g. Apex Fabrics Colombo"
                              value={newPartyName}
                              onChange={(e) => setNewPartyName(e.target.value)}
                              className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs outline-none focus:ring-1 focus:ring-purple-600"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[10px] font-bold text-slate-600 uppercase mb-0.5">Phone</label>
                              <input
                                type="text"
                                placeholder="077xxxxxxx"
                                value={newPartyPhone}
                                onChange={(e) => setNewPartyPhone(e.target.value)}
                                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs outline-none focus:ring-1 focus:ring-purple-600"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-slate-600 uppercase mb-0.5">Address</label>
                              <input
                                type="text"
                                placeholder="Colombo, Sri Lanka"
                                value={newPartyAddress}
                                onChange={(e) => setNewPartyAddress(e.target.value)}
                                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs outline-none focus:ring-1 focus:ring-purple-600"
                              />
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={handleQuickRegisterParty}
                            disabled={savingNewParty}
                            className="w-full py-1.5 bg-purple-700 text-white font-bold rounded-lg hover:bg-purple-800 transition text-xs shadow-xs disabled:opacity-50"
                          >
                            {savingNewParty ? "Saving..." : "Save & Endorse to this Supplier"}
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <select
                            value={transferTargetSupplierId}
                            onChange={(e) => setTransferTargetSupplierId(e.target.value)}
                            required
                            className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-xs font-semibold bg-white outline-none focus:ring-1 focus:ring-purple-600"
                          >
                            <option value="">-- Choose Registered Supplier --</option>
                            {suppliers.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.name} {s.phone ? `(${s.phone})` : ""} - Owed: Rs. {(s.pendingBalance || 0).toLocaleString()}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div>
                      <input
                        type="text"
                        required
                        placeholder="Third Party / Endorsee Name *"
                        value={transferTargetThirdPartyName}
                        onChange={(e) => setTransferTargetThirdPartyName(e.target.value)}
                        className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-xs bg-white outline-none focus:ring-1 focus:ring-purple-600"
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Transfer / Endorsement Date *</label>
                    <input
                      type="date"
                      value={transferDate}
                      onChange={(e) => setTransferDate(e.target.value)}
                      required
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white outline-none focus:ring-1 focus:ring-purple-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Reference</label>
                    <input
                      type="text"
                      placeholder="e.g. Supplier Bill #9021"
                      value={reference}
                      onChange={(e) => setReference(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white outline-none focus:ring-1 focus:ring-purple-600"
                    />
                  </div>
                </div>
              </div>
            ) : (
              /* IN & OUT CHEQUE SECTION */
              <>
                {/* Party Selection Card with Registered vs New Toggle */}
                <div className="bg-slate-50/80 p-4 sm:p-5 rounded-2xl border border-slate-200/90 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Party Details ({type === "in" ? "Customer Drawer" : "Supplier Payee"}) *
                    </label>
                    {!lockParty && (
                      <button
                        type="button"
                        onClick={() => setIsRegisteringNewParty(!isRegisteringNewParty)}
                        className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
                      >
                        {isRegisteringNewParty ? "Select Existing" : `+ New ${partyType === "customer" ? "Customer" : "Supplier"}`}
                      </button>
                    )}
                  </div>

                  {/* Party Type Radio Pill */}
                  {!lockParty && !isRegisteringNewParty && (
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: "customer", label: "Customer", icon: User },
                        { id: "supplier", label: "Supplier", icon: Building2 },
                        { id: "third_party", label: "Third Party", icon: Globe },
                      ].map((opt) => {
                        const Icon = opt.icon;
                        const isSelected = partyType === opt.id;
                        return (
                          <button
                            type="button"
                            key={opt.id}
                            onClick={() => setPartyType(opt.id as ChequePartyType)}
                            className={`py-2 px-3 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                              isSelected
                                ? "border-primary bg-primary text-white shadow-xs"
                                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Inline New Party Registration */}
                  {isRegisteringNewParty ? (
                    <div className="p-3.5 bg-white rounded-xl border border-primary/30 space-y-2.5 shadow-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800 text-xs">
                          Create & Link New {partyType === "customer" ? "Customer" : "Supplier"}
                        </span>
                        <span className="text-[10px] text-slate-400">Instant registration</span>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 uppercase mb-0.5">Name *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Dynamic Textiles Ltd"
                          value={newPartyName}
                          onChange={(e) => setNewPartyName(e.target.value)}
                          className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-0.5">Phone</label>
                          <input
                            type="text"
                            placeholder="077xxxxxxx"
                            value={newPartyPhone}
                            onChange={(e) => setNewPartyPhone(e.target.value)}
                            className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs outline-none focus:ring-1 focus:ring-primary"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-0.5">Address</label>
                          <input
                            type="text"
                            placeholder="Colombo"
                            value={newPartyAddress}
                            onChange={(e) => setNewPartyAddress(e.target.value)}
                            className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs outline-none focus:ring-1 focus:ring-primary"
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleQuickRegisterParty}
                        disabled={savingNewParty}
                        className="w-full py-1.5 bg-primary text-white font-bold rounded-lg hover:bg-[#003818] transition text-xs shadow-xs disabled:opacity-50"
                      >
                        {savingNewParty ? "Registering..." : `Register & Select ${partyType === "customer" ? "Customer" : "Supplier"}`}
                      </button>
                    </div>
                  ) : (
                    /* Existing Party Selectors */
                    <div>
                      {partyType === "customer" && (
                        <select
                          value={selectedCustomerId}
                          onChange={(e) => setSelectedCustomerId(e.target.value)}
                          disabled={lockParty}
                          required
                          className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-xs font-semibold bg-white outline-none focus:ring-1 focus:ring-primary"
                        >
                          <option value="">-- Choose Registered Customer --</option>
                          {customers.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name} {c.phone ? `(${c.phone})` : ""} - Due: Rs. {(c.pendingBalance || 0).toLocaleString()}
                            </option>
                          ))}
                        </select>
                      )}

                      {partyType === "supplier" && (
                        <select
                          value={selectedSupplierId}
                          onChange={(e) => setSelectedSupplierId(e.target.value)}
                          disabled={lockParty}
                          required
                          className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-xs font-semibold bg-white outline-none focus:ring-1 focus:ring-primary"
                        >
                          <option value="">-- Choose Registered Supplier --</option>
                          {suppliers.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name} {s.phone ? `(${s.phone})` : ""} - Owed: Rs. {(s.pendingBalance || 0).toLocaleString()}
                            </option>
                          ))}
                        </select>
                      )}

                      {partyType === "third_party" && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            required
                            placeholder="Party / Drawer Name *"
                            value={thirdPartyName}
                            onChange={(e) => setThirdPartyName(e.target.value)}
                            className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white outline-none focus:ring-1 focus:ring-primary"
                          />
                          <input
                            type="text"
                            placeholder="Contact Phone"
                            value={thirdPartyPhone}
                            onChange={(e) => setThirdPartyPhone(e.target.value)}
                            className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white outline-none focus:ring-1 focus:ring-primary"
                          />
                          <input
                            type="text"
                            placeholder="Address / Location"
                            value={thirdPartyAddress}
                            onChange={(e) => setThirdPartyAddress(e.target.value)}
                            className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white outline-none focus:ring-1 focus:ring-primary sm:col-span-2"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Company Bank Account for OUT Cheque */}
                {type === "out" && (
                  <div className="bg-amber-50/70 p-4 rounded-xl border border-amber-200 space-y-2">
                    <label className="block text-xs font-bold text-amber-900 uppercase">
                      Company Drawer Bank Account *
                    </label>
                    <select
                      value={selectedBankAccountId}
                      onChange={(e) => setSelectedBankAccountId(e.target.value)}
                      required
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-xs font-bold bg-white outline-none focus:ring-1 focus:ring-amber-600"
                    >
                      <option value="">-- Choose Company Bank Account --</option>
                      {banks.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} ({b.bankName}) - A/C: {b.accountNumber} - Bal: Rs. {(b.currentBalance || 0).toLocaleString()}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Cheque Core Details Card */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Cheque Number *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 004819"
                      value={chequeNo}
                      onChange={(e) => setChequeNo(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-mono font-bold bg-white outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Cheque Amount (Rs.) *</label>
                    <input
                      type="number"
                      required
                      min="1"
                      step="any"
                      placeholder="e.g. 50000"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-black text-slate-900 bg-white outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  {type === "in" && (
                    <>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Customer Bank Name *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Bank of Ceylon / Commercial Bank"
                          value={manualBankName}
                          onChange={(e) => setManualBankName(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Bank Branch</label>
                        <input
                          type="text"
                          placeholder="e.g. Pettah Branch"
                          value={branch}
                          onChange={(e) => setBranch(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    </>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                      Cheque Date (Maturity Date) *
                    </label>
                    <input
                      type="date"
                      required
                      value={chequeDate}
                      onChange={(e) => setChequeDate(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                      {type === "in" ? "Received Date" : "Issue Date"} *
                    </label>
                    <input
                      type="date"
                      required
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Account Number</label>
                    <input
                      type="text"
                      placeholder="e.g. 10008492019"
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-mono bg-white outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Reference / Invoice #</label>
                    <input
                      type="text"
                      placeholder="e.g. INV-1002"
                      value={reference}
                      onChange={(e) => setReference(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="acPayeeCheck"
                    checked={isAccountPayee}
                    onChange={(e) => setIsAccountPayee(e.target.checked)}
                    className="w-4 h-4 rounded text-primary focus:ring-primary"
                  />
                  <label htmlFor="acPayeeCheck" className="text-xs font-semibold text-slate-700 cursor-pointer">
                    Cross Cheque: <strong>{"// A/C PAYEE ONLY //"}</strong> (Non-negotiable to bearer)
                  </label>
                </div>
              </>
            )}

            {/* Notes */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Notes / Remarks</label>
              <textarea
                rows={2}
                placeholder="Additional notes about this cheque..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            {/* Action Bar */}
            <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-7 py-2.5 bg-primary text-white rounded-xl text-xs font-bold hover:bg-[#003818] transition flex items-center shadow-md disabled:opacity-50"
              >
                {submitting ? (
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></span>
                ) : (
                  <Check className="w-4 h-4 mr-1.5" />
                )}
                {type === "transfer" ? "Confirm Cheque Transfer" : `Record ${type.toUpperCase()} Cheque`}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
