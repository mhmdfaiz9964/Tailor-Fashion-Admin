"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Cheque, BankAccount, Customer, Supplier } from "@/types";
import { listenCheque } from "@/lib/services/cheques";
import { listenBanks } from "@/lib/services/banks";
import { listenCustomers } from "@/lib/services/customers";
import { listenSuppliers } from "@/lib/services/suppliers";
import ChequeStatusBadge from "@/components/cheques/ChequeStatusBadge";
import ProcessChequeModal from "@/components/cheques/ProcessChequeModal";
import TransferChequeModal from "@/components/cheques/TransferChequeModal";
import EditChequeModal from "@/components/cheques/EditChequeModal";
import DeleteChequeModal from "@/components/cheques/DeleteChequeModal";
import { 
  ArrowLeft, Edit, Trash2, ArrowRightLeft, CheckCircle2, 
  AlertCircle, FileText, User
} from "lucide-react";
import Link from "next/link";

export default function DedicatedChequeDetailPage() {
  const params = useParams();
  const router = useRouter();
  const chequeId = params.id as string;

  const [cheque, setCheque] = useState<Cheque | null>(null);
  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);

  // Action Modals
  const [processModal, setProcessModal] = useState<"clear" | "bounce" | null>(null);
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  useEffect(() => {
    if (!chequeId) return;

    const unsubCheque = listenCheque(chequeId, (c) => {
      setCheque(c);
      setLoading(false);
    });
    const unsubBanks = listenBanks(setBanks);
    const unsubCusts = listenCustomers(setCustomers);
    const unsubSupps = listenSuppliers(setSuppliers);

    return () => {
      unsubCheque();
      unsubBanks();
      unsubCusts();
      unsubSupps();
    };
  }, [chequeId]);

  if (loading) {
    return (
      <div className="p-16 flex flex-col items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        <p className="text-xs text-slate-500 font-medium mt-3">Loading cheque details...</p>
      </div>
    );
  }

  if (!cheque) {
    return (
      <div className="p-12 text-center text-slate-500 max-w-md mx-auto">
        <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-slate-800">Cheque Not Found</h3>
        <p className="text-xs text-slate-400 mt-1">This cheque does not exist or has been deleted.</p>
        <Link
          href="/cheques"
          className="mt-4 inline-flex items-center px-4 py-2 bg-primary text-white text-xs font-bold rounded-xl"
        >
          Back to Cheques
        </Link>
      </div>
    );
  }

  const isIn = cheque.type === "in" || (cheque.type as string) === "received";
  const isTransferred = cheque.status === "transferred" || cheque.isTransferred;
  const canBeProcessed = cheque.status !== "cleared" && cheque.status !== "cancelled" && cheque.status !== "bounced";
  const isEligibleForTransfer = isIn && !isTransferred && cheque.status !== "cleared" && cheque.status !== "bounced" && cheque.status !== "cancelled";

  return (
    <div className="max-w-[1000px] mx-auto pb-20 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/cheques"
            className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 transition"
          >
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-slate-900 tracking-tight font-mono">
                Cheque #{cheque.chequeNo}
              </h1>
              <ChequeStatusBadge status={cheque.status} />
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                isTransferred ? "bg-purple-100 text-purple-800" :
                isIn ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
              }`}>
                {isTransferred ? "Transferred" : isIn ? "Cheque In (Received)" : "Cheque Out (Issued)"}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Party: <strong className="text-slate-700 font-semibold">{cheque.partyName}</strong> 
              {cheque.partyType && ` (${cheque.partyType.toUpperCase()})`}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {canBeProcessed && (
            <button
              onClick={() => setProcessModal("clear")}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
            >
              <CheckCircle2 className="w-4 h-4" /> Mark as Paid / Cleared
            </button>
          )}

          {canBeProcessed && (
            <button
              onClick={() => setProcessModal("bounce")}
              className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
            >
              <AlertCircle className="w-4 h-4" /> Mark as Rejected / Bounced
            </button>
          )}

          {isEligibleForTransfer && (
            <button
              onClick={() => setIsTransferOpen(true)}
              className="px-4 py-2 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
            >
              <ArrowRightLeft className="w-4 h-4" /> Transfer to Supplier
            </button>
          )}

          <button
            onClick={() => setIsEditOpen(true)}
            className="px-3.5 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50 transition flex items-center gap-1.5"
          >
            <Edit className="w-3.5 h-3.5" /> Edit
          </button>

          <button
            onClick={() => setIsDeleteOpen(true)}
            className="px-3.5 py-2 bg-rose-50 text-rose-600 rounded-xl text-xs font-semibold hover:bg-rose-100 transition flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete
          </button>
        </div>
      </div>

      {/* Primary KPI Card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold uppercase text-slate-400 block mb-1">Cheque Amount</span>
          <p className="text-3xl font-black text-slate-900">
            {cheque.currency || "Rs."} {cheque.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            {isIn ? "Incoming funds received" : "Outgoing funds issued"}
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold uppercase text-slate-400 block mb-1">Maturity / Cheque Date</span>
          <p className="text-2xl font-black text-slate-800">
            {cheque.chequeDate ? new Date(cheque.chequeDate).toLocaleDateString() : "-"}
          </p>
          {cheque.depositDate && (
            <p className="text-xs text-slate-400 mt-1">
              Deposit Date: {new Date(cheque.depositDate).toLocaleDateString()}
            </p>
          )}
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold uppercase text-slate-400 block mb-1">Bank Information</span>
          <p className="text-xl font-bold text-slate-900 truncate">{cheque.bankName || "Not assigned"}</p>
          <p className="text-xs text-slate-500 mt-0.5">
            {cheque.branch ? `Branch: ${cheque.branch}` : ""} 
            {cheque.accountNumber ? ` • A/C: ${cheque.accountNumber}` : ""}
          </p>
        </div>
      </div>

      {/* Detailed Specifications */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left: Party & Relation */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
            <User className="w-4 h-4 text-primary" /> Party Details
          </h2>

          <div className="space-y-3 text-xs divide-y divide-slate-100">
            <div className="flex justify-between py-2">
              <span className="text-slate-500">Party Name:</span>
              <span className="font-bold text-slate-900">{cheque.partyName}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-slate-500">Party Type:</span>
              <span className="font-bold uppercase text-primary">{cheque.partyType}</span>
            </div>
            {cheque.thirdPartyPhone && (
              <div className="flex justify-between py-2">
                <span className="text-slate-500">Contact Phone:</span>
                <span className="font-mono text-slate-800 font-semibold">{cheque.thirdPartyPhone}</span>
              </div>
            )}
            {cheque.thirdPartyAddress && (
              <div className="flex justify-between py-2">
                <span className="text-slate-500">Address:</span>
                <span className="text-slate-700">{cheque.thirdPartyAddress}</span>
              </div>
            )}
            <div className="flex justify-between py-2">
              <span className="text-slate-500">Reference:</span>
              <span className="font-mono text-slate-800">{cheque.reference || "-"}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-slate-500">Created At:</span>
              <span className="text-slate-700">{new Date(cheque.createdAt).toLocaleString()}</span>
            </div>
          </div>

          {cheque.notes && (
            <div className="pt-2 border-t border-slate-100">
              <span className="text-xs font-bold text-slate-400 uppercase block mb-1">Notes</span>
              <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200">
                {cheque.notes}
              </p>
            </div>
          )}
        </div>

        {/* Right: Endorsement & Transfer History */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2 mb-3">
              <ArrowRightLeft className="w-4 h-4 text-purple-600" /> Endorsement & Transfer Info
            </h2>

            {isTransferred ? (
              <div className="p-4 rounded-xl bg-purple-50/70 border border-purple-200 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-purple-700 font-medium">Transferred To:</span>
                  <strong className="text-purple-950 font-bold">{cheque.transferredToPartyName}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-purple-700 font-medium">To Party Type:</span>
                  <span className="font-bold uppercase text-purple-900">{cheque.transferredToPartyType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-purple-700 font-medium">Transfer Date:</span>
                  <span className="font-semibold text-purple-900">{cheque.transferredDate || "-"}</span>
                </div>
                {cheque.transferredReference && (
                  <div className="flex justify-between">
                    <span className="text-purple-700 font-medium">Transfer Ref:</span>
                    <span className="font-mono text-purple-900">{cheque.transferredReference}</span>
                  </div>
                )}
                {cheque.transferredNotes && (
                  <div className="pt-2 border-t border-purple-200/60 text-purple-800">
                    <span className="font-bold block">Notes:</span>
                    {cheque.transferredNotes}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-6 text-center text-slate-400 border border-dashed rounded-xl text-xs">
                This cheque has not been transferred or endorsed to another party.
              </div>
            )}
          </div>

          {/* Audit / Transfer Log */}
          {cheque.transferHistory && cheque.transferHistory.length > 0 && (
            <div className="pt-4 border-t border-slate-100">
              <span className="text-xs font-bold text-slate-500 uppercase block mb-2">Audit Transfer Log</span>
              <div className="space-y-2">
                {cheque.transferHistory.map((h) => (
                  <div key={h.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                    <p className="font-bold text-slate-800">
                      From {h.fromPartyName} → To {h.toPartyName}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Date: {h.transferredDate} | Amount: Rs. {h.amount.toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {processModal && (
        <ProcessChequeModal
          cheque={cheque}
          banks={banks}
          mode={processModal}
          onClose={() => setProcessModal(null)}
          onSuccess={() => setProcessModal(null)}
        />
      )}

      {isTransferOpen && (
        <TransferChequeModal
          cheque={cheque}
          customers={customers}
          suppliers={suppliers}
          onClose={() => setIsTransferOpen(false)}
          onSuccess={() => setIsTransferOpen(false)}
        />
      )}

      {isEditOpen && (
        <EditChequeModal
          cheque={cheque}
          customers={customers}
          suppliers={suppliers}
          banks={banks}
          onClose={() => setIsEditOpen(false)}
          onSuccess={() => setIsEditOpen(false)}
        />
      )}

      {isDeleteOpen && (
        <DeleteChequeModal
          cheque={cheque}
          onClose={() => setIsDeleteOpen(false)}
          onSuccess={() => {
            setIsDeleteOpen(false);
            router.push("/cheques");
          }}
        />
      )}
    </div>
  );
}
