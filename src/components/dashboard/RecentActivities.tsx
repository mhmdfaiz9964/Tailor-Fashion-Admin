"use client";

import { useMemo } from "react";
import { Transaction, Invoice } from "@/types";
import { 
  FileText, ShoppingCart, UserPlus, FileCheck, 
  Building2, ArrowDownLeft, ArrowUpRight, DollarSign, 
  Activity, Clock 
} from "lucide-react";
import Link from "next/link";

interface Props {
  transactions?: Transaction[];
  invoices?: Invoice[];
}

export default function RecentActivities({ transactions = [], invoices = [] }: Props) {
  // Format relative time helper
  const getRelativeTime = (timestamp?: number | string | any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    if (!timestamp) return "Recently";
    let ms = 0;
    if (typeof timestamp === "number") ms = timestamp;
    else if (timestamp?.seconds) ms = timestamp.seconds * 1000;
    else ms = new Date(timestamp).getTime();

    if (isNaN(ms) || ms <= 0) return "Recently";

    const diffSec = Math.floor((Date.now() - ms) / 1000);
    if (diffSec < 60) return "Just now";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} min${diffMin > 1 ? "s" : ""} ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr} hr${diffHr > 1 ? "s" : ""} ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay === 1) return "Yesterday";
    if (diffDay < 7) return `${diffDay} days ago`;
    return new Date(ms).toLocaleDateString();
  };

  const activityList = useMemo(() => {
    // Combine transactions and invoices into a unified timeline
    const combined: Array<{
      id: string;
      title: string;
      desc: string;
      time: string;
      timestamp: number;
      amount?: number;
      icon: any; // eslint-disable-line @typescript-eslint/no-explicit-any
      color: string;
      bg: string;
    }> = [];

    // Add transactions
    transactions.forEach((tx) => {
      const isCredit = tx.type === "credit";
      combined.push({
        id: tx.id || String(Math.random()),
        title: tx.sourceType === "invoice" ? "Payment Received" : 
               tx.sourceType === "purchase" ? "Supplier Payment" : 
               tx.sourceType === "expense" ? "Expense Recorded" : 
               tx.type === "credit" ? "Cash Inflow" : "Cash Outflow",
        desc: tx.note || `${tx.paymentMethod ? tx.paymentMethod.toUpperCase() : "Payment"} - Ref: ${tx.reference || "N/A"}`,
        time: getRelativeTime(tx.createdAt || tx.date),
        timestamp: tx.createdAt || (tx.date ? new Date(tx.date).getTime() : 0),
        amount: tx.amount,
        icon: isCredit ? ArrowDownLeft : ArrowUpRight,
        color: isCredit ? "text-emerald-600" : "text-amber-600",
        bg: isCredit ? "bg-emerald-50" : "bg-amber-50",
      });
    });

    // Add recent invoices
    invoices.slice(0, 5).forEach((inv) => {
      combined.push({
        id: `inv-${inv.id}`,
        title: `Invoice Generated (${inv.prefix || "INV-"}${inv.invoiceNo})`,
        desc: `Billed to ${inv.customerName || "Customer"}`,
        time: getRelativeTime(inv.createdAt || inv.invoiceDate),
        timestamp: inv.createdAt || (inv.invoiceDate ? new Date(inv.invoiceDate).getTime() : 0),
        amount: inv.total,
        icon: FileText,
        color: "text-blue-600",
        bg: "bg-blue-50",
      });
    });

    // Sort by timestamp desc
    return combined.sort((a, b) => b.timestamp - a.timestamp).slice(0, 6);
  }, [transactions, invoices]);

  return (
    <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
              <Activity className="w-5 h-5 text-slate-600" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Recent Activities</h3>
              <p className="text-xs text-slate-500">Live operational events & logs</p>
            </div>
          </div>
          <Link
            href="/transactions"
            className="text-xs font-bold text-primary hover:underline"
          >
            All Logs →
          </Link>
        </div>

        {activityList.length === 0 ? (
          <div className="p-8 text-center text-slate-400">
            <Clock className="w-8 h-8 mx-auto mb-2 text-slate-300" />
            <p className="text-xs font-medium">No recent activities recorded yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {activityList.map((act, index) => {
              const Icon = act.icon;
              return (
                <div key={act.id} className="flex gap-3.5 relative">
                  {/* Timeline connecting line */}
                  {index !== activityList.length - 1 && (
                    <div className="absolute left-[18px] top-9 bottom-[-16px] w-0.5 bg-slate-100"></div>
                  )}

                  <div
                    className={`w-9 h-9 rounded-xl shrink-0 flex items-center justify-center z-10 ${act.bg} ${act.color} shadow-xs`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>

                  <div className="flex-1 min-w-0 pt-0.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-bold text-slate-900 text-xs truncate">
                        {act.title}
                      </p>
                      {act.amount !== undefined && (
                        <span className="text-xs font-bold text-slate-800 shrink-0">
                          Rs. {act.amount.toLocaleString()}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {act.desc}
                    </p>
                    <p className="text-[10px] font-medium text-slate-400 mt-0.5">
                      {act.time}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="pt-4 mt-4 border-t border-slate-100 text-center">
        <Link
          href="/transactions"
          className="text-xs font-semibold text-slate-600 hover:text-primary transition"
        >
          View detailed transaction audit log
        </Link>
      </div>
    </div>
  );
}
