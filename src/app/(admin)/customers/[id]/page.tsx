"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Customer, Invoice, Payment, Cheque, Return, Transaction, BankAccount } from "@/types";
import { listenCustomerInvoices } from "@/lib/services/invoices";
import { listenCustomerPayments } from "@/lib/services/payments";
import { listenCustomerCheques } from "@/lib/services/cheques";
import { listenCustomerReturns } from "@/lib/services/returns";
import { listenTransactionsByCustomer } from "@/lib/services/ledgerService";
import { listenBanks } from "@/lib/services/banks";
import {  Mail, Phone, MapPin, Edit,    ArrowDownLeft, ArrowUpRight, DollarSign } from "lucide-react";
import Link from "next/link";
import AddPaymentModal from "@/components/invoices/AddPaymentModal";

export default function CustomerDetailPage() {
  const params = useParams();
  const customerId = params.id as string;
  
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [cheques, setCheques] = useState<Cheque[]>([]);
  const [returns, setReturns] = useState<Return[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [banks, setBanks] = useState<BankAccount[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("invoices");
  
  // Add Payment Modal State
  const [paymentModalInvoice, setPaymentModalInvoice] = useState<Invoice | null>(null);

  useEffect(() => {
    if (!customerId) return;

    const fetchCustomer = async () => {
      const docRef = doc(db, "customers", customerId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setCustomer(docSnap.data() as Customer);
      }
    };
    fetchCustomer();

    const unsubInvoices = listenCustomerInvoices(customerId, setInvoices);
    const unsubPayments = listenCustomerPayments(customerId, setPayments);
    const unsubCheques = listenCustomerCheques(customerId, setCheques);
    const unsubReturns = listenCustomerReturns(customerId, setReturns);
    const unsubTransactions = listenTransactionsByCustomer(customerId, setTransactions);
    const unsubBanks = listenBanks(setBanks);

    setTimeout(() => setLoading(false), 500);

    return () => {
      unsubInvoices();
      unsubPayments();
      unsubCheques();
      unsubReturns();
      unsubTransactions();
      unsubBanks();
    };
  }, [customerId]);

  if (loading) {
    return <div className="p-12 flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>;
  }

  if (!customer) {
    return <div className="p-12 text-center font-medium text-slate-500">Customer not found.</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header Info */}
      <div className="flex flex-col md:flex-row gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex-1">
          <div className="flex items-start justify-between">
            <div className="flex gap-4">
              <div className="w-16 h-16 rounded-full bg-primary text-white font-bold text-2xl flex items-center justify-center shadow-sm">
                {customer.name.charAt(0)}
              </div>
              <div>
                <h2 className="text-2xl font-bold text-slate-900">{customer.name}</h2>
                <p className="text-slate-500 font-medium mb-3">{customer.companyName || "Individual Account"}</p>
                <div className="flex flex-col gap-2 text-sm text-slate-600">
                  <div className="flex items-center gap-2"><Phone className="w-4 h-4 text-slate-400" /> {customer.phone}</div>
                  {customer.email && <div className="flex items-center gap-2"><Mail className="w-4 h-4 text-slate-400" /> {customer.email}</div>}
                  {customer.address && <div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-slate-400" /> {customer.address}</div>}
                </div>
              </div>
            </div>
            <Link href={`/customers/${customer.id}/edit`} className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600 transition">
              <Edit className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm md:w-80 flex flex-col justify-center">
          <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4">Financial Summary</p>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-slate-600">Total Billed</span>
              <span className="font-medium text-slate-900">Rs. {(customer.totalOwed || 0).toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-600">Total Paid</span>
              <span className="font-medium text-success">Rs. {(customer.totalPaid || 0).toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center pt-3 border-t border-slate-100">
              <span className="text-slate-900 font-bold">Pending Due</span>
              <span className={`font-bold text-lg ${customer.pendingBalance > 0 ? 'text-danger' : 'text-slate-900'}`}>
                Rs. {(customer.pendingBalance || 0).toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="flex border-b border-slate-200 overflow-x-auto hide-scrollbar">
          <button 
            onClick={() => setActiveTab("invoices")}
            className={`px-6 py-4 text-sm font-bold whitespace-nowrap border-b-2 transition-colors ${activeTab === 'invoices' ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}
          >
            Invoices ({invoices.length})
          </button>
          <button 
            onClick={() => setActiveTab("payments")}
            className={`px-6 py-4 text-sm font-bold whitespace-nowrap border-b-2 transition-colors ${activeTab === 'payments' ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}
          >
            Payments ({payments.length})
          </button>
          <button 
            onClick={() => setActiveTab("cheques")}
            className={`px-6 py-4 text-sm font-bold whitespace-nowrap border-b-2 transition-colors ${activeTab === 'cheques' ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}
          >
            Cheques ({cheques.length})
          </button>
          <button 
            onClick={() => setActiveTab("returns")}
            className={`px-6 py-4 text-sm font-bold whitespace-nowrap border-b-2 transition-colors ${activeTab === 'returns' ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}
          >
            Returns ({returns.length})
          </button>
          <button 
            onClick={() => setActiveTab("transactions")}
            className={`px-6 py-4 text-sm font-bold whitespace-nowrap border-b-2 transition-colors ${activeTab === 'transactions' ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}
          >
            Transactions ({transactions.length})
          </button>
          <button 
            onClick={() => setActiveTab("notes")}
            className={`px-6 py-4 text-sm font-bold whitespace-nowrap border-b-2 transition-colors ${activeTab === 'notes' ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}
          >
            Notes
          </button>
        </div>

        <div className="p-0">
          {activeTab === "invoices" && (
            invoices.length === 0 ? (
              <div className="p-12 text-center text-slate-500">No invoices found for this customer.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="px-6 py-3 font-medium">Invoice No</th>
                      <th className="px-6 py-3 font-medium">Date</th>
                      <th className="px-6 py-3 font-medium text-right">Amount</th>
                      <th className="px-6 py-3 font-medium text-right">Due</th>
                      <th className="px-6 py-3 font-medium text-center">Status</th>
                      <th className="px-6 py-3 font-medium text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-800">
                    {invoices.map((inv) => (
                      <tr key={inv.id} className="hover:bg-slate-50 transition">
                        <td className="px-6 py-4 font-medium text-slate-900">
                          <Link href={`/invoices/${inv.id}`} className="hover:text-primary hover:underline">{inv.invoiceNo}</Link>
                        </td>
                        <td className="px-6 py-4 text-slate-600">{new Date(inv.invoiceDate).toLocaleDateString()}</td>
                        <td className="px-6 py-4 text-right font-medium">Rs. {inv.grandTotal.toLocaleString()}</td>
                        <td className="px-6 py-4 text-right font-medium text-danger">Rs. {inv.dueAmount.toLocaleString()}</td>
                        <td className="px-6 py-4 text-center">
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            inv.status === 'Paid' ? 'bg-green-100 text-green-700' :
                            inv.status === 'Pending' ? 'bg-orange-100 text-orange-700' :
                            'bg-blue-100 text-blue-700'
                          }`}>
                            {inv.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          {inv.dueAmount > 0 && (
                            <button 
                              onClick={() => setPaymentModalInvoice(inv)}
                              className="p-1.5 text-slate-400 hover:text-success transition rounded" 
                              title="Add Payment"
                            >
                              <DollarSign className="w-4 h-4" />
                            </button>
                          )}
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
              <div className="p-12 text-center text-slate-500">No payments found for this customer.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="px-6 py-3 font-medium">Date</th>
                      <th className="px-6 py-3 font-medium">Method</th>
                      <th className="px-6 py-3 font-medium">Reference</th>
                      <th className="px-6 py-3 font-medium text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-800">
                    {payments.map((pay) => (
                      <tr key={pay.id} className="hover:bg-slate-50 transition">
                        <td className="px-6 py-4 text-slate-600">{new Date(pay.paymentDate).toLocaleDateString()}</td>
                        <td className="px-6 py-4 capitalize font-medium text-slate-900">{pay.paymentMethod}</td>
                        <td className="px-6 py-4 text-slate-500">{pay.reference || "-"}</td>
                        <td className="px-6 py-4 text-right font-bold text-success">Rs. {pay.amount.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {activeTab === "cheques" && (
            cheques.length === 0 ? (
              <div className="p-12 text-center text-slate-500">No cheques found.</div>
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
                        <td className="px-6 py-4 text-right font-medium text-primary">Rs. {c.amount.toLocaleString()}</td>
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

          {activeTab === "returns" && (
            returns.length === 0 ? (
              <div className="p-12 text-center text-slate-500">No returns found.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="px-6 py-3 font-medium">Date</th>
                      <th className="px-6 py-3 font-medium">Return No</th>
                      <th className="px-6 py-3 font-medium">Invoice</th>
                      <th className="px-6 py-3 font-medium">Refund Method</th>
                      <th className="px-6 py-3 font-medium text-right">Refund Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-800">
                    {returns.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50 transition">
                        <td className="px-6 py-4 text-slate-600">{new Date(r.returnDate).toLocaleDateString()}</td>
                        <td className="px-6 py-4 font-bold text-slate-900">{r.returnNo}</td>
                        <td className="px-6 py-4 text-primary hover:underline"><Link href={`/invoices/${r.invoiceId}`}>{r.invoiceNo}</Link></td>
                        <td className="px-6 py-4 capitalize text-slate-600">{r.refundMethod.replace("_", " ")}</td>
                        <td className="px-6 py-4 text-right font-medium text-danger">Rs. {r.totalRefundAmount.toLocaleString()}</td>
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

          {activeTab === "notes" && (
            <div className="p-12 text-center text-slate-500">
              Customer notes module coming soon.
            </div>
          )}
        </div>
      </div>

      {paymentModalInvoice && (
        <AddPaymentModal
          invoice={paymentModalInvoice}
          banks={banks.filter(b => b.status === "active")}
          onClose={() => setPaymentModalInvoice(null)}
          onSuccess={() => setPaymentModalInvoice(null)}
        />
      )}
    </div>
  );
}
