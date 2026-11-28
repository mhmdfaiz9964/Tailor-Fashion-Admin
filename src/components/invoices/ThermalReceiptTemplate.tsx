"use client";

import React from "react";
import { PrintableInvoiceData, PrintableItem } from "./A4InvoiceTemplate";

interface ThermalReceiptTemplateProps {
  invoice: PrintableInvoiceData;
  className?: string;
}

export default function ThermalReceiptTemplate({
  invoice,
  className = "",
}: ThermalReceiptTemplateProps) {
  const fullInvoiceNo = `${invoice.prefix || "POS-"}${invoice.invoiceNo}`;
  const subtotal = Number(invoice.subTotal || invoice.total) || 0;
  const discount = Number(invoice.discountAmount || invoice.discount || 0);
  const grandTotal = Number(invoice.total) || 0;
  const paid = Number(invoice.paidAmount) || 0;
  const due = Number(invoice.dueAmount !== undefined ? invoice.dueAmount : Math.max(0, grandTotal - paid));
  const change = Number(invoice.changeAmount || 0);

  const formatSafeDate = (d: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    if (!d) return new Date().toLocaleString("en-GB");
    try {
      const parsed = new Date(d);
      return isNaN(parsed.getTime()) ? String(d) : parsed.toLocaleString("en-GB", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return String(d);
    }
  };

  const invoiceDate = formatSafeDate(invoice.invoiceDate || invoice.date);
  const method = (invoice.paymentMethod || "CASH").toUpperCase();

  const totalQty = invoice.items?.reduce((sum: number, it: PrintableItem) => sum + (Number(it.qty) || 0), 0) || 0;

  return (
    <div
      className={`bg-white text-black font-mono text-[11px] leading-tight p-4 max-w-[80mm] mx-auto select-text shadow-sm ${className}`}
      style={{
        width: "78mm",
        boxSizing: "border-box",
      }}
    >
      {/* Header */}
      <div className="text-center space-y-1">
        <div className="font-black text-base tracking-wider uppercase">
          TAILOR FASHION
        </div>
        <div className="text-[10px] uppercase font-bold text-slate-800">
          Premium Fabrics & Tailoring
        </div>
        <div className="text-[9px] text-slate-700 leading-snug">
          No. 123/9, 2nd Cross Street, Pettah, Colombo-11
          <br />
          Tel: +94 11 234 5678 / +94 77 123 4567
        </div>
      </div>

      {/* Double Separator */}
      <div className="border-b-2 border-dashed border-black my-2"></div>

      {/* Bill Meta */}
      <div className="text-[10px] space-y-0.5">
        <div className="flex justify-between">
          <span className="font-bold">INVOICE:</span>
          <span className="font-bold">{fullInvoiceNo}</span>
        </div>
        <div className="flex justify-between">
          <span>DATE & TIME:</span>
          <span>{invoiceDate}</span>
        </div>
        <div className="flex justify-between">
          <span>CASHIER:</span>
          <span>Counter POS</span>
        </div>
        <div className="flex justify-between pt-0.5">
          <span>CUSTOMER:</span>
          <span className="font-bold truncate max-w-[130px]">{invoice.customerName || "Walk-in Customer"}</span>
        </div>
        {invoice.customerPhone && (
          <div className="flex justify-between text-[9px] text-slate-600">
            <span>PHONE:</span>
            <span>{invoice.customerPhone}</span>
          </div>
        )}
      </div>

      {/* Separator */}
      <div className="border-b border-dashed border-black my-2"></div>

      {/* Items Header */}
      <div className="grid grid-cols-12 text-[10px] font-bold pb-1 border-b border-black">
        <div className="col-span-6">ITEM</div>
        <div className="col-span-2 text-center">QTY</div>
        <div className="col-span-2 text-right">PRICE</div>
        <div className="col-span-2 text-right">TOTAL</div>
      </div>

      {/* Items List */}
      <div className="divide-y divide-dashed divide-slate-300 py-1 space-y-1">
        {invoice.items && invoice.items.length > 0 ? (
          invoice.items.map((it: PrintableItem, idx: number) => {
            const itName = it.productName || it.name || "Item";
            const itQty = Number(it.qty) || 0;
            const itRate = Number(it.rate) || 0;
            const itAmount = Number(it.amount) || itQty * itRate;

            return (
              <div key={idx} className="pt-1 text-[10px]">
                <div className="font-bold text-black truncate">{itName}</div>
                <div className="grid grid-cols-12 text-[9px] text-slate-800">
                  <div className="col-span-6 text-slate-500 font-mono">
                    {it.code || it.productCode || `#${idx + 1}`}
                  </div>
                  <div className="col-span-2 text-center font-bold">
                    {itQty}
                  </div>
                  <div className="col-span-2 text-right">
                    {itRate.toLocaleString()}
                  </div>
                  <div className="col-span-2 text-right font-bold text-black">
                    {itAmount.toLocaleString()}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="py-2 text-center text-slate-400 italic">No items</div>
        )}
      </div>

      {/* Separator */}
      <div className="border-b border-dashed border-black my-2"></div>

      {/* Summary Totals */}
      <div className="space-y-1 text-[11px]">
        <div className="flex justify-between">
          <span>Sub Total:</span>
          <span>Rs. {subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
        </div>

        {discount > 0 && (
          <div className="flex justify-between text-rose-700">
            <span>Discount:</span>
            <span>- Rs. {discount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
          </div>
        )}

        <div className="flex justify-between font-black text-sm border-t border-b border-black py-1 my-1">
          <span>NET TOTAL:</span>
          <span>Rs. {grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
        </div>

        <div className="flex justify-between pt-0.5">
          <span>Paid ({method}):</span>
          <span className="font-bold">Rs. {paid.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
        </div>

        {change > 0 && (
          <div className="flex justify-between text-emerald-800 font-bold">
            <span>Change Due:</span>
            <span>Rs. {change.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
          </div>
        )}

        {due > 0 && (
          <div className="flex justify-between text-rose-700 font-black">
            <span>Balance Due:</span>
            <span>Rs. {due.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
          </div>
        )}

        {(invoice.chequeNumber || invoice.chequeNo) && (
          <div className="text-[9px] pt-1 text-slate-600">
            Cheque: #{invoice.chequeNumber || invoice.chequeNo} ({invoice.chequeBank || "Bank"})
          </div>
        )}
      </div>

      {/* Separator */}
      <div className="border-b-2 border-dashed border-black my-2"></div>

      {/* Item Summary Counts */}
      <div className="flex justify-between text-[9px] text-slate-600">
        <span>Items: {invoice.items?.length || 0}</span>
        <span>Total Qty: {totalQty}</span>
      </div>

      {/* Simulated Barcode */}
      <div className="my-3 text-center">
        <div className="inline-block bg-white px-2 py-1">
          <div className="flex items-center justify-center gap-[2px] h-9">
            {/* Realistic barcode line pattern */}
            {[2, 1, 3, 1, 2, 4, 1, 3, 2, 1, 3, 2, 4, 1, 2, 1, 3, 1, 2, 3, 1, 4, 2, 1, 2].map((w, i) => (
              <span
                key={i}
                className="bg-black block h-full"
                style={{ width: `${w}px` }}
              ></span>
            ))}
          </div>
          <span className="text-[9px] tracking-widest font-mono block mt-1">
            *{fullInvoiceNo}*
          </span>
        </div>
      </div>

      {/* Receipt Footer Message */}
      <div className="text-center text-[9px] text-slate-700 space-y-0.5 pt-1">
        <p className="font-bold uppercase tracking-wider">*** THANK YOU FOR SHOPPING! ***</p>
        <p>Goods once cut are non-refundable.</p>
        <p>Exchanges accepted within 7 days with bill.</p>
        <p className="text-[8px] text-slate-400 pt-1">Powered by Antigravity POS</p>
      </div>
    </div>
  );
}
