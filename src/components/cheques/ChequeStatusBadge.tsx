"use client";

import { ChequeStatus } from "@/types";

interface ChequeStatusBadgeProps {
  status: ChequeStatus;
  size?: "sm" | "md";
}

export default function ChequeStatusBadge({ status, size = "sm" }: ChequeStatusBadgeProps) {
  const normStatus = (status || "pending").toLowerCase();

  let styles = "bg-slate-100 text-slate-700 border-slate-200";
  let label: string = status;

  switch (normStatus) {
    case "cleared":
      styles = "bg-emerald-50 text-emerald-700 border-emerald-200";
      label = "Cleared";
      break;
    case "deposited":
      styles = "bg-blue-50 text-blue-700 border-blue-200";
      label = "Deposited";
      break;
    case "transferred":
      styles = "bg-purple-50 text-purple-700 border-purple-200 font-semibold";
      label = "Transferred";
      break;
    case "bounced":
      styles = "bg-rose-50 text-rose-700 border-rose-200";
      label = "Bounced";
      break;
    case "cancelled":
      styles = "bg-slate-100 text-slate-500 border-slate-300 line-through";
      label = "Cancelled";
      break;
    case "received":
      styles = "bg-teal-50 text-teal-700 border-teal-200";
      label = "Received";
      break;
    case "issued":
      styles = "bg-amber-50 text-amber-700 border-amber-200";
      label = "Issued";
      break;
    case "returned":
      styles = "bg-orange-50 text-orange-700 border-orange-200";
      label = "Returned";
      break;
    case "pending":
    default:
      styles = "bg-amber-50 text-amber-800 border-amber-200";
      label = "Pending";
      break;
  }

  const sizeClasses = size === "sm" 
    ? "px-2.5 py-0.5 text-xs" 
    : "px-3 py-1 text-xs font-semibold";

  return (
    <span className={`inline-flex items-center gap-1.5 font-medium rounded-full border uppercase tracking-wider ${sizeClasses} ${styles}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />
      {label}
    </span>
  );
}
