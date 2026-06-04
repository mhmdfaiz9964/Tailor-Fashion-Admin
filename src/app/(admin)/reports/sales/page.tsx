"use client";

import { useEffect, useState } from "react";
import { Invoice } from "@/types";
import { listenInvoices } from "@/lib/services/invoices";
import { Search, Download, Printer, ArrowLeft } from "lucide-react";
import Link from "next/link";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function SalesReportPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    const unsub = listenInvoices((data) => {
      setInvoices(data);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const filtered = invoices.filter(inv => {
    if (startDate && new Date(inv.invoiceDate) < new Date(startDate)) return false;
    if (endDate && new Date(inv.invoiceDate) > new Date(endDate)) return false;
    if (statusFilter !== "all" && inv.status !== statusFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return inv.invoiceNo.toLowerCase().includes(q) || inv.customerName.toLowerCase().includes(q);
    }
    return true;
  });

  const totalSales = filtered.reduce((sum, inv) => sum + inv.total, 0);
  const totalPaid = filtered.reduce((sum, inv) => sum + inv.paidAmount, 0);
  const totalDue = filtered.reduce((sum, inv) => sum + inv.dueAmount, 0);

  const exportExcel = () => {
    const data = filtered.map(i => ({
      Date: new Date(i.invoiceDate).toLocaleDateString(),
      InvoiceNo: i.invoiceNo,
      Customer: i.customerName,
      Status: i.status,
      Total: i.total,
      Paid: i.paidAmount,
      Due: i.dueAmount
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sales Report");
    XLSX.writeFile(wb, "Sales_Report.xlsx");
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.text("Sales Report", 14, 15);
    autoTable(doc, {
      startY: 20,
      head: [['Date', 'Invoice No', 'Customer', 'Status', 'Total', 'Paid', 'Due']],
      body: filtered.map(i => [
        new Date(i.invoiceDate).toLocaleDateString(),
        i.invoiceNo,
        i.customerName,
        i.status.toUpperCase(),
        i.total.toLocaleString(),
        i.paidAmount.toLocaleString(),
        i.dueAmount.toLocaleString()
      ]),
    });
    doc.save("Sales_Report.pdf");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/reports" className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 transition">
          <ArrowLeft className="w-5 h-5 text-slate-600" />
        </Link>
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Sales / Invoices Report</h1>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-4">
        <input type="date" value={startDate} onChange={e=>setStartDate(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" />
        <input type="date" value={endDate} onChange={e=>setEndDate(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" />
        <select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm">
          <option value="all">All Statuses</option>
          <option value="paid">Paid</option>
          <option value="partial">Partial</option>
          <option value="pending">Pending</option>
        </select>
        <div className="flex gap-2">
          <input type="text" placeholder="Search..." value={search} onChange={e=>setSearch(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm flex-1" />
          <button onClick={exportExcel} className="p-2 border rounded-lg hover:bg-slate-50 text-slate-600"><Download className="w-5 h-5" /></button>
          <button onClick={exportPDF} className="p-2 border rounded-lg hover:bg-slate-50 text-slate-600"><Printer className="w-5 h-5" /></button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-sm font-bold text-slate-500 uppercase">Total Sales</p>
          <p className="text-2xl font-black text-slate-900 mt-1">Rs. {totalSales.toLocaleString()}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-sm font-bold text-slate-500 uppercase">Total Collected</p>
          <p className="text-2xl font-black text-success mt-1">Rs. {totalPaid.toLocaleString()}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-sm font-bold text-slate-500 uppercase">Total Due</p>
          <p className="text-2xl font-black text-red-600 mt-1">Rs. {totalDue.toLocaleString()}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500">Loading data...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-6 py-4 font-bold">Date</th>
                  <th className="px-6 py-4 font-bold">Invoice No</th>
                  <th className="px-6 py-4 font-bold">Customer</th>
                  <th className="px-6 py-4 font-bold">Status</th>
                  <th className="px-6 py-4 font-bold text-right">Total</th>
                  <th className="px-6 py-4 font-bold text-right">Paid</th>
                  <th className="px-6 py-4 font-bold text-right">Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(i => (
                  <tr key={i.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4">{new Date(i.invoiceDate).toLocaleDateString()}</td>
                    <td className="px-6 py-4 font-bold text-slate-900">{i.invoiceNo}</td>
                    <td className="px-6 py-4">{i.customerName}</td>
                    <td className="px-6 py-4 uppercase text-xs font-bold">{i.status}</td>
                    <td className="px-6 py-4 text-right">Rs. {i.total.toLocaleString()}</td>
                    <td className="px-6 py-4 text-right text-success">Rs. {i.paidAmount.toLocaleString()}</td>
                    <td className="px-6 py-4 text-right text-red-600">Rs. {i.dueAmount.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
