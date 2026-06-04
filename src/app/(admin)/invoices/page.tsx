"use client";

import AddPaymentModal from "@/components/invoices/AddPaymentModal";
import { db } from "@/lib/firebase";
import { listenBanks } from "@/lib/services/banks";
import { listenInvoices } from "@/lib/services/invoices";
import { Invoice } from "@/types";
import { collection, doc, getDocs, query, updateDoc, where } from "firebase/firestore";
import { DollarSign, Edit, Eye, Filter, Plus, Printer, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function InvoicesPage() {

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [banks, setBanks] = useState<any[]>([]);
  const [paymentModalInvoice, setPaymentModalInvoice] = useState<Invoice | null>(null);

  useEffect(() => {
    const unsubscribe = listenInvoices((data) => {
      setInvoices(data);
      setLoading(false);
    });
    const unsubB = listenBanks(setBanks);
    return () => { unsubscribe(); unsubB(); };
  }, []);

  const handleDelete = async (invoice: Invoice) => {
    if (!confirm(`Are you sure you want to delete invoice ${invoice.prefix}${invoice.invoiceNo}?`)) return;

    // Check if payments exist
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
        deletedAt: Date.now()
      });
      alert("Invoice deleted successfully.");
    } catch (e) {
      console.error(e);
      alert("Failed to delete invoice.");
    }
  };

  const filteredInvoices = invoices.filter(inv => {
    const matchesSearch = (
      (inv.invoiceNo || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (inv.customerName || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (inv.customerPhone || "").includes(searchQuery)
    );
    const matchesStatus = statusFilter ? inv.status === statusFilter : true;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Invoices</h2>
          <div className="flex items-center text-sm text-slate-500 mt-1">
            <span>Home</span>
            <span className="mx-2">›</span>
            <span className="text-primary font-medium">Invoices</span>
          </div>
        </div>
        <Link href="/invoices/create" className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[#003818] transition flex items-center shadow-sm w-fit">
          <Plus className="w-4 h-4 mr-2" />
          Add Invoice
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by invoice no, customer, or phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
            />
          </div>
          <div className="flex items-center gap-2">
            <select
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary text-slate-700 bg-white"
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="paid">Paid</option>
              <option value="partial">Partial</option>
              <option value="pending">Pending</option>
              <option value="overdue">Overdue</option>
            </select>
            <button className="p-2 border border-slate-300 rounded-lg hover:bg-slate-50 text-slate-600 transition flex items-center justify-center">
              <Filter className="w-4 h-4" />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-8 flex justify-center items-center text-slate-500">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : filteredInvoices.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            No invoices found.
          </div>
        ) : (
          <div className="overflow-x-auto">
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
                {filteredInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50 transition group">
                    <td className="px-6 py-4 font-bold text-slate-900">
                      <Link href={`/invoices/${inv.id}`} className="hover:text-primary transition">
                        {inv.prefix}{inv.invoiceNo}
                      </Link>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-bold text-slate-900">{inv.customerName}</p>
                      <p className="text-xs text-slate-500">{inv.customerPhone}</p>
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {new Date(inv.invoiceDate).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {new Date(inv.dueDate).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right font-medium">Rs. {(inv.total || 0).toLocaleString()}</td>
                    <td className="px-6 py-4 text-right font-medium text-success">Rs. {(inv.paidAmount || 0).toLocaleString()}</td>
                    <td className="px-6 py-4 text-right font-bold text-danger">Rs. {(inv.dueAmount || 0).toLocaleString()}</td>
                    <td className="px-6 py-4 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium uppercase tracking-wider ${inv.status === 'paid' ? 'bg-green-100 text-green-700' :
                          inv.status === 'partial' ? 'bg-blue-100 text-blue-700' :
                            inv.status === 'overdue' ? 'bg-red-100 text-red-700' :
                              'bg-orange-100 text-orange-700'
                        }`}>
                        {inv.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Link href={`/invoices/${inv.id}`} className="p-1.5 text-slate-400 hover:text-primary transition rounded" title="View">
                          <Eye className="w-4 h-4" />
                        </Link>
                        <Link href={`/invoices/${inv.id}/edit`} className="p-1.5 text-slate-400 hover:text-slate-700 transition rounded" title="Edit">
                          <Edit className="w-4 h-4" />
                        </Link>
                        {inv.dueAmount > 0 && (
                          <button
                            onClick={() => setPaymentModalInvoice(inv)}
                            className="p-1.5 text-slate-400 hover:text-success transition rounded"
                            title="Add Payment"
                          >
                            <DollarSign className="w-4 h-4" />
                          </button>
                        )}
                        <button className="p-1.5 text-slate-400 hover:text-slate-700 transition rounded" title="Print">
                          <Printer className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(inv)} className="p-1.5 text-slate-400 hover:text-danger transition rounded" title="Delete">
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
      </div>

      {paymentModalInvoice && (
        <AddPaymentModal
          invoice={paymentModalInvoice}
          banks={banks.filter(b => b.status === "active")}
          onClose={() => setPaymentModalInvoice(null)}
          onSuccess={() => setPaymentModalInvoice(null)}
        />
      )}
    </div>
  );
}
