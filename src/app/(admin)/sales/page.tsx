"use client";

import { useState, useEffect, useMemo } from "react";
import { 
  Plus, Search, Eye, Edit, IndianRupee, 
  CheckCircle2, Clock, AlertCircle, ShoppingBag, Store, Printer
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Invoice } from "@/types";
import { listenInvoices } from "@/lib/services/invoices";
import DateRangeFilter, { DateRangeValue, isDateInFilter } from "@/components/ui/DateRangeFilter";
import InvoicePrintModal from "@/components/invoices/InvoicePrintModal";
import { PrintableInvoiceData } from "@/components/invoices/A4InvoiceTemplate";

export default function SalesPage() {
  const router = useRouter();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [methodFilter, setMethodFilter] = useState<string>("all");
  const [printModalInvoice, setPrintModalInvoice] = useState<Invoice | null>(null);
  const [dateFilter, setDateFilter] = useState<DateRangeValue>({
    preset: "all",
    startDate: "",
    endDate: "",
  });

  useEffect(() => {
    const unsubscribe = listenInvoices((data) => {
      setInvoices(data || []);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Filter invoices safely with null checks
  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      if (!inv) return false;

      // Status filter
      if (statusFilter !== "all" && inv.status !== statusFilter) return false;

      // Payment method filter
      if (methodFilter !== "all" && (inv.paymentMethod || "cash") !== methodFilter) return false;

      // Date Range Filter
      const docDate = inv.invoiceDate || inv.createdAt;
      if (!isDateInFilter(docDate, dateFilter)) return false;

      // Search query filter
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      const invoiceNo = String(inv.invoiceNo || "").toLowerCase();
      const customerName = String(inv.customerName || "").toLowerCase();
      const customerPhone = String(inv.customerPhone || "");

      return (
        invoiceNo.includes(q) ||
        customerName.includes(q) ||
        customerPhone.includes(q)
      );
    });
  }, [invoices, statusFilter, methodFilter, dateFilter, searchQuery]);

  // Calculate real metrics safely
  const totalSalesAmount = filteredInvoices.reduce((sum, inv) => sum + (Number(inv.total) || 0), 0);
  const totalPaidAmount = filteredInvoices.reduce((sum, inv) => sum + (Number(inv.paidAmount) || 0), 0);
  const totalDueAmount = filteredInvoices.reduce((sum, inv) => sum + (Number(inv.dueAmount) || 0), 0);
  const totalItemsSold = filteredInvoices.reduce((sum, inv) => {
    const qty = inv.items?.reduce((itemSum, it) => itemSum + (Number(it?.qty) || 0), 0) || 0;
    return sum + qty;
  }, 0);

  const formatSafeDate = (d: string | number | Date | null | undefined) => {
    if (!d) return "-";
    try {
      const parsed = new Date(d);
      return isNaN(parsed.getTime()) ? "-" : parsed.toLocaleDateString("en-GB");
    } catch {
      return "-";
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "paid":
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200"><CheckCircle2 className="w-3 h-3" /> Paid</span>;
      case "partial":
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200"><Clock className="w-3 h-3" /> Partial</span>;
      case "pending":
      case "unpaid":
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200"><AlertCircle className="w-3 h-3" /> Due</span>;
      default:
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 capitalize">{status || "Pending"}</span>;
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Sales Management</h2>
          <div className="flex items-center text-sm text-slate-500 mt-1">
            <Link href="/" className="hover:text-primary transition">Dashboard</Link>
            <span className="mx-2">›</span>
            <span className="text-primary font-medium">Sales & Invoices</span>
          </div>
        </div>
        <div className="flex items-center flex-wrap gap-2">
          <Link
            href="/pos"
            className="px-4 py-2.5 bg-emerald-700 text-white rounded-xl text-xs font-bold hover:bg-emerald-800 transition flex items-center shadow-sm"
          >
            <Store className="w-4 h-4 mr-1.5" />
            POS Counter
          </Link>
          <Link
            href="/reports/sales"
            className="px-4 py-2.5 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            Sales Reports
          </Link>
          <Link
            href="/invoices/create"
            className="bg-primary text-white px-5 py-2.5 rounded-xl text-xs font-bold hover:bg-[#003818] transition flex items-center shadow-sm"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            New Invoice
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Sales</p>
            <p className="text-2xl font-black text-slate-900 mt-1">Rs. {totalSalesAmount.toLocaleString()}</p>
            <p className="text-xs text-slate-400 mt-1">{filteredInvoices.length} invoices generated</p>
          </div>
          <div className="w-12 h-12 bg-primary/10 text-primary rounded-2xl flex items-center justify-center shrink-0">
            <IndianRupee className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Collected</p>
            <p className="text-2xl font-black text-emerald-600 mt-1">Rs. {totalPaidAmount.toLocaleString()}</p>
            <p className="text-xs text-slate-400 mt-1">Paid by customers</p>
          </div>
          <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Outstanding Balance</p>
            <p className="text-2xl font-black text-rose-600 mt-1">Rs. {totalDueAmount.toLocaleString()}</p>
            <p className="text-xs text-slate-400 mt-1">Total pending payment</p>
          </div>
          <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center shrink-0">
            <AlertCircle className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Items Sold</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{totalItemsSold}</p>
            <p className="text-xs text-slate-400 mt-1">Units moved</p>
          </div>
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center shrink-0">
            <ShoppingBag className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        {/* Search, Date Filter & Dropdowns */}
        <div className="p-4 sm:p-5 border-b border-slate-200/80 space-y-3">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="relative w-full md:max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search by invoice no, customer name or phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-primary focus:border-primary transition"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-slate-500">Status:</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs font-medium bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="all">All Statuses</option>
                  <option value="paid">Paid</option>
                  <option value="partial">Partial</option>
                  <option value="pending">Due / Pending</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-slate-500">Method:</label>
                <select
                  value={methodFilter}
                  onChange={(e) => setMethodFilter(e.target.value)}
                  className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs font-medium bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="all">All Methods</option>
                  <option value="cash">Cash</option>
                  <option value="credit">Credit</option>
                  <option value="bank">Bank Transfer</option>
                  <option value="cheque">Cheque</option>
                </select>
              </div>
            </div>
          </div>

          {/* Date Range Filter Bar */}
          <div className="pt-2 border-t border-slate-100">
            <DateRangeFilter value={dateFilter} onChange={setDateFilter} />
          </div>
        </div>

        {/* Content Table */}
        {loading ? (
          <div className="p-16 flex flex-col justify-center items-center text-slate-500 gap-3">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <p className="text-sm font-medium">Loading sales data...</p>
          </div>
        ) : filteredInvoices.length === 0 ? (
          <div className="p-16 text-center">
            <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <IndianRupee className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">No Sales Found</h3>
            <p className="text-slate-500 text-sm mt-1 max-w-sm mx-auto">
              {searchQuery || statusFilter !== "all" || methodFilter !== "all" || dateFilter.preset !== "all"
                ? "No sales match your current search and filter criteria."
                : "No sales or invoices recorded yet. Click 'New Invoice' or 'POS Counter' to create your first transaction."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200/80 text-slate-600">
                <tr>
                  <th className="px-6 py-3.5 font-semibold text-xs uppercase tracking-wider">Invoice No</th>
                  <th className="px-6 py-3.5 font-semibold text-xs uppercase tracking-wider">Customer</th>
                  <th className="px-6 py-3.5 font-semibold text-xs uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3.5 font-semibold text-xs uppercase tracking-wider text-center">Items (Qty)</th>
                  <th className="px-6 py-3.5 font-semibold text-xs uppercase tracking-wider text-right">Subtotal</th>
                  <th className="px-6 py-3.5 font-semibold text-xs uppercase tracking-wider text-right">Discount</th>
                  <th className="px-6 py-3.5 font-semibold text-xs uppercase tracking-wider text-right">Total</th>
                  <th className="px-6 py-3.5 font-semibold text-xs uppercase tracking-wider text-right">Paid</th>
                  <th className="px-6 py-3.5 font-semibold text-xs uppercase tracking-wider text-right">Due</th>
                  <th className="px-6 py-3.5 font-semibold text-xs uppercase tracking-wider text-center">Status</th>
                  <th className="px-6 py-3.5 font-semibold text-xs uppercase tracking-wider text-center">Method</th>
                  <th className="px-6 py-3.5 font-semibold text-xs uppercase tracking-wider text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800">
                {filteredInvoices.map((inv) => {
                  const distinctItems = inv.items?.length || 0;
                  const totalQty = inv.items?.reduce((s, it) => s + (Number(it?.qty) || 0), 0) || 0;
                  const invoiceTotal = Number(inv.total) || 0;
                  const subTotal = Number(inv.subTotal || inv.total) || 0;
                  const discountAmount = Number(inv.discountAmount) || 0;
                  const paidAmount = Number(inv.paidAmount) || 0;
                  const dueAmount = Number(inv.dueAmount) || 0;

                  return (
                    <tr 
                      key={inv.id} 
                      onClick={() => router.push(`/invoices/${inv.id}`)}
                      className="hover:bg-slate-50/80 transition cursor-pointer group"
                    >
                      <td className="px-6 py-4 font-mono font-bold text-primary group-hover:underline">
                        {inv.prefix || "INV-"}{inv.invoiceNo}
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-bold text-slate-900">{inv.customerName || "Walk-in Customer"}</div>
                        {inv.customerPhone && <div className="text-[11px] text-slate-400 font-mono">{inv.customerPhone}</div>}
                      </td>
                      <td className="px-6 py-4 text-slate-600 text-xs font-medium">
                        {formatSafeDate(inv.invoiceDate || inv.createdAt)}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className="font-semibold text-slate-900">{distinctItems}</span>
                        <span className="text-slate-400 text-xs ml-1">({totalQty} pcs)</span>
                      </td>
                      <td className="px-6 py-4 text-right text-slate-600 text-xs font-medium">
                        Rs. {subTotal.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 text-right text-slate-500 text-xs">
                        {discountAmount > 0 ? `Rs. ${discountAmount.toLocaleString()}` : "-"}
                      </td>
                      <td className="px-6 py-4 text-right font-black text-slate-900">
                        Rs. {invoiceTotal.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 text-right font-bold text-emerald-600 text-xs">
                        Rs. {paidAmount.toLocaleString()}
                      </td>
                      <td className={`px-6 py-4 text-right font-bold text-xs ${dueAmount > 0 ? 'text-rose-600' : 'text-slate-400'}`}>
                        Rs. {dueAmount.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 text-center">
                        {getStatusBadge(inv.status)}
                      </td>
                      <td className="px-6 py-4 text-center text-xs font-medium capitalize text-slate-700">
                        {inv.paymentMethod || "cash"}
                      </td>
                      <td className="px-6 py-4 text-center" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1">
                          <Link 
                            href={`/invoices/${inv.id}`} 
                            title="View Invoice"
                            className="p-1.5 text-slate-400 hover:text-primary hover:bg-slate-100 rounded-lg transition"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                          <Link 
                            href={`/invoices/${inv.id}/edit`} 
                            title="Edit Invoice"
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition"
                          >
                            <Edit className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setPrintModalInvoice(inv)}
                            title="Print Clean A4 / Thermal Invoice"
                            className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          {dueAmount > 0 && (
                            <Link
                              href={`/payments/create?invoiceId=${inv.id}&customerId=${inv.customerId}&type=in`}
                              title="Record Payment"
                              className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition"
                            >
                              <Plus className="w-4 h-4" />
                            </Link>
                          )}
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

      {/* Clean A4 & Thermal Print Modal */}
      {printModalInvoice && (
        <InvoicePrintModal
          invoice={printModalInvoice as unknown as PrintableInvoiceData}
          initialFormat="a4"
          onClose={() => setPrintModalInvoice(null)}
        />
      )}
    </div>
  );
}
