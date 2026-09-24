"use client";

import { Cheque } from "@/types";
import ChequeStatusBadge from "./ChequeStatusBadge";
import ChequePartyBadge from "./ChequePartyBadge";
import { 
  X, Building2, Calendar, ArrowRightLeft, 
  Clock, CheckCircle2, ArrowDownLeft, ArrowUpRight, 
  Trash2, Edit, AlertOctagon 
} from "lucide-react";

interface ChequeDetailsModalProps {
  cheque: Cheque | null;
  onClose: () => void;
  onEdit?: (cheque: Cheque) => void;
  onTransfer?: (cheque: Cheque) => void;
  onProcess?: (cheque: Cheque) => void;
  onBounce?: (cheque: Cheque) => void;
  onDelete?: (cheque: Cheque) => void;
  canEdit?: boolean;
  canTransfer?: boolean;
  canDelete?: boolean;
}

export default function ChequeDetailsModal({
  cheque,
  onClose,
  onEdit,
  onTransfer,
  onProcess,
  onBounce,
  onDelete,
  canEdit = true,
  canTransfer = true,
  canDelete = true,
}: ChequeDetailsModalProps) {
  if (!cheque) return null;

  const isInCheque = cheque.type === "in" || (cheque.type as string) === "received";
  const isTransferred = cheque.status === "transferred" || cheque.isTransferred;
  const isEligibleForTransfer = isInCheque && !isTransferred && cheque.status !== "cleared" && cheque.status !== "bounced" && cheque.status !== "cancelled";
  const canBeProcessed = cheque.status !== "cleared" && cheque.status !== "cancelled" && cheque.status !== "bounced";

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm ${
              isInCheque ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
            }`}>
              {isInCheque ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-slate-900 text-lg">
                  Cheque #{cheque.chequeNo}
                </h3>
                <ChequeStatusBadge status={cheque.status} size="sm" />
              </div>
              <p className="text-xs text-slate-500 font-medium">
                {isInCheque ? "Inbound Cheque (Received)" : "Outbound Cheque (Issued)"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Top Hero Banner - Amount */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-400 font-semibold">Cheque Amount</p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-3xl font-black tracking-tight text-white">
                  {cheque.currency || "Rs."} {cheque.amount.toLocaleString()}
                </span>
                <span className="text-xs text-slate-300 font-mono">
                  {cheque.currency || "LKR"}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className={`px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wider ${
                isInCheque ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30" : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
              }`}>
                {isInCheque ? "IN CHEQUE" : "OUT CHEQUE"}
              </span>
            </div>
          </div>

          {/* Transferred Banner if applicable */}
          {isTransferred && (
            <div className="p-4 rounded-xl bg-purple-50 border border-purple-200 space-y-3">
              <div className="flex items-center justify-between border-b border-purple-200/60 pb-2">
                <div className="flex items-center gap-2 text-purple-900 font-bold text-sm">
                  <ArrowRightLeft className="w-4 h-4 text-purple-600" />
                  <span>TRANSFERRED CHEQUE HISTORY</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-200 text-purple-900">
                  Status: Transferred
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-purple-950">
                <div>
                  <span className="text-purple-600 block font-medium">Transferred To:</span>
                  <span className="font-bold text-sm text-purple-950">{cheque.transferredToPartyName || "Unknown"}</span>
                  <span className="capitalize text-[11px] text-purple-700 ml-1">
                    ({(cheque.transferredToPartyType || "supplier").replace("_", " ")})
                  </span>
                </div>
                <div>
                  <span className="text-purple-600 block font-medium">Transfer Date:</span>
                  <span className="font-bold text-slate-800">{cheque.transferredDate || "-"}</span>
                </div>
                {cheque.transferredReference && (
                  <div>
                    <span className="text-purple-600 block font-medium">Transfer Reference:</span>
                    <span className="font-semibold text-slate-800">{cheque.transferredReference}</span>
                  </div>
                )}
                {cheque.transferredNotes && (
                  <div className="md:col-span-2 pt-1 border-t border-purple-200/60">
                    <span className="text-purple-600 font-medium">Transfer Notes / Reason: </span>
                    <span className="italic text-slate-800">{cheque.transferredNotes}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Grid Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Party Card */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {isInCheque ? "Received From (Original Party)" : "Issued To (Recipient)"}
              </span>
              <ChequePartyBadge
                partyType={cheque.partyType}
                partyName={cheque.partyName}
                phone={cheque.thirdPartyPhone}
                subText={cheque.thirdPartyReference}
              />
              {cheque.thirdPartyAddress && (
                <p className="text-xs text-slate-600 mt-1">
                  <span className="text-slate-400 font-medium">Address:</span> {cheque.thirdPartyAddress}
                </p>
              )}
              {cheque.thirdPartyNotes && (
                <p className="text-xs text-slate-500 italic mt-1">
                  Note: {cheque.thirdPartyNotes}
                </p>
              )}
            </div>

            {/* Bank Card */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {isInCheque ? "Deposited Bank Account" : "Issued Bank Account"}
              </span>
              {cheque.bankName ? (
                <>
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-slate-500" />
                    <span className="font-bold text-slate-900 text-sm">{cheque.bankName}</span>
                  </div>
                  <div className="text-xs text-slate-600 space-y-0.5">
                    {cheque.branch && <p>Branch: <strong className="text-slate-800">{cheque.branch}</strong></p>}
                    {cheque.accountNumber && <p>Account Ref: <strong className="font-mono text-slate-800">{cheque.accountNumber}</strong></p>}
                  </div>
                </>
              ) : (
                <div className="text-xs text-slate-500 italic flex items-center gap-1.5 py-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>Not deposited yet (Selected during Approve / Deposit)</span>
                </div>
              )}
            </div>

            {/* Dates Card */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Important Dates
              </span>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" /> Cheque Date:
                  </span>
                  <span className="font-bold text-slate-800">{cheque.chequeDate || cheque.issueDate || "-"}</span>
                </div>
                {isInCheque && (
                  <div className="flex justify-between">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400" /> Received Date:
                    </span>
                    <span className="font-bold text-slate-800">{cheque.receivedDate || cheque.chequeDate || "-"}</span>
                  </div>
                )}
                {!isInCheque && (
                  <div className="flex justify-between">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400" /> Issued Date:
                    </span>
                    <span className="font-bold text-slate-800">{cheque.issuedDate || cheque.chequeDate || "-"}</span>
                  </div>
                )}
              </div>
            </div>

            {/* References & Meta */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                References & Notes
              </span>
              <div className="text-xs space-y-1">
                {cheque.reference ? (
                  <p><span className="text-slate-500">Ref:</span> <span className="font-medium text-slate-800">{cheque.reference}</span></p>
                ) : null}
                {cheque.notes ? (
                  <p className="text-slate-600 italic bg-white p-2 rounded border border-slate-200">{cheque.notes}</p>
                ) : (
                  <p className="text-slate-400 italic">No additional notes.</p>
                )}
              </div>
            </div>
          </div>

          {/* Transfer & Activity Timeline */}
          <div className="space-y-3 pt-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-slate-400" /> Cheque Lifecycle & Transfer History
            </h4>
            <div className="relative pl-6 border-l-2 border-slate-200 space-y-4 text-xs">
              {/* Event 1: Creation */}
              <div className="relative">
                <span className="absolute -left-[31px] top-0 w-3 h-3 rounded-full bg-slate-400 ring-4 ring-white" />
                <p className="font-bold text-slate-800">
                  {isInCheque ? "Received Inbound Cheque" : "Cheque Issued"}
                </p>
                <p className="text-slate-500">
                  {isInCheque ? `Received from ${cheque.partyName}` : `Issued to ${cheque.partyName}`} on {cheque.receivedDate || cheque.chequeDate}
                </p>
              </div>

              {/* Event 2+: Any transfer history records */}
              {cheque.transferHistory?.map((hist, i) => (
                <div key={hist.id || i} className="relative">
                  <span className="absolute -left-[31px] top-0 w-3 h-3 rounded-full bg-purple-500 ring-4 ring-white" />
                  <p className="font-bold text-purple-900">
                    Transferred to {hist.toPartyName} ({hist.toPartyType.replace("_", " ")})
                  </p>
                  <p className="text-slate-500">
                    Transferred on {hist.transferredDate} {hist.notes ? `— "${hist.notes}"` : ""}
                  </p>
                </div>
              ))}

              {/* Event 3: If marked cleared */}
              {cheque.status === "cleared" && (
                <div className="relative">
                  <span className="absolute -left-[31px] top-0 w-3 h-3 rounded-full bg-emerald-500 ring-4 ring-white" />
                  <p className="font-bold text-emerald-800">Cheque Cleared</p>
                  <p className="text-slate-500">Successfully cleared and deposited in bank account.</p>
                </div>
              )}

              {/* Event 4: If marked bounced */}
              {cheque.status === "bounced" && (
                <div className="relative">
                  <span className="absolute -left-[31px] top-0 w-3 h-3 rounded-full bg-rose-500 ring-4 ring-white" />
                  <p className="font-bold text-rose-800">Cheque Bounced</p>
                  <p className="text-slate-500">Payment dishonoured or returned unpaid by bank.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Modal Actions Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {canDelete && onDelete && (
              <button
                type="button"
                onClick={() => {
                  onDelete(cheque);
                }}
                className="px-3 py-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {canEdit && onEdit && (
              <button
                type="button"
                onClick={() => {
                  onEdit(cheque);
                }}
                className="px-3.5 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl transition flex items-center gap-1.5"
              >
                <Edit className="w-3.5 h-3.5" /> Edit Cheque
              </button>
            )}

            {isEligibleForTransfer && canTransfer && onTransfer && (
              <button
                type="button"
                onClick={() => {
                  onTransfer(cheque);
                }}
                className="px-3.5 py-2 text-xs font-bold text-purple-700 bg-purple-50 border border-purple-200 hover:bg-purple-100 rounded-xl transition flex items-center gap-1.5"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" /> Transfer Cheque
              </button>
            )}

            {canBeProcessed && onProcess && (
              <button
                type="button"
                onClick={() => {
                  onProcess(cheque);
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm transition flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Process / Clear
              </button>
            )}

            {canBeProcessed && onBounce && (
              <button
                type="button"
                onClick={() => {
                  onBounce(cheque);
                }}
                className="px-3 py-2 text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 rounded-xl transition flex items-center gap-1.5"
              >
                <AlertOctagon className="w-3.5 h-3.5" /> Mark Bounced
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
