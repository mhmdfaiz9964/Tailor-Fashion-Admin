"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Supplier, Purchase, Payment, Cheque, Transaction } from "@/types";
import { listenSupplierPurchases } from "@/lib/services/purchases";
import { listenSupplierPayments } from "@/lib/services/payments";
import { listenSupplierCheques } from "@/lib/services/cheques";
import { listenTransactionsBySupplier } from "@/lib/services/ledgerService";
import {  Mail, Phone, MapPin, Edit,   ArrowDownLeft, ArrowUpRight } from "lucide-react";
import Link from "next/link";

export default function SupplierDetailPage() {
  const params = useParams();
  const supplierId = params.id as string;
  
  const [supplier, setSupplier] = useState<Supplier | null>(null);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [cheques, setCheques] = useState<Cheque[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("purchases");

  useEffect(() => {
    if (!supplierId) return;

    const fetchSupplier = async () => {
      const docRef = doc(db, "suppliers", supplierId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setSupplier(docSnap.data() as Supplier);
      }
    };
    fetchSupplier();

    const unsubPurchases = listenSupplierPurchases(supplierId, setPurchases);
    const unsubPayments = listenSupplierPayments(supplierId, setPayments);
    const unsubCheques = listenSupplierCheques(supplierId, setCheques);
    const unsubTransactions = listenTransactionsBySupplier(supplierId, setTransactions);

    setTimeout(() => setLoading(false), 500);

    return () => {
      unsubPurchases();
      unsubPayments();
      unsubCheques();
      unsubTransactions();
    };
  }, [supplierId]);

  if (loading) {
    return <div className="p-12 flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>;
  }

  if (!supplier) {
    return <div className="p-12 text-center font-medium text-slate-500">Supplier not found.</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex-1">
          <div className="flex items-start justify-between">
            <div className="flex gap-4">
              <div className="w-16 h-16 rounded-full bg-slate-200 text-slate-700 font-bold text-2xl flex items-center justify-center shadow-sm">
                {(supplier.companyName || supplier.name || "?").charAt(0)}
              </div>
              <div>
                <h2 className="text-2xl font-bold text-slate-900">{supplier.companyName || supplier.name}</h2>
                <p className="text-slate-500 font-medium mb-3">{supplier.name || "Vendor"}</p>
                <div className="flex flex-col gap-2 text-sm text-slate-600">
                  <div className="flex items-center gap-2"><Phone className="w-4 h-4 text-slate-400" /> {supplier.phone}</div>
                  {supplier.email && <div className="flex items-center gap-2"><Mail className="w-4 h-4 text-slate-400" /> {supplier.email}</div>}
                  {supplier.address && <div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-slate-400" /> {supplier.address}</div>}
                </div>
              </div>
            </div>
            <Link href={`/suppliers/${supplier.id}/edit`} className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600 transition">
              <Edit className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm md:w-80 flex flex-col justify-center">
          <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4">Payable Summary</p>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-slate-600">Total Purchased</span>
              <span className="font-medium text-slate-900">Rs. {(supplier.totalBilled || 0).toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-600">Total Paid</span>
              <span className="font-medium text-danger">Rs. {(supplier.totalPaid || 0).toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center pt-3 border-t border-slate-100">
              <span className="text-slate-900 font-bold">Pending Payable</span>
              <span className={`font-bold text-lg ${supplier.pendingBalance > 0 ? 'text-danger' : 'text-slate-900'}`}>
                Rs. {(supplier.pendingBalance || 0).toLocaleString()}
              </span>
            </div>
            {supplier.pendingBalance > 0 && (
              <div className="pt-2">
                <Link href={`/payments/create?supplierId=${supplier.id}`} className="block w-full text-center bg-primary text-white py-2 rounded-lg text-sm font-bold hover:bg-[#003818] transition">
                  Record Payment
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="flex border-b border-slate-200 overflow-x-auto hide-scrollbar">
          <button 
            onClick={() => setActiveTab("purchases")}
            className={`px-6 py-4 text-sm font-bold whitespace-nowrap border-b-2 transition-colors ${activeTab === 'purchases' ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}
          >
            Purchases ({purchases.length})
          </button>
          <button 
            onClick={() => setActiveTab("payments")}
            className={`px-6 py-4 text-sm font-bold whitespace-nowrap border-b-2 transition-colors ${activeTab === 'payments' ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}
          >
            Payments Sent ({payments.length})
          </button>
          <button 
            onClick={() => setActiveTab("cheques")}
            className={`px-6 py-4 text-sm font-bold whitespace-nowrap border-b-2 transition-colors ${activeTab === 'cheques' ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}
          >
            Cheques ({cheques.length})
          </button>
          <button 
            onClick={() => setActiveTab("transactions")}
            className={`px-6 py-4 text-sm font-bold whitespace-nowrap border-b-2 transition-colors ${activeTab === 'transactions' ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}
          >
            Transactions ({transactions.length})
          </button>
        </div>

        <div className="p-0">
          {activeTab === "purchases" && (
            purchases.length === 0 ? (
              <div className="p-12 text-center text-slate-500">No purchases found from this supplier.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="px-6 py-3 font-medium">Purchase No (Bill)</th>
                      <th className="px-6 py-3 font-medium">Date</th>
                      <th className="px-6 py-3 font-medium text-right">Amount</th>
                      <th className="px-6 py-3 font-medium text-right">Due</th>
                      <th className="px-6 py-3 font-medium text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-800">
                    {purchases.map((pur) => (
                      <tr key={pur.id} className="hover:bg-slate-50 transition">
                        <td className="px-6 py-4 font-medium text-slate-900">
                          <Link href={`/purchases/${pur.id}`} className="hover:text-primary hover:underline">{pur.purchaseNo}</Link>
                        </td>
                        <td className="px-6 py-4 text-slate-600">{new Date(pur.purchaseDate).toLocaleDateString()}</td>
                        <td className="px-6 py-4 text-right font-medium">Rs. {pur.grandTotal.toLocaleString()}</td>
                        <td className="px-6 py-4 text-right font-medium text-danger">Rs. {pur.dueAmount.toLocaleString()}</td>
                        <td className="px-6 py-4 text-center">
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            pur.status === 'Paid' ? 'bg-green-100 text-green-700' :
                            pur.status === 'Pending' ? 'bg-orange-100 text-orange-700' :
                            'bg-blue-100 text-blue-700'
                          }`}>
                            {pur.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {activeTab === "payments" && (
            payments.length === 0 ? (
              <div className="p-12 text-center text-slate-500">No payments sent to this supplier yet.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="px-6 py-3 font-medium">Date</th>
                      <th className="px-6 py-3 font-medium">Method</th>
                      <th className="px-6 py-3 font-medium">Reference</th>
                      <th className="px-6 py-3 font-medium text-right">Amount Paid</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-800">
                    {payments.map((pay) => (
                      <tr key={pay.id} className="hover:bg-slate-50 transition">
                        <td className="px-6 py-4 text-slate-600">{new Date(pay.paymentDate).toLocaleDateString()}</td>
                        <td className="px-6 py-4 capitalize font-medium text-slate-900">{pay.paymentMethod}</td>
                        <td className="px-6 py-4 text-slate-500">{pay.reference || "-"}</td>
                        <td className="px-6 py-4 text-right font-bold text-danger">Rs. {pay.amount.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {activeTab === "cheques" && (
            cheques.length === 0 ? (
              <div className="p-12 text-center text-slate-500">No cheques issued to this supplier.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="px-6 py-3 font-medium">Issue Date</th>
                      <th className="px-6 py-3 font-medium">Cheque No</th>
                      <th className="px-6 py-3 font-medium">Bank</th>
                      <th className="px-6 py-3 font-medium text-right">Amount</th>
                      <th className="px-6 py-3 font-medium text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-800">
                    {cheques.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50 transition">
                        <td className="px-6 py-4 text-slate-600">{new Date(c.issueDate).toLocaleDateString()}</td>
                        <td className="px-6 py-4 font-bold text-slate-900">{c.chequeNo}</td>
                        <td className="px-6 py-4 text-slate-600">{c.bankName}</td>
                        <td className="px-6 py-4 text-right font-medium text-danger">Rs. {c.amount.toLocaleString()}</td>
                        <td className="px-6 py-4 text-center">
                          <span className={`px-2 py-1 rounded text-xs font-medium ${c.status === 'cleared' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                            {c.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {activeTab === "transactions" && (
            transactions.length === 0 ? (
              <div className="p-12 text-center text-slate-500">No ledger transactions found.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="px-6 py-3 font-medium">Date</th>
                      <th className="px-6 py-3 font-medium">Description</th>
                      <th className="px-6 py-3 font-medium">Source</th>
                      <th className="px-6 py-3 font-medium text-right">Debit (-)</th>
                      <th className="px-6 py-3 font-medium text-right">Credit (+)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-800">
                    {transactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-slate-50 transition">
                        <td className="px-6 py-4 text-slate-600">{new Date(tx.date).toLocaleDateString()}</td>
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
            )
          )}
        </div>
      </div>
    </div>
  );
}
