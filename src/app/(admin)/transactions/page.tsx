"use client";

import { useEffect, useState } from "react";
import { Transaction } from "@/types";
import { getTransactions } from "@/lib/services/transactions";
import { Search, Download, Printer, Filter } from "lucide-react";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [methodFilter, setMethodFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");

  useEffect(() => {
    loadTransactions();
  }, []);

  const loadTransactions = async () => {
    setLoading(true);
    // Fetch all for now, in a real app add date limits
    const data = await getTransactions([]);
    setTransactions(data.sort((a, b) => b.createdAt - a.createdAt));
    setLoading(false);
  };

  const filtered = transactions.filter(t => {
    if (typeFilter !== "all" && t.type !== typeFilter) return false;
    if (methodFilter !== "all" && t.paymentMethod !== methodFilter) return false;
    if (sourceFilter !== "all" && t.sourceType !== sourceFilter) return false;
    
    if (search) {
      const q = search.toLowerCase();
      return t.reference?.toLowerCase().includes(q) || 
             t.note?.toLowerCase().includes(q) ||
             t.id?.toLowerCase().includes(q);
    }
    return true;
  });

  const totalCredit = filtered.filter(t => t.type === 'credit').reduce((sum, t) => sum + t.amount, 0);
  const totalDebit = filtered.filter(t => t.type === 'debit').reduce((sum, t) => sum + t.amount, 0);

  const exportExcel = () => {
    const data = filtered.map(t => ({
      Date: new Date(t.createdAt).toLocaleDateString(),
      Time: new Date(t.createdAt).toLocaleTimeString(),
      Type: t.type.toUpperCase(),
      Source: t.sourceType,
      Method: t.paymentMethod,
      Reference: t.reference || "-",
      Debit: t.type === 'debit' ? t.amount : 0,
      Credit: t.type === 'credit' ? t.amount : 0,
      Note: t.note || "-",
      CreatedBy: t.createdBy || "-"
    }));
    
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Transactions");
    XLSX.writeFile(wb, "Transactions_Report.xlsx");
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.text("All Transactions Report", 14, 15);
    
    autoTable(doc, {
      startY: 20,
      head: [['Date', 'Type', 'Source', 'Method', 'Ref', 'Debit', 'Credit']],
      body: filtered.map(t => [
        new Date(t.createdAt).toLocaleDateString(),
        t.type.toUpperCase(),
        t.sourceType,
        t.paymentMethod || "-",
        t.reference || "-",
        t.type === 'debit' ? t.amount.toLocaleString() : "-",
        t.type === 'credit' ? t.amount.toLocaleString() : "-"
      ]),
    });
    
    doc.save("Transactions_Report.pdf");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Transactions Hub</h1>
          <p className="text-sm text-slate-500 font-medium mt-1">Central ledger for all incoming and outgoing funds.</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={exportExcel} className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600 transition" title="Export Excel">
            <Download className="w-5 h-5" />
          </button>
          <button onClick={exportPDF} className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600 transition" title="Download PDF">
            <Printer className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Total Credit (In)</p>
          <p className="text-2xl font-black text-success mt-1">Rs. {totalCredit.toLocaleString()}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Total Debit (Out)</p>
          <p className="text-2xl font-black text-red-600 mt-1">Rs. {totalDebit.toLocaleString()}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Net Movement</p>
          <p className={`text-2xl font-black mt-1 ${totalCredit - totalDebit >= 0 ? 'text-slate-900' : 'text-red-600'}`}>
            Rs. {(totalCredit - totalDebit).toLocaleString()}
          </p>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 items-center">
        <div className="flex-1 relative w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search reference, note..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-primary"
          />
        </div>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="px-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-primary">
          <option value="all">All Types</option>
          <option value="credit">Credit (In)</option>
          <option value="debit">Debit (Out)</option>
        </select>
        <select value={methodFilter} onChange={e => setMethodFilter(e.target.value)} className="px-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-primary">
          <option value="all">All Methods</option>
          <option value="cash">Cash</option>
          <option value="bank">Bank</option>
          <option value="cheque">Cheque</option>
        </select>
        <select value={sourceFilter} onChange={e => setSourceFilter(e.target.value)} className="px-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-primary">
          <option value="all">All Sources</option>
          <option value="invoice">Invoice</option>
          <option value="expense">Expense</option>
          <option value="payment">Payment</option>
          <option value="purchase">Purchase</option>
          <option value="manual_cash">Manual Cash</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500">Loading transactions...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-slate-500">No transactions found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-6 py-4 font-bold">Date & Time</th>
                  <th className="px-6 py-4 font-bold">Type</th>
                  <th className="px-6 py-4 font-bold">Source</th>
                  <th className="px-6 py-4 font-bold">Method</th>
                  <th className="px-6 py-4 font-bold">Ref / Note</th>
                  <th className="px-6 py-4 font-bold text-right">Debit</th>
                  <th className="px-6 py-4 font-bold text-right">Credit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(t => (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4 text-slate-600">
                      <div>{new Date(t.createdAt).toLocaleDateString()}</div>
                      <div className="text-xs text-slate-400">{new Date(t.createdAt).toLocaleTimeString()}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${t.type === 'credit' ? 'bg-success/10 text-success' : 'bg-red-100 text-red-600'}`}>
                        {t.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-700 capitalize">{t.sourceType.replace('_', ' ')}</td>
                    <td className="px-6 py-4 text-slate-600 capitalize">{t.paymentMethod || "-"}</td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-900">{t.reference || "-"}</div>
                      <div className="text-xs text-slate-500 truncate max-w-[200px]">{t.note}</div>
                    </td>
                    <td className="px-6 py-4 text-right text-red-600 font-bold">
                      {t.type === 'debit' ? `Rs. ${t.amount.toLocaleString()}` : "-"}
                    </td>
                    <td className="px-6 py-4 text-right text-success font-bold">
                      {t.type === 'credit' ? `Rs. ${t.amount.toLocaleString()}` : "-"}
                    </td>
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
