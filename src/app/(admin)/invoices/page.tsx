"use client";

import AddPaymentModal from "@/components/invoices/AddPaymentModal";
import InvoicePrintModal from "@/components/invoices/InvoicePrintModal";
import { PrintableInvoiceData } from "@/components/invoices/A4InvoiceTemplate";
import { db } from "@/lib/firebase";
import { listenBanks } from "@/lib/services/banks";
import { listenInvoices } from "@/lib/services/invoices";
import DateRangeFilter, { DateRangeValue, isDateInFilter } from "@/components/ui/DateRangeFilter";
import { Invoice } from "@/types";
import { collection, doc, getDocs, query, updateDoc, where } from "firebase/firestore";
import { DollarSign, Edit, Eye, Plus, Printer, Search, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

const ITEMS_PER_PAGE = 10;

export default function InvoicesPage() {
  const router = useRouter();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFilter, setDateFilter] = useState<DateRangeValue>({ preset: "all", startDate: "", endDate: "" });
  const [banks, setBanks] = useState<any[]>([]); // eslint-disable-line @typescript-eslint/no-explicit-any
  const [paymentModalInvoice, setPaymentModalInvoice] = useState<Invoice | null>(null);
  const [printModalInvoice, setPrintModalInvoice] = useState<Invoice | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const unsubscribe = listenInvoices((data) => {
      setInvoices(data);
      setLoading(false);
    });
    const unsubB = listenBanks(setBanks);
    return () => {
      unsubscribe();
      unsubB();
    };
  }, []);

  const handleDelete = async (invoice: Invoice) => {
    if (!confirm(`Are you sure you want to delete invoice ${invoice.prefix}${invoice.invoiceNo}?`)) return;

    const paymentsRef = collection(db, "payments");
    const q = query(paymentsRef, where("invoiceId", "==", invoice.id));
    const snap = await getDocs(q);

    if (!snap.empty) {
      alert("Cannot delete this invoice because it has associated payments. Delete the payments first.");
      return;
    }

    try {
      const ref = doc(db, "invoices", invoice.id!);
      await updateDoc(ref, {
        isDeleted: true,
        deletedAt: Date.now(),
      });
      alert("Invoice deleted successfully.");
    } catch (e) {
      console.error(e);
      alert("Failed to delete invoice.");
    }
  };

  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      const matchesSearch =
        (inv.invoiceNo || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (inv.customerName || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (inv.customerPhone || "").includes(searchQuery);
      const matchesStatus = statusFilter ? inv.status === statusFilter : true;
      const matchesDate = isDateInFilter(inv.invoiceDate || inv.createdAt, dateFilter);
      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [invoices, searchQuery, statusFilter, dateFilter]);

  const totalPages = Math.ceil(filteredInvoices.length / ITEMS_PER_PAGE);
  const paginatedInvoices = filteredInvoices.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter]);

  const getStatusClasses = (status: string) => {
    switch (status) {
      case "paid":
        return "bg-green-100 text-green-700";
      case "partial":
        return "bg-blue-100 text-blue-700";
      case "overdue":
        return "bg-red-100 text-red-700";
      default:
        return "bg-orange-100 text-orange-700";
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Invoices</h2>
          <div className="flex items-center text-sm text-slate-500 mt-1">
            <span>Home</span>
            <span className="mx-2">›</span>
            <span className="text-primary font-medium">Invoices</span>
          </div>
        </div>
        <Link
          href="/invoices/create"
          className="bg-primary text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-[#003818] transition flex items-center shadow-sm w-fit"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Invoice
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-3 sm:p-4 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 sm:gap-4">
          <div className="relative w-full sm:max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by invoice no, customer, or phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <DateRangeFilter value={dateFilter} onChange={setDateFilter} />
            <select
              className="border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/20 text-slate-700 bg-white transition"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="paid">Paid</option>
              <option value="partial">Partial</option>
              <option value="pending">Pending</option>
              <option value="overdue">Overdue</option>
            </select>
            <span className="text-xs text-slate-500 whitespace-nowrap">{filteredInvoices.length} total</span>
          </div>
        </div>

        {loading ? (
          <div className="p-8 flex justify-center items-center text-slate-500">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : filteredInvoices.length === 0 ? (
          <div className="p-12 text-center text-slate-500">No invoices found.</div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-6 py-3 font-medium">Invoice No</th>
                    <th className="px-6 py-3 font-medium">Customer</th>
                    <th className="px-6 py-3 font-medium">Date</th>
                    <th className="px-6 py-3 font-medium">Due Date</th>
                    <th className="px-6 py-3 font-medium text-right">Total</th>
                    <th className="px-6 py-3 font-medium text-right">Paid</th>
                    <th className="px-6 py-3 font-medium text-right">Due</th>
                    <th className="px-6 py-3 font-medium text-center">Status</th>
                    <th className="px-6 py-3 font-medium text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-800">
                  {paginatedInvoices.map((inv) => (
                    <tr 
                      key={inv.id} 
                      onClick={() => router.push(`/invoices/${inv.id}`)}
                      className="hover:bg-slate-50 transition group cursor-pointer"
                    >
                      <td className="px-6 py-4 font-bold text-slate-900">
                        <span className="text-primary hover:underline font-mono">
                          {inv.prefix}
                          {inv.invoiceNo}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-bold text-slate-900">{inv.customerName || "Unknown"}</p>
                        <p className="text-xs text-slate-500">{inv.customerPhone}</p>
                      </td>
                      <td className="px-6 py-4 text-slate-600">{new Date(inv.invoiceDate).toLocaleDateString()}</td>
                      <td className="px-6 py-4 text-slate-600">{inv.dueDate ? new Date(inv.dueDate).toLocaleDateString() : "-"}</td>
                      <td className="px-6 py-4 text-right font-medium">Rs. {(inv.total || 0).toLocaleString()}</td>
                      <td className="px-6 py-4 text-right font-medium text-success">Rs. {(inv.paidAmount || 0).toLocaleString()}</td>
                      <td className="px-6 py-4 text-right font-bold text-danger">Rs. {(inv.dueAmount || 0).toLocaleString()}</td>
                      <td className="px-6 py-4 text-center">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-medium uppercase tracking-wider ${getStatusClasses(inv.status)}`}>
                          {inv.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
                          <Link
                            href={`/invoices/${inv.id}`}
                            className="p-1.5 text-slate-500 hover:text-primary transition rounded-lg hover:bg-primary/10"
                            title="View"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                          <Link
                            href={`/invoices/${inv.id}/edit`}
                            className="p-1.5 text-slate-500 hover:text-slate-700 transition rounded-lg hover:bg-slate-100"
                            title="Edit"
                          >
                            <Edit className="w-4 h-4" />
                          </Link>
                          {inv.dueAmount > 0 && (
                            <button
                              onClick={() => setPaymentModalInvoice(inv)}
                              className="p-1.5 text-emerald-600 hover:text-emerald-700 transition rounded-lg hover:bg-green-50 font-bold"
                              title="Add Payment"
                            >
                              <DollarSign className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            className="p-1.5 text-slate-500 hover:text-emerald-700 transition rounded-lg hover:bg-emerald-50"
                            title="Print Clean A4 / Thermal"
                            onClick={() => setPrintModalInvoice(inv)}
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(inv)}
                            className="p-1.5 text-slate-400 hover:text-danger transition rounded-lg hover:bg-red-50"
                            title="Delete"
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

            {/* Mobile Card View */}
            <div className="md:hidden divide-y divide-slate-200">
              {paginatedInvoices.map((inv) => (
                <div key={inv.id} className="p-4 hover:bg-slate-50 transition">
                  <div className="flex items-center justify-between mb-2">
                    <Link href={`/invoices/${inv.id}`} className="font-bold text-primary text-sm hover:underline">
                      {inv.prefix}
                      {inv.invoiceNo}
                    </Link>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium uppercase ${getStatusClasses(inv.status)}`}>{inv.status}</span>
                  </div>
                  <p className="text-sm font-medium text-slate-900">{inv.customerName || "Unknown"}</p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-xs text-slate-500">{new Date(inv.invoiceDate).toLocaleDateString()}</span>
                    <div className="text-right">
                      <span className="text-sm font-bold text-slate-900">Rs. {(inv.total || 0).toLocaleString()}</span>
                      {inv.dueAmount > 0 && <span className="text-xs text-danger ml-2 font-bold">Due: Rs. {inv.dueAmount.toLocaleString()}</span>}
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2 mt-3 pt-2 border-t border-slate-100">
                    <Link href={`/invoices/${inv.id}`} className="px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-100 flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5" /> View
                    </Link>
                    {inv.dueAmount > 0 && (
                      <button
                        onClick={() => setPaymentModalInvoice(inv)}
                        className="px-3 py-1.5 text-xs bg-emerald-600 text-white rounded-lg font-bold hover:bg-emerald-700 transition flex items-center gap-1 shadow-sm"
                      >
                        <DollarSign className="w-3.5 h-3.5" /> Record Payment
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="px-4 sm:px-6 py-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-xs sm:text-sm text-slate-500">
                  Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1} to {Math.min(currentPage * ITEMS_PER_PAGE, filteredInvoices.length)} of{" "}
                  {filteredInvoices.length} invoices
                </p>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                    let pageNum: number;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setCurrentPage(pageNum)}
                        className={`w-9 h-9 rounded-lg text-sm font-medium transition ${
                          currentPage === pageNum ? "bg-primary text-white shadow-sm" : "border border-slate-200 hover:bg-slate-50 text-slate-700"
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                  <button
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {paymentModalInvoice && (
        <AddPaymentModal
          invoice={paymentModalInvoice}
          banks={banks.filter((b) => b.status === "active")}
          onClose={() => setPaymentModalInvoice(null)}
          onSuccess={() => setPaymentModalInvoice(null)}
        />
      )}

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
