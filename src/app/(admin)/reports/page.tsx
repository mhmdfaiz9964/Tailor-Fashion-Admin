"use client";

import Link from "next/link";
import { 
  BarChart, Receipt, ShoppingCart, CreditCard, 
  Wallet, Users, Truck, Building, FileText, 
  TrendingUp, Package, Activity 
} from "lucide-react";

const reports = [
  { title: "Sales Report", href: "/reports/sales", icon: ShoppingCart, color: "text-blue-500", bg: "bg-blue-50" },
  { title: "Invoice Report", href: "/reports/invoices", icon: Receipt, color: "text-indigo-500", bg: "bg-indigo-50" },
  { title: "Purchase Report", href: "/reports/purchases", icon: Package, color: "text-orange-500", bg: "bg-orange-50" },
  { title: "Payment Report", href: "/reports/payments", icon: CreditCard, color: "text-teal-500", bg: "bg-teal-50" },
  { title: "Expense Report", href: "/reports/expenses", icon: Wallet, color: "text-red-500", bg: "bg-red-50" },
  { title: "Cheque Report", href: "/reports/cheques", icon: FileText, color: "text-purple-500", bg: "bg-purple-50" },
  { title: "Customer Ledger", href: "/customers", icon: Users, color: "text-emerald-500", bg: "bg-emerald-50", isExternal: true },
  { title: "Supplier Ledger", href: "/suppliers", icon: Truck, color: "text-cyan-500", bg: "bg-cyan-50", isExternal: true },
  { title: "Bank Ledger", href: "/banks", icon: Building, color: "text-sky-500", bg: "bg-sky-50", isExternal: true },
  { title: "Cash Book Report", href: "/cashbook", icon: Wallet, color: "text-success", bg: "bg-success/10", isExternal: true },
  { title: "Profit Report", href: "/reports/profit", icon: TrendingUp, color: "text-green-600", bg: "bg-green-50" },
  { title: "Stock Report", href: "/reports/stock", icon: BarChart, color: "text-yellow-600", bg: "bg-yellow-50" },
  { title: "Product Sales", href: "/reports/product-sales", icon: Activity, color: "text-rose-500", bg: "bg-rose-50" },
  { title: "Full Transactions", href: "/transactions", icon: FileText, color: "text-slate-600", bg: "bg-slate-100", isExternal: true },
];

export default function ReportsHub() {
  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Reports Center</h1>
        <p className="text-sm text-slate-500 font-medium mt-1">Generate, download, and analyze key business metrics.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {reports.map(report => {
          const Icon = report.icon;
          return (
            <Link key={report.title} href={report.href} className="group block">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-primary transition-all duration-300 h-full flex flex-col items-center justify-center text-center gap-4">
                <div className={`w-14 h-14 rounded-full flex items-center justify-center ${report.bg} ${report.color} group-hover:scale-110 transition-transform duration-300`}>
                  <Icon className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 group-hover:text-primary transition-colors">{report.title}</h3>
                  {report.isExternal && <span className="text-[10px] uppercase font-bold text-slate-400 mt-1 block">Redirects to module</span>}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
