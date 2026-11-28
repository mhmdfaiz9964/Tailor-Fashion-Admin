"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Customer, Invoice, Payment, Cheque, Return, Transaction, BankAccount, Supplier } from "@/types";
import { listenCustomerInvoices } from "@/lib/services/invoices";
import { listenCustomerPayments } from "@/lib/services/payments";
import { listenCustomerCheques } from "@/lib/services/cheques";
import { listenCustomerReturns } from "@/lib/services/returns";
import { listenTransactionsByCustomer } from "@/lib/services/ledgerService";
import { listenBanks } from "@/lib/services/banks";
import { listenSuppliers } from "@/lib/services/suppliers";
import { Mail, Phone, MapPin, Edit, ArrowDownLeft, ArrowUpRight, ArrowRightLeft, DollarSign, Eye, Plus, Trash2, Download, Share2 } from "lucide-react";
import Link from "next/link";
import { generateStatementPdf, StatementEntry } from "@/lib/utils/generateStatementPdf";
import AddPaymentModal from "@/components/invoices/AddPaymentModal";
import ChequeStatusBadge from "@/components/cheques/ChequeStatusBadge";
import ChequeDetailsModal from "@/components/cheques/ChequeDetailsModal";
import CreateChequeModal from "@/components/cheques/CreateChequeModal";
import EditChequeModal from "@/components/cheques/EditChequeModal";
import TransferChequeModal from "@/components/cheques/TransferChequeModal";
import DeleteChequeModal from "@/components/cheques/DeleteChequeModal";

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
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("transactions");
  const [customerChequeTab, setCustomerChequeTab] = useState<"in" | "out" | "transferred">("in");
  const [viewCheque, setViewCheque] = useState<Cheque | null>(null);
  const [isCreateChequeOpen, setIsCreateChequeOpen] = useState(false);
  const [editChequeTarget, setEditChequeTarget] = useState<Cheque | null>(null);
  const [transferChequeTarget, setTransferChequeTarget] = useState<Cheque | null>(null);
  const [deleteChequeTarget, setDeleteChequeTarget] = useState<Cheque | null>(null);
  
  // Add Payment Modal State
  const [paymentModalInvoice, setPaymentModalInvoice] = useState<Invoice | null>(null);

  // Helper for formatting any timestamp/ISO/number date
  const formatDate = (val: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    if (!val) return "-";
    if (val.seconds) return new Date(val.seconds * 1000).toLocaleDateString();
    const d = new Date(val);
    return isNaN(d.getTime()) ? "-" : d.toLocaleDateString();
  };

  useEffect(() => {
    if (!customerId) return;

    // Real-time listener for the customer document
    const unsubCustomer = onSnapshot(doc(db, "customers", customerId), (docSnap) => {
      if (docSnap.exists()) {
        setCustomer({ id: docSnap.id, ...docSnap.data() } as Customer);
      } else {
        setCustomer(null);
      }
      setLoading(false);
    }, (err) => {
      console.error("Customer listener error:", err);
      setLoading(false);
    });

    const unsubInvoices = listenCustomerInvoices(customerId, setInvoices);
    const unsubPayments = listenCustomerPayments(customerId, setPayments);
    const unsubCheques = listenCustomerCheques(customerId, setCheques, customer?.name);
    const unsubReturns = listenCustomerReturns(customerId, setReturns);
    const unsubTransactions = listenTransactionsByCustomer(customerId, setTransactions);
    const unsubBanks = listenBanks(setBanks);
    const unsubSuppliers = listenSuppliers(setSuppliers);

    return () => {
      unsubCustomer();
      unsubInvoices();
      unsubPayments();
      unsubCheques();
      unsubReturns();
      unsubTransactions();
      unsubBanks();
      unsubSuppliers();
    };
  }, [customerId, customer?.name]);

  if (loading) {
    return <div className="p-12 flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>;
  }

  if (!customer) {
    return <div className="p-12 text-center font-medium text-slate-500">Customer not found.</div>;
  }

  // Calculate live financial summary from invoices
  const totalBilled = customer.totalOwed || invoices.reduce((s, i) => s + (Number(i.total) || 0), 0);
  const totalPaid = customer.totalPaid || invoices.reduce((s, i) => s + (Number(i.paidAmount) || 0), 0);
  const pendingDue = customer.pendingBalance !== undefined ? customer.pendingBalance : Math.max(0, totalBilled - totalPaid);

  const handleDownloadStatement = () => {
    if (!customer) return;
    const entries: StatementEntry[] = [];

    // Add Invoices
    invoices.forEach((inv) => {
      entries.push({
        date: inv.invoiceDate || (inv.createdAt ? new Date(inv.createdAt).toISOString().split("T")[0] : "-"),
        type: "Invoice",
        reference: `${inv.prefix || "INV-"}${inv.invoiceNo}`,
        description: `Sales Invoice (${inv.items?.length || 0} items)`,
        debit: Number(inv.total) || 0,
        credit: 0,
        runningBalance: 0,
      });
    });

    // Add Payments
    payments.forEach((pay) => {
      const isPayIn = pay.paymentType === "in" || (!pay.paymentType && pay.partyType === "customer");
      entries.push({
        date: pay.paymentDate ? pay.paymentDate.split("T")[0] : "-",
        type: isPayIn ? "Payment Received" : "Refund Paid",
        reference: pay.reference || `PAY-${pay.id?.slice(-6).toUpperCase()}`,
        description: `${pay.category || "Payment"} via ${pay.paymentMethod}${pay.chequeNumber ? ` (CHQ #${pay.chequeNumber})` : ""}`,
        debit: isPayIn ? 0 : Number(pay.amount) || 0,
        credit: isPayIn ? Number(pay.amount) || 0 : 0,
        runningBalance: 0,
      });
    });

    // Add Returns
    returns.forEach((ret) => {
      entries.push({
        date: ret.returnDate || (ret.createdAt ? new Date(ret.createdAt).toISOString().split("T")[0] : "-"),
        type: "Sales Return",
        reference: ret.returnNo || `RET-${ret.id?.slice(-6).toUpperCase()}`,
        description: `Return Settlement`,
        debit: 0,
        credit: Number(ret.totalRefundAmount) || 0,
        runningBalance: 0,
      });
    });

    // Sort entries chronologically
    entries.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    // Calculate running balance
    let running = 0;
    entries.forEach((e) => {
      running += (e.debit - e.credit);
      e.runningBalance = running;
    });

    generateStatementPdf(
      {
        id: customer.id,
        name: customer.name,
        companyName: customer.companyName,
        phone: customer.phone,
        email: customer.email,
        address: customer.address,
        partyType: "customer",
        totalBilled: customer.totalOwed || 0,
        totalPaid: customer.totalPaid || 0,
        pendingBalance: pendingDue,
      },
      entries,
      "Complete Transaction History"
    );
  };

  const handleShareStatement = () => {
    if (!customer) return;
    const message = `*TAILOR FASHION - Statement of Account*\n\n` +
      `*Customer:* ${customer.name} ${customer.companyName ? `(${customer.companyName})` : ""}\n` +
      `*Total Billed:* Rs. ${(customer.totalOwed || 0).toLocaleString()}\n` +
      `*Total Paid:* Rs. ${(customer.totalPaid || 0).toLocaleString()}\n` +
      `*Current Outstanding Balance:* Rs. ${pendingDue.toLocaleString()}\n\n` +
      `_Please contact us for statement queries or payment reconciliation._`;

    window.open(`https://api.whatsapp.com/send?phone=${customer.phone?.replace(/[^0-9]/g, "") || ""}&text=${encodeURIComponent(message)}`, "_blank");
  };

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
            <div className="flex items-center gap-2">
              <button
                onClick={handleDownloadStatement}
                className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-bold hover:bg-slate-800 transition flex items-center shadow-sm"
                title="Download Clean PDF Statement"
              >
                <Download className="w-3.5 h-3.5 mr-1" />
                Statement PDF
              </button>
              <button
                onClick={handleShareStatement}
                className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700 transition flex items-center shadow-sm"
                title="Send Statement via WhatsApp"
              >
                <Share2 className="w-3.5 h-3.5 mr-1" />
                WhatsApp
              </button>
              <Link href={`/customers/${customer.id}/edit`} className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600 transition" title="Edit Customer">
                <Edit className="w-4 h-4" />
              </Link>
            </div>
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
              <span className={`font-bold text-lg ${pendingDue > 0 ? 'text-danger' : 'text-slate-900'}`}>
                Rs. {pendingDue.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="flex border-b border-slate-200 overflow-x-auto hide-scrollbar">
          <button 
            onClick={() => setActiveTab("transactions")}
            className={`px-6 py-4 text-sm font-bold whitespace-nowrap border-b-2 transition-colors ${activeTab === 'transactions' ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}
          >
            Transactions ({transactions.length})
          </button>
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
                      <th className="px-6 py-3 font-medium text-right">Paid</th>
                      <th className="px-6 py-3 font-medium text-right">Due</th>
                      <th className="px-6 py-3 font-medium text-center">Status</th>
                      <th className="px-6 py-3 font-medium text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-800">
                    {invoices.map((inv) => (
                      <tr key={inv.id} className="hover:bg-slate-50 transition">
                        <td className="px-6 py-4 font-bold text-primary">
                          <Link href={`/invoices/${inv.id}`} className="hover:underline">
                            {inv.prefix || "INV-"}{inv.invoiceNo}
                          </Link>
                        </td>
                        <td className="px-6 py-4 text-slate-600">{formatDate(inv.invoiceDate || inv.createdAt)}</td>
                        <td className="px-6 py-4 text-right font-medium">Rs. {(Number(inv.total) || 0).toLocaleString()}</td>
                        <td className="px-6 py-4 text-right font-medium text-success">Rs. {(Number(inv.paidAmount) || 0).toLocaleString()}</td>
                        <td className="px-6 py-4 text-right font-bold text-danger">Rs. {(Number(inv.dueAmount) || 0).toLocaleString()}</td>
                        <td className="px-6 py-4 text-center">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-medium uppercase tracking-wider ${
                            inv.status === "paid" ? "bg-green-100 text-green-700" :
                            inv.status === "pending" ? "bg-orange-100 text-orange-700" :
                            "bg-blue-100 text-blue-700"
                          }`}>
                            {inv.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Link
                              href={`/invoices/${inv.id}`}
                              className="p-1.5 text-slate-400 hover:text-primary transition rounded-lg hover:bg-slate-100"
                              title="View Invoice"
                            >
                              <Eye className="w-4 h-4" />
                            </Link>
                            {Number(inv.dueAmount) > 0 && (
                              <button 
                                onClick={() => setPaymentModalInvoice(inv)}
                                className="p-1.5 text-emerald-600 hover:text-emerald-700 transition rounded-lg hover:bg-green-50" 
                                title="Record Payment"
                              >
                                <DollarSign className="w-4 h-4" />
                              </button>
                            )}
                          </div>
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
                    {payments.map((pay: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
                      const dateStr = formatDate(pay.paymentDate || pay.date || pay.createdAt);
                      return (
                        <tr key={pay.id} className="hover:bg-slate-50 transition">
                          <td className="px-6 py-4 text-slate-600">{dateStr}</td>
                          <td className="px-6 py-4 capitalize font-medium text-slate-900">{pay.paymentMethod || "Cash"}</td>
                          <td className="px-6 py-4 text-slate-500">{pay.reference || pay.invoiceNo || "-"}</td>
                          <td className="px-6 py-4 text-right font-bold text-success">Rs. {(Number(pay.amount) || 0).toLocaleString()}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          )}

          {activeTab === "cheques" && (() => {
            const inCheques = cheques.filter(c => (c.type === "in" || (c.type as string) === "received") && !c.isTransferred && c.status !== "transferred");
            const outCheques = cheques.filter(c => c.type === "out" || (c.type as string) === "issued");
            const transferredCheques = cheques.filter(c => (c.status === "transferred" || c.isTransferred) || c.transferredToPartyId === customerId || c.transferHistory?.some(h => h.toPartyId === customerId || h.fromPartyId === customerId));

            const currentList = customerChequeTab === "in" 
              ? inCheques 
              : customerChequeTab === "out" 
              ? outCheques 
              : transferredCheques;

            return (
              <div className="space-y-4">
                {/* 3 Sub-tabs + Create Cheque Button */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-slate-50 border-b border-slate-200">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setCustomerChequeTab("in")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                        customerChequeTab === "in"
                          ? "bg-emerald-600 text-white shadow-sm"
                          : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
                      }`}
                    >
                      <ArrowDownLeft className="w-3.5 h-3.5" />
                      In Cheques ({inCheques.length})
                    </button>

                    <button
                      onClick={() => setCustomerChequeTab("out")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                        customerChequeTab === "out"
                          ? "bg-amber-600 text-white shadow-sm"
                          : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
                      }`}
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      Out Cheques ({outCheques.length})
                    </button>

                    <button
                      onClick={() => setCustomerChequeTab("transferred")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                        customerChequeTab === "transferred"
                          ? "bg-purple-600 text-white shadow-sm"
                          : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
                      }`}
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5" />
                      Transferred Cheques ({transferredCheques.length})
                    </button>
                  </div>

                  <button
                    onClick={() => setIsCreateChequeOpen(true)}
                    className="px-3 py-1.5 bg-primary hover:bg-primary/90 text-white text-xs font-bold rounded-lg shadow-sm transition flex items-center gap-1.5 self-start sm:self-auto"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    + Create Cheque
                  </button>
                </div>

                {currentList.length === 0 ? (
                  <div className="p-12 text-center text-slate-500">
                    No cheques found in {customerChequeTab === "in" ? "In Cheques" : customerChequeTab === "out" ? "Out Cheques" : "Transferred Cheques"}.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm whitespace-nowrap">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs font-semibold uppercase tracking-wider">
                        <tr>
                          <th className="px-6 py-3">Cheque No</th>
                          <th className="px-6 py-3">Bank</th>
                          {customerChequeTab === "transferred" && (
                            <>
                              <th className="px-6 py-3">Original Party</th>
                              <th className="px-6 py-3">Transferred To</th>
                              <th className="px-6 py-3">Transfer Date</th>
                            </>
                          )}
                          <th className="px-6 py-3">Cheque Date</th>
                          <th className="px-6 py-3 text-right">Amount</th>
                          <th className="px-6 py-3 text-center">Status</th>
                          <th className="px-6 py-3 text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 text-slate-800 text-xs">
                        {currentList.map((c: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
                          const chqNo = c.chequeNumber || c.chequeNo || "-";
                          const dateStr = formatDate(c.chequeDate || c.dueDate || c.issueDate || c.createdAt);
                          const isEligibleForTransfer = (c.type === "in" || (c.type as string) === "received") &&
                            c.status !== "transferred" && !c.isTransferred &&
                            c.status !== "cleared" && c.status !== "bounced" && c.status !== "cancelled";

                          return (
                            <tr key={c.id} className="hover:bg-slate-50 transition">
                              <td className="px-6 py-4 font-mono font-bold text-primary">
                                {chqNo}
                              </td>
                              <td className="px-6 py-4 font-medium text-slate-700">
                                {c.bankName || "-"}
                                {c.branch && <span className="block text-[11px] text-slate-400">{c.branch}</span>}
                              </td>
                              {customerChequeTab === "transferred" && (
                                <>
                                  <td className="px-6 py-4 text-slate-700">
                                    <span className="font-semibold">{c.partyName || "-"}</span>
                                  </td>
                                  <td className="px-6 py-4 text-purple-800 font-bold">
                                    {c.transferredToPartyName || "-"}
                                  </td>
                                  <td className="px-6 py-4 text-slate-600">
                                    {c.transferredDate || "-"}
                                  </td>
                                </>
                              )}
                              <td className="px-6 py-4 text-slate-600">{dateStr}</td>
                              <td className="px-6 py-4 text-right font-black text-slate-900">
                                Rs. {(Number(c.amount) || 0).toLocaleString()}
                              </td>
                              <td className="px-6 py-4 text-center">
                                <ChequeStatusBadge status={c.status} size="sm" />
                              </td>
                              <td className="px-6 py-4 text-center">
                                <div className="flex items-center justify-center gap-1">
                                  <button
                                    onClick={() => setViewCheque(c)}
                                    className="p-1.5 text-slate-400 hover:text-primary transition rounded-lg hover:bg-slate-100"
                                    title="View Cheque Details"
                                  >
                                    <Eye className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => setEditChequeTarget(c)}
                                    className="p-1.5 text-slate-400 hover:text-slate-800 transition rounded-lg hover:bg-slate-100"
                                    title="Edit Cheque"
                                  >
                                    <Edit className="w-3.5 h-3.5" />
                                  </button>
                                  {isEligibleForTransfer && (
                                    <button
                                      onClick={() => setTransferChequeTarget(c)}
                                      className="p-1.5 text-purple-600 hover:text-purple-800 transition rounded-lg hover:bg-purple-50"
                                      title="Transfer Cheque"
                                    >
                                      <ArrowRightLeft className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                  <button
                                    onClick={() => setDeleteChequeTarget(c)}
                                    className="p-1.5 text-rose-400 hover:text-rose-600 transition rounded-lg hover:bg-rose-50"
                                    title="Delete Cheque"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })()}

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
                    {returns.map((r: any) => ( // eslint-disable-line @typescript-eslint/no-explicit-any
                      <tr key={r.id} className="hover:bg-slate-50 transition">
                        <td className="px-6 py-4 text-slate-600">{formatDate(r.returnDate || r.createdAt)}</td>
                        <td className="px-6 py-4 font-bold text-slate-900">{r.returnNo}</td>
                        <td className="px-6 py-4 text-primary hover:underline"><Link href={`/invoices/${r.invoiceId}`}>{r.invoiceNo || r.invoiceId}</Link></td>
                        <td className="px-6 py-4 capitalize text-slate-600">{(r.refundMethod || "").replace("_", " ")}</td>
                        <td className="px-6 py-4 text-right font-medium text-danger">Rs. {(Number(r.totalRefundAmount) || 0).toLocaleString()}</td>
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
                      <th className="px-6 py-3 font-semibold text-xs uppercase">Date</th>
                      <th className="px-6 py-3 font-semibold text-xs uppercase text-center">Flow (IN / OUT)</th>
                      <th className="px-6 py-3 font-semibold text-xs uppercase">Description</th>
                      <th className="px-6 py-3 font-semibold text-xs uppercase">Source</th>
                      <th className="px-6 py-3 font-semibold text-xs uppercase text-right">Debit (Billed)</th>
                      <th className="px-6 py-3 font-semibold text-xs uppercase text-right">Credit (Paid)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-800">
                    {transactions.map((tx: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
                      const isPaymentIn = tx.type === "credit";

                      return (
                        <tr key={tx.id} className="hover:bg-slate-50 transition">
                          <td className="px-6 py-4 text-slate-600 text-xs font-mono">{formatDate(tx.date || tx.createdAt)}</td>
                          <td className="px-6 py-4 text-center">
                            {isPaymentIn ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-200 shadow-2xs">
                                <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-700" />
                                IN (Payment)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-rose-100 text-rose-800 border border-rose-200 shadow-2xs">
                                <ArrowUpRight className="w-3.5 h-3.5 text-rose-700" />
                                OUT (Billed)
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <span className="font-semibold text-slate-900">{tx.note || "Transaction"}</span>
                            {tx.reference && (
                              <span className="block text-[11px] text-slate-400 font-mono">Ref: {tx.reference}</span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-xs rounded font-medium capitalize border border-slate-200">
                              {(tx.sourceType || "ledger").replace("_", " ")}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right font-black text-rose-600 text-xs">
                            {tx.type === "debit" ? `Rs. ${(Number(tx.amount) || 0).toLocaleString()}` : "-"}
                          </td>
                          <td className="px-6 py-4 text-right font-black text-emerald-600 text-xs">
                            {tx.type === "credit" ? `Rs. ${(Number(tx.amount) || 0).toLocaleString()}` : "-"}
                          </td>
                        </tr>
                      );
                    })}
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

      {viewCheque && (
        <ChequeDetailsModal
          cheque={viewCheque}
          onClose={() => setViewCheque(null)}
          onEdit={(c) => {
            setViewCheque(null);
            setEditChequeTarget(c);
          }}
          onTransfer={(c) => {
            setViewCheque(null);
            setTransferChequeTarget(c);
          }}
          onDelete={(c) => {
            setViewCheque(null);
            setDeleteChequeTarget(c);
          }}
        />
      )}

      {isCreateChequeOpen && customer && (
        <CreateChequeModal
          customers={[customer]}
          suppliers={suppliers}
          banks={banks}
          initialType="in"
          initialPartyType="customer"
          initialPartyId={customer.id}
          initialPartyName={customer.name}
          lockParty={true}
          onClose={() => setIsCreateChequeOpen(false)}
          onSuccess={() => setIsCreateChequeOpen(false)}
        />
      )}

      {editChequeTarget && (
        <EditChequeModal
          cheque={editChequeTarget}
          customers={customer ? [customer] : []}
          suppliers={suppliers}
          banks={banks}
          onClose={() => setEditChequeTarget(null)}
          onSuccess={() => setEditChequeTarget(null)}
        />
      )}

      {transferChequeTarget && (
        <TransferChequeModal
          cheque={transferChequeTarget}
          customers={customer ? [customer] : []}
          suppliers={suppliers}
          onClose={() => setTransferChequeTarget(null)}
          onSuccess={() => setTransferChequeTarget(null)}
        />
      )}

      {deleteChequeTarget && (
        <DeleteChequeModal
          cheque={deleteChequeTarget}
          onClose={() => setDeleteChequeTarget(null)}
          onSuccess={() => setDeleteChequeTarget(null)}
        />
      )}
    </div>
  );
}
