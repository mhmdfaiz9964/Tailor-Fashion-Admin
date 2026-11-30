"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { 
  ArrowLeft, Download, Printer, Share2, Edit, Trash2, 
  ArrowDownLeft, ArrowUpRight, Building2, User,
  Landmark, CreditCard, Wallet, Calendar, FileText,
  Eye, EyeOff
} from "lucide-react";
import { Payment, BankAccount } from "@/types";
import { getPayment, deletePayment } from "@/lib/services/payments";
import { listenBanks } from "@/lib/services/banks";
import { numberToWords } from "@/lib/utils/numberToWords";
import { generatePaymentVoucherPdf } from "@/lib/utils/generatePaymentVoucherPdf";

export default function PaymentShowPage() {
  const params = useParams();
  const router = useRouter();
  const paymentId = params.id as string;

  const [payment, setPayment] = useState<Payment | null>(null);
  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [showCompanyHeader, setShowCompanyHeader] = useState(false);

  useEffect(() => {
    if (!paymentId) return;

    let isMounted = true;
    getPayment(paymentId).then((data) => {
      if (isMounted) {
        setPayment(data);
        setLoading(false);
      }
    });

    const unsubBanks = listenBanks(setBanks);
    return () => {
      isMounted = false;
      unsubBanks();
    };
  }, [paymentId]);

  if (loading) {
    return (
      <div className="p-16 flex flex-col justify-center items-center text-slate-500 gap-3">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        <p className="text-sm font-medium">Loading payment voucher details...</p>
      </div>
    );
  }

  if (!payment) {
    return (
      <div className="max-w-xl mx-auto p-12 text-center bg-white rounded-2xl border border-slate-200 mt-8 space-y-4">
        <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto">
          <FileText className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Payment Record Not Found</h2>
        <p className="text-sm text-slate-500">The requested payment ID does not exist or may have been removed.</p>
        <Link
          href="/payments"
          className="inline-flex items-center px-4 py-2 bg-primary text-white rounded-xl text-sm font-bold hover:bg-[#003818] transition"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Payments
        </Link>
      </div>
    );
  }

  const isPaymentIn = payment.paymentType === "in" || (!payment.paymentType && payment.partyType === "customer");
  const voucherNo = `VOUC-${payment.id?.slice(-8).toUpperCase() || "NEW"}`;
  const amount = Number(payment.amount) || 0;
  const amountInWords = numberToWords(amount);
  const matchedBank = banks.find((b) => b.id === payment.bankId);
  const bankName = matchedBank ? `${matchedBank.name} (${matchedBank.bankName})` : undefined;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = () => {
    generatePaymentVoucherPdf(payment, bankName, showCompanyHeader);
  };

  const handleShareWhatsApp = () => {
    const typeLabel = isPaymentIn ? "Receipt" : "Payment Voucher";
    const partyLabel = isPaymentIn ? "Received from" : "Paid to";
    const dateStr = payment.paymentDate ? new Date(payment.paymentDate).toLocaleDateString("en-GB") : "-";
    const message = `*TAILOR FASHION - Official ${typeLabel}*\n\n` +
      `*Voucher No:* ${voucherNo}\n` +
      `*Date:* ${dateStr}\n` +
      `*${partyLabel}:* ${payment.partyName}\n` +
      `*Amount:* Rs. ${amount.toLocaleString()} (${amountInWords})\n` +
      `*Method:* ${payment.paymentMethod?.toUpperCase()}${payment.chequeNumber ? ` (Cheque #${payment.chequeNumber})` : ""}\n` +
      (payment.reference ? `*Reference:* ${payment.reference}\n` : "") +
      (payment.invoiceId ? `*Invoice Ref:* ${payment.invoiceId}\n` : "") +
      `\n_Proof of payment successfully recorded._`;

    const encoded = encodeURIComponent(message);
    window.open(`https://api.whatsapp.com/send?text=${encoded}`, "_blank");
  };

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to delete this payment of Rs. ${amount.toLocaleString()}? This will restore party & invoice balances.`)) {
      return;
    }
    setDeleting(true);
    try {
      await deletePayment(payment);
      router.push("/payments");
    } catch (err) {
      console.error(err);
      alert("Failed to delete payment.");
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      {/* Top Controls Header (Hidden in Print) */}
      <div className="print:hidden flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm">
        <div className="flex items-center gap-3">
          <Link
            href="/payments"
            className="p-2.5 border border-slate-200 rounded-xl hover:bg-slate-50 transition text-slate-600 hover:text-slate-900 shadow-2xs"
            title="Back to Payments"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center flex-wrap gap-2">
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Payment Voucher
              </h2>
              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black uppercase tracking-wider ${
                isPaymentIn
                  ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                  : "bg-rose-100 text-rose-800 border border-rose-200"
              }`}>
                {isPaymentIn ? <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-700" /> : <ArrowUpRight className="w-3.5 h-3.5 text-rose-700" />}
                {isPaymentIn ? "Receipt (IN)" : "Disbursement (OUT)"}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-mono mt-0.5">{voucherNo}</p>
          </div>
        </div>

        {/* Action Buttons: Responsive Grid on Mobile, Flex on Desktop */}
        <div className="grid grid-cols-2 sm:flex sm:items-center sm:flex-wrap gap-2 w-full md:w-auto">
          {/* Company Info Toggle for Pre-printed Letterhead */}
          <button
            type="button"
            onClick={() => setShowCompanyHeader(!showCompanyHeader)}
            className="px-3 py-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 transition flex items-center justify-center gap-1.5 shadow-2xs"
            title="Toggle company header for pre-printed letterhead"
          >
            {showCompanyHeader ? <Eye className="w-3.5 h-3.5 text-emerald-600" /> : <EyeOff className="w-3.5 h-3.5 text-slate-400" />}
            <span>{showCompanyHeader ? "Company: On" : "Company: Off"}</span>
          </button>

          <button
            onClick={handleDownloadPdf}
            className="px-3.5 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition flex items-center justify-center shadow-xs"
          >
            <Download className="w-4 h-4 mr-1.5" />
            PDF
          </button>
          
          <button
            onClick={handlePrint}
            className="px-3.5 py-2.5 bg-white border border-slate-300 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 transition flex items-center justify-center shadow-xs"
          >
            <Printer className="w-4 h-4 mr-1.5" />
            Print
          </button>

          <button
            onClick={handleShareWhatsApp}
            className="px-3.5 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition flex items-center justify-center shadow-xs"
          >
            <Share2 className="w-4 h-4 mr-1.5" />
            WhatsApp
          </button>

          <Link
            href={`/payments/${payment.id}/edit`}
            className="px-3.5 py-2.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-xl text-xs font-bold hover:bg-blue-100 transition flex items-center justify-center"
          >
            <Edit className="w-4 h-4 mr-1.5" />
            Edit
          </Link>

          <button
            onClick={handleDelete}
            disabled={deleting}
            className="col-span-2 sm:col-span-1 px-3 py-2.5 border border-rose-200 text-rose-600 hover:bg-rose-50 rounded-xl text-xs font-bold transition flex items-center justify-center disabled:opacity-50"
            title="Delete Payment"
          >
            {deleting ? (
              <span className="w-4 h-4 border-2 border-rose-600 border-t-transparent rounded-full animate-spin"></span>
            ) : (
              <>
                <Trash2 className="w-4 h-4 sm:mr-0 mr-1.5" />
                <span className="sm:hidden">Delete Voucher</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Printable Voucher Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden p-6 sm:p-10 print:p-0 print:border-none print:shadow-none space-y-6">
        {/* Voucher Header */}
        {showCompanyHeader ? (
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pb-6 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-2.5 mb-1">
                <div className="w-8 h-8 rounded-lg bg-primary text-white flex items-center justify-center font-black text-sm">
                  TF
                </div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">TAILOR FASHION</h1>
              </div>
              <p className="text-xs text-slate-500 font-medium">Trimming Store & Wholesale Garment Accessories</p>
              <p className="text-xs text-slate-400 mt-0.5">Colombo, Sri Lanka | Official Proof of Payment</p>
            </div>

            <div className="sm:text-right bg-slate-50 sm:bg-transparent p-4 sm:p-0 rounded-xl w-full sm:w-auto border sm:border-none border-slate-200">
              <span className={`inline-block px-3 py-1 rounded-md text-xs font-black uppercase tracking-wider mb-2 ${
                isPaymentIn ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
              }`}>
                {isPaymentIn ? "Official Receipt Voucher" : "Official Payment Voucher"}
              </span>
              <div className="text-sm font-mono font-bold text-slate-900">
                Voucher #: <span className="text-primary">{voucherNo}</span>
              </div>
              <div className="text-xs text-slate-500 mt-1 flex items-center sm:justify-end gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                Date: {payment.paymentDate ? new Date(payment.paymentDate).toLocaleDateString("en-GB") : "-"}
              </div>
            </div>
          </div>
        ) : (
          <div>
            {/* Clean Letterhead space */}
            <div className="h-24 sm:h-28 w-full" aria-hidden="true" />

            {/* Centered Document Header */}
            <div className="text-center space-y-1.5 pb-6 border-b-2 border-slate-900">
              <span className={`inline-block px-3.5 py-1 rounded-md text-xs font-black uppercase tracking-wider ${
                isPaymentIn ? "bg-emerald-100 text-emerald-800 border border-emerald-300" : "bg-rose-100 text-rose-800 border border-rose-300"
              }`}>
                {isPaymentIn ? "Official Receipt Voucher" : "Official Payment Voucher"}
              </span>
              <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1 text-xs">
                <div>
                  <span className="text-slate-500 font-medium">Voucher #: </span>
                  <span className="font-mono font-bold text-slate-900 text-sm">{voucherNo}</span>
                </div>
                <div>
                  <span className="text-slate-500 font-medium">Date: </span>
                  <span className="font-bold text-slate-800">
                    {payment.paymentDate ? new Date(payment.paymentDate).toLocaleDateString("en-GB") : "-"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Voucher Details Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50/70 p-5 rounded-2xl border border-slate-200/70">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              {isPaymentIn ? "Received From" : "Paid To"}
            </span>
            <div className="flex items-center gap-2">
              {payment.partyType === "customer" ? (
                <User className="w-5 h-5 text-emerald-600" />
              ) : (
                <Building2 className="w-5 h-5 text-blue-600" />
              )}
              <h3 className="text-lg font-bold text-slate-900">{payment.partyName}</h3>
            </div>
            <div className="mt-2 text-xs text-slate-500 space-y-0.5">
              <p>Type: <span className="font-semibold text-slate-700 uppercase">{payment.partyType || "Customer"}</span></p>
              {payment.partyId && <p className="font-mono text-[10px]">ID: {payment.partyId}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Transaction Reference
              </span>
              <p className="text-sm font-semibold text-slate-800 font-mono">
                {payment.reference || "Direct Settlement"}
              </p>
            </div>
            {payment.invoiceId && (
              <p className="text-xs text-slate-600">
                Settled Against Invoice: <Link href={`/sales`} className="font-mono font-bold text-primary hover:underline">#{payment.invoiceId}</Link>
              </p>
            )}
            {payment.purchaseId && (
              <p className="text-xs text-slate-600">
                Settled Against Bill: <Link href={`/purchases`} className="font-mono font-bold text-primary hover:underline">#{payment.purchaseId}</Link>
              </p>
            )}
            {payment.category && (
              <p className="text-xs text-slate-500">
                Category: <span className="font-medium text-slate-700">{payment.category}</span>
              </p>
            )}
          </div>
        </div>

        {/* Financial Amount Banner */}
        <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 block mb-0.5">
              Total Amount {isPaymentIn ? "Received" : "Paid"}
            </span>
            <div className="text-3xl sm:text-4xl font-black text-emerald-900 tracking-tight font-mono">
              Rs. {amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <p className="text-xs font-medium text-emerald-800/80 mt-1 italic">
              Amount in words: {amountInWords}
            </p>
          </div>

          <div className="flex items-center gap-3 bg-white px-4 py-2.5 rounded-xl border border-emerald-200 shadow-2xs self-stretch sm:self-auto justify-center">
            {payment.paymentMethod === "bank" ? (
              <Landmark className="w-5 h-5 text-emerald-700" />
            ) : payment.paymentMethod === "cheque" ? (
              <CreditCard className="w-5 h-5 text-emerald-700" />
            ) : (
              <Wallet className="w-5 h-5 text-emerald-700" />
            )}
            <div className="text-left">
              <p className="text-[10px] uppercase font-bold text-slate-400">Payment Mode</p>
              <p className="text-xs font-black text-slate-800 uppercase tracking-wider">
                {payment.paymentMethod || "CASH"}
              </p>
            </div>
          </div>
        </div>

        {/* Extra Mode Specific Details (Bank / Cheque) */}
        {(payment.paymentMethod === "bank" || payment.paymentMethod === "cheque") && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs">
            {payment.paymentMethod === "bank" && (
              <div>
                <span className="font-bold text-slate-500 uppercase text-[10px] block mb-0.5">Company Bank Account</span>
                <p className="font-bold text-slate-800">{bankName || "Designated Company Account"}</p>
                {payment.bankId && <p className="text-slate-400 font-mono text-[10px]">A/C ID: {payment.bankId}</p>}
              </div>
            )}
            {payment.paymentMethod === "cheque" && (
              <div>
                <span className="font-bold text-slate-500 uppercase text-[10px] block mb-0.5">Cheque Information</span>
                <p className="font-bold text-slate-800 font-mono">Cheque Number: {payment.chequeNumber || "N/A"}</p>
                <p className="text-slate-500 text-[11px]">Recorded in Cheque Registry</p>
              </div>
            )}
          </div>
        )}

        {/* Notes & Remarks */}
        <div className="space-y-1.5 pt-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Notes / Narration
          </span>
          <p className="text-sm text-slate-700 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
            {payment.note?.trim() || "No additional remarks. Ledger balances have been credited/debited accurately."}
          </p>
        </div>

        {/* Signatures Section */}
        <div className="pt-12 grid grid-cols-3 gap-6 text-center">
          <div>
            <div className="border-b border-slate-300 pb-2 mb-1.5"></div>
            <p className="text-xs font-bold text-slate-800 uppercase tracking-wider">Prepared By</p>
            <p className="text-[10px] text-slate-400">Cashier / Entry Operator</p>
          </div>
          <div>
            <div className="border-b border-slate-300 pb-2 mb-1.5"></div>
            <p className="text-xs font-bold text-slate-800 uppercase tracking-wider">Checked & Verified</p>
            <p className="text-[10px] text-slate-400">Accounts Department</p>
          </div>
          <div>
            <div className="border-b border-slate-300 pb-2 mb-1.5"></div>
            <p className="text-xs font-bold text-slate-800 uppercase tracking-wider">Receiver Signature</p>
            <p className="text-[10px] text-slate-400">Party / Authorized Payee</p>
          </div>
        </div>

        {/* Footer Disclaimer (Only if company header enabled) */}
        {showCompanyHeader && (
          <div className="pt-6 border-t border-slate-100 text-center">
            <p className="text-[11px] text-slate-400">
              This is a computer-generated voucher and serves as official proof of payment.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
