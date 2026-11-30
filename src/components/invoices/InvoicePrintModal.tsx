"use client";

import { useState, useRef } from "react";
import { X, Printer, Download, FileText, Receipt, Eye, EyeOff } from "lucide-react";
import A4InvoiceTemplate, { PrintableInvoiceData } from "./A4InvoiceTemplate";
import ThermalReceiptTemplate from "./ThermalReceiptTemplate";
import { printIsolatedElement, downloadA4InvoicePDF, downloadThermalReceiptPDF } from "@/lib/printUtils";
import toast from "react-hot-toast";

interface InvoicePrintModalProps {
  invoice: PrintableInvoiceData;
  initialFormat?: "a4" | "thermal";
  onClose: () => void;
}

export default function InvoicePrintModal({
  invoice,
  initialFormat = "a4",
  onClose,
}: InvoicePrintModalProps) {
  const [format, setFormat] = useState<"a4" | "thermal">(initialFormat);
  const [showCompanyHeader, setShowCompanyHeader] = useState<boolean>(
    invoice.showCompanyHeader !== undefined ? invoice.showCompanyHeader : false
  );
  const [downloading, setDownloading] = useState(false);

  const a4Ref = useRef<HTMLDivElement>(null);
  const thermalRef = useRef<HTMLDivElement>(null);

  const fullInvoiceNo = `${invoice.prefix || "INV-"}${invoice.invoiceNo}`;

  // Print Action
  const handlePrint = () => {
    const targetRef = format === "a4" ? a4Ref : thermalRef;
    if (!targetRef.current) return;
    printIsolatedElement(targetRef.current.innerHTML, format, `Invoice-${fullInvoiceNo}`);
  };

  // PDF Download Action
  const handleDownloadPDF = async () => {
    const targetRef = format === "a4" ? a4Ref : thermalRef;
    if (!targetRef.current) return;

    setDownloading(true);
    try {
      if (format === "a4") {
        await downloadA4InvoicePDF(targetRef.current, `Invoice-${fullInvoiceNo}.pdf`);
      } else {
        await downloadThermalReceiptPDF(targetRef.current, `Receipt-${fullInvoiceNo}.pdf`);
      }
      toast.success(`${format.toUpperCase()} PDF downloaded successfully!`);
    } catch (e) {
      console.error(e);
      toast.error(`Failed to download ${format.toUpperCase()} PDF`);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[94vh] flex flex-col overflow-hidden border border-slate-200">
        
        {/* Top Control Bar */}
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
              {format === "a4" ? <FileText className="w-5 h-5" /> : <Receipt className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="font-black text-slate-900 text-sm sm:text-base leading-tight">
                Print & Export Invoice #{fullInvoiceNo}
              </h3>
              <p className="text-[11px] text-slate-500">
                Choose format below &bull; Isolated zero-bleed printing
              </p>
            </div>
          </div>

          {/* Format Selector Tabs */}
          <div className="flex items-center bg-slate-200/80 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setFormat("a4")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                format === "a4"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <FileText className="w-3.5 h-3.5 text-blue-600" />
              <span>A4 Invoice</span>
            </button>
            <button
              type="button"
              onClick={() => setFormat("thermal")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                format === "thermal"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Receipt className="w-3.5 h-3.5 text-emerald-600" />
              <span>Thermal Receipt (80mm)</span>
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            {format === "a4" && (
              <button
                type="button"
                onClick={() => setShowCompanyHeader(!showCompanyHeader)}
                className="px-3 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 transition flex items-center gap-1.5"
                title="Toggle company header for pre-printed letterhead"
              >
                {showCompanyHeader ? <Eye className="w-3.5 h-3.5 text-emerald-600" /> : <EyeOff className="w-3.5 h-3.5 text-slate-400" />}
                <span className="hidden sm:inline">{showCompanyHeader ? "Company Info: Visible" : "Company Info: Hidden"}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleDownloadPDF}
              disabled={downloading}
              className="px-3.5 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 transition flex items-center gap-1.5 shadow-xs disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{downloading ? "Exporting..." : "PDF"}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 bg-primary text-white rounded-xl text-xs font-bold hover:bg-[#003818] transition flex items-center gap-1.5 shadow-md"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print {format.toUpperCase()}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-slate-200/70 text-slate-600 hover:bg-slate-300 flex items-center justify-center transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Interactive Preview Canvas */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-slate-200/60 flex justify-center items-start">
          {format === "a4" ? (
            <div className="bg-white shadow-2xl rounded-sm border border-slate-300/80 w-full max-w-[210mm] transition-all">
              <div ref={a4Ref}>
                <A4InvoiceTemplate
                  invoice={invoice}
                  showCompanyHeader={showCompanyHeader}
                />
              </div>
            </div>
          ) : (
            <div className="bg-white shadow-2xl rounded-sm border border-slate-300/80 transition-all my-2">
              <div ref={thermalRef}>
                <ThermalReceiptTemplate invoice={invoice} />
              </div>
            </div>
          )}
        </div>

        {/* Footer Notes */}
        <div className="px-5 py-2.5 bg-white border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <span>
            {format === "a4"
              ? "A4 Format: Full page sheet with customer info, line items, bank details & signatures."
              : "Thermal Format: 80mm continuous roll receipt with clean barcode, cashier info & itemized prices."}
          </span>
          <span className="font-semibold text-primary">
            {format === "a4" ? "Standard A4 (210 × 297 mm)" : "80mm Thermal Tape"}
          </span>
        </div>
      </div>
    </div>
  );
}
