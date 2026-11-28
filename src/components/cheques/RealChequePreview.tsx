"use client";

import { useMemo } from "react";
import { numberToWords } from "@/lib/utils/numberToWords";

export interface RealChequePreviewProps {
  chequeNo?: string;
  bankName?: string;
  branch?: string;
  accountNumber?: string;
  chequeDate?: string; // YYYY-MM-DD or ISO
  payeeName?: string;
  drawerName?: string;
  amount?: number | string;
  currency?: string;
  type?: "in" | "out" | "transfer";
  status?: string;
  isAccountPayee?: boolean;
  className?: string;
}

export default function RealChequePreview({
  chequeNo = "000000",
  bankName = "Commercial Bank of Ceylon",
  branch = "Corporate Branch, Colombo",
  accountNumber = "10008492019",
  chequeDate = new Date().toISOString().split("T")[0],
  payeeName = "Tailor Fashion",
  drawerName = "Authorized Signatory",
  amount = 0,
  currency = "Rs.",
  type = "in",
  status = "pending",
  isAccountPayee = true,
  className = "",
}: RealChequePreviewProps) {
  const numAmount = typeof amount === "number" ? amount : parseFloat(amount) || 0;
  const amountWords = useMemo(() => numberToWords(numAmount), [numAmount]);

  // Parse Date into [D, D, M, M, Y, Y, Y, Y]
  const dateDigits = useMemo(() => {
    try {
      const d = new Date(chequeDate);
      if (isNaN(d.getTime())) return ["-", "-", "-", "-", "-", "-", "-", "-"];
      const day = String(d.getDate()).padStart(2, "0");
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const year = String(d.getFullYear());
      return [...day.split(""), ...month.split(""), ...year.split("")];
    } catch {
      return ["-", "-", "-", "-", "-", "-", "-", "-"];
    }
  }, [chequeDate]);

  // Clean bank display
  const displayBank = bankName.trim() || "Commercial Bank of Ceylon";
  const displayBranch = branch.trim() || "Main City Branch";
  const displayPayee = payeeName.trim() || (type === "out" ? "Payee / Supplier" : "Tailor Fashion");
  const displayChequeNo = chequeNo.trim() || "000000";

  return (
    <div className={`relative w-full max-w-2xl mx-auto rounded-xl overflow-hidden shadow-xl border border-slate-300 font-sans ${className}`}>
      {/* Real Cheque Security Background */}
      <div 
        className="relative p-6 sm:p-7 select-none text-slate-800"
        style={{
          backgroundColor: "#e8f3f1",
          backgroundImage: `
            radial-gradient(#b8ded6 1px, transparent 1px),
            linear-gradient(to right, rgba(0, 75, 33, 0.03) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(0, 75, 33, 0.03) 1px, transparent 1px)
          `,
          backgroundSize: "16px 16px, 8px 8px, 8px 8px",
        }}
      >
        {/* Account Payee Crossed Lines Top Left */}
        {isAccountPayee && (
          <div className="absolute top-2 left-6 sm:left-8 -rotate-12 pointer-events-none">
            <div className="border-t-2 border-b-2 border-slate-700 py-0.5 px-3">
              <span className="text-[9px] font-black tracking-widest text-slate-800 uppercase">
                {"// A/C PAYEE ONLY //"}
              </span>
            </div>
          </div>
        )}

        {/* Status Stamp if not pending */}
        {status && status !== "pending" && (
          <div className="absolute right-12 bottom-14 rotate-[-15deg] pointer-events-none z-10">
            <div className={`px-4 py-1 border-2 font-black text-xs uppercase tracking-widest rounded-md shadow-xs opacity-80 ${
              status === "cleared" ? "border-emerald-700 text-emerald-800 bg-emerald-50/80" :
              status === "bounced" ? "border-rose-700 text-rose-800 bg-rose-50/80" :
              status === "transferred" ? "border-purple-700 text-purple-800 bg-purple-50/80" :
              "border-slate-700 text-slate-800 bg-slate-50/80"
            }`}>
              {status}
            </div>
          </div>
        )}

        {/* CHEQUE HEADER: Bank name & Date boxes */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-4">
          <div className="sm:max-w-[320px]">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-full bg-emerald-800 text-white flex items-center justify-center font-serif text-[10px] font-bold">
                B
              </div>
              <h4 className="font-extrabold text-sm sm:text-base tracking-tight text-slate-900 uppercase">
                {displayBank}
              </h4>
            </div>
            <p className="text-[10px] text-slate-600 font-medium ml-7 uppercase tracking-wider">
              {displayBranch}
            </p>
          </div>

          {/* Date Grid Box */}
          <div className="self-end sm:self-auto flex flex-col items-end">
            <div className="flex items-center gap-1 mb-0.5">
              <span className="text-[9px] font-bold text-slate-600 tracking-wider">DATE:</span>
              <div className="flex gap-0.5">
                {dateDigits.map((digit, idx) => (
                  <div
                    key={idx}
                    className={`w-4 h-5 sm:w-5 sm:h-6 border border-slate-700 bg-white/90 flex items-center justify-center text-[11px] sm:text-xs font-mono font-black text-slate-900 ${
                      idx === 1 || idx === 3 ? "mr-1" : ""
                    }`}
                  >
                    {digit}
                  </div>
                ))}
              </div>
            </div>
            <span className="text-[8px] text-slate-500 tracking-widest mr-1">D D M M Y Y Y Y</span>
          </div>
        </div>

        {/* PAYEE LINE */}
        <div className="my-3 flex items-baseline gap-2">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider shrink-0">
            PAY
          </span>
          <div className="flex-1 border-b border-dashed border-slate-700 pb-0.5 px-2 font-serif font-black text-sm sm:text-base text-slate-900 truncate">
            {displayPayee}
          </div>
          <span className="text-[10px] font-serif text-slate-600 line-through shrink-0">
            OR BEARER
          </span>
        </div>

        {/* AMOUNT IN WORDS & FIGURES BOX */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 my-3">
          <div className="flex-1 min-w-0 flex items-baseline gap-2">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider shrink-0">
              RUPEES
            </span>
            <div className="flex-1 border-b border-dashed border-slate-700 pb-0.5 px-2 text-xs sm:text-xs font-semibold text-slate-900 italic leading-snug">
              {amountWords}
            </div>
          </div>

          {/* AMOUNT IN FIGURES BOX */}
          <div className="self-end sm:self-auto shrink-0 flex items-center bg-white border-2 border-double border-slate-800 rounded px-3 py-1.5 shadow-2xs">
            <span className="text-xs font-black text-slate-600 mr-2">{currency}</span>
            <span className="font-mono font-black text-base sm:text-lg text-slate-900 tracking-tight">
              {numAmount > 0 ? `**${numAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}**` : "**0.00**"}
            </span>
          </div>
        </div>

        {/* ACCOUNT NUMBER & SIGNATURE SECTION */}
        <div className="mt-6 pt-3 flex flex-row items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold text-slate-700 bg-white/70 px-2 py-0.5 rounded border border-slate-300 w-fit">
              <span className="text-[9px] uppercase tracking-wider text-slate-500">A/C NO:</span>
              <span className="tracking-widest">{accountNumber || "10008492019"}</span>
            </div>
            <p className="text-[9px] text-slate-500 font-mono mt-1">
              CHQ: #{displayChequeNo}
            </p>
          </div>

          <div className="text-center sm:text-right w-44">
            <div className="h-8 flex items-end justify-center sm:justify-end">
              <span className="font-serif italic text-xs text-slate-600 select-none opacity-60">
                {drawerName}
              </span>
            </div>
            <div className="border-t border-slate-700 pt-0.5">
              <span className="text-[9px] font-bold text-slate-600 uppercase tracking-widest block">
                AUTHORIZED SIGNATURE
              </span>
            </div>
          </div>
        </div>

        {/* MICR BOTTOM BAND */}
        <div className="mt-4 pt-2 border-t border-slate-300/80 bg-slate-900 text-slate-100 -mx-6 sm:-mx-7 -mb-6 sm:-mb-7 px-6 py-2.5 flex items-center justify-center tracking-[0.25em] font-mono text-xs sm:text-sm select-all">
          <span>⑈ {displayChequeNo} ⑈ 7010-001 ⑈ {accountNumber || "10008492019"} ⑈ 21</span>
        </div>
      </div>
    </div>
  );
}
