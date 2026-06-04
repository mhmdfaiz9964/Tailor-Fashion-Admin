"use client";

import { useEffect, useState } from "react";
import { Cheque, BankAccount } from "@/types";
import { listenCheques, updateChequeStatus } from "@/lib/services/cheques";
import { listenBanks } from "@/lib/services/banks";
import { Search, CheckCircle,  AlertCircle,  ArrowDownLeft, ArrowUpRight } from "lucide-react";

export default function ChequesPage() {
  const [cheques, setCheques] = useState<Cheque[]>([]);
  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "received" | "issued">("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Modal State for Clearing
  const [clearModal, setClearModal] = useState<Cheque | null>(null);
  const [selectedBankId, setSelectedBankId] = useState("");
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    const unsubC = listenCheques((data) => {
      setCheques(data);
      setLoading(false);
    });
    const unsubB = listenBanks(setBanks);

    return () => { unsubC(); unsubB(); };
  }, []);

  const handleClearCheque = async () => {
    if (!clearModal) return;
    if (!selectedBankId && !clearModal.depositedBankId) {
      return alert("Please select a bank where the cheque was cleared.");
    }
    setClearing(true);
    try {
      await updateChequeStatus(clearModal.id!, "cleared", selectedBankId || clearModal.depositedBankId);
      setClearModal(null);
    } catch (e: any /* eslint-disable-line @typescript-eslint/no-explicit-any */) {
      alert(e.message || "Failed to clear cheque");
    }
    setClearing(false);
  };

  const filtered = cheques.filter(c => {
    if (typeFilter !== "all" && c.type !== typeFilter) return false;
    if (statusFilter !== "all" && c.status !== statusFilter) return false;
    
    if (search) {
      const q = search.toLowerCase();
      return c.chequeNo.toLowerCase().includes(q) || 
             c.partyName.toLowerCase().includes(q) || 
             c.bankName.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Cheque Management</h1>
          <p className="text-sm text-slate-500 font-medium mt-1">Track and clear all inbound and outbound cheques.</p>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 items-center">
        <div className="flex-1 relative w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search by Cheque No, Name, or Bank..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-primary"
          />
        </div>
        <select 
          value={typeFilter} 
          onChange={(e) => setTypeFilter(e.target.value as any /* eslint-disable-line @typescript-eslint/no-explicit-any */)}
          className="px-4 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-primary"
        >
          <option value="all">All Types (In/Out)</option>
          <option value="received">Received (Inbound)</option>
          <option value="issued">Issued (Outbound)</option>
        </select>
        <select 
          value={statusFilter} 
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-primary"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="deposited">Deposited</option>
          <option value="cleared">Cleared</option>
          <option value="bounced">Bounced</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500">Loading cheques...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-slate-500">No cheques found matching filters.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-6 py-3 font-medium">Type</th>
                  <th className="px-6 py-3 font-medium">Cheque No & Bank</th>
                  <th className="px-6 py-3 font-medium">Party Name</th>
                  <th className="px-6 py-3 font-medium">Dates</th>
                  <th className="px-6 py-3 font-medium text-right">Amount</th>
                  <th className="px-6 py-3 font-medium text-center">Status</th>
                  <th className="px-6 py-3 font-medium text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800">
                {filtered.map(c => (
                  <tr key={c.id} className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4">
                      {c.type === 'received' ? (
                        <span className="flex items-center gap-1 text-success font-bold text-xs bg-success/10 px-2 py-1 rounded w-max">
                          <ArrowDownLeft className="w-3 h-3" /> INBOUND
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-danger font-bold text-xs bg-danger/10 px-2 py-1 rounded w-max">
                          <ArrowUpRight className="w-3 h-3" /> OUTBOUND
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-bold text-slate-900">{c.chequeNo}</p>
                      <p className="text-xs text-slate-500">{c.bankName}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-bold text-slate-900">{c.partyName}</p>
                      <p className="text-xs text-slate-400 uppercase">{c.partyType}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm">Issue: {new Date(c.issueDate).toLocaleDateString()}</p>
                      <p className="text-xs text-slate-500">Deposit: {new Date(c.depositDate).toLocaleDateString()}</p>
                    </td>
                    <td className="px-6 py-4 text-right font-bold text-primary">
                      Rs. {c.amount.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                        c.status === 'cleared' ? 'bg-success/20 text-success' :
                        c.status === 'bounced' ? 'bg-danger/20 text-danger' :
                        'bg-orange-100 text-orange-700'
                      }`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      {c.status !== 'cleared' && c.status !== 'bounced' && (
                        <button 
                          onClick={() => setClearModal(c)}
                          className="px-3 py-1.5 bg-primary/10 text-primary hover:bg-primary hover:text-white rounded text-xs font-bold transition flex items-center gap-1 mx-auto"
                        >
                          <CheckCircle className="w-3 h-3" /> Process
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {clearModal && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-[100] p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100">
              <h3 className="text-xl font-bold text-slate-900">Process Cheque</h3>
              <p className="text-sm text-slate-500 mt-1">Cheque No: <span className="font-bold text-slate-900">{clearModal.chequeNo}</span></p>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex justify-between items-center">
                <span className="text-sm font-bold text-slate-600">Amount</span>
                <span className="text-xl font-black text-primary">Rs. {clearModal.amount.toLocaleString()}</span>
              </div>

              {!clearModal.depositedBankId && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">Select Bank for Clearing *</label>
                  <select 
                    value={selectedBankId}
                    onChange={e => setSelectedBankId(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-primary"
                  >
                    <option value="">-- Choose Target Bank --</option>
                    {banks.filter(b => b.status === "active").map(b => (
                      <option key={b.id} value={b.id}>{b.name} - {b.accountNumber}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="p-3 bg-blue-50 border border-blue-100 rounded-lg flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <p className="text-xs text-blue-800">
                  Marking this cheque as cleared will instantly update the selected bank\bank's balanceapos;s balance and generate a transaction ledger entry. This action cannot be easily undone.
                </p>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
              <button type="button" onClick={() => setClearModal(null)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900">Cancel</button>
              <button 
                type="button" 
                onClick={handleClearCheque}
                disabled={clearing}
                className="px-6 py-2 bg-success text-white rounded-lg text-sm font-bold hover:bg-green-700 transition disabled:opacity-50"
              >
                {clearing ? "Processing..." : "Confirm Cleared"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
