"use client";

import { useMemo } from "react";
import { Customer, Supplier } from "@/types";
import { 
  Users, Briefcase, CheckCircle2, ArrowRight, 
  Phone, AlertCircle, DollarSign, ExternalLink 
} from "lucide-react";
import Link from "next/link";

interface Props {
  customers: Customer[];
  suppliers: Supplier[];
}

export default function PendingDuesSection({ customers, suppliers }: Props) {
  // Customers with pending dues
  const customersWithDue = useMemo(() => {
    return customers
      .filter((c) => (c.pendingBalance || 0) > 0)
      .sort((a, b) => (b.pendingBalance || 0) - (a.pendingBalance || 0));
  }, [customers]);

  const totalCustomerDue = customersWithDue.reduce(
    (sum, c) => sum + (c.pendingBalance || 0), 
    0
  );

  // Suppliers with payments due
  const suppliersWithDue = useMemo(() => {
    return suppliers
      .filter((s) => (s.pendingBalance || 0) > 0)
      .sort((a, b) => (b.pendingBalance || 0) - (a.pendingBalance || 0));
  }, [suppliers]);

  const totalSupplierDue = suppliersWithDue.reduce(
    (sum, s) => sum + (s.pendingBalance || 0), 
    0
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      
      {/* 1. Customer Pending Payments (Receivables) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col justify-between">
        <div>
          {/* Card Header */}
          <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">
                    Customer Pending Payments
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-purple-100 text-purple-700">
                    {customersWithDue.length}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Total to collect:{" "}
                  <span className="font-bold text-slate-800">
                    Rs. {totalCustomerDue.toLocaleString()}
                  </span>
                </p>
              </div>
            </div>

            <Link
              href="/customers"
              className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
            >
              All Customers <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* List or Empty State */}
          {customersWithDue.length === 0 ? (
            <div className="p-10 text-center">
              <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-slate-800">
                All Customer Accounts are Clear
              </h4>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                No outstanding receivables from any registered customers.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[360px] overflow-y-auto">
              {customersWithDue.slice(0, 6).map((c) => (
                <div
                  key={c.id}
                  className="p-4 sm:px-6 hover:bg-slate-50/70 transition flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center shrink-0">
                      {(c.name || "C").charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <Link
                        href={`/customers/${c.id}`}
                        className="font-bold text-slate-900 text-sm hover:text-primary transition truncate block"
                      >
                        {c.name}
                      </Link>
                      <div className="flex items-center gap-3 text-xs text-slate-400 mt-0.5">
                        {c.phone && (
                          <span className="flex items-center gap-1">
                            <Phone className="w-3 h-3" /> {c.phone}
                          </span>
                        )}
                        {c.companyName && (
                          <span className="hidden sm:inline truncate">
                            {c.companyName}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-sm font-black text-rose-600">
                      Rs. {(c.pendingBalance || 0).toLocaleString()}
                    </p>
                    <Link
                      href={`/customers/${c.id}`}
                      className="text-[11px] font-semibold text-primary hover:underline block mt-0.5"
                    >
                      View Ledger →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {customersWithDue.length > 0 && (
          <div className="p-3 bg-slate-50/70 border-t border-slate-100 text-xs px-6 text-slate-500 flex justify-between items-center">
            <span>Showing top {Math.min(customersWithDue.length, 6)} customers</span>
            <Link href="/payments/create" className="text-primary font-bold hover:underline">
              + Record Payment
            </Link>
          </div>
        )}
      </div>

      {/* 2. Supplier Payments Due (Payables) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col justify-between">
        <div>
          {/* Card Header */}
          <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                <Briefcase className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">
                    Supplier Payments Due
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-700">
                    {suppliersWithDue.length}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Total payable:{" "}
                  <span className="font-bold text-slate-800">
                    Rs. {totalSupplierDue.toLocaleString()}
                  </span>
                </p>
              </div>
            </div>

            <Link
              href="/suppliers"
              className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
            >
              All Suppliers <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* List or Empty State */}
          {suppliersWithDue.length === 0 ? (
            <div className="p-10 text-center">
              <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3 shadow-inner">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-slate-800">
                Don't have any due to pay for suppliers
              </h4>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                All vendor invoices, fabric purchases, and supplier accounts are fully settled.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[360px] overflow-y-auto">
              {suppliersWithDue.slice(0, 6).map((s) => (
                <div
                  key={s.id}
                  className="p-4 sm:px-6 hover:bg-slate-50/70 transition flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-600 font-bold flex items-center justify-center shrink-0">
                      {(s.name || "S").charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <Link
                        href={`/suppliers/${s.id}`}
                        className="font-bold text-slate-900 text-sm hover:text-indigo-600 transition truncate block"
                      >
                        {s.name}
                      </Link>
                      <div className="flex items-center gap-3 text-xs text-slate-400 mt-0.5">
                        {s.phone && (
                          <span className="flex items-center gap-1">
                            <Phone className="w-3 h-3" /> {s.phone}
                          </span>
                        )}
                        {s.companyName && (
                          <span className="hidden sm:inline truncate">
                            {s.companyName}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-sm font-black text-amber-600">
                      Rs. {(s.pendingBalance || 0).toLocaleString()}
                    </p>
                    <Link
                      href={`/suppliers/${s.id}`}
                      className="text-[11px] font-semibold text-indigo-600 hover:underline block mt-0.5"
                    >
                      View Supplier →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {suppliersWithDue.length > 0 && (
          <div className="p-3 bg-slate-50/70 border-t border-slate-100 text-xs px-6 text-slate-500 flex justify-between items-center">
            <span>Showing top {Math.min(suppliersWithDue.length, 6)} suppliers</span>
            <Link href="/purchases/create" className="text-indigo-600 font-bold hover:underline">
              + New Purchase Bill
            </Link>
          </div>
        )}
      </div>

    </div>
  );
}
