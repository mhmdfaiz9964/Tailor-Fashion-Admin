"use client";

import React from "react";

export interface PrintableItem {
  id?: string;
  productName?: string;
  name?: string;
  code?: string;
  productCode?: string;
  qty: number;
  unit?: string;
  rate: number;
  amount: number;
  description?: string;
}

export interface PrintableInvoiceData {
  id?: string;
  invoiceNo: string;
  prefix?: string;
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  customerAddress?: string;
  invoiceDate?: string | number | Date;
  date?: string;
  dueDate?: string | number | Date;
  paymentTerms?: string;
  items: PrintableItem[];
  subTotal?: number;
  discount?: number;
  discountAmount?: number;
  total: number;
  paidAmount: number;
  dueAmount?: number;
  changeAmount?: number;
  paymentMethod?: string;
  bankName?: string;
  chequeNumber?: string;
  chequeNo?: string;
  chequeBank?: string;
  notes?: string;
  status?: string;
  showCompanyHeader?: boolean;
}

interface A4InvoiceTemplateProps {
  invoice: PrintableInvoiceData;
  showCompanyHeader?: boolean;
  className?: string;
}

export default function A4InvoiceTemplate({
  invoice,
  showCompanyHeader = false,
  className = "",
}: A4InvoiceTemplateProps) {
  const fullInvoiceNo = `${invoice.prefix || "INV-"}${invoice.invoiceNo}`;
  const subtotal = Number(invoice.subTotal || invoice.total) || 0;
  const discount = Number(invoice.discountAmount || (invoice as any).discount || 0); // eslint-disable-line @typescript-eslint/no-explicit-any
  const grandTotal = Number(invoice.total) || 0;
  const paid = Number(invoice.paidAmount) || 0;
  const due = Number(invoice.dueAmount !== undefined ? invoice.dueAmount : Math.max(0, grandTotal - paid));

  const formatSafeDate = (d: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    if (!d) return "-";
    try {
      const parsed = new Date(d);
      return isNaN(parsed.getTime()) ? String(d) : parsed.toLocaleDateString("en-GB");
    } catch {
      return String(d);
    }
  };

  const invoiceDate = formatSafeDate(invoice.invoiceDate || (invoice as any).date || new Date()); // eslint-disable-line @typescript-eslint/no-explicit-any
  const dueDate = invoice.dueDate ? formatSafeDate(invoice.dueDate) : null;
  const method = (invoice.paymentMethod || "cash").toUpperCase();
  const status = (invoice.status || (due <= 0 ? "paid" : paid > 0 ? "partial" : "pending")).toLowerCase();

  return (
    <div
      className={`bg-white text-slate-800 p-8 sm:p-12 max-w-[210mm] mx-auto min-h-[297mm] flex flex-col justify-between text-[13px] leading-relaxed select-text font-sans ${className}`}
      style={{
        boxSizing: "border-box",
      }}
    >
      {/* Top Header Section */}
      <div className="space-y-6">
        {showCompanyHeader ? (
          /* Mode 1: Company Header ENABLED (Standard Print with Full Brand & Right-Aligned Meta) */
          <div className="flex flex-row justify-between items-start gap-6 border-b-2 border-slate-900 pb-6">
            <div className="flex-1 space-y-1">
              <div className="flex items-center gap-2 mb-1">
                <div className="w-8 h-8 rounded-lg bg-[#004b21] flex items-center justify-center text-white font-black text-base shadow-sm">
                  TF
                </div>
                <span className="text-2xl font-black tracking-tight text-[#004b21] uppercase">
                  TAILOR FASHION
                </span>
              </div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Premium Fabrics & Bespoke Tailoring
              </p>
              <div className="text-xs text-slate-600 space-y-0.5 pt-1">
                <p>No. 123/9, 2nd Cross Street, Pettah, Colombo-11, Sri Lanka</p>
                <p>
                  <span className="font-semibold text-slate-700">Tel:</span> +94 11 234 5678 / +94 77 123 4567
                  {" "}&bull;{" "}
                  <span className="font-semibold text-slate-700">Email:</span> billing@tailorfashion.com
                </p>
                <p className="text-[11px] text-slate-400">BRN: PV-00294819 &bull; Tax Reg: 10482910-7000</p>
              </div>
            </div>

            <div className="text-right shrink-0">
              <h1 className="text-3xl font-black tracking-wider text-slate-900 uppercase mb-2">
                INVOICE
              </h1>
              <div className="space-y-1 text-xs">
                <div className="flex items-center justify-end gap-2">
                  <span className="text-slate-500 font-medium">Invoice No:</span>
                  <span className="font-mono font-bold text-slate-900 text-sm">{fullInvoiceNo}</span>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <span className="text-slate-500 font-medium">Date:</span>
                  <span className="font-bold text-slate-800">{invoiceDate}</span>
                </div>
                {dueDate && (
                  <div className="flex items-center justify-end gap-2">
                    <span className="text-slate-500 font-medium">Due Date:</span>
                    <span className="font-bold text-slate-800">{dueDate}</span>
                  </div>
                )}
                {invoice.paymentTerms && (
                  <div className="flex items-center justify-end gap-2">
                    <span className="text-slate-500 font-medium">Terms:</span>
                    <span className="font-semibold text-slate-700">{invoice.paymentTerms}</span>
                  </div>
                )}
                <div className="pt-1.5 flex justify-end">
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-md text-[11px] font-black uppercase tracking-wider ${
                      status === "paid"
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                        : status === "partial"
                        ? "bg-blue-100 text-blue-800 border border-blue-300"
                        : "bg-rose-100 text-rose-800 border border-rose-300"
                    }`}
                  >
                    {status === "paid" ? "PAID" : status === "partial" ? "PARTIALLY PAID" : "PAYMENT DUE"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Mode 2: Company Header DISABLED (Pre-printed physical letterhead stationery) */
          <div>
            {/* Clean letterhead space without any placeholder text */}
            <div className="h-28 sm:h-32 w-full" aria-hidden="true" />

            {/* Centered Document Header: Title, Invoice No, Date, Due Date, and Status */}
            <div className="text-center space-y-2 border-b-2 border-slate-900 pb-5">
              <h1 className="text-3xl sm:text-4xl font-black tracking-widest text-slate-900 uppercase">
                INVOICE
              </h1>
              <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1.5 text-xs text-slate-700">
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500 font-medium">Invoice No:</span>
                  <span className="font-mono font-bold text-slate-900 text-sm">{fullInvoiceNo}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500 font-medium">Date:</span>
                  <span className="font-bold text-slate-800">{invoiceDate}</span>
                </div>
                {dueDate && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-500 font-medium">Due Date:</span>
                    <span className="font-bold text-slate-800">{dueDate}</span>
                  </div>
                )}
                {invoice.paymentTerms && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-500 font-medium">Terms:</span>
                    <span className="font-semibold text-slate-700">{invoice.paymentTerms}</span>
                  </div>
                )}
                <div className="flex items-center">
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-md text-[11px] font-black uppercase tracking-wider ${
                      status === "paid"
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                        : status === "partial"
                        ? "bg-blue-100 text-blue-800 border border-blue-300"
                        : "bg-rose-100 text-rose-800 border border-rose-300"
                    }`}
                  >
                    {status === "paid" ? "PAID" : status === "partial" ? "PARTIALLY PAID" : "PAYMENT DUE"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Bill To Customer Information Box */}
        <div className="grid grid-cols-2 gap-6 bg-slate-50/80 p-4 rounded-xl border border-slate-200">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
              Billed To
            </span>
            <h3 className="font-bold text-slate-900 text-sm">
              {invoice.customerName || "Walk-in Customer"}
            </h3>
            {invoice.customerPhone && (
              <p className="text-xs text-slate-600 font-mono mt-0.5">
                Tel: {invoice.customerPhone}
              </p>
            )}
            {invoice.customerEmail && (
              <p className="text-xs text-slate-600">
                {invoice.customerEmail}
              </p>
            )}
            {invoice.customerAddress && (
              <p className="text-xs text-slate-600 mt-0.5 leading-snug">
                {invoice.customerAddress}
              </p>
            )}
          </div>

          <div className="text-right flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                Payment Info
              </span>
              <p className="text-xs font-bold text-slate-800">
                Method: <span className="text-[#004b21]">{method}</span>
              </p>
              {invoice.bankName && (
                <p className="text-xs text-slate-600">Bank: {invoice.bankName}</p>
              )}
              {(invoice.chequeNumber || invoice.chequeNo) && (
                <p className="text-xs text-slate-600 font-mono">
                  Cheque #: {invoice.chequeNumber || invoice.chequeNo}
                  {invoice.chequeBank ? ` (${invoice.chequeBank})` : ""}
                </p>
              )}
            </div>
            {invoice.customerId && (
              <p className="text-[10px] text-slate-400 font-mono">
                Customer A/C: {invoice.customerId.slice(0, 8)}
              </p>
            )}
          </div>
        </div>

        {/* Line Items Table */}
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#004b21] text-white font-bold uppercase tracking-wider text-[11px]">
                <th className="py-2.5 px-3 text-center w-10">#</th>
                <th className="py-2.5 px-3">Item Description</th>
                <th className="py-2.5 px-3 text-center w-24">Item Code</th>
                <th className="py-2.5 px-3 text-center w-20">Qty</th>
                <th className="py-2.5 px-3 text-right w-28">Unit Price</th>
                <th className="py-2.5 px-3 text-right w-32">Total (Rs.)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {invoice.items && invoice.items.length > 0 ? (
                invoice.items.map((it, idx) => {
                  const itName = it.productName || it.name || "Product Item";
                  const itCode = it.code || it.productCode || "-";
                  const itQty = Number(it.qty) || 0;
                  const itUnit = it.unit || "pcs";
                  const itRate = Number(it.rate) || 0;
                  const itAmount = Number(it.amount) || itQty * itRate;

                  return (
                    <tr
                      key={it.id || idx}
                      className={idx % 2 === 0 ? "bg-white" : "bg-slate-50/50"}
                    >
                      <td className="py-2.5 px-3 text-center text-slate-400 font-mono">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="font-bold text-slate-900 block">{itName}</span>
                        {it.description && (
                          <span className="text-[10px] text-slate-500 block">
                            {it.description}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono text-slate-500">
                        {itCode}
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold text-slate-800">
                        {itQty} <span className="text-[10px] font-normal text-slate-400">{itUnit}</span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                        Rs. {itRate.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                        Rs. {itAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400 italic">
                    No items listed on this invoice.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Financial Summary & Bank Information */}
        <div className="grid grid-cols-2 gap-8 pt-2">
          {/* Left Column: Bank Deposit Info (ONLY when company header enabled) & Remarks */}
          <div className="space-y-4">
            {showCompanyHeader && (
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                <span className="font-bold text-slate-900 uppercase tracking-wide text-[10px] block mb-1">
                  Direct Bank Transfer Details
                </span>
                <p><span className="text-slate-500">Bank:</span> Commercial Bank of Ceylon PLC</p>
                <p><span className="text-slate-500">Account Name:</span> Tailor Fashion Pvt Ltd</p>
                <p><span className="text-slate-500">Account No:</span> 1000 8920 4819</p>
                <p><span className="text-slate-500">Branch:</span> Pettah Corporate Branch (Branch Code: 021)</p>
              </div>
            )}

            {invoice.notes && (
              <div className="text-xs">
                <span className="font-bold text-slate-700 uppercase tracking-wide text-[10px] block mb-0.5">
                  Remarks / Notes:
                </span>
                <p className="text-slate-600 italic">{invoice.notes}</p>
              </div>
            )}
          </div>

          {/* Right Column: Calculated Totals Table */}
          <div className="space-y-2">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono font-medium">
                  Rs. {subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>

              {discount > 0 && (
                <div className="flex justify-between text-rose-600 font-medium">
                  <span>Discount</span>
                  <span className="font-mono">
                    - Rs. {discount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              )}

              <div className="border-t border-slate-200 pt-2 flex justify-between font-black text-slate-900 text-sm">
                <span>Grand Total</span>
                <span className="font-mono text-[#004b21] text-base">
                  Rs. {grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="border-t border-slate-200 pt-2 flex justify-between text-emerald-700 font-bold">
                <span>Amount Paid</span>
                <span className="font-mono">
                  Rs. {paid.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="flex justify-between font-bold text-xs pt-0.5">
                <span className={due > 0 ? "text-rose-600" : "text-slate-500"}>
                  {due > 0 ? "Balance Due" : "Balance Outstanding"}
                </span>
                <span className={`font-mono font-black ${due > 0 ? "text-rose-600" : "text-emerald-700"}`}>
                  Rs. {due.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Footer & Signatures */}
      <div className="pt-8 border-t border-slate-200 space-y-6">
        {/* Terms & Conditions (Only shown when company header enabled) */}
        {showCompanyHeader && (
          <div className="text-[10px] text-slate-500 space-y-0.5">
            <p className="font-bold text-slate-700 uppercase tracking-wide">Terms & Conditions:</p>
            <p>1. Goods once sold or cut to measurement cannot be returned or refunded.</p>
            <p>2. Exchanges accepted within 7 days only on presentation of original invoice in original condition.</p>
            <p>3. Cheques are subject to final clearance. Overdue balances accrue 2% monthly service charges.</p>
          </div>
        )}

        {/* Signature Blocks */}
        <div className="grid grid-cols-2 gap-12 pt-4">
          <div className="text-center">
            <div className="border-b border-slate-400 w-48 mx-auto mb-1.5 h-10"></div>
            <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
              Customer Signature
            </span>
            <span className="text-[9px] text-slate-400">Accepted goods in good order</span>
          </div>

          <div className="text-center">
            <div className="border-b border-slate-400 w-48 mx-auto mb-1.5 h-10"></div>
            <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
              Authorized Signatory
            </span>
            <span className="text-[9px] text-slate-400">For TAILOR FASHION</span>
          </div>
        </div>

        {showCompanyHeader && (
          <div className="text-center text-[10px] text-slate-400 pt-2 border-t border-slate-100">
            Thank you for choosing Tailor Fashion! &bull; System generated invoice powered by Antigravity POS
          </div>
        )}
      </div>
    </div>
  );
}
