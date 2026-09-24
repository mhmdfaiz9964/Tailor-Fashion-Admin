"use client";

import { useState, useEffect, useMemo } from "react";
import { Plus, Search, Filter, Edit, Trash2, Mail, Phone, User, Eye, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { Customer } from "@/types";
import { listenCustomers } from "@/lib/services/customers";
import { downloadCustomerLedger } from "@/lib/utils/ledgerExport";
import { Download } from "lucide-react";

const ITEMS_PER_PAGE = 10;

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const unsubscribe = listenCustomers((data) => {
      // Sort by createdAt descending — newest first (already handled in service, but ensure)
      const sorted = [...data].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setCustomers(sorted);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      const matchesSearch =
        (c.name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.companyName || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.phone || "").includes(searchQuery);
      const matchesStatus = statusFilter ? c.status === statusFilter : true;
      return matchesSearch && matchesStatus;
    });
  }, [customers, searchQuery, statusFilter]);

  // Pagination
  const totalPages = Math.ceil(filteredCustomers.length / ITEMS_PER_PAGE);
  const paginatedCustomers = filteredCustomers.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter]);

  // Helper to get display name — ensures proper display
  const getDisplayName = (c: Customer) => {
    return c.name || c.companyName || c.phone || "Unnamed Customer";
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Customers</h2>
          <div className="flex items-center text-sm text-slate-500 mt-1">
            <span>Home</span>
            <span className="mx-2">›</span>
            <span className="text-primary font-medium">Customers</span>
          </div>
        </div>
        <Link
          href="/customers/create"
          className="bg-primary text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-[#003818] transition flex items-center shadow-sm w-fit"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Customer
        </Link>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Filters */}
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
            <span className="text-xs text-slate-500 whitespace-nowrap">{filteredCustomers.length} total</span>
          </div>
        </div>

        {loading ? (
          <div className="p-8 flex justify-center items-center text-slate-500">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-4">
              <User className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">No Customers Found</h3>
            <p className="text-slate-500 mt-1">Get started by creating a new customer.</p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-6 py-3 font-medium">Customer Details</th>
                    <th className="px-6 py-3 font-medium">Contact Info</th>
                    <th className="px-6 py-3 font-medium text-right">Total Billed</th>
                    <th className="px-6 py-3 font-medium text-right">Pending Balance</th>
                    <th className="px-6 py-3 font-medium text-center">Status</th>
                    <th className="px-6 py-3 font-medium text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-800">
                  {paginatedCustomers.map((customer) => (
                    <tr key={customer.id} className="hover:bg-slate-50 transition group">
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <div className="w-10 h-10 rounded-full bg-primary text-white font-bold flex items-center justify-center mr-3 shadow-sm text-sm">
                            {getDisplayName(customer).charAt(0).toUpperCase()}
                          </div>
                          <div>
                            {/* Issue #9: Customer name clickable with green color */}
                            <Link
                              href={`/customers/${customer.id}`}
                              className="font-bold text-success hover:text-primary transition hover:underline"
                            >
                              {getDisplayName(customer)}
                            </Link>
                            <p className="text-xs text-slate-500 font-medium">
                              {customer.companyName && customer.name && customer.companyName !== customer.name
                                ? customer.companyName
                                : "Individual"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-1">
                          {customer.phone && (
                            <div className="flex items-center text-slate-600">
                              <Phone className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
                              {customer.phone}
                            </div>
                          )}
                          {customer.email && (
                            <div className="flex items-center text-slate-500 text-xs">
                              <Mail className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
                              {customer.email}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <p className="font-bold text-slate-900">Rs. {(customer.totalOwed || 0).toLocaleString()}</p>
                        <p className="text-xs text-slate-500">Paid: Rs. {(customer.totalPaid || 0).toLocaleString()}</p>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className={`font-bold text-base ${customer.pendingBalance > 0 ? "text-danger" : "text-success"}`}>
                          Rs. {(customer.pendingBalance || 0).toLocaleString()}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                            customer.status === "active" ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {customer.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Link
                            href={`/customers/${customer.id}`}
                            className="p-1.5 text-slate-400 hover:text-primary transition rounded-lg hover:bg-primary/10"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                          <button className="p-1.5 text-slate-400 hover:text-primary transition rounded-lg hover:bg-primary/10" title="Edit">
                            <Edit className="w-4 h-4" />
                          </button>
                          <button className="p-1.5 text-slate-400 hover:text-danger transition rounded-lg hover:bg-red-50" title="Delete">
                            <Trash2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => downloadCustomerLedger(customer)}
                            className="p-1.5 text-slate-400 hover:text-success transition rounded-lg hover:bg-green-50"
                            title="Download Ledger"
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
              {paginatedCustomers.map((customer) => (
                <div key={customer.id} className="p-4 hover:bg-slate-50 transition">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary text-white font-bold flex items-center justify-center shadow-sm text-sm shrink-0">
                      {getDisplayName(customer).charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <Link href={`/customers/${customer.id}`} className="font-bold text-success hover:text-primary transition text-sm block truncate">
                        {getDisplayName(customer)}
                      </Link>
                      {customer.phone && <p className="text-xs text-slate-500 mt-0.5">{customer.phone}</p>}
                      <div className="flex items-center justify-between mt-2">
                        <span className={`text-sm font-bold ${customer.pendingBalance > 0 ? "text-danger" : "text-success"}`}>
                          Due: Rs. {(customer.pendingBalance || 0).toLocaleString()}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                            customer.status === "active" ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {customer.status}
                        </span>
                      </div>
                    </div>
                    <Link
                      href={`/customers/${customer.id}`}
                      className="p-2 text-slate-400 hover:text-primary transition rounded-lg shrink-0"
                    >
                      <Eye className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="px-4 sm:px-6 py-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-xs sm:text-sm text-slate-500">
                  Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1} to {Math.min(currentPage * ITEMS_PER_PAGE, filteredCustomers.length)} of{" "}
                  {filteredCustomers.length} customers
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
