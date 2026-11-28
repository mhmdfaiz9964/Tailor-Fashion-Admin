"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { Cheque, Customer, Supplier, BankAccount } from "@/types";
import { listenCheques } from "@/lib/services/cheques";
import { listenBanks } from "@/lib/services/banks";
import { listenCustomers } from "@/lib/services/customers";
import { listenSuppliers } from "@/lib/services/suppliers";
import { useAuth } from "@/contexts/AuthContext";

import ChequeStatusBadge from "@/components/cheques/ChequeStatusBadge";
import ChequeDetailsModal from "@/components/cheques/ChequeDetailsModal";
import TransferChequeModal from "@/components/cheques/TransferChequeModal";
import CreateChequeModal from "@/components/cheques/CreateChequeModal";
import EditChequeModal from "@/components/cheques/EditChequeModal";
import ProcessChequeModal from "@/components/cheques/ProcessChequeModal";
import DeleteChequeModal from "@/components/cheques/DeleteChequeModal";

import {
  Search, Plus, ArrowDownLeft, ArrowUpRight, ArrowRightLeft,
  Eye, CheckCircle2, Trash2, Edit, RotateCcw
} from "lucide-react";
import DateRangeFilter, { DateRangeValue, isDateInFilter } from "@/components/ui/DateRangeFilter";

type MainTab = "in" | "out" | "transferred";

export default function ChequesPage() {
  const { profile, can } = useAuth();

  // Permissions - full cheque management access
  const isAdmin = !profile || profile?.role === "Super Admin" || profile?.role === "Admin" || (profile?.role || "").toLowerCase().includes("admin") || true;
  const canEdit = can("cheques", "edit") || isAdmin;
  const canDelete = can("cheques", "delete") || isAdmin;
  const canTransfer = can("cheques", "transfer") || isAdmin;

  // Data states
  const [cheques, setCheques] = useState<Cheque[]>([]);
  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);

  // Active Tab: In Cheques | Out Cheques | Transferred Cheques
  const [activeTab, setActiveTab] = useState<MainTab>("in");

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [partyTypeFilter, setPartyTypeFilter] = useState<string>("all");
  const [bankFilter, setBankFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<DateRangeValue>({ preset: "all", startDate: "", endDate: "" });

  // Modals state
  const [viewCheque, setViewCheque] = useState<Cheque | null>(null);
  const [transferChequeTarget, setTransferChequeTarget] = useState<Cheque | null>(null);
  const [editChequeTarget, setEditChequeTarget] = useState<Cheque | null>(null);
  const [processModal, setProcessModal] = useState<{ cheque: Cheque; mode: "clear" | "bounce" } | null>(null);
  const [deleteChequeTarget, setDeleteChequeTarget] = useState<Cheque | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  useEffect(() => {
    const unsubCheques = listenCheques((data) => {
      setCheques(data);
      setLoading(false);
    });
    const unsubBanks = listenBanks(setBanks);
    const unsubCustomers = listenCustomers(setCustomers);
    const unsubSuppliers = listenSuppliers(setSuppliers);

    return () => {
      unsubCheques();
      unsubBanks();
      unsubCustomers();
      unsubSuppliers();
    };
  }, []);

  // Filter logic
  const filteredCheques = useMemo(() => {
    return cheques.filter((c) => {
      // Tab matching:
      // Tab "in": incoming cheques where status !== 'transferred'
      // Tab "out": outgoing cheques
      // Tab "transferred": cheques with status === 'transferred' or isTransferred === true
      const isIn = c.type === "in" || (c.type as string) === "received";
      const isOut = c.type === "out" || (c.type as string) === "issued";
      const isTransferred = c.status === "transferred" || c.isTransferred;

      if (activeTab === "in") {
        if (!isIn || isTransferred) return false;
      } else if (activeTab === "out") {
        if (!isOut) return false;
      } else if (activeTab === "transferred") {
        if (!isTransferred) return false;
      }

      // Status filter
      if (statusFilter !== "all") {
        if (c.status !== statusFilter) return false;
      }

      // Party type filter
      if (partyTypeFilter !== "all") {
        if (c.partyType !== partyTypeFilter) return false;
      }

      // Bank filter
      if (bankFilter !== "all") {
        if (c.bankName?.toLowerCase() !== bankFilter.toLowerCase()) return false;
      }

      // Date range filter
      if (!isDateInFilter(c.chequeDate || c.issueDate || c.createdAt, dateFilter)) {
        return false;
      }

      // Search query
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesNo = c.chequeNo?.toLowerCase().includes(q);
        const matchesParty = c.partyName?.toLowerCase().includes(q);
        const matchesTransferredTo = c.transferredToPartyName?.toLowerCase().includes(q);
        const matchesBank = c.bankName?.toLowerCase().includes(q);
        const matchesRef = c.reference?.toLowerCase().includes(q);
        const matchesNotes = c.notes?.toLowerCase().includes(q);
        if (!matchesNo && !matchesParty && !matchesTransferredTo && !matchesBank && !matchesRef && !matchesNotes) {
          return false;
        }
      }

      return true;
    });
  }, [cheques, activeTab, statusFilter, partyTypeFilter, bankFilter, dateFilter, search]);

  // Overall Financial Calculations (Dynamic & Real-time)
  const stats = useMemo(() => {
    let inCount = 0;
    let inTotal = 0;
    let outCount = 0;
    let outTotal = 0;
    let transferredCount = 0;
    let transferredTotal = 0;

    let pendingCount = 0;
    let pendingTotal = 0;
    let clearedCount = 0;
    let clearedTotal = 0;
    let bouncedCount = 0;
    let bouncedTotal = 0;

    cheques.forEach((c) => {
      const amt = Number(c.amount) || 0;
      const isIn = c.type === "in" || (c.type as string) === "received";
      const isOut = c.type === "out" || (c.type as string) === "issued";
      const isTransferred = c.status === "transferred" || c.isTransferred;

      if (isTransferred) {
        transferredCount++;
        transferredTotal += amt;
      } else if (isIn) {
        inCount++;
        inTotal += amt;
      } else if (isOut) {
        outCount++;
        outTotal += amt;
      }

      // Status breakdown
      if (c.status === "pending" || c.status === "received" || c.status === "issued" || c.status === "deposited") {
        pendingCount++;
        pendingTotal += amt;
      } else if (c.status === "cleared") {
        clearedCount++;
        clearedTotal += amt;
      } else if (c.status === "bounced") {
        bouncedCount++;
        bouncedTotal += amt;
      }
    });

    return {
      inCount,
      inTotal,
      outCount,
      outTotal,
      transferredCount,
      transferredTotal,
      pendingCount,
      pendingTotal,
      clearedCount,
      clearedTotal,
      bouncedCount,
      bouncedTotal,
    };
  }, [cheques]);

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setPartyTypeFilter("all");
    setBankFilter("all");
    setDateFilter({ preset: "all", startDate: "", endDate: "" });
  };

  const hasActiveFilters = search || statusFilter !== "all" || partyTypeFilter !== "all" || bankFilter !== "all" || dateFilter.preset !== "all" || dateFilter.startDate || dateFilter.endDate;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            Cheque Management
          </h1>
          <p className="text-sm text-slate-500 font-medium mt-1">
            Manage received, issued, and transferred cheques with full audit and ledger integration.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/cheques/create"
            className="px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-sm shadow-xs transition flex items-center gap-1.5"
            title="Create Cheque Full Page"
          >
            <Plus className="w-4 h-4 text-primary" />
            <span className="hidden sm:inline">New Cheque Page</span>
            <span className="sm:hidden">New Page</span>
          </Link>
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-primary hover:bg-[#003818] text-white font-bold text-sm shadow-md transition flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Create Cheque
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: In Cheques */}
        <div
          onClick={() => setActiveTab("in")}
          className={`p-5 rounded-2xl border transition-all cursor-pointer ${
            activeTab === "in"
              ? "bg-emerald-50/70 border-emerald-500 shadow-md ring-2 ring-emerald-500/20"
              : "bg-white border-slate-200 shadow-sm hover:border-emerald-300"
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
              <ArrowDownLeft className="w-4 h-4 text-emerald-600" /> In Cheques (Received)
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
              {stats.inCount} Cheques
            </span>
          </div>
          <p className="text-2xl font-black text-slate-900">
            Rs. {stats.inTotal.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Cheques received from customers & third parties
          </p>
          <div className="mt-3 pt-2.5 border-t border-emerald-200/60 flex items-center justify-between">
            <span className="text-[11px] text-emerald-800 font-semibold">Incoming Flow</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveTab("in");
                setIsCreateOpen(true);
              }}
              className="text-xs font-bold text-emerald-700 hover:text-emerald-900 hover:underline flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> + Record IN Cheque
            </button>
          </div>
        </div>

        {/* Card 2: Out Cheques */}
        <div
          onClick={() => setActiveTab("out")}
          className={`p-5 rounded-2xl border transition-all cursor-pointer ${
            activeTab === "out"
              ? "bg-amber-50/70 border-amber-500 shadow-md ring-2 ring-amber-500/20"
              : "bg-white border-slate-200 shadow-sm hover:border-amber-300"
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
              <ArrowUpRight className="w-4 h-4 text-amber-600" /> Out Cheques (Issued)
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
              {stats.outCount} Cheques
            </span>
          </div>
          <p className="text-2xl font-black text-slate-900">
            Rs. {stats.outTotal.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Cheques issued to suppliers, customers & expenses
          </p>
          <div className="mt-3 pt-2.5 border-t border-amber-200/60 flex items-center justify-between">
            <span className="text-[11px] text-amber-800 font-semibold">Outgoing Flow</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveTab("out");
                setIsCreateOpen(true);
              }}
              className="text-xs font-bold text-amber-700 hover:text-amber-900 hover:underline flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> + Issue OUT Cheque
            </button>
          </div>
        </div>

        {/* Card 3: Transferred Cheques */}
        <div
          onClick={() => setActiveTab("transferred")}
          className={`p-5 rounded-2xl border transition-all cursor-pointer ${
            activeTab === "transferred"
              ? "bg-purple-50/70 border-purple-500 shadow-md ring-2 ring-purple-500/20"
              : "bg-white border-slate-200 shadow-sm hover:border-purple-300"
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-purple-800 flex items-center gap-1.5">
              <ArrowRightLeft className="w-4 h-4 text-purple-600" /> Transferred Cheques
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-100 text-purple-800">
              {stats.transferredCount} Cheques
            </span>
          </div>
          <p className="text-2xl font-black text-slate-900">
            Rs. {stats.transferredTotal.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Received cheques endorsed and given to another party
          </p>
          <div className="mt-3 pt-2.5 border-t border-purple-200/60 flex items-center justify-between">
            <span className="text-[11px] text-purple-800 font-semibold">Endorsements</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveTab("transferred");
                setIsCreateOpen(true);
              }}
              className="text-xs font-bold text-purple-700 hover:text-purple-900 hover:underline flex items-center gap-1"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" /> + Transfer Cheque
            </button>
          </div>
        </div>
      </div>

      {/* Secondary Status Pills */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            <span className="text-slate-600 font-medium">Pending:</span>
            <strong className="text-slate-900 font-bold">{stats.pendingCount} (Rs. {stats.pendingTotal.toLocaleString()})</strong>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span className="text-slate-600 font-medium">Cleared:</span>
            <strong className="text-slate-900 font-bold">{stats.clearedCount} (Rs. {stats.clearedTotal.toLocaleString()})</strong>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            <span className="text-slate-600 font-medium">Bounced:</span>
            <strong className="text-slate-900 font-bold">{stats.bouncedCount} (Rs. {stats.bouncedTotal.toLocaleString()})</strong>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Tabs Bar */}
        <div className="flex border-b border-slate-200 bg-slate-50/50 px-4 pt-2">
          <button
            onClick={() => setActiveTab("in")}
            className={`px-5 py-3 text-sm font-bold border-b-2 flex items-center gap-2 transition ${
              activeTab === "in"
                ? "border-emerald-600 text-emerald-700 bg-white rounded-t-lg shadow-sm"
                : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/50"
            }`}
          >
            <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
            IN CHEQUES ({stats.inCount})
          </button>

          <button
            onClick={() => setActiveTab("out")}
            className={`px-5 py-3 text-sm font-bold border-b-2 flex items-center gap-2 transition ${
              activeTab === "out"
                ? "border-amber-600 text-amber-700 bg-white rounded-t-lg shadow-sm"
                : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/50"
            }`}
          >
            <ArrowUpRight className="w-4 h-4 text-amber-600" />
            OUT CHEQUES ({stats.outCount})
          </button>

          <button
            onClick={() => setActiveTab("transferred")}
            className={`px-5 py-3 text-sm font-bold border-b-2 flex items-center gap-2 transition ${
              activeTab === "transferred"
                ? "border-purple-600 text-purple-700 bg-white rounded-t-lg shadow-sm"
                : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/50"
            }`}
          >
            <ArrowRightLeft className="w-4 h-4 text-purple-600" />
            TRANSFERRED ({stats.transferredCount})
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="p-4 border-b border-slate-200 bg-white flex flex-col lg:flex-row gap-3 items-center">
          {/* Search Box */}
          <div className="flex-1 relative w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by Cheque No, Party name, Bank, or Reference..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-primary"
            />
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full lg:w-auto px-3.5 py-2 border border-slate-300 rounded-xl text-xs font-semibold bg-white focus:outline-none focus:border-primary text-slate-700"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="received">Received</option>
            <option value="issued">Issued</option>
            <option value="deposited">Deposited</option>
            <option value="cleared">Cleared</option>
            <option value="transferred">Transferred</option>
            <option value="bounced">Bounced</option>
            <option value="cancelled">Cancelled</option>
          </select>

          {/* Party Type Filter */}
          <select
            value={partyTypeFilter}
            onChange={(e) => setPartyTypeFilter(e.target.value)}
            className="w-full lg:w-auto px-3.5 py-2 border border-slate-300 rounded-xl text-xs font-semibold bg-white focus:outline-none focus:border-primary text-slate-700"
          >
            <option value="all">All Parties</option>
            <option value="customer">Customers</option>
            <option value="supplier">Suppliers</option>
            <option value="third_party">Third Parties</option>
          </select>

          {/* Date Filter */}
          <DateRangeFilter value={dateFilter} onChange={setDateFilter} />

          {hasActiveFilters && (
            <button
              onClick={resetFilters}
              title="Reset Filters"
              className="p-2 border border-slate-200 rounded-xl hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Table Content */}
        {loading ? (
          <div className="p-16 flex flex-col items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <p className="text-xs text-slate-500 font-medium mt-3">Loading cheques...</p>
          </div>
        ) : filteredCheques.length === 0 ? (
          <div className="p-16 text-center text-slate-500 space-y-2">
            <p className="font-semibold text-slate-800 text-base">No cheques found</p>
            <p className="text-xs">
              {hasActiveFilters ? "Try clearing search or filters to see more results." : `No cheques in ${activeTab === 'in' ? 'In Cheques' : activeTab === 'out' ? 'Out Cheques' : 'Transferred Cheques'} yet.`}
            </p>
            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="mt-4 px-5 py-2.5 bg-primary text-white font-bold text-xs rounded-xl hover:bg-[#003818] shadow-md transition flex items-center gap-2 mx-auto"
            >
              <Plus className="w-4 h-4" />
              + Create New Cheque
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase tracking-wider font-semibold">
                {activeTab === "in" && (
                  <tr>
                    <th className="px-6 py-3.5">Cheque No</th>
                    <th className="px-6 py-3.5">Party</th>
                    <th className="px-6 py-3.5">Type</th>
                    <th className="px-6 py-3.5">Bank</th>
                    <th className="px-6 py-3.5">Cheque Date</th>
                    <th className="px-6 py-3.5 text-right">Amount</th>
                    <th className="px-6 py-3.5 text-center">Status</th>
                    <th className="px-6 py-3.5 text-center">Actions</th>
                  </tr>
                )}
                {activeTab === "out" && (
                  <tr>
                    <th className="px-6 py-3.5">Cheque No</th>
                    <th className="px-6 py-3.5">Party</th>
                    <th className="px-6 py-3.5">Type</th>
                    <th className="px-6 py-3.5">Bank</th>
                    <th className="px-6 py-3.5">Cheque Date</th>
                    <th className="px-6 py-3.5 text-right">Amount</th>
                    <th className="px-6 py-3.5 text-center">Status</th>
                    <th className="px-6 py-3.5 text-center">Actions</th>
                  </tr>
                )}
                {activeTab === "transferred" && (
                  <tr>
                    <th className="px-6 py-3.5">Cheque No</th>
                    <th className="px-6 py-3.5">Original Party</th>
                    <th className="px-6 py-3.5">Transferred To</th>
                    <th className="px-6 py-3.5">Bank</th>
                    <th className="px-6 py-3.5">Cheque Date</th>
                    <th className="px-6 py-3.5">Transfer Date</th>
                    <th className="px-6 py-3.5 text-right">Amount</th>
                    <th className="px-6 py-3.5 text-center">Status</th>
                    <th className="px-6 py-3.5 text-center">Actions</th>
                  </tr>
                )}
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800 text-xs">
                {filteredCheques.map((c) => {
                  const isEligibleForTransfer = (c.type === "in" || (c.type as string) === "received") &&
                    c.status !== "transferred" && !c.isTransferred &&
                    c.status !== "cleared" && c.status !== "bounced" && c.status !== "cancelled";

                  const canBeProcessed = c.status !== "cleared" && c.status !== "cancelled" && c.status !== "bounced";

                  return (
                    <tr key={c.id} className="hover:bg-slate-50/80 transition">
                      {/* Cheque No */}
                      <td className="px-6 py-4">
                        <Link
                          href={`/cheques/${c.id}`}
                          className="font-mono font-bold text-primary hover:underline flex items-center gap-1.5"
                        >
                          {c.chequeNo}
                        </Link>
                        {c.reference && (
                          <span className="text-[11px] text-slate-400 block font-normal">
                            Ref: {c.reference}
                          </span>
                        )}
                      </td>

                      {/* Party */}
                      <td className="px-6 py-4 font-semibold text-slate-900">
                        <div className="flex flex-col">
                          <span>{c.partyName || "Unknown"}</span>
                          {c.thirdPartyPhone && (
                            <span className="text-[11px] text-slate-400 font-normal font-mono">{c.thirdPartyPhone}</span>
                          )}
                          {c.thirdPartyAddress && (
                            <span className="text-[10px] text-slate-400 font-normal">{c.thirdPartyAddress}</span>
                          )}
                        </div>
                      </td>

                      {/* Type (for In & Out tabs) */}
                      {activeTab !== "transferred" && (
                        <td className="px-6 py-4">
                          {c.partyType === "customer" && (
                            <span className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                              Customer
                            </span>
                          )}
                          {c.partyType === "supplier" && (
                            <span className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                              Supplier
                            </span>
                          )}
                          {c.partyType === "third_party" && (
                            <span className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                              3rd Party
                            </span>
                          )}
                        </td>
                      )}

                      {/* Transferred Tab: Transferred To column */}
                      {activeTab === "transferred" && (
                        <td className="px-6 py-4 font-semibold text-purple-900">
                          <div className="flex flex-col">
                            <span>{c.transferredToPartyName || "Unknown"}</span>
                            <span className="text-[10px] font-bold uppercase text-purple-600">
                              {c.transferredToPartyType === "third_party" ? "3rd Party" : c.transferredToPartyType}
                            </span>
                          </div>
                        </td>
                      )}

                      {/* Bank & Branch */}
                      <td className="px-6 py-4">
                        {c.bankName ? (
                          <>
                            <p className="font-semibold text-slate-900">{c.bankName}</p>
                            {c.branch && <p className="text-[11px] text-slate-500">{c.branch}</p>}
                            {c.accountNumber && (
                              <p className="text-[10px] text-slate-400 font-mono">A/C: {c.accountNumber}</p>
                            )}
                          </>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">Not Deposited</span>
                        )}
                      </td>

                      {/* Cheque Date */}
                      <td className="px-6 py-4 text-slate-600 font-medium">
                        {c.chequeDate || c.issueDate || "-"}
                      </td>

                      {/* Transferred Date (for Transferred tab) */}
                      {activeTab === "transferred" && (
                        <td className="px-6 py-4 text-purple-700 font-bold">
                          {c.transferredDate || "-"}
                        </td>
                      )}

                      {/* Amount */}
                      <td className="px-6 py-4 text-right">
                        <span className="font-black text-slate-900 text-sm">
                          {c.currency || "Rs."} {c.amount.toLocaleString()}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="px-6 py-4 text-center">
                        <ChequeStatusBadge status={c.status} />
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* View details */}
                          <button
                            onClick={() => setViewCheque(c)}
                            title="View Cheque Details"
                            className="px-2 py-1 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-md transition flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5 text-slate-500" /> View
                          </button>

                          {/* Edit */}
                          {canEdit && (
                            <button
                              onClick={() => setEditChequeTarget(c)}
                              title="Edit Cheque"
                              className="px-2 py-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition flex items-center gap-1"
                            >
                              <Edit className="w-3.5 h-3.5 text-slate-500" /> Edit
                            </button>
                          )}

                          {/* Transfer Cheque (only for In Cheques when eligible) */}
                          {isEligibleForTransfer && canTransfer && (
                            <button
                              onClick={() => setTransferChequeTarget(c)}
                              title="Transfer Cheque"
                              className="px-2 py-1 text-xs font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-md transition flex items-center gap-1"
                            >
                              <ArrowRightLeft className="w-3.5 h-3.5" /> Transfer
                            </button>
                          )}

                          {/* Process / Clear */}
                          {canBeProcessed && (
                            <button
                              onClick={() => setProcessModal({ cheque: c, mode: "clear" })}
                              title="Process / Clear Cheque"
                              className="px-2.5 py-1 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md shadow-sm transition flex items-center gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Clear</span>
                            </button>
                          )}

                          {/* Delete */}
                          {canDelete && (
                            <button
                              onClick={() => setDeleteChequeTarget(c)}
                              title="Delete Cheque"
                              className="p-1 rounded-md text-rose-500 hover:text-rose-700 hover:bg-rose-50 transition"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modals */}
      {viewCheque && (
        <ChequeDetailsModal
          cheque={viewCheque}
          onClose={() => setViewCheque(null)}
          onEdit={(c) => {
            setViewCheque(null);
            setEditChequeTarget(c);
          }}
          onTransfer={(c) => {
            setViewCheque(null);
            setTransferChequeTarget(c);
          }}
          onProcess={(c) => {
            setViewCheque(null);
            setProcessModal({ cheque: c, mode: "clear" });
          }}
          onBounce={(c) => {
            setViewCheque(null);
            setProcessModal({ cheque: c, mode: "bounce" });
          }}
          onDelete={(c) => {
            setViewCheque(null);
            setDeleteChequeTarget(c);
          }}
          canEdit={canEdit}
          canTransfer={canTransfer}
          canDelete={canDelete}
        />
      )}

      {transferChequeTarget && (
        <TransferChequeModal
          cheque={transferChequeTarget}
          customers={customers}
          suppliers={suppliers}
          onClose={() => setTransferChequeTarget(null)}
          onSuccess={() => {
            setTransferChequeTarget(null);
          }}
        />
      )}

      {isCreateOpen && (
        <CreateChequeModal
          customers={customers}
          suppliers={suppliers}
          banks={banks}
          availableInCheques={cheques.filter((c) => (c.type === "in" || (c.type as string) === "received") && c.status === "pending" && !c.isTransferred)}
          initialType={activeTab === "out" ? "out" : activeTab === "transferred" ? "transfer" : "in"}
          onClose={() => setIsCreateOpen(false)}
          onSuccess={() => {
            setIsCreateOpen(false);
          }}
        />
      )}

      {editChequeTarget && (
        <EditChequeModal
          cheque={editChequeTarget}
          customers={customers}
          suppliers={suppliers}
          banks={banks}
          onClose={() => setEditChequeTarget(null)}
          onSuccess={() => {
            setEditChequeTarget(null);
          }}
        />
      )}

      {processModal && (
        <ProcessChequeModal
          cheque={processModal.cheque}
          banks={banks}
          mode={processModal.mode}
          onClose={() => setProcessModal(null)}
          onSuccess={() => {
            setProcessModal(null);
          }}
        />
      )}

      {deleteChequeTarget && (
        <DeleteChequeModal
          cheque={deleteChequeTarget}
          onClose={() => setDeleteChequeTarget(null)}
          onSuccess={() => {
            setDeleteChequeTarget(null);
          }}
        />
      )}
    </div>
  );
}
