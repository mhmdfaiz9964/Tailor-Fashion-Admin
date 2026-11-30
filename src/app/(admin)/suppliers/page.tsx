"use client";

import { useState, useEffect, useMemo } from "react";
import { Plus, Search, Edit, Mail, Phone, Truck, Eye, ChevronLeft, ChevronRight, Globe } from "lucide-react";
import Link from "next/link";
import { Supplier } from "@/types";
import { listenSuppliers } from "@/lib/services/suppliers";
import { downloadSupplierLedger } from "@/lib/utils/ledgerExport";
import { Download } from "lucide-react";

const ITEMS_PER_PAGE = 10;

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedCountry, setSelectedCountry] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const unsubscribe = listenSuppliers((data) => {
      const sorted = [...data].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setSuppliers(sorted);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Compute real-time country counts
  const countryCounts = useMemo(() => {
    let sriLanka = 0;
    let india = 0;
    let china = 0;
    let other = 0;

    suppliers.forEach((s) => {
      const c = (s.country || "Sri Lanka").toLowerCase().trim();
      if (c.includes("sri") || c.includes("lanka")) {
        sriLanka++;
      } else if (c.includes("india")) {
        india++;
      } else if (c.includes("china")) {
        china++;
      } else {
        other++;
      }
    });

    return {
      all: suppliers.length,
      sriLanka,
      india,
      china,
      other,
    };
  }, [suppliers]);

  const filteredSuppliers = useMemo(() => {
    return suppliers.filter((s) => {
      const matchesSearch =
        (s.name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (s.companyName || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (s.phone || "").includes(searchQuery);

      const matchesStatus = statusFilter ? s.status === statusFilter : true;

      let matchesCountry = true;
      if (selectedCountry !== "all") {
        const c = (s.country || "Sri Lanka").toLowerCase().trim();
        if (selectedCountry === "sri_lanka") {
          matchesCountry = c.includes("sri") || c.includes("lanka");
        } else if (selectedCountry === "india") {
          matchesCountry = c.includes("india");
        } else if (selectedCountry === "china") {
          matchesCountry = c.includes("china");
        } else if (selectedCountry === "other") {
          matchesCountry = !c.includes("sri") && !c.includes("lanka") && !c.includes("india") && !c.includes("china");
        }
      }

      return matchesSearch && matchesStatus && matchesCountry;
    });
  }, [suppliers, searchQuery, statusFilter, selectedCountry]);

  const totalPages = Math.ceil(filteredSuppliers.length / ITEMS_PER_PAGE);
  const paginatedSuppliers = filteredSuppliers.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, selectedCountry]);

  const getDisplayName = (s: Supplier) => {
    return s.companyName || s.name || s.phone || "Unnamed Supplier";
  };

  const renderCountryBadge = (country?: string) => {
    const c = (country || "Sri Lanka").trim();
    const lower = c.toLowerCase();
    if (lower.includes("sri") || lower.includes("lanka")) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
          <span>🇱🇰</span>
          <span>Sri Lanka</span>
        </span>
      );
    }
    if (lower.includes("india")) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
          <span>🇮🇳</span>
          <span>India</span>
        </span>
      );
    }
    if (lower.includes("china")) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200">
          <span>🇨🇳</span>
          <span>China</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
        <span>🌐</span>
        <span>{c || "Other"}</span>
      </span>
    );
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Suppliers</h2>
          <div className="flex items-center text-sm text-slate-500 mt-1">
            <span>Home</span>
            <span className="mx-2">›</span>
            <span className="text-primary font-medium">Suppliers</span>
          </div>
        </div>
        <Link
          href="/suppliers/create"
          className="bg-primary text-white px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-[#003818] transition flex items-center shadow-sm w-fit"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Supplier
        </Link>
      </div>

      {/* Country Filter Tabs with Real-Time Counts */}
      <div className="bg-white rounded-2xl border border-slate-200 p-2 shadow-sm flex items-center gap-2 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setSelectedCountry("all")}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition shrink-0 ${
            selectedCountry === "all"
              ? "bg-primary text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          <span>All Countries</span>
          <span
            className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
              selectedCountry === "all" ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"
            }`}
          >
            {countryCounts.all}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSelectedCountry("sri_lanka")}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition shrink-0 ${
            selectedCountry === "sri_lanka"
              ? "bg-emerald-600 text-white shadow-sm"
              : "text-slate-600 hover:bg-emerald-50 hover:text-emerald-800"
          }`}
        >
          <span>🇱🇰</span>
          <span>Sri Lanka</span>
          <span
            className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
              selectedCountry === "sri_lanka" ? "bg-white/20 text-white" : "bg-emerald-100 text-emerald-800"
            }`}
          >
            {countryCounts.sriLanka}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSelectedCountry("india")}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition shrink-0 ${
            selectedCountry === "india"
              ? "bg-amber-600 text-white shadow-sm"
              : "text-slate-600 hover:bg-amber-50 hover:text-amber-800"
          }`}
        >
          <span>🇮🇳</span>
          <span>India</span>
          <span
            className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
              selectedCountry === "india" ? "bg-white/20 text-white" : "bg-amber-100 text-amber-800"
            }`}
          >
            {countryCounts.india}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSelectedCountry("china")}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition shrink-0 ${
            selectedCountry === "china"
              ? "bg-rose-600 text-white shadow-sm"
              : "text-slate-600 hover:bg-rose-50 hover:text-rose-800"
          }`}
        >
          <span>🇨🇳</span>
          <span>China</span>
          <span
            className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
              selectedCountry === "china" ? "bg-white/20 text-white" : "bg-rose-100 text-rose-800"
            }`}
          >
            {countryCounts.china}
          </span>
        </button>

        {countryCounts.other > 0 && (
          <button
            type="button"
            onClick={() => setSelectedCountry("other")}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition shrink-0 ${
              selectedCountry === "other"
                ? "bg-slate-800 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <span>🌐</span>
            <span>Other</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                selectedCountry === "other" ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"
              }`}
            >
              {countryCounts.other}
            </span>
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-3 sm:p-4 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 sm:gap-4">
          <div className="relative w-full sm:max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, company, or phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
            />
          </div>
          <div className="flex items-center gap-2">
            <select
              className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 text-slate-700 bg-white transition"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <span className="text-xs font-medium text-slate-500 whitespace-nowrap bg-slate-100 px-2.5 py-1.5 rounded-lg">
              {filteredSuppliers.length} shown
            </span>
          </div>
        </div>

        {loading ? (
          <div className="p-12 flex justify-center items-center text-slate-500">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : filteredSuppliers.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-4">
              <Truck className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">No Suppliers Found</h3>
            <p className="text-slate-500 mt-1">
              {selectedCountry !== "all"
                ? "No suppliers registered for this country yet."
                : "Add your first supplier to manage inventory purchasing."}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold text-xs uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-3.5">Supplier Details</th>
                    <th className="px-6 py-3.5">Country / Origin</th>
                    <th className="px-6 py-3.5">Contact Info</th>
                    <th className="px-6 py-3.5 text-right">Total Purchased</th>
                    <th className="px-6 py-3.5 text-right">Pending Payable</th>
                    <th className="px-6 py-3.5 text-center">Status</th>
                    <th className="px-6 py-3.5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-800">
                  {paginatedSuppliers.map((supplier) => (
                    <tr key={supplier.id} className="hover:bg-slate-50 transition group">
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center mr-3 shadow-sm text-sm">
                            {getDisplayName(supplier).charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <Link
                              href={`/suppliers/${supplier.id}`}
                              className="font-bold text-success hover:text-primary transition hover:underline block"
                            >
                              {getDisplayName(supplier)}
                            </Link>
                            <p className="text-xs text-slate-500 font-medium">
                              {supplier.companyName && supplier.name && supplier.companyName !== supplier.name
                                ? supplier.name
                                : "Vendor"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {renderCountryBadge(supplier.country)}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-1">
                          {supplier.phone && (
                            <div className="flex items-center text-slate-600 font-medium">
                              <Phone className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
                              {supplier.phone}
                            </div>
                          )}
                          {supplier.email && (
                            <div className="flex items-center text-slate-500 text-xs">
                              <Mail className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
                              {supplier.email}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <p className="font-bold text-slate-900">Rs. {(supplier.totalBilled || 0).toLocaleString()}</p>
                        <p className="text-xs text-slate-500">Paid: Rs. {(supplier.totalPaid || 0).toLocaleString()}</p>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className={`font-bold text-base ${supplier.pendingBalance > 0 ? "text-danger" : "text-slate-900"}`}>
                          Rs. {(supplier.pendingBalance || 0).toLocaleString()}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                            supplier.status === "active" ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {supplier.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex items-center justify-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Link
                            href={`/suppliers/${supplier.id}`}
                            className="p-1.5 text-slate-400 hover:text-primary transition rounded-lg hover:bg-primary/10"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                          <Link
                            href={`/suppliers/${supplier.id}/edit`}
                            className="p-1.5 text-slate-400 hover:text-primary transition rounded-lg hover:bg-primary/10"
                            title="Edit Supplier"
                          >
                            <Edit className="w-4 h-4" />
                          </Link>
                          <button
                            onClick={() => downloadSupplierLedger(supplier)}
                            className="p-1.5 text-slate-400 hover:text-success transition rounded-lg hover:bg-green-50"
                            title="Download Statement"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden divide-y divide-slate-200">
              {paginatedSuppliers.map((supplier) => (
                <div key={supplier.id} className="p-4 hover:bg-slate-50 transition space-y-2">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center shadow-sm text-sm shrink-0">
                      {getDisplayName(supplier).charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <Link href={`/suppliers/${supplier.id}`} className="font-bold text-success hover:text-primary transition text-sm block truncate">
                        {getDisplayName(supplier)}
                      </Link>
                      <div className="mt-1 flex items-center gap-2">
                        {renderCountryBadge(supplier.country)}
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            supplier.status === "active" ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {supplier.status}
                        </span>
                      </div>
                      {supplier.phone && <p className="text-xs text-slate-500 mt-1">{supplier.phone}</p>}
                      <div className="flex items-center justify-between mt-2">
                        <span className={`text-sm font-bold ${supplier.pendingBalance > 0 ? "text-danger" : "text-slate-900"}`}>
                          Payable: Rs. {(supplier.pendingBalance || 0).toLocaleString()}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1 shrink-0">
                      <Link href={`/suppliers/${supplier.id}`} className="p-2 text-slate-400 hover:text-primary transition rounded-lg">
                        <Eye className="w-4 h-4" />
                      </Link>
                      <Link href={`/suppliers/${supplier.id}/edit`} className="p-2 text-slate-400 hover:text-primary transition rounded-lg">
                        <Edit className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="px-4 sm:px-6 py-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-xs sm:text-sm text-slate-500">
                  Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1} to {Math.min(currentPage * ITEMS_PER_PAGE, filteredSuppliers.length)} of{" "}
                  {filteredSuppliers.length} suppliers
                </p>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                    let pageNum: number;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setCurrentPage(pageNum)}
                        className={`w-9 h-9 rounded-lg text-sm font-medium transition ${
                          currentPage === pageNum ? "bg-primary text-white shadow-sm" : "border border-slate-200 hover:bg-slate-50 text-slate-700"
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                  <button
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
