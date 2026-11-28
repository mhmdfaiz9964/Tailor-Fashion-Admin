"use client";

import { useState, useEffect, useMemo } from "react";
import { 
  RefreshCw, Plus, Search, Eye, Trash2, Loader2, 
  AlertTriangle, ChevronLeft, ChevronRight, X 
} from "lucide-react";
import { Return } from "@/types";
import { listenReturns, deleteReturn } from "@/lib/services/returns";
import DateRangeFilter, { DateRangeValue, isDateInFilter } from "@/components/ui/DateRangeFilter";
import Link from "next/link";
import toast from "react-hot-toast";

const ITEMS_PER_PAGE = 10;

export default function ReturnsPage() {
  const [returns, setReturns] = useState<Return[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [methodFilter, setMethodFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState<DateRangeValue>({ preset: "all", startDate: "", endDate: "" });
  const [currentPage, setCurrentPage] = useState(1);

  // Modals
  const [viewTarget, setViewTarget] = useState<Return | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Return | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const unsub = listenReturns((data) => {
      setReturns(data);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  // Stats
  const stats = useMemo(() => {
    let totalRefund = 0;
    let creditNoteCount = 0;
    let cashBankCount = 0;

    returns.forEach((r) => {
      totalRefund += Number(r.totalRefundAmount) || 0;
      if (r.refundMethod === "credit_note") creditNoteCount++;
      else cashBankCount++;
    });

    return {
      count: returns.length,
      totalRefund,
      creditNoteCount,
      cashBankCount,
    };
  }, [returns]);

  const filteredReturns = useMemo(() => {
    return returns.filter((r) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (r.returnNo && r.returnNo.toLowerCase().includes(q)) ||
        (r.invoiceNo && r.invoiceNo.toLowerCase().includes(q)) ||
        (r.customerName && r.customerName.toLowerCase().includes(q));

      const matchesMethod = methodFilter === "all" || r.refundMethod === methodFilter;
      const matchesDate = isDateInFilter(r.returnDate || r.createdAt, dateFilter);

      return matchesSearch && matchesMethod && matchesDate;
    });
  }, [returns, searchQuery, methodFilter, dateFilter]);

  const totalPages = Math.ceil(filteredReturns.length / ITEMS_PER_PAGE);
  const paginatedReturns = filteredReturns.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, methodFilter]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteReturn(deleteTarget);
      toast.success(`Return ${deleteTarget.returnNo} deleted successfully and inventory adjusted.`);
      setDeleteTarget(null);
    } catch (err: unknown) {
      console.error(err);
      const msg = err instanceof Error ? err.message : "Failed to delete return";
      toast.error(msg);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            Sales Returns
          </h1>
          <p className="text-sm text-slate-500 font-medium mt-1">
            Manage customer product returns, restock items into inventory, and issue credit notes or refunds.
          </p>
        </div>

        <Link
          href="/returns/create"
          className="bg-primary hover:bg-[#003818] text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-sm transition flex items-center gap-2 w-fit"
        >
          <Plus className="w-4 h-4" />
          Create Sales Return
        </Link>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold uppercase text-slate-500 block mb-1">Total Returns</span>
          <p className="text-2xl font-black text-slate-900">{stats.count}</p>
          <p className="text-xs text-slate-400 mt-1">Return vouchers processed</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold uppercase text-rose-700 block mb-1">Total Refund Value</span>
          <p className="text-2xl font-black text-rose-600">
            Rs. {stats.totalRefund.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-slate-400 mt-1">Refunded / credited</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold uppercase text-primary block mb-1">Credit Notes</span>
          <p className="text-2xl font-black text-slate-900">{stats.creditNoteCount}</p>
          <p className="text-xs text-slate-400 mt-1">Adjusted against customer balance</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold uppercase text-emerald-700 block mb-1">Direct Refunds</span>
          <p className="text-2xl font-black text-slate-900">{stats.cashBankCount}</p>
          <p className="text-xs text-slate-400 mt-1">Cash / bank disbursements</p>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Search & Filter Bar */}
        <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row justify-between items-center gap-3">
          <div className="relative flex-1 w-full max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by Return No, Invoice No, or Customer..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-primary"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <DateRangeFilter value={dateFilter} onChange={setDateFilter} />

            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              className="border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:border-primary"
            >
              <option value="all">All Refund Methods</option>
              <option value="credit_note">Credit Note (Balance Adjustment)</option>
              <option value="cash">Cash Refund</option>
              <option value="bank">Bank Transfer Refund</option>
            </select>
          </div>
        </div>

        {/* Content Table */}
        {loading ? (
          <div className="p-16 flex flex-col items-center justify-center">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
            <p className="text-xs text-slate-500 mt-2">Loading sales returns...</p>
          </div>
        ) : filteredReturns.length === 0 ? (
          <div className="p-16 text-center text-slate-500">
            <RefreshCw className="w-12 h-12 text-slate-300 mx-auto mb-2" />
            <p className="font-semibold text-slate-800 text-base">No sales returns found</p>
            <p className="text-xs text-slate-400 mt-1">
              {searchQuery || methodFilter !== "all"
                ? "Try clearing filters to see more results."
                : "No customer returns have been logged yet."}
            </p>
            <Link
              href="/returns/create"
              className="mt-4 inline-flex items-center px-4 py-2 bg-primary text-white font-bold text-xs rounded-xl shadow-sm hover:bg-[#003818] transition"
            >
              + Create Sales Return
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase tracking-wider font-semibold">
                <tr>
                  <th className="px-6 py-3.5">Return No</th>
                  <th className="px-6 py-3.5">Invoice No</th>
                  <th className="px-6 py-3.5">Customer</th>
                  <th className="px-6 py-3.5">Date</th>
                  <th className="px-6 py-3.5 text-center">Items Returned</th>
                  <th className="px-6 py-3.5">Refund Method</th>
                  <th className="px-6 py-3.5 text-right">Total Refund</th>
                  <th className="px-6 py-3.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800">
                {paginatedReturns.map((ret) => (
                  <tr key={ret.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-6 py-4 font-mono font-bold text-primary">
                      {ret.returnNo}
                    </td>
                    <td className="px-6 py-4 font-mono text-slate-700">
                      <Link href={`/invoices/${ret.invoiceId}`} className="hover:underline hover:text-primary">
                        {ret.invoiceNo}
                      </Link>
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-900">
                      {ret.customerName}
                    </td>
                    <td className="px-6 py-4 text-slate-500 font-medium">
                      {new Date(ret.returnDate).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
                        {ret.items?.length || 0} product(s)
                      </span>
                    </td>
                    <td className="px-6 py-4 capitalize text-xs font-bold">
                      <span className={`px-2.5 py-1 rounded-full ${
                        ret.refundMethod === "credit_note"
                          ? "bg-purple-100 text-purple-800"
                          : ret.refundMethod === "cash"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-blue-100 text-blue-800"
                      }`}>
                        {ret.refundMethod?.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right font-black text-rose-600">
                      Rs. {(ret.totalRefundAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => setViewTarget(ret)}
                          className="p-1.5 text-slate-500 hover:text-primary hover:bg-slate-100 rounded-lg transition"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(ret)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                          title="Delete Return"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-slate-500">
            <p>
              Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1} to{" "}
              {Math.min(currentPage * ITEMS_PER_PAGE, filteredReturns.length)} of {filteredReturns.length} returns
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
                <button
                  key={num}
                  onClick={() => setCurrentPage(num)}
                  className={`w-8 h-8 rounded-lg text-xs font-bold transition ${
                    currentPage === num
                      ? "bg-primary text-white"
                      : "border border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {num}
                </button>
              ))}
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* View Return Modal */}
      {viewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200 space-y-4">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <RefreshCw className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Return Details: {viewTarget.returnNo}</h3>
                  <p className="text-xs text-slate-400">Originated from Invoice {viewTarget.invoiceNo}</p>
                </div>
              </div>
              <button
                onClick={() => setViewTarget(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Customer:</span>
                <span className="font-bold text-slate-900">{viewTarget.customerName}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Return Date:</span>
                <span className="font-medium text-slate-800">{new Date(viewTarget.returnDate).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Refund Method:</span>
                <span className="font-bold uppercase text-primary">{viewTarget.refundMethod?.replace("_", " ")}</span>
              </div>
            </div>

            {/* Items Table */}
            <div>
              <span className="text-xs font-bold text-slate-700 uppercase block mb-1.5">Returned Products</span>
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <tr>
                      <th className="px-3 py-2">Product</th>
                      <th className="px-3 py-2 text-center">Qty</th>
                      <th className="px-3 py-2 text-right">Rate</th>
                      <th className="px-3 py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {viewTarget.items?.map((it, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2 font-medium">{it.productName}</td>
                        <td className="px-3 py-2 text-center font-bold text-rose-600">{it.qtyReturned}</td>
                        <td className="px-3 py-2 text-right">Rs. {Number(it.rate || 0).toLocaleString()}</td>
                        <td className="px-3 py-2 text-right font-bold">Rs. {Number(it.amount || 0).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Total Breakdown */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal:</span>
                <span className="font-bold text-slate-900">Rs. {viewTarget.subTotal.toLocaleString()}</span>
              </div>
              {viewTarget.deduction > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Deduction / Restocking Fee:</span>
                  <span className="font-bold text-rose-600">- Rs. {viewTarget.deduction.toLocaleString()}</span>
                </div>
              )}
              <div className="pt-2 border-t border-slate-200 flex justify-between font-black text-sm text-slate-900">
                <span>Total Refund Amount:</span>
                <span className="text-rose-600">Rs. {viewTarget.totalRefundAmount.toLocaleString()}</span>
              </div>
            </div>

            {viewTarget.notes && (
              <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <strong>Reason / Note:</strong> {viewTarget.notes}
              </p>
            )}

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setViewTarget(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-slate-100 text-center animate-in fade-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-1">Delete Return Voucher</h3>
            <p className="text-xs text-slate-500 mb-4">
              Are you sure you want to delete return <strong className="text-slate-800">{deleteTarget.returnNo}</strong>?
              <span className="block mt-2 text-rose-700 bg-rose-50 p-2 rounded-lg border border-rose-200 text-left font-medium">
                ⚠️ Reverting this return will subtract the returned items from product inventory and restore the customer balance.
              </span>
            </p>

            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="px-4 py-2 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 transition w-full"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="px-4 py-2 bg-rose-600 text-white rounded-xl text-sm font-bold hover:bg-rose-700 transition flex items-center justify-center gap-2 shadow-sm w-full disabled:opacity-50"
              >
                {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
