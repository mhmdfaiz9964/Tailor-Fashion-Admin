"use client";

import { useState, useEffect } from "react";
import { Plus, Search, Filter, IndianRupee } from "lucide-react";
import Link from "next/link";
import { Payment } from "@/types";
import { listenPayments } from "@/lib/services/payments";

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const unsubscribe = listenPayments((data) => {
      setPayments(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const filteredPayments = payments.filter(p => 
    p.partyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.reference?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Payments</h2>
          <div className="flex items-center text-sm text-slate-500 mt-1">
            <span>Home</span>
            <span className="mx-2">›</span>
            <span className="text-primary font-medium">Payments</span>
          </div>
        </div>
        <Link href="/payments/create" className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[#003818] transition flex items-center shadow-sm w-fit">
          <Plus className="w-4 h-4 mr-2" />
          Record Payment
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by party or reference..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
            />
          </div>
          <button className="p-2 border border-slate-300 rounded-lg hover:bg-slate-50 text-slate-600 transition flex items-center justify-center">
            <Filter className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="p-8 flex justify-center items-center text-slate-500">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-4">
              <IndianRupee className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">No Payments Recorded</h3>
            <p className="text-slate-500 mt-1">Record a payment received or sent.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-6 py-3 font-medium">Date</th>
                  <th className="px-6 py-3 font-medium">Party Name</th>
                  <th className="px-6 py-3 font-medium">Type</th>
                  <th className="px-6 py-3 font-medium">Method</th>
                  <th className="px-6 py-3 font-medium">Reference</th>
                  <th className="px-6 py-3 font-medium text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800">
                {filteredPayments.map((pay) => (
                  <tr key={pay.id} className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4 text-slate-600">{new Date(pay.paymentDate).toLocaleDateString()}</td>
                    <td className="px-6 py-4 font-bold text-slate-900">
                      {pay.partyType === 'customer' ? (
                        <Link href={`/customers/${pay.partyId}`} className="hover:text-primary transition">{pay.partyName}</Link>
                      ) : (
                        <span className="text-slate-900">{pay.partyName}</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${
                        pay.partyType === 'customer' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
                      }`}>
                        {pay.partyType === 'customer' ? 'Received' : 'Sent'}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-medium capitalize text-slate-700">{pay.paymentMethod}</td>
                    <td className="px-6 py-4 text-slate-500">{pay.reference || "-"}</td>
                    <td className={`px-6 py-4 text-right font-bold ${pay.partyType === 'customer' ? 'text-success' : 'text-danger'}`}>
                      {pay.partyType === 'customer' ? '+' : '-'} Rs. {pay.amount.toLocaleString()}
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
