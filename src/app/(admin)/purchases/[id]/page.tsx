"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Purchase, Supplier } from "@/types";
import { listenPurchase, deletePurchase } from "@/lib/services/purchases";
import { listenSuppliers } from "@/lib/services/suppliers";
import { 
  ArrowLeft, Printer, Download, Edit, Trash2, 
  Briefcase, AlertTriangle, Loader2 
} from "lucide-react";
import Link from "next/link";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import toast from "react-hot-toast";

export default function PurchaseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const purchaseId = params.id as string;

  const [purchase, setPurchase] = useState<Purchase | null>(null);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteModal, setDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!purchaseId) return;

    const unsubPur = listenPurchase(purchaseId, (p) => {
      setPurchase(p);
      setLoading(false);
    });
    const unsubSupps = listenSuppliers(setSuppliers);

    return () => {
      unsubPur();
      unsubSupps();
    };
  }, [purchaseId]);

  const supplier = suppliers.find((s) => s.id === purchase?.supplierId) || null;

  const handleDownloadPDF = async () => {
    const element = document.getElementById("purchase-pdf-content");
    if (!element) return;
    try {
      const canvas = await html2canvas(element, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Purchase-Bill-${purchase?.purchaseNo}.pdf`);
    } catch (e) {
      console.error(e);
      toast.error("Failed to generate PDF");
    }
  };

  const handleDelete = async () => {
    if (!purchase) return;
    setDeleting(true);
    try {
      await deletePurchase(purchase);
      toast.success("Purchase bill deleted and product stock reverted.");
      router.push("/purchases");
    } catch (err: unknown) {
      console.error(err);
      const msg = err instanceof Error ? err.message : "Failed to delete purchase";
      toast.error(msg);
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-16 flex flex-col items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
        <p className="text-xs text-slate-500 font-medium mt-3">Loading purchase details...</p>
      </div>
    );
  }

  if (!purchase) {
    return (
      <div className="p-12 text-center text-slate-500 max-w-md mx-auto">
        <Briefcase className="w-12 h-12 text-slate-300 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-slate-800">Purchase Bill Not Found</h3>
        <p className="text-xs text-slate-400 mt-1">This purchase bill does not exist or has been deleted.</p>
        <Link
          href="/purchases"
          className="mt-4 inline-flex items-center px-4 py-2 bg-primary text-white text-xs font-bold rounded-xl"
        >
          Back to Purchases
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1100px] mx-auto pb-20 space-y-6">
      {/* Top Header Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/purchases"
            className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 transition"
          >
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                Bill {purchase.purchaseNo}
              </h1>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${
                purchase.status === "Paid" ? "bg-emerald-100 text-emerald-800" :
                purchase.status === "Partial" ? "bg-blue-100 text-blue-800" : "bg-amber-100 text-amber-800"
              }`}>
                {purchase.status}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">Supplier: {purchase.supplierName}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 print:hidden">
          <Link
            href={`/purchases/${purchase.id}/edit`}
            className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 transition flex items-center gap-1.5 shadow-sm"
          >
            <Edit className="w-4 h-4" /> Edit
          </Link>
          <button
            onClick={handleDownloadPDF}
            className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 transition flex items-center gap-1.5 shadow-sm"
          >
            <Download className="w-4 h-4" /> PDF
          </button>
          <button
            onClick={() => window.print()}
            className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 transition flex items-center gap-1.5 shadow-sm"
          >
            <Printer className="w-4 h-4" /> Print
          </button>
          <button
            onClick={() => setDeleteModal(true)}
            className="px-4 py-2 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-bold hover:bg-rose-100 transition flex items-center gap-1.5"
          >
            <Trash2 className="w-4 h-4" /> Delete
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold uppercase text-slate-500 block mb-1">Total Bill Amount</span>
          <p className="text-2xl font-black text-slate-900">
            Rs. {purchase.grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold uppercase text-emerald-700 block mb-1">Settled / Paid</span>
          <p className="text-2xl font-black text-emerald-700">
            Rs. {purchase.paidAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold uppercase text-rose-700 block mb-1">Outstanding Payable</span>
          <p className="text-2xl font-black text-rose-600">
            Rs. {purchase.dueAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
        </div>
      </div>

      {/* Printable Purchase Bill Container */}
      <div
        id="purchase-pdf-content"
        className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden print:border-none print:shadow-none"
      >
        {/* Bill Header */}
        <div className="p-8 border-b border-slate-200 flex flex-col md:flex-row justify-between items-start gap-6 bg-slate-50/40">
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Tailor Fashion</h2>
            <p className="text-xs text-slate-500 font-medium mt-1">
              No-123/9 - 2nd Cross Street, Pettah Colombo-11
            </p>
            <p className="text-xs text-slate-500 font-medium">
              Phone: +92 300 1234567 | info@tailorfashion.com
            </p>
          </div>

          <div className="text-left md:text-right space-y-1">
            <span className="text-3xl font-black text-primary block tracking-tight">PURCHASE BILL</span>
            <p className="text-sm font-mono font-bold text-slate-900">Bill No: {purchase.purchaseNo}</p>
            <p className="text-xs text-slate-500">Date: {new Date(purchase.purchaseDate).toLocaleDateString()}</p>
            <p className="text-xs text-slate-500 capitalize">Payment Method: {purchase.paymentMethod}</p>
            {purchase.chequeNumber && (
              <p className="text-xs text-slate-500">Cheque No: {purchase.chequeNumber}</p>
            )}
          </div>
        </div>

        {/* Supplier Info */}
        <div className="p-6 border-b border-slate-200 bg-white">
          <label className="block text-xs font-bold text-primary uppercase tracking-wider mb-2">Vendor / Supplier</label>
          <div className="flex flex-col sm:flex-row justify-between gap-4">
            <div>
              <p className="text-base font-bold text-slate-900">{purchase.supplierName}</p>
              {supplier?.companyName && supplier.companyName !== purchase.supplierName && (
                <p className="text-xs text-slate-600">{supplier.companyName}</p>
              )}
            </div>
            {supplier && (
              <div className="text-xs text-slate-600 space-y-0.5 sm:text-right">
                {supplier.phone && <p>Phone: {supplier.phone}</p>}
                {supplier.email && <p>Email: {supplier.email}</p>}
                {supplier.address && <p>Address: {supplier.address}</p>}
              </div>
            )}
          </div>
        </div>

        {/* Items Table */}
        <div className="p-6">
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs whitespace-nowrap">
              <thead className="bg-primary text-white font-semibold">
                <tr>
                  <th className="px-4 py-3 w-10 text-center">#</th>
                  <th className="px-4 py-3">Product Name</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3 text-center">Quantity</th>
                  <th className="px-4 py-3 text-right">Cost Rate</th>
                  <th className="px-4 py-3 text-right">Total Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800">
                {purchase.items?.map((item, idx) => (
                  <tr key={item.id || idx} className="hover:bg-slate-50">
                    <td className="px-4 py-3.5 text-center text-slate-400 font-bold">{idx + 1}</td>
                    <td className="px-4 py-3.5 font-bold text-slate-900">{item.description || "Product"}</td>
                    <td className="px-4 py-3.5 text-slate-500">{item.description || "-"}</td>
                    <td className="px-4 py-3.5 text-center font-bold text-slate-900">{item.qty}</td>
                    <td className="px-4 py-3.5 text-right font-medium">Rs. {Number(item.rate || 0).toLocaleString()}</td>
                    <td className="px-4 py-3.5 text-right font-black text-slate-900">
                      Rs. {Number(item.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Totals & Notes */}
        <div className="p-6 border-t border-slate-200 bg-slate-50/50 flex flex-col md:flex-row justify-between gap-6">
          <div className="flex-1 space-y-2">
            {purchase.note && (
              <div>
                <span className="text-xs font-bold text-slate-500 uppercase block mb-1">Notes</span>
                <p className="text-xs text-slate-700 bg-white p-3 rounded-xl border border-slate-200">
                  {purchase.note}
                </p>
              </div>
            )}
          </div>

          <div className="w-full md:w-80 bg-white p-5 rounded-xl border border-slate-200 space-y-2.5 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal:</span>
              <span className="font-bold text-slate-900">Rs. {purchase.subtotal.toLocaleString()}</span>
            </div>
            {purchase.discountAmount > 0 && (
              <div className="flex justify-between text-rose-600 font-semibold">
                <span>Discount:</span>
                <span>- Rs. {purchase.discountAmount.toLocaleString()}</span>
              </div>
            )}
            <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-black text-slate-900">
              <span>Grand Total:</span>
              <span>Rs. {purchase.grandTotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-emerald-700 font-bold">
              <span>Paid:</span>
              <span>- Rs. {purchase.paidAmount.toLocaleString()}</span>
            </div>
            <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-black text-rose-600">
              <span>Due Balance:</span>
              <span>Rs. {purchase.dueAmount.toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-slate-100 text-center animate-in fade-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-1">Delete Purchase Bill</h3>
            <p className="text-xs text-slate-500 mb-4">
              Are you sure you want to delete <strong className="text-slate-800">{purchase.purchaseNo}</strong>?
              <span className="block mt-2 text-rose-700 bg-rose-50 p-2 rounded-lg border border-rose-200 text-left font-medium">
                ⚠️ Inventory will be decremented by the quantities in this bill, and supplier balances will be reverted.
              </span>
            </p>

            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setDeleteModal(false)}
                disabled={deleting}
                className="px-4 py-2 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 transition w-full"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="px-4 py-2 bg-rose-600 text-white rounded-xl text-sm font-bold hover:bg-rose-700 transition flex items-center justify-center gap-2 shadow-sm w-full disabled:opacity-50"
              >
                {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
