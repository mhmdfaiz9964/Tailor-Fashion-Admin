"use client";

import { useState, useEffect } from "react";
import { Plus, Search, Receipt, ChevronRight } from "lucide-react";
import Link from "next/link";
import { Expense } from "@/types";
import { listenExpenses } from "@/lib/services/expenses";

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [expenseType, setExpenseType] = useState("all");
  const [paymentMethod, setPaymentMethod] = useState("all");
  const [category, setCategory] = useState("all");
  const [paidTo, setPaidTo] = useState("");
  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");

  useEffect(() => {
    const unsubscribe = listenExpenses((data) => {
      setExpenses(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const filteredExpenses = expenses.filter(e => {
    // Search
    if (searchQuery && !e.title.toLowerCase().includes(searchQuery.toLowerCase()) && !e.expenseNo.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    
    // Date Range
    if (startDate && new Date(e.expenseDate) < new Date(startDate)) return false;
    if (endDate && new Date(e.expenseDate) > new Date(endDate)) return false;
    
    // Dropdowns
    if (expenseType !== "all" && e.expenseType !== expenseType) return false;
    if (paymentMethod !== "all" && e.paymentMethod !== paymentMethod) return false;
    if (category !== "all" && e.categoryName !== category) return false;
    
    // Paid To
    if (paidTo && (!e.paidTo || !e.paidTo.toLowerCase().includes(paidTo.toLowerCase()))) return false;
    
    // Amount Range
    if (minAmount && e.amount < Number(minAmount)) return false;
    if (maxAmount && e.amount > Number(maxAmount)) return false;

    return true;
  });

  const categories = Array.from(new Set(expenses.map(e => e.categoryName)));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Expenses</h2>
          <div className="flex items-center text-sm text-slate-500 mt-1">
            <span>Home</span>
            <span className="mx-2">›</span>
            <span className="text-primary font-medium">Expenses</span>
          </div>
        </div>
        <Link 
          href="/expenses/create"
          className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[#003818] transition flex items-center shadow-sm w-fit"
        >
          <Plus className="w-4 h-4 mr-2" />
          Record Expense
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search title, number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-primary"
            />
          </div>
          <input type="date" value={startDate} onChange={e=>setStartDate(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-primary" />
          <input type="date" value={endDate} onChange={e=>setEndDate(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-primary" />
          <select value={expenseType} onChange={e=>setExpenseType(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-primary">
            <option value="all">All Types</option>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="once">Once</option>
            <option value="extra">Extra</option>
          </select>
          <select value={paymentMethod} onChange={e=>setPaymentMethod(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-primary">
            <option value="all">All Methods</option>
            <option value="cash">Cash</option>
            <option value="bank">Bank</option>
            <option value="cheque">Cheque</option>
          </select>
          <select value={category} onChange={e=>setCategory(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-primary">
            <option value="all">All Categories</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <input type="text" placeholder="Paid To..." value={paidTo} onChange={e=>setPaidTo(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-primary" />
          <div className="flex gap-2">
            <input type="number" placeholder="Min Rs." value={minAmount} onChange={e=>setMinAmount(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-primary" />
            <input type="number" placeholder="Max Rs." value={maxAmount} onChange={e=>setMaxAmount(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-primary" />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 flex justify-center items-center text-slate-500">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : filteredExpenses.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-4">
              <Receipt className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">No Expenses Found</h3>
            <p className="text-slate-500 mt-1">Adjust filters or record a new expense.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-6 py-3 font-medium">Expense Details</th>
                  <th className="px-6 py-3 font-medium">Type & Paid To</th>
                  <th className="px-6 py-3 font-medium">Date</th>
                  <th className="px-6 py-3 font-medium text-center">Payment</th>
                  <th className="px-6 py-3 font-medium text-right">Amount</th>
                  <th className="px-6 py-3 font-medium text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800">
                {filteredExpenses.map((expense) => (
                  <tr key={expense.id} className="hover:bg-slate-50 transition group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                          <Receipt className="w-5 h-5" />
                        </div>
                        <div>
                          <Link href={`/expenses/${expense.id}`} className="font-bold text-slate-900 hover:text-primary transition">
                            {expense.title}
                          </Link>
                          <p className="text-xs text-slate-500">{expense.expenseNo} &middot; {expense.categoryName}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-slate-900 capitalize">{expense.expenseType || 'Once'}</p>
                      <p className="text-xs text-slate-500">{expense.paidTo || 'N/A'}</p>
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {new Date(expense.expenseDate).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${
                        expense.paymentMethod === 'bank' ? 'bg-blue-100 text-blue-700' :
                        expense.paymentMethod === 'cheque' ? 'bg-purple-100 text-purple-700' :
                        'bg-green-100 text-green-700'
                      }`}>
                        {expense.paymentMethod}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className="font-bold text-slate-900 text-base">Rs. {expense.amount.toLocaleString()}</span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <Link href={`/expenses/${expense.id}`} className="p-1.5 text-slate-400 hover:text-primary transition rounded" title="View Details">
                          <ChevronRight className="w-4 h-4" />
                        </Link>
                      </div>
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
