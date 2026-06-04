"use client";

import { useState, useEffect } from "react";
import { Plus, Search, Building2, ChevronRight } from "lucide-react";
import Link from "next/link";
import { BankAccount } from "@/types";
import { listenBanks } from "@/lib/services/banks";

export default function BanksPage() {
  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const unsubscribe = listenBanks((data) => {
      setBanks(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const filteredBanks = banks.filter(b => 
    b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.accountCode.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Bank Accounts</h2>
          <div className="flex items-center text-sm text-slate-500 mt-1">
            <span>Home</span>
            <span className="mx-2">›</span>
            <span className="text-primary font-medium">Banks</span>
          </div>
        </div>
        <Link 
          href="/banks/create"
          className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[#003818] transition flex items-center shadow-sm w-fit"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Bank
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name or code..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-8 flex justify-center items-center text-slate-500">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : filteredBanks.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-4">
              <Building2 className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">No Banks Found</h3>
            <p className="text-slate-500 mt-1">Get started by creating a new bank account.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-6 py-3 font-medium">Account Details</th>
                  <th className="px-6 py-3 font-medium text-right">Opening Bal</th>
                  <th className="px-6 py-3 font-medium text-right">Total In</th>
                  <th className="px-6 py-3 font-medium text-right">Total Out</th>
                  <th className="px-6 py-3 font-medium text-right">Current Balance</th>
                  <th className="px-6 py-3 font-medium text-center">Status</th>
                  <th className="px-6 py-3 font-medium text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800">
                {filteredBanks.map((bank) => (
                  <tr key={bank.id} className="hover:bg-slate-50 transition group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                          <Building2 className="w-5 h-5" />
                        </div>
                        <div>
                          <Link href={`/banks/${bank.id}`} className="font-bold text-slate-900 hover:text-primary transition">
                            {bank.name}
                          </Link>
                          <p className="text-xs text-slate-500">{bank.accountCode} • {bank.bankName}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right text-slate-500">
                      Rs. {bank.openingBalance.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right text-green-600 font-medium">
                      Rs. {bank.totalCredit.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right text-red-600 font-medium">
                      Rs. {bank.totalDebit.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className="font-bold text-slate-900 text-base">Rs. {bank.currentBalance.toLocaleString()}</span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${bank.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-700'}`}>
                        {bank.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <Link href={`/banks/${bank.id}`} className="p-1.5 text-slate-400 hover:text-primary transition rounded" title="View Ledger">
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
