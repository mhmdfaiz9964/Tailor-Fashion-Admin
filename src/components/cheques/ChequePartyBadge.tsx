"use client";

import { ChequePartyType } from "@/types";
import { User, Building2, Globe } from "lucide-react";

interface ChequePartyBadgeProps {
  partyType: ChequePartyType;
  partyName: string;
  phone?: string;
  subText?: string;
}

export default function ChequePartyBadge({
  partyType,
  partyName,
  phone,
  subText,
}: ChequePartyBadgeProps) {
  const isCustomer = partyType === "customer";
  const isSupplier = partyType === "supplier";
  const isThirdParty = partyType === "third_party";

  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-1.5">
        <span className="font-semibold text-slate-900 leading-tight">
          {partyName || "Unnamed Party"}
        </span>
      </div>
      <div className="flex items-center gap-1.5 mt-0.5">
        {isCustomer && (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium bg-blue-50 text-blue-700 border border-blue-200">
            <User className="w-3 h-3" />
            Customer
          </span>
        )}
        {isSupplier && (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium bg-purple-50 text-purple-700 border border-purple-200">
            <Building2 className="w-3 h-3" />
            Supplier
          </span>
        )}
        {isThirdParty && (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200">
            <Globe className="w-3 h-3" />
            Third Party
          </span>
        )}
        {(phone || subText) && (
          <span className="text-[11px] text-slate-500">
            {phone || subText}
          </span>
        )}
      </div>
    </div>
  );
}
