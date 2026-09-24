"use client";

import { useState, useRef, useEffect } from "react";
import { Search, UserPlus, CheckCircle2, X } from "lucide-react";
import { Customer } from "@/types";
import { createCustomer } from "@/lib/services/customers";

interface Props {
  customers: Customer[];
  value: string;
  onChange: (customerId: string) => void;
  error?: string;
}

export default function CustomerDropdown({ customers, value, onChange, error }: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Modal State
  const [newCust, setNewCust] = useState({
    name: "",
    companyName: "",
    phone: "",
    email: "",
    address: "",
    city: "",
    openingBalance: 0,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedCustomer = customers.find((c) => c.id === value);

  const filtered = customers.filter((c) => {
    const q = search.toLowerCase();
    return (c.name || "").toLowerCase().includes(q) || (c.companyName || "").toLowerCase().includes(q) || (c.phone || "").includes(q);
  });

  const handleSaveCustomer = async () => {
    if (!newCust.name && !newCust.companyName) return alert("Name or Company Name is required");
    setSaving(true);
    try {
      const saved = await createCustomer({
        name: newCust.name || newCust.companyName,
        companyName: newCust.companyName || newCust.name,
        phone: newCust.phone,
        email: newCust.email,
        address: newCust.address,
        city: newCust.city,
        openingBalance: Number(newCust.openingBalance) || 0,
        status: "active",
        totalBilled: 0,
        totalPaid: 0,
        totalOwed: Number(newCust.openingBalance) || 0,
        pendingBalance: Number(newCust.openingBalance) || 0,
      } as any); // eslint-disable-line @typescript-eslint/no-explicit-any

      setModalOpen(false);
      onChange(saved.id!);
      setNewCust({ name: "", companyName: "", phone: "", email: "", address: "", city: "", openingBalance: 0 });
    } catch (e) {
      console.error(e);
      alert("Failed to create customer");
    }
    setSaving(false);
  };

  // Helper to get a display name — ensures we never show an empty name
  const getDisplayName = (c: Customer) => {
    return c.companyName || c.name || c.phone || "Unnamed Customer";
  };

  const getSubName = (c: Customer) => {
    if (c.companyName && c.name && c.companyName !== c.name) return c.name;
    return c.phone || "";
  };

  return (
    <div className="relative flex-1" ref={dropdownRef}>
      <div className="flex gap-2 sm:gap-3">
        <div
          onClick={() => setOpen(!open)}
          className={`flex-1 flex items-center justify-between px-3 py-2.5 border-2 rounded-xl text-sm bg-white cursor-pointer transition-all ${
            error ? "border-red-400 bg-red-50/50" : "border-slate-200 hover:border-primary/40"
          } focus-within:ring-2 focus-within:ring-primary/20`}
        >
          {selectedCustomer ? (
            <div className="flex flex-col min-w-0">
              <span className="font-bold text-slate-900 truncate">{getDisplayName(selectedCustomer)}</span>
              <span className="text-xs text-slate-500 truncate">
                {selectedCustomer.phone && `${selectedCustomer.phone} • `}Due: Rs. {(selectedCustomer.pendingBalance || 0).toLocaleString()}
              </span>
            </div>
          ) : (
            <span className="text-slate-400">Select a customer...</span>
          )}
          <Search className="w-4 h-4 text-slate-400 shrink-0 ml-2" />
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="px-3 sm:px-4 py-2.5 bg-white border-2 border-primary/30 text-primary rounded-xl text-sm font-bold hover:bg-primary/5 transition whitespace-nowrap flex items-center gap-1.5"
        >
          <UserPlus className="w-4 h-4" /> <span className="hidden sm:inline">New</span>
        </button>
      </div>

      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}

      {open && (
        <div className="absolute top-full left-0 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-2xl z-[9999] max-h-80 flex flex-col">
          <div className="p-2 border-b border-slate-100">
            <input
              type="text"
              autoFocus
              placeholder="Search by name, company, or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-primary transition"
            />
          </div>
          <div className="overflow-y-auto p-1 flex-1">
            {filtered.length === 0 ? (
              <div className="p-4 text-center text-sm text-slate-500">No customers found.</div>
            ) : (
              filtered.map((c) => (
                <div
                  key={c.id}
                  onClick={() => {
                    onChange(c.id!);
                    setOpen(false);
                    setSearch("");
                  }}
                  className={`flex items-center justify-between p-3 hover:bg-slate-50 rounded-lg cursor-pointer transition ${value === c.id ? "bg-primary/5 ring-1 ring-primary/20" : ""}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-primary/10 text-primary font-bold text-sm flex items-center justify-center shrink-0">
                      {(c.name || c.companyName || "?").charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{getDisplayName(c)}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {getSubName(c)} {c.email ? `• ${c.email}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 ml-2">
                    <p className="text-xs font-bold text-danger">Due: Rs. {(c.pendingBalance || 0).toLocaleString()}</p>
                    {value === c.id && <CheckCircle2 className="w-4 h-4 text-primary ml-auto mt-1" />}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* New Customer Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-[100] p-4 backdrop-blur-sm" onClick={() => setModalOpen(false)}>
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-primary/5 to-transparent">
              <h3 className="text-lg font-bold text-slate-900">Create New Customer</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={newCust.name}
                    onChange={(e) => setNewCust({ ...newCust, name: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Company / Display Name *</label>
                  <input
                    type="text"
                    value={newCust.companyName}
                    onChange={(e) => setNewCust({ ...newCust, companyName: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Mobile Number</label>
                  <input
                    type="text"
                    value={newCust.phone}
                    onChange={(e) => setNewCust({ ...newCust, phone: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={newCust.email}
                    onChange={(e) => setNewCust({ ...newCust, email: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Address</label>
                <input
                  type="text"
                  value={newCust.address}
                  onChange={(e) => setNewCust({ ...newCust, address: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={newCust.city}
                    onChange={(e) => setNewCust({ ...newCust, city: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Opening Balance (Rs)</label>
                  <input
                    type="number"
                    value={newCust.openingBalance}
                    onChange={(e) => setNewCust({ ...newCust, openingBalance: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
                  />
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex flex-col sm:flex-row justify-end gap-3">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveCustomer}
                disabled={saving}
                className="px-6 py-2 bg-primary text-white rounded-xl text-sm font-bold hover:bg-[#003818] transition disabled:opacity-50 shadow-sm"
              >
                {saving ? "Saving..." : "Save Customer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
