"use client";

import { useEffect, useState } from "react";
import { Expense } from "@/types";
import { listenExpenses } from "@/lib/services/expenses";
import { Search, Download, Printer, ArrowLeft } from "lucide-react";
import Link from "next/link";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function ExpensesReportPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  useEffect(() => {
    const unsub = listenExpenses((data) => {
      setExpenses(data);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const filtered = expenses.filter(e => {
    if (startDate && new Date(e.expenseDate) < new Date(startDate)) return false;
    if (endDate && new Date(e.expenseDate) > new Date(endDate)) return false;
    if (categoryFilter !== "all" && e.categoryName !== categoryFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return e.expenseNo.toLowerCase().includes(q) || e.title.toLowerCase().includes(q);
    }
    return true;
  });

  const totalExpenses = filtered.reduce((sum, e) => sum + e.amount, 0);
  const categories = Array.from(new Set(expenses.map(e => e.categoryName)));

  const exportExcel = () => {
    const data = filtered.map(e => ({
      Date: new Date(e.expenseDate).toLocaleDateString(),
      ExpenseNo: e.expenseNo,
      Title: e.title,
      Category: e.categoryName,
      PaymentMethod: e.paymentMethod,
      Amount: e.amount
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Expenses Report");
    XLSX.writeFile(wb, "Expenses_Report.xlsx");
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.text("Expenses Report", 14, 15);
    autoTable(doc, {
      startY: 20,
      head: [['Date', 'Expense No', 'Title', 'Category', 'Method', 'Amount']],
      body: filtered.map(e => [
        new Date(e.expenseDate).toLocaleDateString(),
        e.expenseNo,
        e.title,
        e.categoryName,
        e.paymentMethod,
        e.amount.toLocaleString()
      ]),
    });
    doc.save("Expenses_Report.pdf");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/reports" className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 transition">
          <ArrowLeft className="w-5 h-5 text-slate-600" />
        </Link>
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Expenses Report</h1>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-4">
        <input type="date" value={startDate} onChange={e=>setStartDate(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" />
        <input type="date" value={endDate} onChange={e=>setEndDate(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" />
        <select value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm">
          <option value="all">All Categories</option>
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <div className="flex gap-2">
          <input type="text" placeholder="Search..." value={search} onChange={e=>setSearch(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm flex-1" />
          <button onClick={exportExcel} className="p-2 border rounded-lg hover:bg-slate-50 text-slate-600"><Download className="w-5 h-5" /></button>
          <button onClick={exportPDF} className="p-2 border rounded-lg hover:bg-slate-50 text-slate-600"><Printer className="w-5 h-5" /></button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-1 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-sm font-bold text-slate-500 uppercase">Total Expenses</p>
          <p className="text-2xl font-black text-red-600 mt-1">Rs. {totalExpenses.toLocaleString()}</p>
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
                  <th className="px-6 py-4 font-bold">Expense No</th>
                  <th className="px-6 py-4 font-bold">Title</th>
                  <th className="px-6 py-4 font-bold">Category</th>
                  <th className="px-6 py-4 font-bold text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(e => (
                  <tr key={e.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4">{new Date(e.expenseDate).toLocaleDateString()}</td>
                    <td className="px-6 py-4 font-bold text-slate-900">{e.expenseNo}</td>
                    <td className="px-6 py-4">{e.title}</td>
                    <td className="px-6 py-4">{e.categoryName}</td>
                    <td className="px-6 py-4 text-right text-red-600 font-bold">Rs. {e.amount.toLocaleString()}</td>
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
