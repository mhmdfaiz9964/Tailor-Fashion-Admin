"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, Users, FileText, ShoppingCart, 
  Package, ChevronDown, ChevronRight, LogOut,
  FolderOpen, Settings, CreditCard, RefreshCw, BarChart2, Briefcase, Wallet
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { auth } from "@/lib/firebase";

export default function Sidebar() {
  const { user, profile } = useAuth();
  const pathname = usePathname();
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({
    Products: true
  });

  const toggleMenu = (name: string) => {
    setOpenMenus(prev => ({ ...prev, [name]: !prev[name] }));
  };

  const menuItems = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Customers", href: "/customers", icon: Users },
    { name: "Invoices", href: "/invoices", icon: FileText },
    { name: "Sales", href: "/sales", icon: ShoppingCart },
    { name: "Purchases", href: "/purchases", icon: Briefcase },
    { name: "Payments", href: "/payments", icon: CreditCard },
    { name: "All Cheques", href: "/cheques", icon: FileText },
    { name: "Returns", href: "/returns", icon: RefreshCw },
    { name: "Expenses", href: "/expenses", icon: BarChart2 },
    { 
      name: "Products", 
      icon: Package,
      subMenus: [
        { name: "Product List", href: "/products" },
        { name: "Product Images", href: "/products/images" },
        { name: "Categories", href: "/products/categories" },
        { name: "Units", href: "/products/units" },
      ]
    },
    { name: "Stock Management", href: "/stock", icon: FolderOpen },
    { name: "Suppliers", href: "/suppliers", icon: Users },
    { name: "Bank Accounts", href: "/banks", icon: Briefcase },
    { name: "Cash Book", href: "/cashbook", icon: Wallet },
    { name: "Transactions", href: "/transactions", icon: RefreshCw },
    { name: "Investors", href: "/investors", icon: Users },
    { name: "Note Book", href: "/notebook", icon: FileText },
    { name: "Quick Notes", href: "/quick-notes", icon: FileText },
    { name: "Reports", href: "/reports", icon: BarChart2 },
    { name: "Analytics", href: "/analytics", icon: BarChart2 },
    { name: "Quotations", href: "/quotations", icon: FileText },
    { name: "Users", href: "/users", icon: Users },
    { name: "Settings", href: "/settings", icon: Settings },
  ];

  return (
    <div className="w-64 bg-[#004B21] text-white border-r border-[#003818] flex flex-col h-screen overflow-hidden">
      <div className="h-16 flex items-center px-6 border-b border-[#003818] shrink-0">
        <div className="w-8 h-8 bg-white rounded-full mr-3 flex items-center justify-center">
          <span className="text-[#004B21] font-bold text-xs">TF</span>
        </div>
        <div>
          <span className="font-bold text-lg leading-tight block">TAILOR FASHION</span>
          <span className="text-xs text-[#7A9C8A]">Trimming Store</span>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto py-4 custom-scrollbar">
        <nav className="space-y-1 px-3">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const hasSubMenus = item.subMenus && item.subMenus.length > 0;
            const isActive = !hasSubMenus && pathname === item.href;
            const isSubMenuOpen = openMenus[item.name];

            return (
              <div key={item.name} className="mb-1">
                {hasSubMenus ? (
                  <button
                    onClick={() => toggleMenu(item.name)}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-[#0FA958] transition text-left"
                  >
                    <div className="flex items-center">
                      <Icon className="w-5 h-5 mr-3 text-[#7A9C8A]" />
                      <span className="font-medium text-sm text-white/90">{item.name}</span>
                    </div>
                    {isSubMenuOpen ? (
                      <ChevronDown className="w-4 h-4 text-white/70" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-white/70" />
                    )}
                  </button>
                ) : (
                  <Link
                    href={item.href || "#"}
                    className={`flex items-center px-3 py-2.5 rounded-lg transition ${
                      isActive ? "bg-[#0FA958] text-white" : "hover:bg-white/10 text-white/90"
                    }`}
                  >
                    <Icon className={`w-5 h-5 mr-3 ${isActive ? 'text-white' : 'text-[#7A9C8A]'}`} />
                    <span className="font-medium text-sm">{item.name}</span>
                  </Link>
                )}

                {/* Submenus */}
                {hasSubMenus && isSubMenuOpen && (
                  <div className="mt-1 ml-11 space-y-1">
                    {item.subMenus?.map(sub => {
                      const isSubActive = pathname === sub.href;
                      return (
                        <Link
                          key={sub.name}
                          href={sub.href}
                          className={`block px-3 py-2 rounded-lg text-sm transition ${
                            isSubActive ? "bg-white/10 text-white font-medium" : "text-white/70 hover:text-white hover:bg-white/5"
                          }`}
                        >
                          {sub.name}
                        </Link>
                      )
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-[#003818] shrink-0 bg-[#004B21]">
        <div className="flex items-center">
          <div className="w-10 h-10 bg-[#0FA958] rounded-full mr-3 flex items-center justify-center font-bold text-white">
            {profile?.fullName?.charAt(0) || user?.email?.charAt(0) || "U"}
          </div>
          <div className="flex-1 overflow-hidden">
            <p className="text-sm font-medium truncate text-white">{profile?.fullName || user?.email}</p>
            <p className="text-xs text-[#7A9C8A] truncate">{profile?.role || "User"}</p>
          </div>
          <button
            onClick={() => auth.signOut()}
            className="text-[#7A9C8A] hover:text-white p-2 transition"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
