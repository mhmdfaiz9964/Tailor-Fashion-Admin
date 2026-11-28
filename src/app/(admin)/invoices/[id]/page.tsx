"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { doc, onSnapshot, collection, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Invoice, Payment, Return } from "@/types";
import { listenInvoicePayments } from "@/lib/services/payments";
import { ArrowLeft, Printer, Download, Edit, Phone, Mail, MapPin, CheckCircle, FileText, Calendar, DollarSign, RefreshCw } from "lucide-react";
import Link from "next/link";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

export default function InvoiceDetailPage() {
  const params = useParams();
  const invoiceId = params.id as string;

  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [returns, setReturns] = useState<Return[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCompanyHeader, setShowCompanyHeader] = useState(false);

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
    const element = document.getElementById('invoice-pdf-content');
    if (!element) return;
    
    // Hide buttons during capture if they are inside (they shouldn't be based on layout, but just in case)
    try {
      const canvas = await html2canvas(element, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Invoice-${invoice?.invoiceNo}.pdf`);
    } catch (e) {
      console.error(e);
      alert("Failed to generate PDF");
    }
  };

  if (loading) return <div className="p-12 flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>;
  if (!invoice) return <div className="p-12 text-center text-slate-500">Invoice not found.</div>;

  return (
    <div className="max-w-[1200px] mx-auto pb-20 space-y-6">
      
      {/* Top Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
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
        
        <div className="flex items-center gap-3 flex-wrap">
          <button 
            onClick={() => setShowCompanyHeader(!showCompanyHeader)}
            className={`px-3.5 py-2 border rounded-lg text-xs font-bold transition flex items-center ${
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
            className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition flex items-center"
          >
            <Edit className="w-4 h-4 mr-2" /> Edit
          </Link>
          <Link 
            href={`/returns/create?invoiceId=${invoice.id}`}
            className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition flex items-center"
          >
            <RefreshCw className="w-4 h-4 mr-2 text-primary" /> Return
          </Link>
          <button 
            onClick={handleDownloadPDF}
            className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition flex items-center"
          >
            <Download className="w-4 h-4 mr-2" /> PDF
          </button>
          <button 
            onClick={() => window.print()}
            className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition flex items-center"
          >
            <Printer className="w-4 h-4 mr-2" /> Print
          </button>
          {invoice.dueAmount > 0 && (
            <Link 
              href={`/payments/create?invoiceId=${invoice.id}&customerId=${invoice.customerId}`}
              className="px-6 py-2 bg-primary text-white rounded-lg text-sm font-bold hover:bg-[#003818] transition flex items-center shadow-md"
            >
              <DollarSign className="w-4 h-4 mr-2" /> Add Payment
            </Link>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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
      <div id="invoice-pdf-content" className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mt-6 relative print:border-none print:shadow-none">
        
        {/* Header */}
        <div className="p-8 md:p-10 border-b border-slate-200 flex flex-col md:flex-row justify-between items-start gap-8">
          
          {/* Company Details (2-Line Text Format) */}
          <div className="flex-1 space-y-1">
            {showCompanyHeader ? (
              <>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">Tailor Fashion</h1>
                <p className="text-slate-600 font-medium text-sm">
                  Tailor Fashion | No-123/9 - 2nd Cross Street, Pettah Colombo-11
                </p>
                <p className="text-slate-600 font-medium text-sm">
                  +92 300 1234567 | <a href="mailto:info@tailorfashion.com" className="text-primary hover:underline">info@tailorfashion.com</a>
                </p>
              </>
            ) : (
              <div className="p-3 border border-dashed border-slate-200 rounded-xl bg-slate-50/50 print:hidden text-xs text-slate-400">
                Company header removed by default (pre-printed stationery format). Click &quot;Company Name: Hidden&quot; above to show.
              </div>
            )}
          </div>

          <div className="w-full md:w-[450px]">
            <h2 className="text-5xl font-bold text-primary text-right mb-6 tracking-tight">INVOICE</h2>
            
            <div className="space-y-3">
              <div className="flex items-center">
                <div className="w-40 flex items-center justify-between text-slate-600 font-bold text-sm bg-primary/5 px-3 py-2 rounded-l-lg border border-r-0 border-primary/20">
                  <div className="flex items-center gap-2"><FileText className="w-4 h-4 text-primary" /> Invoice No.</div>
                  <span>:</span>
                </div>
                <div className="flex-1 flex px-3 py-2 border border-slate-300 rounded-r-lg bg-slate-50">
                  <span className="text-sm font-bold text-slate-900 w-full text-right">
                    {invoice.prefix}{invoice.invoiceNo}
                  </span>
                </div>
              </div>
              
              <div className="flex items-center">
                <div className="w-40 flex items-center justify-between text-slate-600 font-bold text-sm bg-primary/5 px-3 py-2 rounded-l-lg border border-r-0 border-primary/20">
                  <div className="flex items-center gap-2"><Calendar className="w-4 h-4 text-primary" /> Invoice Date</div>
                  <span>:</span>
                </div>
                <div className="flex-1 px-3 py-2 border border-slate-300 rounded-r-lg bg-slate-50">
                  <div className="text-sm font-medium text-slate-900 text-right">
                    {new Date(invoice.invoiceDate).toLocaleDateString()}
                  </div>
                </div>
              </div>
              
              <div className="flex items-center">
                <div className="w-40 flex items-center justify-between text-slate-600 font-bold text-sm bg-primary/5 px-3 py-2 rounded-l-lg border border-r-0 border-primary/20">
                  <div className="flex items-center gap-2"><Calendar className="w-4 h-4 text-primary" /> Due Date</div>
                  <span>:</span>
                </div>
                <div className="flex-1 px-3 py-2 border border-slate-300 rounded-r-lg bg-slate-50">
                  <div className="text-sm font-medium text-slate-900 text-right">
                    {invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString() : "Not set"}
                  </div>
                </div>
              </div>
              
              <div className="flex items-center">
                <div className="w-40 flex items-center justify-between text-slate-600 font-bold text-sm bg-primary/5 px-3 py-2 rounded-l-lg border border-r-0 border-primary/20">
                  <div className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-primary" /> Payment Terms</div>
                  <span>:</span>
                </div>
                <div className="flex-1 px-3 py-2 border border-slate-300 rounded-r-lg bg-slate-50">
                  <div className="text-sm font-medium text-slate-900 text-right">
                    {invoice.paymentTerms}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Customer */}
        <div className="p-8 md:p-10 border-b border-slate-200 bg-slate-50/50">
          <label className="block text-sm font-bold text-primary mb-3">Customer</label>
          <div className="flex flex-col md:flex-row gap-4 md:gap-16">
            <div>
              <h3 className="text-lg font-bold text-slate-900">{invoice.customerName}</h3>
            </div>
            <div className="space-y-2">
              {invoice.customerPhone && (
                <div className="flex items-center gap-3 text-sm text-slate-600">
                  <Phone className="w-4 h-4 text-primary" /> {invoice.customerPhone}
                </div>
              )}
              {invoice.customerEmail && (
                <div className="flex items-center gap-3 text-sm text-slate-600">
                  <Mail className="w-4 h-4 text-primary" /> {invoice.customerEmail}
                </div>
              )}
              {invoice.customerAddress && (
                <div className="flex items-center gap-3 text-sm text-slate-600">
                  <MapPin className="w-4 h-4 text-primary" /> {invoice.customerAddress}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Items */}
        <div className="p-8 md:p-10">
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-sm min-w-[700px]">
              <thead>
                <tr className="bg-primary text-white">
                  <th className="px-4 py-3 font-bold w-12 text-center">No.</th>
                  <th className="px-4 py-3 font-bold">Product</th>
                  <th className="px-4 py-3 font-bold">Code</th>
                  <th className="px-4 py-3 font-bold text-center">Qty</th>
                  <th className="px-4 py-3 font-bold text-right">Rate</th>
                  <th className="px-4 py-3 font-bold text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {invoice.items.map((item, index) => (
                  <tr key={index} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-4 text-center font-medium text-slate-500">{index + 1}</td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        {item.productImage && (
                          <img src={item.productImage} className="w-10 h-10 rounded border border-slate-200 object-cover" alt="Thumb" />
                        )}
                        <div>
                          <p className="font-bold text-slate-900">{item.productName}</p>
                          {item.description && <p className="text-xs text-slate-500 mt-0.5">{item.description}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 font-medium text-slate-700">{item.code}</td>
                    <td className="px-4 py-4 text-center font-medium text-slate-700">{item.qty} {item.unit}</td>
                    <td className="px-4 py-4 text-right font-medium text-slate-700">Rs. {item.rate.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                    <td className="px-4 py-4 text-right font-bold text-primary">Rs. {item.amount.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Totals & Notes */}
        <div className="p-8 md:p-10 border-t border-slate-200 bg-slate-50 flex flex-col lg:flex-row gap-10">
          <div className="flex-1 space-y-6">
            {invoice.notes && (
              <div>
                <label className="block text-sm font-bold text-slate-900 mb-2">Notes</label>
                <p className="text-sm text-slate-600 bg-white p-4 rounded-xl border border-slate-200">{invoice.notes}</p>
              </div>
            )}
            <div>
              <label className="block text-sm font-bold text-slate-900 mb-2 text-primary">Payment Method</label>
              <div className="bg-white p-4 rounded-xl border border-slate-200 inline-flex items-center gap-2">
                <span className="capitalize font-bold text-slate-900">{invoice.paymentMethod}</span>
                {invoice.paymentMethod === 'bank' && <span className="text-sm text-slate-500">- {invoice.bankName}</span>}
                {invoice.paymentMethod === 'cheque' && <span className="text-sm text-slate-500">- Chq: {invoice.chequeNumber}</span>}
              </div>
            </div>
          </div>

          <div className="w-full lg:w-[400px]">
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
              <div className="p-6 space-y-4 text-sm font-medium text-slate-700">
                <div className="flex justify-between items-center">
                  <span>Sub Total</span>
                  <span className="font-bold text-slate-900">Rs. {invoice.subTotal.toLocaleString(undefined, {minimumFractionDigits:2})}</span>
                </div>
                {invoice.discountAmount > 0 && (
                  <div className="flex justify-between items-center text-danger">
                    <span>Discount ({invoice.discountType === 'percentage' ? `${invoice.discountValue}%` : 'Rs'})</span>
                    <span>- Rs. {invoice.discountAmount.toLocaleString(undefined, {minimumFractionDigits:2})}</span>
                  </div>
                )}
                <div className="pt-4 border-t border-slate-200 flex justify-between items-center text-base">
                  <span className="font-bold text-slate-900">Total</span>
                  <span className="text-xl font-bold text-slate-900">Rs. {invoice.total.toLocaleString(undefined, {minimumFractionDigits:2})}</span>
                </div>
                {invoice.paidAmount > 0 && (
                  <div className="flex justify-between items-center text-success">
                    <span>Paid</span>
                    <span>- Rs. {invoice.paidAmount.toLocaleString(undefined, {minimumFractionDigits:2})}</span>
                  </div>
                )}
              </div>
              <div className="bg-primary/5 p-6 border-t border-primary/10 flex justify-between items-center">
                <span className="text-sm font-bold text-primary">Amount Due</span>
                <span className="text-3xl font-black text-primary">Rs. {invoice.dueAmount.toLocaleString(undefined, {minimumFractionDigits:2})}</span>
              </div>
            </div>
          </div>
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

    </div>
  );
}
