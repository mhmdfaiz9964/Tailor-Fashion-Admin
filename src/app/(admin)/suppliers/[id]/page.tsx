"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Supplier, Purchase, Payment, Cheque, Transaction, Customer, BankAccount } from "@/types";
import { listenSupplierPurchases } from "@/lib/services/purchases";
import { listenSupplierPayments } from "@/lib/services/payments";
import { listenSupplierCheques } from "@/lib/services/cheques";
import { listenTransactionsBySupplier } from "@/lib/services/ledgerService";
import { listenCustomers } from "@/lib/services/customers";
import { listenBanks } from "@/lib/services/banks";
import { Mail, Phone, MapPin, Edit, ArrowDownLeft, ArrowUpRight, ArrowRightLeft, Eye, Plus, Trash2, Download, Share2 } from "lucide-react";
import Link from "next/link";
import { generateStatementPdf, StatementEntry } from "@/lib/utils/generateStatementPdf";
import ChequeStatusBadge from "@/components/cheques/ChequeStatusBadge";
import ChequeDetailsModal from "@/components/cheques/ChequeDetailsModal";
import CreateChequeModal from "@/components/cheques/CreateChequeModal";
import EditChequeModal from "@/components/cheques/EditChequeModal";
import TransferChequeModal from "@/components/cheques/TransferChequeModal";
import DeleteChequeModal from "@/components/cheques/DeleteChequeModal";

export default function SupplierDetailPage() {
  const params = useParams();
  const supplierId = params.id as string;
  
  const [supplier, setSupplier] = useState<Supplier | null>(null);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [cheques, setCheques] = useState<Cheque[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [banks, setBanks] = useState<BankAccount[]>([]);

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("purchases");
  const [supplierChequeTab, setSupplierChequeTab] = useState<"in" | "out" | "transferred">("out");
  const [viewCheque, setViewCheque] = useState<Cheque | null>(null);
  const [isCreateChequeOpen, setIsCreateChequeOpen] = useState(false);
  const [editChequeTarget, setEditChequeTarget] = useState<Cheque | null>(null);
  const [transferChequeTarget, setTransferChequeTarget] = useState<Cheque | null>(null);
  const [deleteChequeTarget, setDeleteChequeTarget] = useState<Cheque | null>(null);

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
    const unsubCustomers = listenCustomers(setCustomers);
    const unsubBanks = listenBanks(setBanks);

    setTimeout(() => setLoading(false), 500);

    return () => {
      unsubPurchases();
      unsubPayments();
      unsubCheques();
      unsubTransactions();
      unsubCustomers();
      unsubBanks();
    };
  }, [supplierId]);

  if (loading) {
    return <div className="p-12 flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>;
  }

  if (!supplier) {
    return <div className="p-12 text-center font-medium text-slate-500">Supplier not found.</div>;
  }

  const handleDownloadStatement = () => {
    if (!supplier) return;
    const entries: StatementEntry[] = [];

    // Add Purchases
    purchases.forEach((pur) => {
      entries.push({
        date: pur.purchaseDate || (pur.createdAt ? new Date(pur.createdAt).toISOString().split("T")[0] : "-"),
        type: "Purchase Bill",
        reference: pur.purchaseNo ? `BILL-${pur.purchaseNo}` : `PUR-${pur.id?.slice(-6).toUpperCase()}`,
        description: `Supplier Purchase Bill (${pur.items?.length || 0} items)`,
        debit: 0,
        credit: Number(pur.grandTotal) || 0,
        runningBalance: 0,
      });
    });

    // Add Payments Sent to Supplier
    payments.forEach((pay) => {
      const isPayOut = pay.paymentType === "out" || (!pay.paymentType && pay.partyType === "supplier");
      entries.push({
        date: pay.paymentDate ? pay.paymentDate.split("T")[0] : "-",
        type: isPayOut ? "Payment Disbursed" : "Refund Received",
        reference: pay.reference || `PAY-${pay.id?.slice(-6).toUpperCase()}`,
        description: `${pay.category || "Supplier Payment"} via ${pay.paymentMethod}${pay.chequeNumber ? ` (CHQ #${pay.chequeNumber})` : ""}`,
        debit: isPayOut ? Number(pay.amount) || 0 : 0,
        credit: isPayOut ? 0 : Number(pay.amount) || 0,
        runningBalance: 0,
      });
    });

    // Sort chronologically
    entries.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    // Calculate running balance
    let running = 0;
    entries.forEach((e) => {
      running += (e.credit - e.debit); // For supplier: purchase increases payable, payment decreases payable
      e.runningBalance = running;
    });

    generateStatementPdf(
      {
        id: supplier.id,
        name: supplier.name || supplier.companyName,
        companyName: supplier.companyName,
        phone: supplier.phone,
        email: supplier.email,
        address: supplier.address,
        partyType: "supplier",
        totalBilled: supplier.totalBilled || 0,
        totalPaid: supplier.totalPaid || 0,
        pendingBalance: supplier.pendingBalance || 0,
      },
      entries,
      "Complete Supplier Ledger"
    );
  };

  const handleShareStatement = () => {
    if (!supplier) return;
    const message = `*TAILOR FASHION - Supplier Statement & Ledger*\n\n` +
      `*Supplier:* ${supplier.companyName || supplier.name}\n` +
      `*Total Purchased:* Rs. ${(supplier.totalBilled || 0).toLocaleString()}\n` +
      `*Total Paid:* Rs. ${(supplier.totalPaid || 0).toLocaleString()}\n` +
      `*Pending Payable Balance:* Rs. ${(supplier.pendingBalance || 0).toLocaleString()}\n\n` +
      `_Accounts department ledger summary._`;

    window.open(`https://api.whatsapp.com/send?phone=${supplier.phone?.replace(/[^0-9]/g, "") || ""}&text=${encodeURIComponent(message)}`, "_blank");
  };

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
                <div className="flex items-center gap-2">
                  <h2 className="text-2xl font-bold text-slate-900">{supplier.companyName || supplier.name}</h2>
                  {supplier.country && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                      {supplier.country.toLowerCase().includes("sri") ? "🇱🇰 " : supplier.country.toLowerCase().includes("india") ? "🇮🇳 " : supplier.country.toLowerCase().includes("china") ? "🇨🇳 " : "🌐 "}
                      {supplier.country}
                    </span>
                  )}
                </div>
                <p className="text-slate-500 font-medium mb-3">{supplier.name || "Vendor"}</p>
                <div className="flex flex-col gap-2 text-sm text-slate-600">
                  <div className="flex items-center gap-2"><Phone className="w-4 h-4 text-slate-400" /> {supplier.phone}</div>
                  {supplier.email && <div className="flex items-center gap-2"><Mail className="w-4 h-4 text-slate-400" /> {supplier.email}</div>}
                  {supplier.address && <div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-slate-400" /> {supplier.address}</div>}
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
              <Link href={`/suppliers/${supplier.id}/edit`} className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600 transition" title="Edit Supplier">
                <Edit className="w-4 h-4" />
              </Link>
            </div>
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

          {activeTab === "cheques" && (() => {
            const inCheques = cheques.filter(c => (c.type === "in" || (c.type as string) === "received") && !c.isTransferred && c.status !== "transferred");
            const outCheques = cheques.filter(c => c.type === "out" || (c.type as string) === "issued");
            const transferredCheques = cheques.filter(c => c.transferredToPartyId === supplierId || (c.transferHistory?.some(h => h.toPartyId === supplierId)) || (c.partyId === supplierId && (c.status === "transferred" || c.isTransferred)));

            const currentList = supplierChequeTab === "in" 
              ? inCheques 
              : supplierChequeTab === "out" 
              ? outCheques 
              : transferredCheques;

            return (
              <div className="space-y-4">
                {/* 3 Sub-tabs + Create Cheque Button */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-slate-50 border-b border-slate-200">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSupplierChequeTab("out")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                        supplierChequeTab === "out"
                          ? "bg-amber-600 text-white shadow-sm"
                          : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
                      }`}
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      Out Cheques ({outCheques.length})
                    </button>

                    <button
                      onClick={() => setSupplierChequeTab("in")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                        supplierChequeTab === "in"
                          ? "bg-emerald-600 text-white shadow-sm"
                          : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
                      }`}
                    >
                      <ArrowDownLeft className="w-3.5 h-3.5" />
                      In Cheques ({inCheques.length})
                    </button>

                    <button
                      onClick={() => setSupplierChequeTab("transferred")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                        supplierChequeTab === "transferred"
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
                    No cheques found in {supplierChequeTab === "in" ? "In Cheques" : supplierChequeTab === "out" ? "Out Cheques" : "Transferred Cheques"}.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm whitespace-nowrap">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs font-semibold uppercase tracking-wider">
                        <tr>
                          <th className="px-6 py-3">Cheque No</th>
                          <th className="px-6 py-3">Bank</th>
                          {supplierChequeTab === "transferred" && (
                            <>
                              <th className="px-6 py-3">Original Party</th>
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
                        {currentList.map((c) => {
                          const dateStr = c.chequeDate || c.issueDate || (c.createdAt ? new Date(c.createdAt).toLocaleDateString() : "-");
                          const isEligibleForTransfer = (c.type === "in" || (c.type as string) === "received") &&
                            c.status !== "transferred" && !c.isTransferred &&
                            c.status !== "cleared" && c.status !== "bounced" && c.status !== "cancelled";

                          return (
                            <tr key={c.id} className="hover:bg-slate-50 transition">
                              <td className="px-6 py-4 font-mono font-bold text-primary">
                                {c.chequeNo}
                              </td>
                              <td className="px-6 py-4 font-medium text-slate-700">
                                {c.bankName}
                                {c.branch && <span className="block text-[11px] text-slate-400">{c.branch}</span>}
                              </td>
                              {supplierChequeTab === "transferred" && (
                                <>
                                  <td className="px-6 py-4 text-slate-700">
                                    <span className="font-semibold">{c.partyName || "-"}</span>
                                    <span className="text-[10px] text-slate-400 block uppercase">
                                      ({(c.partyType || "customer").replace("_", " ")})
                                    </span>
                                  </td>
                                  <td className="px-6 py-4 text-purple-800 font-bold">
                                    {c.transferredDate || "-"}
                                  </td>
                                </>
                              )}
                              <td className="px-6 py-4 text-slate-600">
                                {dateStr}
                              </td>
                              <td className="px-6 py-4 text-right font-black text-slate-900">
                                Rs. {c.amount.toLocaleString()}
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

      {isCreateChequeOpen && supplier && (
        <CreateChequeModal
          customers={customers}
          suppliers={[supplier]}
          banks={banks}
          initialType="out"
          initialPartyType="supplier"
          initialPartyId={supplier.id}
          initialPartyName={supplier.name || supplier.companyName}
          lockParty={true}
          onClose={() => setIsCreateChequeOpen(false)}
          onSuccess={() => setIsCreateChequeOpen(false)}
        />
      )}

      {editChequeTarget && (
        <EditChequeModal
          cheque={editChequeTarget}
          customers={customers}
          suppliers={supplier ? [supplier] : []}
          banks={banks}
          onClose={() => setEditChequeTarget(null)}
          onSuccess={() => setEditChequeTarget(null)}
        />
      )}

      {transferChequeTarget && (
        <TransferChequeModal
          cheque={transferChequeTarget}
          customers={customers}
          suppliers={supplier ? [supplier] : []}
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
