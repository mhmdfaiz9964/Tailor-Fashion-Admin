"use client";

import { useEffect, useState } from "react";
import { Transaction } from "@/types";
import { getCashBookSummary, getCashTransactions } from "@/lib/services/cashbook";
import { createTransaction } from "@/lib/services/transactions";
import { Search, Download, Printer, Plus, X } from "lucide-react";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import toast from "react-hot-toast";

export default function CashBookPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState({ openingBalance: 0, totalIn: 0, totalOut: 0, currentBalance: 0 });
  const [loading, setLoading] = useState(true);
  
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<"credit" | "debit">("credit");
  
  // Form state
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const tx = await getCashTransactions();
    setTransactions(tx);
    const sum = await getCashBookSummary();
    setSummary(sum);
    setLoading(false);
  };

  const filtered = transactions.filter(t => {
    if (typeFilter !== "all" && t.type !== typeFilter) return false;
    
    if (search) {
      const q = search.toLowerCase();
      return t.reference?.toLowerCase().includes(q) || 
             t.note?.toLowerCase().includes(q) ||
             t.sourceType.toLowerCase().includes(q);
    }
    return true;
  });

  const exportExcel = () => {
    const data = filtered.map(t => ({
      Date: new Date(t.createdAt).toLocaleDateString(),
      Type: t.type === 'credit' ? 'Cash In' : 'Cash Out',
      Source: t.sourceType,
      Reference: t.reference || "-",
      Amount: t.amount,
      Note: t.note || "-"
    }));
    
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "CashBook");
    XLSX.writeFile(wb, "CashBook_Report.xlsx");
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.text("Cash Book Report", 14, 15);
    
    autoTable(doc, {
      startY: 20,
      head: [['Date', 'Type', 'Source', 'Ref', 'In (Rs)', 'Out (Rs)']],
      body: filtered.map(t => [
        new Date(t.createdAt).toLocaleDateString(),
        t.type === 'credit' ? 'Cash In' : 'Cash Out',
        t.sourceType,
        t.reference || "-",
        t.type === 'credit' ? t.amount.toLocaleString() : "-",
        t.type === 'debit' ? t.amount.toLocaleString() : "-"
      ]),
    });
    
    doc.save("CashBook_Report.pdf");
  };

  const handleSave = async () => {
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      return toast.error("Enter a valid amount");
    }
    
    setSaving(true);
    try {
      await createTransaction({
        type: modalType,
        sourceType: "manual_cash",
        paymentMethod: "cash",
        amount: Number(amount),
        reference,
        note,
        date: new Date().toISOString(),
      });
      toast.success(modalType === 'credit' ? "Cash In recorded" : "Cash Out recorded");
      setIsModalOpen(false);
      setAmount("");
      setReference("");
      setNote("");
      loadData();
    } catch (error) {
      toast.error("Failed to record cash");
    }
    setSaving(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Cash Book</h1>
          <p className="text-sm text-slate-500 font-medium mt-1">Manage physical cash in and out.</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => { setModalType('credit'); setIsModalOpen(true); }} className="px-4 py-2 bg-success text-white rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-green-700 transition">
            <Plus className="w-4 h-4" /> Cash In
          </button>
          <button onClick={() => { setModalType('debit'); setIsModalOpen(true); }} className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-red-700 transition">
            <Plus className="w-4 h-4" /> Cash Out
          </button>
          
          <div className="w-px h-8 bg-slate-200 mx-2" />
          
          <button onClick={exportExcel} className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600 transition" title="Export Excel">
            <Download className="w-5 h-5" />
          </button>
          <button onClick={exportPDF} className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600 transition" title="Download PDF">
            <Printer className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Opening Balance</p>
          <p className="text-2xl font-black text-slate-900 mt-1">Rs. {summary.openingBalance.toLocaleString()}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Total Cash In</p>
          <p className="text-2xl font-black text-success mt-1">Rs. {summary.totalIn.toLocaleString()}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Total Cash Out</p>
          <p className="text-2xl font-black text-red-600 mt-1">Rs. {summary.totalOut.toLocaleString()}</p>
        </div>
        <div className="bg-primary p-4 rounded-xl shadow-sm text-white">
          <p className="text-sm font-bold text-primary-foreground/80 uppercase tracking-wider">Current Balance</p>
          <p className="text-3xl font-black mt-1">Rs. {summary.currentBalance.toLocaleString()}</p>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 items-center">
        <div className="flex-1 relative w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search reference, note, source..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-primary"
          />
        </div>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="px-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-primary">
          <option value="all">All Cash Movement</option>
          <option value="credit">Cash In Only</option>
          <option value="debit">Cash Out Only</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500">Loading cash book...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-slate-500">No cash transactions found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-6 py-4 font-bold">Date</th>
                  <th className="px-6 py-4 font-bold">Type</th>
                  <th className="px-6 py-4 font-bold">Source</th>
                  <th className="px-6 py-4 font-bold">Reference / Note</th>
                  <th className="px-6 py-4 font-bold text-right">Cash Out</th>
                  <th className="px-6 py-4 font-bold text-right">Cash In</th>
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
                        {t.type === 'credit' ? 'CASH IN' : 'CASH OUT'}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-700 capitalize">{t.sourceType.replace('_', ' ')}</td>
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

      {/* Cash In/Out Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            <div className={`px-6 py-4 border-b flex justify-between items-center ${modalType === 'credit' ? 'bg-success/10 border-success/20' : 'bg-red-50 border-red-100'}`}>
              <h2 className={`text-lg font-bold ${modalType === 'credit' ? 'text-success' : 'text-red-700'}`}>
                {modalType === 'credit' ? 'Add Cash In' : 'Add Cash Out'}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-white/50 rounded-full transition">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Amount (Rs) *</label>
                <input 
                  type="number"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-primary"
                  placeholder="0.00"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Reference (Optional)</label>
                <input 
                  type="text"
                  value={reference}
                  onChange={e => setReference(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-primary"
                  placeholder="e.g. Receipt #123"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Note (Optional)</label>
                <textarea 
                  value={note}
                  onChange={e => setNote(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-primary resize-none"
                  placeholder="Details..."
                  rows={3}
                />
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
              <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900">
                Cancel
              </button>
              <button 
                onClick={handleSave}
                disabled={saving}
                className={`px-6 py-2 text-white rounded-lg text-sm font-bold transition flex items-center gap-2 disabled:opacity-50 ${modalType === 'credit' ? 'bg-success hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}
              >
                {saving ? "Saving..." : modalType === 'credit' ? "Save Cash In" : "Save Cash Out"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
