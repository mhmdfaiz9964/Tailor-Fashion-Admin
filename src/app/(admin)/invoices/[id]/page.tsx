"use client";

import { useEffect, useState, useRef } from "react";
import { useParams } from "next/navigation";
import { doc, onSnapshot, collection, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Invoice, Payment, Return } from "@/types";
import { listenInvoicePayments } from "@/lib/services/payments";
import { ArrowLeft, Printer, Download, Edit, DollarSign, RefreshCw, Receipt } from "lucide-react";
import Link from "next/link";
import { printIsolatedElement, downloadA4InvoicePDF } from "@/lib/printUtils";
import A4InvoiceTemplate, { PrintableInvoiceData } from "@/components/invoices/A4InvoiceTemplate";
import InvoicePrintModal from "@/components/invoices/InvoicePrintModal";
import toast from "react-hot-toast";

export default function InvoiceDetailPage() {
  const params = useParams();
  const invoiceId = params.id as string;

  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [returns, setReturns] = useState<Return[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCompanyHeader, setShowCompanyHeader] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const a4Ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!invoiceId) return;

    // Real-time listener for the invoice document
    const unsubInvoice = onSnapshot(
      doc(db, "invoices", invoiceId),
      (invSnap) => {
        if (invSnap.exists()) {
          const invData = invSnap.data() as Invoice;
          setInvoice({ id: invSnap.id, ...invData });
          if (invData.showCompanyHeader !== undefined) {
            setShowCompanyHeader(invData.showCompanyHeader);
          }
        } else {
          setInvoice(null);
        }
        setLoading(false);
      },
      (err) => {
        console.error("Invoice listener error:", err);
        setLoading(false);
      }
    );

    const unsubPayments = listenInvoicePayments(invoiceId, setPayments);

    const qReturns = query(collection(db, "returns"), where("invoiceId", "==", invoiceId));
    const unsubReturns = onSnapshot(qReturns, (snapshot) => {
      setReturns(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Return)));
    }, (err) => {
      console.error("Returns listener error:", err);
    });

    return () => {
      unsubInvoice();
      unsubPayments();
      unsubReturns();
    };
  }, [invoiceId]);

  const handleDownloadPDF = async () => {
    if (!a4Ref.current || !invoice) return;
    try {
      await downloadA4InvoicePDF(a4Ref.current, `Invoice-${invoice.invoiceNo}.pdf`);
      toast.success("A4 Invoice PDF downloaded!");
    } catch (e) {
      console.error(e);
      toast.error("Failed to generate PDF");
    }
  };

  const handlePrintA4 = () => {
    if (!a4Ref.current || !invoice) return;
    printIsolatedElement(a4Ref.current.innerHTML, "a4", `Invoice-${invoice.invoiceNo}`);
  };

  if (loading) return <div className="p-12 flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>;
  if (!invoice) return <div className="p-12 text-center text-slate-500">Invoice not found.</div>;

  return (
    <div className="max-w-[1200px] mx-auto pb-20 space-y-6">
      
      {/* Top Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-4">
          <Link href="/invoices" className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 transition">
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </Link>
          <h2 className="text-2xl font-bold text-slate-900">Invoice Details</h2>
          <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
            invoice.status === 'paid' ? 'bg-green-100 text-green-700' :
            invoice.status === 'partial' ? 'bg-blue-100 text-blue-700' :
            invoice.status === 'overdue' ? 'bg-red-100 text-red-700' :
            'bg-orange-100 text-orange-700'
          }`}>
            {invoice.status}
          </span>
        </div>
        
        <div className="flex items-center gap-2.5 flex-wrap">
          <button 
            type="button"
            onClick={() => setShowCompanyHeader(!showCompanyHeader)}
            className={`px-3.5 py-2 border rounded-xl text-xs font-bold transition flex items-center ${
              showCompanyHeader 
                ? "bg-primary text-white border-primary" 
                : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
            }`}
            title="Toggle company name on invoice"
          >
            {showCompanyHeader ? "Company Name: Visible" : "Company Name: Hidden"}
          </button>
          <Link 
            href={`/invoices/${invoice.id}/edit`}
            className="px-3.5 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 transition flex items-center"
          >
            <Edit className="w-3.5 h-3.5 mr-1.5" /> Edit
          </Link>
          <Link 
            href={`/returns/create?invoiceId=${invoice.id}`}
            className="px-3.5 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 transition flex items-center"
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1.5 text-primary" /> Return
          </Link>
          <button 
            type="button"
            onClick={handleDownloadPDF}
            className="px-3.5 py-2 bg-white border border-slate-300 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 transition flex items-center shadow-xs"
          >
            <Download className="w-3.5 h-3.5 mr-1.5 text-blue-600" /> PDF
          </button>
          <button 
            type="button"
            onClick={handlePrintA4}
            className="px-4 py-2 bg-primary text-white rounded-xl text-xs font-bold hover:bg-[#003818] transition flex items-center shadow-md"
          >
            <Printer className="w-3.5 h-3.5 mr-1.5" /> Print A4
          </button>
          <button 
            type="button"
            onClick={() => setIsPrintModalOpen(true)}
            className="px-3.5 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition flex items-center shadow-md"
          >
            <Receipt className="w-3.5 h-3.5 mr-1.5" /> Print Options
          </button>
          {invoice.dueAmount > 0 && (
            <Link 
              href={`/payments/create?invoiceId=${invoice.id}&customerId=${invoice.customerId}`}
              className="px-4 py-2 bg-emerald-700 text-white rounded-xl text-xs font-bold hover:bg-emerald-800 transition flex items-center shadow-md"
            >
              <DollarSign className="w-3.5 h-3.5 mr-1.5" /> Add Payment
            </Link>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 print:hidden">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-center">
          <span className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">Total Amount</span>
          <span className="text-2xl font-black text-slate-900">Rs. {invoice.total.toLocaleString(undefined, {minimumFractionDigits:2})}</span>
        </div>
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-center">
          <span className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">Paid Amount</span>
          <span className="text-2xl font-black text-success">Rs. {invoice.paidAmount.toLocaleString(undefined, {minimumFractionDigits:2})}</span>
        </div>
        <div className="bg-primary/5 p-6 rounded-xl border border-primary/20 shadow-sm flex flex-col justify-center">
          <span className="text-sm font-bold text-primary uppercase tracking-wider mb-2">Amount Due</span>
          <span className="text-3xl font-black text-primary">Rs. {invoice.dueAmount.toLocaleString(undefined, {minimumFractionDigits:2})}</span>
        </div>
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-center">
          <span className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">Due Date</span>
          <span className="text-2xl font-bold text-slate-900">{invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString() : "Not set"}</span>
          <span className="text-sm font-medium text-slate-500 mt-1">{invoice.paymentTerms}</span>
        </div>
      </div>

      {/* Printable Invoice Container */}
      <div id="invoice-pdf-content" className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mt-6 print:border-none print:shadow-none">
        <div ref={a4Ref}>
          <A4InvoiceTemplate
            invoice={invoice as unknown as PrintableInvoiceData}
            showCompanyHeader={showCompanyHeader}
          />
        </div>
      </div>

      {/* Payment History Section */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mt-6 print:hidden">
        <div className="p-6 border-b border-slate-200 flex justify-between items-center">
          <h3 className="text-lg font-bold text-slate-900">Payment History</h3>
          {invoice.dueAmount > 0 && (
            <Link 
              href={`/payments/create?invoiceId=${invoice.id}&customerId=${invoice.customerId}`}
              className="text-sm font-bold text-primary hover:underline"
            >
              + Record Payment
            </Link>
          )}
        </div>
        <div className="p-0">
          {payments.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-sm">No payments recorded for this invoice yet.</div>
          ) : (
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
                {payments.map(pay => (
                  <tr key={pay.id} className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4">{new Date(pay.paymentDate).toLocaleDateString()}</td>
                    <td className="px-6 py-4 capitalize font-medium">{pay.paymentMethod}</td>
                    <td className="px-6 py-4 text-slate-500">{pay.reference || "-"}</td>
                    <td className="px-6 py-4 text-right font-bold text-success">Rs. {pay.amount.toLocaleString(undefined, {minimumFractionDigits:2})}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Related Sales Returns Section */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mt-6 print:hidden">
        <div className="p-6 border-b border-slate-200 flex justify-between items-center">
          <h3 className="text-lg font-bold text-slate-900">Related Sales Returns</h3>
          <Link 
            href={`/returns/create?invoiceId=${invoice.id}`}
            className="text-sm font-bold text-primary hover:underline flex items-center gap-1"
          >
            <RefreshCw className="w-3.5 h-3.5" /> + New Return
          </Link>
        </div>
        <div className="p-0">
          {returns.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-sm">No sales returns recorded for this invoice.</div>
          ) : (
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-6 py-3 font-medium">Return No</th>
                  <th className="px-6 py-3 font-medium">Date</th>
                  <th className="px-6 py-3 font-medium">Items Returned</th>
                  <th className="px-6 py-3 font-medium">Refund Method</th>
                  <th className="px-6 py-3 font-medium text-right">Refund Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800">
                {returns.map(ret => (
                  <tr key={ret.id} className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4 font-bold text-primary">{ret.returnNo}</td>
                    <td className="px-6 py-4">{new Date(ret.returnDate).toLocaleDateString()}</td>
                    <td className="px-6 py-4">
                      {ret.items?.map(it => `${it.productName} (${it.qtyReturned})`).join(", ") || "-"}
                    </td>
                    <td className="px-6 py-4 capitalize font-medium">{ret.refundMethod?.replace('_', ' ')}</td>
                    <td className="px-6 py-4 text-right font-bold text-danger">Rs. {ret.totalRefundAmount.toLocaleString(undefined, {minimumFractionDigits:2})}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Universal Print & PDF Modal */}
      {isPrintModalOpen && invoice && (
        <InvoicePrintModal
          invoice={invoice as unknown as PrintableInvoiceData}
          initialFormat="a4"
          onClose={() => setIsPrintModalOpen(false)}
        />
      )}
    </div>
  );
}
