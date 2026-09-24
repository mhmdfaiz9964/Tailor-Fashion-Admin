"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { createBank } from "@/lib/services/banks";

export default function CreateBankPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    bankName: "",
    accountCode: "",
    accountNumber: "",
    ifscCode: "",
    openingBalance: 0,
    status: "active" as "active" | "inactive"
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await createBank({
        ...formData,
        openingBalance: Number(formData.openingBalance) || 0,
        currentBalance: Number(formData.openingBalance) || 0,
        totalCredit: 0,
        totalDebit: 0,
      });
      // In a real app we'd use a toast here
      alert("Bank account created successfully!");
      router.push("/banks");
    } catch (error) {
      console.error(error);
      alert("Failed to create bank account.");
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/banks" className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 transition">
          <ArrowLeft className="w-5 h-5 text-slate-600" />
        </Link>
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Add Bank Account</h2>
          <p className="text-sm text-slate-500">Create a new bank ledger</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 space-y-6">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Account Display Name *</label>
              <input 
                type="text" 
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                placeholder="e.g. HDFC Current"
                value={formData.name}
                onChange={e => setFormData({...formData, name: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Account Code *</label>
              <input 
                type="text" 
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                placeholder="e.g. HDFC-001"
                value={formData.accountCode}
                onChange={e => setFormData({...formData, accountCode: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Bank Name</label>
              <input 
                type="text" 
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                placeholder="e.g. HDFC Bank Ltd."
                value={formData.bankName}
                onChange={e => setFormData({...formData, bankName: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Account Number</label>
              <input 
                type="text" 
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                placeholder="Account number"
                value={formData.accountNumber}
                onChange={e => setFormData({...formData, accountNumber: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">IFSC / Routing Code</label>
              <input 
                type="text" 
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                placeholder="IFSC code"
                value={formData.ifscCode}
                onChange={e => setFormData({...formData, ifscCode: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Opening Balance (Rs.) *</label>
              <input 
                type="number" 
                required
                min="0"
                step="0.01"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                placeholder="0.00"
                value={formData.openingBalance || ''}
                onChange={e => setFormData({...formData, openingBalance: Number(e.target.value)})}
              />
              <p className="text-xs text-slate-500 mt-1">This will create a credit transaction in the ledger.</p>
            </div>
          </div>

        </div>
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button 
            type="submit" 
            disabled={loading}
            className="bg-primary text-white px-6 py-2 rounded-lg font-medium hover:bg-[#003818] transition flex items-center shadow-sm disabled:opacity-50"
          >
            {loading ? (
              <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></span>
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            Save Bank Account
          </button>
        </div>
      </form>
    </div>
  );
}
