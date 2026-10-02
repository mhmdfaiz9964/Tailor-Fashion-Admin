"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Save, ArrowLeft,  Paperclip } from "lucide-react";
import Link from "next/link";
import { createExpense } from "@/lib/services/expenses";
import { listenBanks } from "@/lib/services/banks";
import { BankAccount, PaymentMethod } from "@/types";
import { sriLankanBanks } from "@/data/sriLankanBanks";

export default function CreateExpensePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [banks, setBanks] = useState<BankAccount[]>([]);
  
  const [formData, setFormData] = useState({
    expenseNo: `EXP-${Date.now().toString().slice(-6)}`,
    title: "",
    categoryId: "generic",
    categoryName: "General Expense",
    amount: 0,
    expenseType: "daily" as "daily" | "weekly" | "monthly" | "once" | "extra",
    paidTo: "",
    paymentMethod: "cash" as PaymentMethod,
    bankId: "",
    chequeNumber: "",
    chequeBankName: "",
    expenseDate: new Date().toISOString().split('T')[0],
    note: ""
  });

  useEffect(() => {
    const unsubscribe = listenBanks((data) => setBanks(data.filter(b => b.status === 'active')));
    return () => unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.paymentMethod === 'bank' && !formData.bankId) {
      alert("Please select a bank account.");
      return;
    }
    if (formData.paymentMethod === 'cheque' && (!formData.chequeNumber || !formData.chequeBankName)) {
      alert("Please enter cheque number and select a bank.");
      return;
    }
    
    setLoading(true);
    try {
      // Attachment upload would happen here with Firebase Storage
      // let attachmentUrl = "";
      // if (file) attachmentUrl = await uploadToStorage(file);

      await createExpense({
        ...formData,
        expenseDate: new Date(formData.expenseDate).toISOString()
      });
      
      alert("Expense created successfully!");
      router.push("/expenses");
    } catch (error) {
      console.error(error);
      alert("Failed to create expense.");
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div className="flex items-center gap-4">
        <Link href="/expenses" className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 transition">
          <ArrowLeft className="w-5 h-5 text-slate-600" />
        </Link>
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Record Expense</h2>
          <p className="text-sm text-slate-500">Add a new company expense</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Expense No *</label>
              <input 
                type="text" 
                required
                readOnly
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-50 text-slate-500 outline-none"
                value={formData.expenseNo}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Date *</label>
              <input 
                type="date" 
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                value={formData.expenseDate}
                onChange={e => setFormData({...formData, expenseDate: e.target.value})}
              />
            </div>
            
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Title / Description *</label>
              <input 
                type="text" 
                required
                placeholder="What was this expense for?"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                value={formData.title}
                onChange={e => setFormData({...formData, title: e.target.value})}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Expense Type *</label>
              <select 
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none bg-white"
                value={formData.expenseType}
                onChange={e => setFormData({...formData, expenseType: e.target.value as "daily" | "weekly" | "monthly" | "once" | "extra"})}
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="once">Once</option>
                <option value="extra">Extra</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Paid To (Optional)</label>
              <input 
                type="text" 
                placeholder="e.g. John Doe, Office Depot"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                value={formData.paidTo}
                onChange={e => setFormData({...formData, paidTo: e.target.value})}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Category *</label>
              <select 
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none bg-white"
                value={formData.categoryName}
                onChange={e => setFormData({...formData, categoryName: e.target.value, categoryId: e.target.value.toLowerCase().replace(" ", "-")})}
              >
                <option value="General Expense">General Expense</option>
                <option value="Office Supplies">Office Supplies</option>
                <option value="Rent">Rent</option>
                <option value="Electricity">Electricity</option>
                <option value="Salaries">Salaries</option>
                <option value="Maintenance">Maintenance</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Amount (Rs.) *</label>
              <input 
                type="number" 
                required
                min="1"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none font-bold text-lg"
                placeholder="0.00"
                value={formData.amount || ''}
                onChange={e => setFormData({...formData, amount: Number(e.target.value)})}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Payment Method *</label>
              <select 
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none bg-white"
                value={formData.paymentMethod}
                onChange={e => setFormData({...formData, paymentMethod: e.target.value as PaymentMethod})}
              >
                <option value="cash">Cash</option>
                <option value="bank">Bank Transfer</option>
                <option value="cheque">Cheque</option>
              </select>
            </div>

            {formData.paymentMethod === 'bank' && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Select Bank Account *</label>
                <select 
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none bg-white"
                  value={formData.bankId}
                  onChange={e => setFormData({...formData, bankId: e.target.value})}
                >
                  <option value="">-- Choose Bank --</option>
                  {banks.map(bank => (
                    <option key={bank.id} value={bank.id}>{bank.name} (Bal: Rs.{bank.currentBalance.toLocaleString()})</option>
                  ))}
                </select>
              </div>
            )}

            {formData.paymentMethod === 'cheque' && (
              <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6 p-4 bg-slate-50 border border-slate-200 rounded-lg mt-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Cheque Number *</label>
                  <input 
                    type="text" 
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    placeholder="Enter cheque number"
                    value={formData.chequeNumber}
                    onChange={e => setFormData({...formData, chequeNumber: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Drawn on Bank *</label>
                  <select 
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none bg-white"
                    value={formData.chequeBankName}
                    onChange={e => setFormData({...formData, chequeBankName: e.target.value})}
                  >
                    <option value="">-- Select Bank --</option>
                    {sriLankanBanks.map(bank => (
                      <option key={bank} value={bank}>{bank}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div className="md:col-span-2 pt-4 border-t border-slate-100">
              <label className="block text-sm font-medium text-slate-700 mb-2">Attachment (Bill / Receipt)</label>
              <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center hover:bg-slate-50 transition cursor-pointer">
                <Paperclip className="w-8 h-8 text-slate-400 mx-auto mb-3" />
                <p className="text-sm font-medium text-slate-700">Click to upload or drag and drop</p>
                <p className="text-xs text-slate-500 mt-1">SVG, PNG, JPG or PDF (max. 5MB)</p>
                <input type="file" className="hidden" accept="image/*,.pdf" onChange={() => alert("initialized")} />
              </div>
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
            Save Expense
          </button>
        </div>
      </form>
    </div>
  );
}
