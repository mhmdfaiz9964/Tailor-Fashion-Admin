import { ShoppingCart, Package, UserPlus, FileText, Building2, BarChart2, Briefcase, FilePlus } from "lucide-react";
import Link from "next/link";

export default function QuickActions() {
  const actions = [
    { name: "Create Sale", href: "/sales/create", icon: ShoppingCart, color: "text-blue-600", bg: "bg-blue-50 hover:bg-blue-100" },
    { name: "Create Purchase", href: "/purchases/create", icon: Briefcase, color: "text-indigo-600", bg: "bg-indigo-50 hover:bg-indigo-100" },
    { name: "Add Customer", href: "/customers/create", icon: UserPlus, color: "text-purple-600", bg: "bg-purple-50 hover:bg-purple-100" },
    { name: "Add Product", href: "/products/create", icon: Package, color: "text-orange-600", bg: "bg-orange-50 hover:bg-orange-100" },
    { name: "Add Cheque", href: "/cheques/create", icon: FilePlus, color: "text-red-600", bg: "bg-red-50 hover:bg-red-100" },
    { name: "Create Invoice", href: "/invoices/create", icon: FileText, color: "text-emerald-600", bg: "bg-emerald-50 hover:bg-emerald-100" },
    { name: "Add Bank", href: "/banks/create", icon: Building2, color: "text-teal-600", bg: "bg-teal-50 hover:bg-teal-100" },
    { name: "Open Analytics", href: "/analytics", icon: BarChart2, color: "text-primary", bg: "bg-green-50 hover:bg-green-100" },
  ];

  return (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm col-span-1 lg:col-span-2">
      <div className="mb-6">
        <h3 className="text-lg font-bold text-slate-900">Quick Actions</h3>
        <p className="text-sm text-slate-500">Frequently used shortcuts</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {actions.map(action => {
          const Icon = action.icon;
          return (
            <Link 
              key={action.name}
              href={action.href}
              className={`flex flex-col items-center justify-center p-4 rounded-xl border border-slate-100 transition text-center ${action.bg}`}
            >
              <div className={`w-12 h-12 rounded-full bg-white shadow-sm flex items-center justify-center mb-3 ${action.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <span className="font-semibold text-slate-800 text-sm">{action.name}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
