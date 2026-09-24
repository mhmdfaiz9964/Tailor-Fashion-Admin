"use client";

import { 
  FileText, DollarSign, FilePlus, UserPlus, 
  Briefcase, Package, ShoppingCart, BookOpen, 
  Sparkles, ArrowRight 
} from "lucide-react";
import Link from "next/link";

export default function QuickActions() {
  const actions = [
    { 
      name: "Create Invoice", 
      desc: "New billing & sales", 
      href: "/invoices/create", 
      icon: FileText, 
      color: "text-emerald-600", 
      bg: "bg-emerald-50 hover:bg-emerald-100/80 border-emerald-200/60" 
    },
    { 
      name: "Record Payment", 
      desc: "Customer / supplier", 
      href: "/payments/create", 
      icon: DollarSign, 
      color: "text-green-600", 
      bg: "bg-green-50 hover:bg-green-100/80 border-green-200/60" 
    },
    { 
      name: "Add Cheque", 
      desc: "Inward & outward", 
      href: "/cheques/create", 
      icon: FilePlus, 
      color: "text-blue-600", 
      bg: "bg-blue-50 hover:bg-blue-100/80 border-blue-200/60" 
    },
    { 
      name: "Add Customer", 
      desc: "Client registration", 
      href: "/customers/create", 
      icon: UserPlus, 
      color: "text-purple-600", 
      bg: "bg-purple-50 hover:bg-purple-100/80 border-purple-200/60" 
    },
    { 
      name: "Add Supplier", 
      desc: "Vendor profile", 
      href: "/suppliers/create", 
      icon: Briefcase, 
      color: "text-indigo-600", 
      bg: "bg-indigo-50 hover:bg-indigo-100/80 border-indigo-200/60" 
    },
    { 
      name: "Add Product", 
      desc: "Trims & inventory", 
      href: "/products/create", 
      icon: Package, 
      color: "text-orange-600", 
      bg: "bg-orange-50 hover:bg-orange-100/80 border-orange-200/60" 
    },
    { 
      name: "New Purchase", 
      desc: "Stock purchase order", 
      href: "/purchases/create", 
      icon: ShoppingCart, 
      color: "text-amber-600", 
      bg: "bg-amber-50 hover:bg-amber-100/80 border-amber-200/60" 
    },
    { 
      name: "Cash Book", 
      desc: "Daily cash & ledger", 
      href: "/cashbook", 
      icon: BookOpen, 
      color: "text-teal-600", 
      bg: "bg-teal-50 hover:bg-teal-100/80 border-teal-200/60" 
    },
  ];

  return (
    <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Quick Actions</h3>
            <p className="text-xs text-slate-500">Fast access shortcuts for daily operations</p>
          </div>
        </div>
        <div className="hidden sm:flex items-center text-xs text-slate-400 font-medium">
          Click any card to start
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.name}
              href={action.href}
              className={`group flex flex-col items-center justify-center p-3 sm:p-3.5 rounded-xl border transition duration-150 text-center hover:shadow-sm ${action.bg}`}
            >
              <div className={`w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center mb-2 group-hover:scale-105 transition duration-150 ${action.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <span className="font-bold text-slate-800 text-xs tracking-tight line-clamp-1 group-hover:text-slate-900">
                {action.name}
              </span>
              <span className="text-[10px] text-slate-500 hidden sm:block mt-0.5 truncate w-full">
                {action.desc}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
