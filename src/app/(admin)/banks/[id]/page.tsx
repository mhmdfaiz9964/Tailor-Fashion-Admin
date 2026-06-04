"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { BankAccount, Transaction } from "@/types";
import { listenTransactionsByBank } from "@/lib/services/ledgerService";
import { ArrowDownLeft, ArrowUpRight, ArrowLeft, Printer, Download } from "lucide-react";
import Link from "next/link";

export default function BankDetailPage() {
  const params = useParams();
  const bankId = params.id as string;
  
  const [bank, setBank] = useState<BankAccount | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!bankId) return;

    // Fetch Bank details initially
    const fetchBank = async () => {
      const docRef = doc(db, "banks", bankId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setBank(docSnap.data() as BankAccount);
      }
    };
    fetchBank();

    // Listen to real-time transactions
    const unsubscribe = listenTransactionsByBank(bankId, (txs) => {
      setTransactions(txs);
      
      // Update local bank balance dynamically just in case we missed a write,
      // though typically bank doc is updated via batch
      fetchBank(); 
      setLoading(false);
    });

    return () => unsubscribe();
  }, [bankId]);

  if (loading) {
    return <div className="p-12 flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>;
  }

  if (!bank) {
    return <div className="p-12 text-center font-medium text-slate-500">Bank account not found.</div>;
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/banks" className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 transition">
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </Link>
          <div>
            <h2 className="text-2xl font-bold text-slate-900">{bank.name}</h2>
            <div className="flex items-center text-sm text-slate-500 mt-1">
              <span>{bank.bankName}</span>
              <span className="mx-2">•</span>
              <span>A/C: {bank.accountNumber}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button className="bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-50 transition flex items-center shadow-sm">
            <Printer className="w-4 h-4 mr-2" />
            Print Ledger
          </button>
          <button className="bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-50 transition flex items-center shadow-sm">
            <Download className="w-4 h-4 mr-2" />
            PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-sm font-medium text-slate-500 mb-1">Opening Balance</p>
          <h3 className="text-2xl font-bold text-slate-900">Rs. {bank.openingBalance.toLocaleString()}</h3>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-sm font-medium text-slate-500 mb-1">Total Credit (In)</p>
          <h3 className="text-2xl font-bold text-green-600">Rs. {bank.totalCredit.toLocaleString()}</h3>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-sm font-medium text-slate-500 mb-1">Total Debit (Out)</p>
          <h3 className="text-2xl font-bold text-red-600">Rs. {bank.totalDebit.toLocaleString()}</h3>
        </div>
        <div className="bg-primary/10 p-5 rounded-xl border border-primary/20 shadow-sm">
          <p className="text-sm font-medium text-primary mb-1">Current Balance</p>
          <h3 className="text-2xl font-bold text-primary">Rs. {bank.currentBalance.toLocaleString()}</h3>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200">
          <h3 className="text-lg font-bold text-slate-900">Transaction Ledger</h3>
        </div>

        {transactions.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            No transactions found for this account.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-6 py-3 font-medium">Date</th>
                  <th className="px-6 py-3 font-medium">Description</th>
                  <th className="px-6 py-3 font-medium">Reference</th>
                  <th className="px-6 py-3 font-medium">Source</th>
                  <th className="px-6 py-3 font-medium text-right">Debit (-)</th>
                  <th className="px-6 py-3 font-medium text-right">Credit (+)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4">
                      {new Date(tx.date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        {tx.type === 'credit' ? (
                          <div className="w-6 h-6 rounded-full bg-green-100 text-green-600 flex items-center justify-center shrink-0">
                            <ArrowDownLeft className="w-3 h-3" />
                          </div>
                        ) : (
                          <div className="w-6 h-6 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                            <ArrowUpRight className="w-3 h-3" />
                          </div>
                        )}
                        <span className="font-medium text-slate-900">{tx.note || "Transaction"}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-500">{tx.reference || "-"}</td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 bg-slate-100 text-slate-600 text-xs rounded font-medium capitalize">
                        {tx.sourceType.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right font-medium text-red-600">
                      {tx.type === 'debit' ? `Rs. ${tx.amount.toLocaleString()}` : "-"}
                    </td>
                    <td className="px-6 py-4 text-right font-medium text-green-600">
                      {tx.type === 'credit' ? `Rs. ${tx.amount.toLocaleString()}` : "-"}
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
