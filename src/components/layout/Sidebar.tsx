"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Users, FileText, ShoppingCart,
  Package, ChevronDown, ChevronRight, LogOut,
  FolderOpen, Settings, CreditCard, RefreshCw, BarChart2, Briefcase, Wallet,
  X, ChevronLeft, Store, ShieldCheck
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { auth } from "@/lib/firebase";

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

export default function Sidebar({ collapsed, onToggle, mobileOpen, onMobileClose }: SidebarProps) {
  const { user, profile } = useAuth();
  const pathname = usePathname();
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({
    Products: true,
    Cheques: true,
  });

  // Close mobile sidebar on route change
  useEffect(() => {
    onMobileClose();
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleMenu = (name: string) => {
    setOpenMenus((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  const menuItems = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "POS Counter", href: "/pos", icon: Store },
    { name: "Customers", href: "/customers", icon: Users },
    { name: "Invoices", href: "/invoices", icon: FileText },
    { name: "Sales", href: "/sales", icon: ShoppingCart },
    { name: "Purchases", href: "/purchases", icon: Briefcase },
    { name: "Payments", href: "/payments", icon: CreditCard },
    {
      name: "Cheques",
      icon: FileText,
      subMenus: [
        { name: "Cheque Management", href: "/cheques" },
        { name: "Create Cheque", href: "/cheques/create" },
      ],
    },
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
      ],
    },
    { name: "Stock Management", href: "/stock", icon: FolderOpen },
    { name: "Document Vault", href: "/documents", icon: FolderOpen },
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
    { name: "Users & Staff", href: "/users", icon: Users },
    { name: "Roles & Permissions", href: "/roles", icon: ShieldCheck },
    { name: "Settings", href: "/settings", icon: Settings },
  ];

  const sidebarContent = (
    <div className={`flex flex-col h-full bg-[#004B21] text-white transition-all duration-300 ${collapsed ? "w-[72px]" : "w-64"}`}>
      {/* Logo / Brand Header */}
      <div className="h-16 flex items-center px-4 border-b border-[#003818] shrink-0 gap-3">
        <div className="w-9 h-9 bg-white rounded-full flex items-center justify-center shrink-0">
          <span className="text-[#004B21] font-bold text-xs">TF</span>
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <span className="font-bold text-base leading-tight block whitespace-nowrap">TAILOR FASHION</span>
            <span className="text-[10px] text-[#7A9C8A] whitespace-nowrap">Trimming Store</span>
          </div>
        )}
      </div>

      {/* Collapse Toggle (desktop only) */}
      <button
        onClick={onToggle}
        className="hidden lg:flex items-center justify-center h-8 mx-2 mt-2 mb-1 rounded-lg hover:bg-white/10 transition text-white/60 hover:text-white shrink-0"
        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        <ChevronLeft className={`w-4 h-4 transition-transform duration-300 ${collapsed ? "rotate-180" : ""}`} />
      </button>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto py-2 custom-scrollbar">
        <nav className={`space-y-0.5 ${collapsed ? "px-2" : "px-3"}`}>
          {menuItems.map((item) => {
            const Icon = item.icon;
            const hasSubMenus = item.subMenus && item.subMenus.length > 0;
            const isActive = !hasSubMenus && pathname === item.href;
            const isSubMenuOpen = openMenus[item.name];
            const isParentActive = hasSubMenus && item.subMenus?.some((sub) => pathname === sub.href);

            return (
              <div key={item.name}>
                {hasSubMenus ? (
                  <button
                    onClick={() => toggleMenu(item.name)}
                    className={`w-full flex items-center ${collapsed ? "justify-center" : "justify-between"} px-3 py-2.5 rounded-lg hover:bg-[#0FA958]/80 transition text-left ${isParentActive ? "bg-white/10" : ""}`}
                    title={collapsed ? item.name : undefined}
                  >
                    <div className="flex items-center">
                      <Icon className={`w-5 h-5 shrink-0 ${isParentActive ? "text-white" : "text-[#7A9C8A]"}`} />
                      {!collapsed && <span className="font-medium text-sm text-white/90 ml-3">{item.name}</span>}
                    </div>
                    {!collapsed && (isSubMenuOpen ? <ChevronDown className="w-4 h-4 text-white/70" /> : <ChevronRight className="w-4 h-4 text-white/70" />)}
                  </button>
                ) : (
                  <Link
                    href={item.href || "#"}
                    className={`flex items-center ${collapsed ? "justify-center" : ""} px-3 py-2.5 rounded-lg transition ${
                      isActive ? "bg-[#0FA958] text-white shadow-sm" : "hover:bg-white/10 text-white/90"
                    }`}
                    title={collapsed ? item.name : undefined}
                    onClick={onMobileClose}
                  >
                    <Icon className={`w-5 h-5 shrink-0 ${isActive ? "text-white" : "text-[#7A9C8A]"}`} />
                    {!collapsed && <span className="font-medium text-sm ml-3">{item.name}</span>}
                  </Link>
                )}

                {/* Submenus — only show when not collapsed */}
                {hasSubMenus && isSubMenuOpen && !collapsed && (
                  <div className="mt-1 ml-11 space-y-0.5">
                    {item.subMenus?.map((sub) => {
                      const isSubActive = pathname === sub.href;
                      return (
                        <Link
                          key={sub.name}
                          href={sub.href}
                          className={`block px-3 py-2 rounded-lg text-sm transition ${
                            isSubActive ? "bg-white/10 text-white font-medium" : "text-white/70 hover:text-white hover:bg-white/5"
                          }`}
                          onClick={onMobileClose}
                        >
                          {sub.name}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </div>

      {/* User Info Footer */}
      <div className="p-3 border-t border-[#003818] shrink-0 bg-[#003818]/50">
        <div className={`flex items-center ${collapsed ? "justify-center" : ""}`}>
          <div className="w-9 h-9 bg-[#0FA958] rounded-full flex items-center justify-center font-bold text-white text-sm shrink-0">
            {profile?.fullName?.charAt(0) || user?.email?.charAt(0) || "U"}
          </div>
          {!collapsed && (
            <>
              <div className="flex-1 overflow-hidden ml-3">
                <p className="text-sm font-medium truncate text-white">{profile?.fullName || user?.email}</p>
                <p className="text-xs text-[#7A9C8A] truncate">{profile?.role || "User"}</p>
              </div>
              <button
                onClick={() => auth.signOut()}
                className="text-[#7A9C8A] hover:text-white p-2 transition rounded-lg hover:bg-white/10"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar — fixed position so it stays on scroll */}
      <aside className="hidden lg:block sticky top-0 h-screen shrink-0 z-40">
        {sidebarContent}
      </aside>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 lg:hidden backdrop-blur-sm" onClick={onMobileClose} />
      )}

      {/* Mobile Sidebar Drawer */}
      <aside
        className={`fixed top-0 left-0 h-full z-50 lg:hidden transition-transform duration-300 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Force expanded on mobile */}
        <div className="flex flex-col h-full bg-[#004B21] text-white w-72">
          {/* Close button for mobile */}
          <div className="h-16 flex items-center justify-between px-4 border-b border-[#003818] shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-white rounded-full flex items-center justify-center shrink-0">
                <span className="text-[#004B21] font-bold text-xs">TF</span>
              </div>
              <div>
                <span className="font-bold text-base leading-tight block">TAILOR FASHION</span>
                <span className="text-[10px] text-[#7A9C8A]">Trimming Store</span>
              </div>
            </div>
            <button onClick={onMobileClose} className="p-2 hover:bg-white/10 rounded-lg transition">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Mobile Nav */}
          <div className="flex-1 overflow-y-auto py-2">
            <nav className="space-y-0.5 px-3">
              {menuItems.map((item) => {
                const Icon = item.icon;
                const hasSubMenus = item.subMenus && item.subMenus.length > 0;
                const isActive = !hasSubMenus && pathname === item.href;
                const isSubMenuOpen = openMenus[item.name];

                return (
                  <div key={item.name}>
                    {hasSubMenus ? (
                      <button
                        onClick={() => toggleMenu(item.name)}
                        className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-[#0FA958]/80 transition text-left"
                      >
                        <div className="flex items-center">
                          <Icon className="w-5 h-5 text-[#7A9C8A]" />
                          <span className="font-medium text-sm text-white/90 ml-3">{item.name}</span>
                        </div>
                        {isSubMenuOpen ? <ChevronDown className="w-4 h-4 text-white/70" /> : <ChevronRight className="w-4 h-4 text-white/70" />}
                      </button>
                    ) : (
                      <Link
                        href={item.href || "#"}
                        className={`flex items-center px-3 py-2.5 rounded-lg transition ${
                          isActive ? "bg-[#0FA958] text-white" : "hover:bg-white/10 text-white/90"
                        }`}
                        onClick={onMobileClose}
                      >
                        <Icon className={`w-5 h-5 ${isActive ? "text-white" : "text-[#7A9C8A]"}`} />
                        <span className="font-medium text-sm ml-3">{item.name}</span>
                      </Link>
                    )}
                    {hasSubMenus && isSubMenuOpen && (
                      <div className="mt-1 ml-11 space-y-0.5">
                        {item.subMenus?.map((sub) => {
                          const isSubActive = pathname === sub.href;
                          return (
                            <Link
                              key={sub.name}
                              href={sub.href}
                              className={`block px-3 py-2 rounded-lg text-sm transition ${
                                isSubActive ? "bg-white/10 text-white font-medium" : "text-white/70 hover:text-white hover:bg-white/5"
                              }`}
                              onClick={onMobileClose}
                            >
                              {sub.name}
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>

          {/* Mobile footer */}
          <div className="p-3 border-t border-[#003818] shrink-0 bg-[#003818]/50">
            <div className="flex items-center">
              <div className="w-9 h-9 bg-[#0FA958] rounded-full flex items-center justify-center font-bold text-white text-sm shrink-0">
                {profile?.fullName?.charAt(0) || user?.email?.charAt(0) || "U"}
              </div>
              <div className="flex-1 overflow-hidden ml-3">
                <p className="text-sm font-medium truncate text-white">{profile?.fullName || user?.email}</p>
                <p className="text-xs text-[#7A9C8A] truncate">{profile?.role || "User"}</p>
              </div>
              <button
                onClick={() => auth.signOut()}
                className="text-[#7A9C8A] hover:text-white p-2 transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
