"use client";

import { useState, useEffect, useMemo } from "react";
import { 
  Briefcase, Plus, Search, Eye, Edit, Trash2, 
  Loader2, AlertTriangle, ChevronLeft, ChevronRight
} from "lucide-react";
import { Purchase } from "@/types";
import { listenPurchases, deletePurchase } from "@/lib/services/purchases";
import DateRangeFilter, { DateRangeValue, isDateInFilter } from "@/components/ui/DateRangeFilter";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

const ITEMS_PER_PAGE = 10;

export default function PurchasesPage() {
  const router = useRouter();
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [methodFilter, setMethodFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState<DateRangeValue>({ preset: "all", startDate: "", endDate: "" });
  const [currentPage, setCurrentPage] = useState(1);

  // Delete modal state
  const [deleteTarget, setDeleteTarget] = useState<Purchase | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const unsub = listenPurchases((data) => {
      setPurchases(data);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  // Summary Metrics
  const stats = useMemo(() => {
    let totalPurchases = 0;
    let totalPaid = 0;
    let totalDue = 0;

    purchases.forEach((p) => {
      totalPurchases += Number(p.grandTotal) || 0;
      totalPaid += Number(p.paidAmount) || 0;
      totalDue += Number(p.dueAmount) || 0;
    });

    return {
      count: purchases.length,
      totalPurchases,
      totalPaid,
      totalDue,
    };
  }, [purchases]);

  const filteredPurchases = useMemo(() => {
    return purchases.filter((p) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (p.purchaseNo && p.purchaseNo.toLowerCase().includes(q)) ||
        (p.supplierName && p.supplierName.toLowerCase().includes(q));

      const matchesStatus = statusFilter === "all" || p.status?.toLowerCase() === statusFilter.toLowerCase();
      const matchesMethod = methodFilter === "all" || p.paymentMethod?.toLowerCase() === methodFilter.toLowerCase();
      const matchesDate = isDateInFilter(p.purchaseDate || p.createdAt, dateFilter);

      return matchesSearch && matchesStatus && matchesMethod && matchesDate;
    });
  }, [purchases, searchQuery, statusFilter, methodFilter, dateFilter]);

  const totalPages = Math.ceil(filteredPurchases.length / ITEMS_PER_PAGE);
  const paginatedPurchases = filteredPurchases.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, methodFilter]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deletePurchase(deleteTarget);
      toast.success(`Purchase Bill ${deleteTarget.purchaseNo} deleted successfully and stock reverted.`);
      setDeleteTarget(null);
    } catch (err: unknown) {
      console.error(err);
      const msg = err instanceof Error ? err.message : "Failed to delete purchase";
      toast.error(msg);
    } finally {
      setDeleting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status?.toLowerCase()) {
      case "paid":
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">Paid</span>;
      case "partial":
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800">Partial</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">Pending</span>;
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            Purchase Management
          </h1>
          <p className="text-sm text-slate-500 font-medium mt-1">
            Record inventory purchases from vendors with automated stock and ledger updates.
          </p>
        </div>

        <Link
          href="/purchases/create"
          className="bg-primary hover:bg-[#003818] text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-sm transition flex items-center gap-2 w-fit"
        >
          <Plus className="w-4 h-4" />
          Create Purchase
        </Link>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-1">
            Total Bills
          </span>
          <p className="text-2xl font-black text-slate-900">{stats.count}</p>
          <p className="text-xs text-slate-400 mt-1">Purchase orders logged</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-1">
            Total Purchases
          </span>
          <p className="text-2xl font-black text-slate-900">
            Rs. {stats.totalPurchases.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-slate-400 mt-1">Billed amount from suppliers</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 block mb-1">
            Paid Amount
          </span>
          <p className="text-2xl font-black text-emerald-700">
            Rs. {stats.totalPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-slate-400 mt-1">Settled payments</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-rose-700 block mb-1">
            Outstanding Due
          </span>
          <p className="text-2xl font-black text-rose-600">
            Rs. {stats.totalDue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-slate-400 mt-1">Payables pending to suppliers</p>
        </div>
      </div>

      {/* Purchases List Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Search & Filter Bar */}
        <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row justify-between items-center gap-3">
          <div className="relative flex-1 w-full max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by Bill No or Supplier..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-primary"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            <DateRangeFilter value={dateFilter} onChange={setDateFilter} />

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:border-primary"
            >
              <option value="all">All Statuses</option>
              <option value="paid">Paid</option>
              <option value="partial">Partial</option>
              <option value="pending">Pending</option>
            </select>

            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              className="border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:border-primary"
            >
              <option value="all">All Methods</option>
              <option value="cash">Cash</option>
              <option value="bank">Bank Transfer</option>
              <option value="cheque">Cheque</option>
              <option value="credit">Credit (Pay Later)</option>
            </select>
          </div>
        </div>

        {/* Content Table */}
        {loading ? (
          <div className="p-16 flex flex-col items-center justify-center">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
            <p className="text-xs text-slate-500 mt-2">Loading purchases...</p>
          </div>
        ) : filteredPurchases.length === 0 ? (
          <div className="p-16 text-center text-slate-500">
            <Briefcase className="w-12 h-12 text-slate-300 mx-auto mb-2" />
            <p className="font-semibold text-slate-800 text-base">No purchase records found</p>
            <p className="text-xs text-slate-400 mt-1">
              {searchQuery || statusFilter !== "all" || methodFilter !== "all"
                ? "Try clearing filters to see more results."
                : "Create your first purchase bill to restock inventory."}
            </p>
            <Link
              href="/purchases/create"
              className="mt-4 inline-flex items-center px-4 py-2 bg-primary text-white font-bold text-xs rounded-xl shadow-sm hover:bg-[#003818] transition"
            >
              + Create Purchase
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase tracking-wider font-semibold">
                <tr>
                  <th className="px-6 py-3.5">Bill / Purchase No</th>
                  <th className="px-6 py-3.5">Supplier</th>
                  <th className="px-6 py-3.5">Date</th>
                  <th className="px-6 py-3.5 text-center">Items</th>
                  <th className="px-6 py-3.5 text-right">Grand Total</th>
                  <th className="px-6 py-3.5 text-right">Paid</th>
                  <th className="px-6 py-3.5 text-right">Due Amount</th>
                  <th className="px-6 py-3.5 text-center">Status</th>
                  <th className="px-6 py-3.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800">
                {paginatedPurchases.map((pur) => (
                  <tr
                    key={pur.id}
                    onClick={() => router.push(`/purchases/${pur.id}`)}
                    className="hover:bg-slate-50/80 transition cursor-pointer group"
                  >
                    <td className="px-6 py-4">
                      <span className="font-mono font-bold text-primary group-hover:underline">
                        {pur.purchaseNo}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-900">
                      {pur.supplierName || "Unknown Supplier"}
                    </td>
                    <td className="px-6 py-4 text-slate-500 font-medium">
                      {new Date(pur.purchaseDate).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
                        {pur.items?.length || 0} items
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right font-black text-slate-900">
                      Rs. {(pur.grandTotal || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-6 py-4 text-right font-semibold text-emerald-700">
                      Rs. {(pur.paidAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-6 py-4 text-right font-black text-rose-600">
                      Rs. {(pur.dueAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-6 py-4 text-center">
                      {getStatusBadge(pur.status)}
                    </td>
                    <td className="px-6 py-4 text-center" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-center gap-1">
                        <Link
                          href={`/purchases/${pur.id}`}
                          className="p-1.5 text-slate-500 hover:text-primary hover:bg-slate-100 rounded-lg transition"
                          title="View Bill"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <Link
                          href={`/purchases/${pur.id}/edit`}
                          className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition"
                          title="Edit Bill"
                        >
                          <Edit className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => setDeleteTarget(pur)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                          title="Delete Bill"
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
              {Math.min(currentPage * ITEMS_PER_PAGE, filteredPurchases.length)} of {filteredPurchases.length} bills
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

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-slate-100 text-center animate-in fade-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-1">Delete Purchase Bill</h3>
            <p className="text-xs text-slate-500 mb-4">
              Are you sure you want to delete bill <strong className="text-slate-800">{deleteTarget.purchaseNo}</strong>?
              <span className="block mt-2 text-rose-700 bg-rose-50 p-2 rounded-lg border border-rose-200 text-left font-medium">
                ⚠️ Inventory will be decreased by the quantities in this bill, and the supplier balance will be adjusted accordingly.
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
