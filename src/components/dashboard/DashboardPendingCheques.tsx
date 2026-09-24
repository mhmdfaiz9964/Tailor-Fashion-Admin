"use client";

import { useState, useMemo } from "react";
import { Cheque } from "@/types";
import { 
  FileCheck, ArrowDownLeft, ArrowUpRight, ArrowRightLeft, 
  Calendar, Building2, Eye, ExternalLink, Clock, AlertTriangle, CheckCircle2 
} from "lucide-react";
import Link from "next/link";
import ChequeStatusBadge from "@/components/cheques/ChequeStatusBadge";
import ChequeDetailsModal from "@/components/cheques/ChequeDetailsModal";

interface Props {
  cheques: Cheque[];
}

export default function DashboardPendingCheques({ cheques }: Props) {
  const [filter, setFilter] = useState<"all" | "in" | "out" | "transferred">("all");
  const [selectedCheque, setSelectedCheque] = useState<Cheque | null>(null);

  // Filter for pending cheques (pending, deposited, or transferred status)
  const pendingCheques = useMemo(() => {
    return cheques.filter(c => {
      const isPendingStatus = c.status === "pending" || c.status === "deposited" || c.status === "transferred";
      return isPendingStatus && !c.isDeleted;
    });
  }, [cheques]);

  const inCheques = useMemo(() => {
    return pendingCheques.filter(c => 
      (c.type === "in" || (c.type as string) === "received") && 
      !c.isTransferred && c.status !== "transferred"
    );
  }, [pendingCheques]);

  const outCheques = useMemo(() => {
    return pendingCheques.filter(c => c.type === "out" || (c.type as string) === "issued");
  }, [pendingCheques]);

  const transferredCheques = useMemo(() => {
    return pendingCheques.filter(c => c.isTransferred || c.status === "transferred");
  }, [pendingCheques]);

  const currentList = useMemo(() => {
    if (filter === "in") return inCheques;
    if (filter === "out") return outCheques;
    if (filter === "transferred") return transferredCheques;
    return pendingCheques;
  }, [filter, pendingCheques, inCheques, outCheques, transferredCheques]);

  // Helper for due calculation
  const getDueInfo = (dateVal?: string) => {
    if (!dateVal) return { label: "No Date", color: "text-slate-400 bg-slate-100" };
    const target = new Date(dateVal);
    if (isNaN(target.getTime())) return { label: "Invalid", color: "text-slate-400 bg-slate-100" };
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    target.setHours(0, 0, 0, 0);
    
    const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) {
      return { 
        label: `${Math.abs(diffDays)}d overdue`, 
        color: "text-rose-700 bg-rose-50 border-rose-200" 
      };
    }
    if (diffDays === 0) {
      return { 
        label: "Due today", 
        color: "text-amber-700 bg-amber-50 border-amber-200" 
      };
    }
    if (diffDays <= 7) {
      return { 
        label: `In ${diffDays} days`, 
        color: "text-blue-700 bg-blue-50 border-blue-200" 
      };
    }
    return { 
      label: `In ${diffDays} days`, 
      color: "text-slate-600 bg-slate-50 border-slate-200" 
    };
  };

  const totalAmount = currentList.reduce((sum, c) => sum + (Number(c.amount) || 0), 0);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <FileCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base sm:text-lg font-bold text-slate-900">Pending Cheques</h3>
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-700">
                {currentList.length}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Total volume: <span className="font-bold text-slate-800">Rs. {totalAmount.toLocaleString()}</span>
            </p>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center flex-wrap gap-1.5 p-1 bg-slate-100/80 rounded-xl border border-slate-200/60">
          <button
            onClick={() => setFilter("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              filter === "all"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            All Pending ({pendingCheques.length})
          </button>
          <button
            onClick={() => setFilter("in")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
              filter === "in"
                ? "bg-emerald-600 text-white shadow-sm"
                : "text-emerald-700 hover:bg-emerald-50"
            }`}
          >
            <ArrowDownLeft className="w-3.5 h-3.5" />
            In ({inCheques.length})
          </button>
          <button
            onClick={() => setFilter("out")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
              filter === "out"
                ? "bg-amber-600 text-white shadow-sm"
                : "text-amber-700 hover:bg-amber-50"
            }`}
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            Out ({outCheques.length})
          </button>
          <button
            onClick={() => setFilter("transferred")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
              filter === "transferred"
                ? "bg-purple-600 text-white shadow-sm"
                : "text-purple-700 hover:bg-purple-50"
            }`}
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            Transferred ({transferredCheques.length})
          </button>
        </div>
      </div>

      {/* Cheques Table */}
      {currentList.length === 0 ? (
        <div className="p-12 text-center">
          <div className="w-12 h-12 rounded-full bg-slate-50 text-slate-300 flex items-center justify-center mx-auto mb-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-400" />
          </div>
          <p className="text-sm font-bold text-slate-700">No pending cheques in this tab</p>
          <p className="text-xs text-slate-400 mt-1">
            All cheques are cleared or no entries exist under {filter} cheques.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="bg-slate-50/70 border-b border-slate-100 text-slate-500 font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Cheque No</th>
                <th className="px-5 py-3">Party Name</th>
                <th className="px-5 py-3">Bank Details</th>
                <th className="px-5 py-3">Maturity Date</th>
                <th className="px-5 py-3">Due Timeline</th>
                <th className="px-5 py-3 text-right">Amount</th>
                <th className="px-5 py-3 text-center">Status</th>
                <th className="px-5 py-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {currentList.slice(0, 8).map((c) => {
                const isIn = c.type === "in" || (c.type as string) === "received";
                const isTrans = c.isTransferred || c.status === "transferred";
                const chqNo = c.chequeNumber || c.chequeNo || "-";
                const maturityDate = c.chequeDate || c.dueDate || c.issueDate;
                const dueInfo = getDueInfo(maturityDate);

                return (
                  <tr key={c.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-5 py-3.5">
                      {isTrans ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                          <ArrowRightLeft className="w-3 h-3" /> Transferred
                        </span>
                      ) : isIn ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <ArrowDownLeft className="w-3 h-3" /> In (Received)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          <ArrowUpRight className="w-3 h-3" /> Out (Issued)
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 font-mono font-bold text-primary">
                      {chqNo}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-slate-800">
                      {c.partyName || c.paidBy || "Unknown Party"}
                      {isTrans && c.transferredToPartyName && (
                        <span className="block text-[11px] font-normal text-purple-600">
                          ➔ {c.transferredToPartyName}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        <span>{c.bankName || "-"}</span>
                      </div>
                      {c.branch && (
                        <span className="text-[10px] text-slate-400 block pl-5">{c.branch}</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {maturityDate ? new Date(maturityDate).toLocaleDateString() : "-"}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold border ${dueInfo.color}`}>
                        {dueInfo.label}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-black text-slate-900">
                      Rs. {(Number(c.amount) || 0).toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <ChequeStatusBadge status={c.status} size="sm" />
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <button
                        onClick={() => setSelectedCheque(c)}
                        className="p-1.5 text-slate-400 hover:text-primary rounded-lg hover:bg-slate-100 transition"
                        title="View details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Footer link to full cheques page */}
      <div className="p-3 bg-slate-50/60 border-t border-slate-100 flex items-center justify-between text-xs px-5">
        <span className="text-slate-500 font-medium">
          Showing top {Math.min(currentList.length, 8)} of {currentList.length} pending cheques
        </span>
        <Link
          href="/cheques"
          className="font-bold text-primary hover:underline flex items-center gap-1"
        >
          View all cheques in module <ExternalLink className="w-3 h-3" />
        </Link>
      </div>

      {selectedCheque && (
        <ChequeDetailsModal
          cheque={selectedCheque}
          onClose={() => setSelectedCheque(null)}
        />
      )}
    </div>
  );
}
