"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Expense, BankAccount } from "@/types";
import { ArrowLeft, Printer, Download, Receipt, Building2, Calendar, FileText } from "lucide-react";
import Link from "next/link";

export default function ExpenseDetailPage() {
  const params = useParams();
  const expenseId = params.id as string;
  
  const [expense, setExpense] = useState<Expense | null>(null);
  const [bank, setBank] = useState<BankAccount | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!expenseId) return;

    const fetchExpense = async () => {
      try {
        const docRef = doc(db, "expenses", expenseId);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          const expData = docSnap.data() as Expense;
          setExpense(expData);
          
          if (expData.bankId) {
            const bankSnap = await getDoc(doc(db, "banks", expData.bankId));
            if (bankSnap.exists()) {
              setBank(bankSnap.data() as BankAccount);
            }
          }
        }
      } catch (err) {
        console.error("Failed to fetch expense", err);
      } finally {
        setLoading(false);
      }
    };
    fetchExpense();
  }, [expenseId]);

  if (loading) {
    return <div className="p-12 flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>;
  }

  if (!expense) {
    return <div className="p-12 text-center font-medium text-slate-500">Expense record not found.</div>;
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/expenses" className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 transition">
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </Link>
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Expense Details</h2>
            <p className="text-sm text-slate-500">#{expense.expenseNo}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button className="bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-50 transition flex items-center shadow-sm">
            <Printer className="w-4 h-4 mr-2" />
            Print
          </button>
          <button className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[#003818] transition flex items-center shadow-sm">
            <Download className="w-4 h-4 mr-2" />
            PDF Voucher
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Main Info */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-start justify-between mb-6 pb-6 border-b border-slate-100">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-orange-50 text-orange-600 flex items-center justify-center">
                  <Receipt className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-900">{expense.title}</h3>
                  <p className="text-slate-500 font-medium">{expense.categoryName}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-slate-500 mb-1">Total Amount</p>
                <h2 className="text-3xl font-bold text-slate-900">Rs. {expense.amount.toLocaleString()}</h2>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-y-6">
              <div>
                <p className="text-sm text-slate-500 mb-1 flex items-center gap-1"><Calendar className="w-4 h-4" /> Date</p>
                <p className="font-medium text-slate-900">{new Date(expense.expenseDate).toLocaleDateString()}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500 mb-1 flex items-center gap-1"><FileText className="w-4 h-4" /> Reference Note</p>
                <p className="font-medium text-slate-900">{expense.note || "No additional notes"}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900 mb-4">Attachments</h3>
            {expense.attachmentUrl ? (
              <div className="border border-slate-200 rounded-lg p-4 flex items-center justify-between hover:bg-slate-50 transition cursor-pointer">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-slate-100 rounded flex items-center justify-center">
                    <FileText className="w-5 h-5 text-slate-500" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-700 text-sm">Receipt_Document</p>
                    <p className="text-xs text-slate-500">Uploaded with expense</p>
                  </div>
                </div>
                <button className="text-primary text-sm font-medium">Download</button>
              </div>
            ) : (
              <div className="text-center p-8 border-2 border-dashed border-slate-200 rounded-lg">
                <p className="text-slate-500 text-sm">No attachments provided.</p>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar Info */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900 mb-4">Payment Info</h3>
            
            <div className="space-y-4">
              <div>
                <p className="text-xs text-slate-500 uppercase tracking-wider font-bold mb-1">Method</p>
                <span className="inline-block px-3 py-1 bg-slate-100 text-slate-800 rounded font-medium capitalize">
                  {expense.paymentMethod}
                </span>
              </div>

              {expense.paymentMethod === 'cheque' && (
                <div>
                  <p className="text-xs text-slate-500 uppercase tracking-wider font-bold mb-1">Cheque Number</p>
                  <p className="font-medium text-slate-900">{expense.chequeNumber}</p>
                </div>
              )}

              {expense.paymentMethod === 'bank' && bank && (
                <div className="p-3 bg-blue-50 border border-blue-100 rounded-lg">
                  <p className="text-xs text-blue-500 uppercase tracking-wider font-bold mb-2">Debited From</p>
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-blue-600" />
                    <Link href={`/banks/${bank.id}`} className="font-bold text-blue-700 hover:underline">
                      {bank.name}
                    </Link>
                  </div>
                  {expense.transactionId && (
                    <div className="mt-3 pt-3 border-t border-blue-200/50">
                      <p className="text-xs text-slate-500">Ledger TX ID</p>
                      <p className="text-xs font-mono text-slate-600 mt-0.5 truncate">{expense.transactionId}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
