"use client";

import { useState, useMemo } from "react";
import { Invoice, BankAccount } from "@/types";
import { 
  FileText, Calendar, DollarSign, Eye, 
  CheckCircle2, ArrowRight, ExternalLink, AlertTriangle 
} from "lucide-react";
import Link from "next/link";
import AddPaymentModal from "@/components/invoices/AddPaymentModal";

interface Props {
  invoices: Invoice[];
  banks: BankAccount[];
}

export default function DueInvoicesList({ invoices, banks }: Props) {
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  // Filter invoices that have due amount > 0
  const dueInvoices = useMemo(() => {
    return invoices
      .filter((inv) => (Number(inv.dueAmount) || 0) > 0 && inv.status !== "paid" && !inv.isDeleted)
      .sort((a, b) => {
        // Sort by due date ascending (oldest due date / most overdue first)
        const dateA = new Date(a.dueDate || a.invoiceDate || 0).getTime();
        const dateB = new Date(b.dueDate || b.invoiceDate || 0).getTime();
        return dateA - dateB;
      });
  }, [invoices]);

  const totalOutstanding = dueInvoices.reduce(
    (sum, i) => sum + (Number(i.dueAmount) || 0), 
    0
  );

  // Helper for overdue / due days calculation (e.g. "53 days overdue", "Due in 3 days")
  const getDueBadge = (dueDateStr?: string) => {
    if (!dueDateStr) return { text: "No due date", style: "bg-slate-100 text-slate-600 border-slate-200" };
    
    const dueDate = new Date(dueDateStr);
    if (isNaN(dueDate.getTime())) return { text: "Invalid date", style: "bg-slate-100 text-slate-600 border-slate-200" };

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    dueDate.setHours(0, 0, 0, 0);

    const diffTime = today.getTime() - dueDate.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays > 0) {
      return {
        text: `${diffDays} days overdue`,
        style: "bg-rose-50 text-rose-700 border-rose-200 font-bold animate-pulse-subtle",
        isOverdue: true,
      };
    }
    if (diffDays === 0) {
      return {
        text: "Due today",
        style: "bg-amber-50 text-amber-700 border-amber-200 font-bold",
        isOverdue: false,
      };
    }
    const daysLeft = Math.abs(diffDays);
    return {
      text: `Due in ${daysLeft} ${daysLeft === 1 ? "day" : "days"}`,
      style: "bg-blue-50 text-blue-700 border-blue-200 font-medium",
      isOverdue: false,
    };
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                Invoices with Due Payment
              </h3>
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-700">
                {dueInvoices.length} Due
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Total overdue balance:{" "}
              <span className="font-bold text-rose-600">
                Rs. {totalOutstanding.toLocaleString()}
              </span>
            </p>
          </div>
        </div>

        <Link
          href="/invoices"
          className="text-xs font-bold text-primary hover:underline flex items-center gap-1 self-start sm:self-auto"
        >
          View All Invoices <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Table or Empty State */}
      {dueInvoices.length === 0 ? (
        <div className="p-12 text-center">
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h4 className="text-sm font-bold text-slate-800">
            No Invoices with Due Payments
          </h4>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            All customer invoices have been fully paid. Great job maintaining zero debt!
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="bg-slate-50/70 border-b border-slate-100 text-slate-500 font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3">Invoice No</th>
                <th className="px-5 py-3">Customer Name</th>
                <th className="px-5 py-3">Due Date</th>
                <th className="px-5 py-3">Overdue Timeline</th>
                <th className="px-5 py-3 text-right">Total</th>
                <th className="px-5 py-3 text-right">Amount Due</th>
                <th className="px-5 py-3 text-center">Status</th>
                <th className="px-5 py-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {dueInvoices.slice(0, 8).map((inv) => {
                const badge = getDueBadge(inv.dueDate);
                const fullInvoiceNo = `${inv.prefix || "INV-"}${inv.invoiceNo}`;

                return (
                  <tr key={inv.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-5 py-3.5 font-bold font-mono text-primary">
                      <Link href={`/invoices/${inv.id}`} className="hover:underline">
                        {fullInvoiceNo}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-slate-800">
                      {inv.customerId ? (
                        <Link
                          href={`/customers/${inv.customerId}`}
                          className="hover:text-primary transition hover:underline"
                        >
                          {inv.customerName || "Customer"}
                        </Link>
                      ) : (
                        inv.customerName || "Customer"
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {inv.dueDate ? new Date(inv.dueDate).toLocaleDateString() : "-"}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] border ${badge.style}`}
                      >
                        {badge.text}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-medium text-slate-600">
                      Rs. {(Number(inv.total) || 0).toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 text-right font-black text-rose-600">
                      Rs. {(Number(inv.dueAmount) || 0).toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          inv.status === "partial"
                            ? "bg-blue-100 text-blue-700"
                            : inv.status === "overdue" || badge.isOverdue
                            ? "bg-rose-100 text-rose-700"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {inv.status || "unpaid"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => setSelectedInvoice(inv)}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[11px] transition shadow-sm flex items-center gap-1"
                          title="Record Payment"
                        >
                          <DollarSign className="w-3 h-3" /> Pay
                        </button>
                        <Link
                          href={`/invoices/${inv.id}`}
                          className="p-1 text-slate-400 hover:text-primary rounded-lg hover:bg-slate-100 transition"
                          title="View Invoice Details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Footer */}
      <div className="p-3 bg-slate-50/60 border-t border-slate-100 flex items-center justify-between text-xs px-5">
        <span className="text-slate-500 font-medium">
          Showing top {Math.min(dueInvoices.length, 8)} of {dueInvoices.length} pending invoices
        </span>
        <Link
          href="/invoices"
          className="font-bold text-primary hover:underline flex items-center gap-1"
        >
          Manage all invoices <ExternalLink className="w-3 h-3" />
        </Link>
      </div>

      {/* Add Payment Modal */}
      {selectedInvoice && (
        <AddPaymentModal
          invoice={selectedInvoice}
          banks={banks}
          onClose={() => setSelectedInvoice(null)}
          onSuccess={() => setSelectedInvoice(null)}
        />
      )}
    </div>
  );
}
