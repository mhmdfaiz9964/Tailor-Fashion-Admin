"use client";

import { useState, useEffect } from "react";
import { 
  Plus, Search, ArrowDownLeft, ArrowUpRight, 
  Trash2, FileText, CheckCircle2, TrendingUp, TrendingDown,
  Building2, User, Eye, Edit
} from "lucide-react";
import Link from "next/link";
import { Payment } from "@/types";
import { listenPayments, deletePayment } from "@/lib/services/payments";
import DateRangeFilter, { DateRangeValue, isDateInFilter } from "@/components/ui/DateRangeFilter";

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"all" | "in" | "out">("all");
  const [methodFilter, setMethodFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<DateRangeValue>({ preset: "all", startDate: "", endDate: "" });
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = listenPayments((data) => {
      setPayments(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleDelete = async (payment: Payment) => {
    const isPaymentIn = payment.paymentType === "in" || (!payment.paymentType && payment.partyType === "customer");
    const direction = isPaymentIn ? "received from" : "paid to";
    if (!confirm(`Are you sure you want to delete this payment of Rs. ${payment.amount.toLocaleString()} ${direction} ${payment.partyName}? This will roll back the ledger balance.`)) {
      return;
    }

    try {
      setDeletingId(payment.id || "");
      await deletePayment(payment);
    } catch (err) {
      console.error(err);
      alert("Failed to delete payment.");
    } finally {
      setDeletingId(null);
    }
  };

  const isPaymentIn = (p: Payment) => {
    if (p.paymentType) return p.paymentType === "in";
    return p.partyType === "customer";
  };

  // Calculations for KPIs
  const totalIn = payments
    .filter(p => isPaymentIn(p))
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  const totalOut = payments
    .filter(p => !isPaymentIn(p))
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  const netCashFlow = totalIn - totalOut;

  const filteredPayments = payments.filter((p) => {
    const pIn = isPaymentIn(p);
    if (activeTab === "in" && !pIn) return false;
    if (activeTab === "out" && pIn) return false;
    if (methodFilter !== "all" && p.paymentMethod !== methodFilter) return false;
    if (!isDateInFilter(p.paymentDate || p.createdAt, dateFilter)) return false;

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (p.partyName && p.partyName.toLowerCase().includes(q)) ||
      (p.reference && p.reference.toLowerCase().includes(q)) ||
      (p.invoiceId && p.invoiceId.toLowerCase().includes(q)) ||
      (p.purchaseId && p.purchaseId.toLowerCase().includes(q)) ||
      (p.category && p.category.toLowerCase().includes(q)) ||
      (p.chequeNumber && p.chequeNumber.toLowerCase().includes(q)) ||
      (p.note && p.note.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Payment Management</h2>
          <div className="flex items-center text-sm text-slate-500 mt-1">
            <Link href="/" className="hover:text-primary transition">Dashboard</Link>
            <span className="mx-2">›</span>
            <span className="text-primary font-medium">Payment In / Out</span>
          </div>
        </div>
        <Link 
          href="/payments/create" 
          className="bg-primary text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-[#003818] transition flex items-center shadow-sm w-fit"
        >
          <Plus className="w-4 h-4 mr-2" />
          Record New Payment
        </Link>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Payment In (Received)</p>
            <p className="text-2xl font-black text-emerald-600 mt-1">Rs. {totalIn.toLocaleString()}</p>
            <p className="text-xs text-slate-400 mt-1">Money coming in</p>
          </div>
          <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center shrink-0">
            <ArrowDownLeft className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Payment Out (Paid)</p>
            <p className="text-2xl font-black text-rose-600 mt-1">Rs. {totalOut.toLocaleString()}</p>
            <p className="text-xs text-slate-400 mt-1">Money going out</p>
          </div>
          <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center shrink-0">
            <ArrowUpRight className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Net Cash Flow</p>
            <p className={`text-2xl font-black mt-1 ${netCashFlow >= 0 ? 'text-primary' : 'text-amber-600'}`}>
              Rs. {netCashFlow.toLocaleString()}
            </p>
            <p className="text-xs text-slate-400 mt-1">Inflow minus Outflow</p>
          </div>
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${netCashFlow >= 0 ? 'bg-primary/10 text-primary' : 'bg-amber-50 text-amber-600'}`}>
            {netCashFlow >= 0 ? <TrendingUp className="w-6 h-6" /> : <TrendingDown className="w-6 h-6" />}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Transactions</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{payments.length}</p>
            <p className="text-xs text-slate-400 mt-1">Recorded audit entries</p>
          </div>
          <div className="w-12 h-12 bg-slate-100 text-slate-600 rounded-2xl flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Main Filter & Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        {/* Tabs & Search Controls */}
        <div className="p-4 sm:p-5 border-b border-slate-200/80 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Tabs */}
            <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
              <button
                onClick={() => setActiveTab("all")}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
                  activeTab === "all" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                All Payments ({payments.length})
              </button>
              <button
                onClick={() => setActiveTab("in")}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  activeTab === "in" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-600" />
                Payment In ({payments.filter(p => isPaymentIn(p)).length})
              </button>
              <button
                onClick={() => setActiveTab("out")}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  activeTab === "out" ? "bg-white text-rose-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <ArrowUpRight className="w-3.5 h-3.5 text-rose-600" />
                Payment Out ({payments.filter(p => !isPaymentIn(p)).length})
              </button>
            </div>

            {/* Date and Method filters */}
            <div className="flex flex-wrap items-center gap-3">
              <DateRangeFilter value={dateFilter} onChange={setDateFilter} />

              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-slate-500">Method:</label>
                <select
                  value={methodFilter}
                  onChange={(e) => setMethodFilter(e.target.value)}
                  className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs font-medium bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="all">All Methods</option>
                  <option value="cash">Cash</option>
                  <option value="bank">Bank Transfer</option>
                  <option value="cheque">Cheque</option>
                </select>
              </div>
            </div>
          </div>

          {/* Search bar */}
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by party name, category, invoice number, reference, or note..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-primary focus:border-primary transition"
            />
          </div>
        </div>

        {/* Table Content */}
        {loading ? (
          <div className="p-16 flex flex-col justify-center items-center text-slate-500 gap-3">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <p className="text-sm font-medium">Loading payments from database...</p>
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="p-16 text-center">
            <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <FileText className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">No Payments Found</h3>
            <p className="text-slate-500 text-sm mt-1 max-w-sm mx-auto">
              {searchQuery || activeTab !== "all" || methodFilter !== "all"
                ? "No payments match your current search and filter criteria."
                : "No payment transactions have been recorded yet. Click 'Record New Payment' to get started."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200/80 text-slate-600">
                <tr>
                  <th className="px-6 py-3.5 font-semibold text-xs uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3.5 font-semibold text-xs uppercase tracking-wider">Type</th>
                  <th className="px-6 py-3.5 font-semibold text-xs uppercase tracking-wider">Party / Contact</th>
                  <th className="px-6 py-3.5 font-semibold text-xs uppercase tracking-wider">Category</th>
                  <th className="px-6 py-3.5 font-semibold text-xs uppercase tracking-wider">Method & Reference</th>
                  <th className="px-6 py-3.5 font-semibold text-xs uppercase tracking-wider">Related Doc</th>
                  <th className="px-6 py-3.5 font-semibold text-xs uppercase tracking-wider text-right">Amount</th>
                  <th className="px-6 py-3.5 font-semibold text-xs uppercase tracking-wider text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800">
                {filteredPayments.map((pay) => {
                  const pIn = isPaymentIn(pay);
                  const isDeleting = deletingId === pay.id;

                  return (
                    <tr key={pay.id} className="hover:bg-slate-50/80 transition">
                      <td className="px-6 py-4 text-slate-600 font-medium text-xs">
                        {pay.paymentDate ? new Date(pay.paymentDate).toLocaleDateString() : "-"}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold tracking-wide ${
                          pIn ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}>
                          {pIn ? (
                            <>
                              <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-600" />
                              Payment In
                            </>
                          ) : (
                            <>
                              <ArrowUpRight className="w-3.5 h-3.5 text-rose-600" />
                              Payment Out
                            </>
                          )}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {pay.partyType === "customer" ? (
                            <User className="w-4 h-4 text-emerald-600 shrink-0" />
                          ) : (
                            <Building2 className="w-4 h-4 text-blue-600 shrink-0" />
                          )}
                          <div>
                            {pay.partyType === "customer" && pay.partyId ? (
                              <Link href={`/customers/${pay.partyId}`} className="font-bold text-slate-900 hover:text-primary transition">
                                {pay.partyName}
                              </Link>
                            ) : pay.partyType === "supplier" && pay.partyId ? (
                              <Link href={`/suppliers/${pay.partyId}`} className="font-bold text-slate-900 hover:text-primary transition">
                                {pay.partyName}
                              </Link>
                            ) : (
                              <span className="font-bold text-slate-900">{pay.partyName || "General / Other"}</span>
                            )}
                            <div className="text-[11px] text-slate-400 capitalize">{pay.partyType}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-xs font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                          {pay.category || (pIn ? "Customer Payment" : "Supplier Payment")}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-xs font-semibold text-slate-900 capitalize">
                          {pay.paymentMethod}
                          {pay.chequeNumber && <span className="ml-1 text-slate-500 font-mono text-[11px]">#{pay.chequeNumber}</span>}
                        </div>
                        {pay.reference && (
                          <div className="text-[11px] text-slate-500 font-mono mt-0.5">Ref: {pay.reference}</div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-xs">
                        {pay.invoiceId ? (
                          <Link href={`/invoices/${pay.invoiceId}`} className="text-primary font-mono font-medium hover:underline">
                            Inv: {pay.invoiceId}
                          </Link>
                        ) : pay.purchaseId ? (
                          <Link href={`/purchases/${pay.purchaseId}`} className="text-blue-600 font-mono font-medium hover:underline">
                            Bill: {pay.purchaseId}
                          </Link>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className={`font-black text-sm ${pIn ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {pIn ? '+' : '-'} Rs. {pay.amount.toLocaleString()}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <Link
                            href={`/payments/${pay.id}`}
                            title="View Payment Voucher"
                            className="p-1.5 text-slate-500 hover:text-primary hover:bg-primary/10 rounded-lg transition"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                          <Link
                            href={`/payments/${pay.id}/edit`}
                            title="Edit Payment"
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                          >
                            <Edit className="w-4 h-4" />
                          </Link>
                          <button
                            onClick={() => handleDelete(pay)}
                            disabled={isDeleting}
                            title="Delete payment and roll back balance"
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition disabled:opacity-50"
                          >
                            {isDeleting ? (
                              <span className="w-4 h-4 border-2 border-rose-600 border-t-transparent rounded-full animate-spin inline-block"></span>
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
