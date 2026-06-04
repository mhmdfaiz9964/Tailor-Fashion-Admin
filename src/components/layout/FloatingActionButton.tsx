"use client";

import { useState } from "react";
import { Plus, CheckSquare, FileText, UserPlus, ShoppingCart, Package } from "lucide-react";
import Link from "next/link";

export default function FloatingActionButton() {
  const [isOpen, setIsOpen] = useState(false);

  const actions = [
    { name: "Note Book", icon: FileText, href: "/notebook", color: "bg-blue-500" },
    { name: "Add Customer", icon: UserPlus, href: "/customers/create", color: "bg-teal-500" },
    { name: "Create Sale", icon: ShoppingCart, href: "/sales/create", color: "bg-green-600" },
    { name: "Add Product", icon: Package, href: "/products/create", color: "bg-orange-500" },
  ];

  return (
    <div className="fixed bottom-8 right-8 z-40 flex flex-col items-end">
      {isOpen && (
        <div className="flex flex-col gap-3 mb-4 items-end">
          {actions.map((action, index) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.name}
                href={action.href}
                className="flex items-center gap-3 group animate-in slide-in-from-bottom-5 fade-in duration-200"
                style={{ animationDelay: `${(actions.length - index) * 50}ms` }}
                onClick={() => setIsOpen(false)}
              >
                <span className="bg-white px-3 py-1.5 rounded-lg shadow-sm text-sm font-medium text-slate-700 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                  {action.name}
                </span>
                <div className={`w-12 h-12 rounded-full shadow-lg flex items-center justify-center text-white ${action.color} hover:scale-110 transition-transform`}>
                  <Icon className="w-5 h-5" />
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`w-14 h-14 bg-primary text-white rounded-full shadow-xl flex items-center justify-center hover:bg-[#003818] transition-all duration-300 ${isOpen ? 'rotate-45' : 'rotate-0'}`}
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* Backdrop for FAB menu */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-[-1]"
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
}
