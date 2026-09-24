"use client";

import { useEffect, useState, useMemo } from "react";
import WelcomeHeader from "@/components/dashboard/WelcomeHeader";
import QuickActions from "@/components/dashboard/QuickActions";
import StatCards from "@/components/dashboard/StatCards";
import DashboardPendingCheques from "@/components/dashboard/DashboardPendingCheques";
import PendingDuesSection from "@/components/dashboard/PendingDuesSection";
import DueInvoicesList from "@/components/dashboard/DueInvoicesList";
import RecentActivities from "@/components/dashboard/RecentActivities";
import NotesWidget from "@/components/dashboard/NotesWidget";
import SalesPerformanceChart from "@/components/dashboard/SalesPerformanceChart";
import MonthlySalesProfitChart from "@/components/dashboard/MonthlySalesProfitChart";
import ChequeAnalytics from "@/components/dashboard/ChequeAnalytics";
import BankSummary from "@/components/dashboard/BankSummary";
import InventoryHealth from "@/components/dashboard/InventoryHealth";
import TopSellingProducts from "@/components/dashboard/TopSellingProducts";

import { Invoice, Cheque, Customer, Supplier, BankAccount, Transaction, Expense } from "@/types";
import { listenInvoices } from "@/lib/services/invoices";
import { listenCheques } from "@/lib/services/cheques";
import { listenCustomers } from "@/lib/services/customers";
import { listenSuppliers } from "@/lib/services/suppliers";
import { listenBanks } from "@/lib/services/banks";
import { listenExpenses } from "@/lib/services/expenses";
import { collection, onSnapshot, query, orderBy, limit } from "firebase/firestore";
import { db } from "@/lib/firebase";

export default function DashboardPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [cheques, setCheques] = useState<Cheque[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Real-time Firestore subscriptions for live dashboard data
    const unsubInvoices = listenInvoices((data) => {
      setInvoices(data || []);
      setLoading(false);
    });

    const unsubCheques = listenCheques((data) => {
      setCheques(data || []);
    });

    const unsubCustomers = listenCustomers((data) => {
      setCustomers(data || []);
    });

    const unsubSuppliers = listenSuppliers((data) => {
      setSuppliers(data || []);
    });

    const unsubBanks = listenBanks((data) => {
      setBanks(data || []);
    });

    const unsubExpenses = listenExpenses((data) => {
      setExpenses(data || []);
    });

    // Listen to recent transactions
    const txQuery = query(collection(db, "transactions"), orderBy("createdAt", "desc"), limit(20));
    const unsubTransactions = onSnapshot(txQuery, (snapshot) => {
      const txs = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Transaction));
      setTransactions(txs);
    }, (err) => {
      console.error("Transactions listener error:", err);
    });

    return () => {
      unsubInvoices();
      unsubCheques();
      unsubCustomers();
      unsubSuppliers();
      unsubBanks();
      unsubExpenses();
      unsubTransactions();
    };
  }, []);

  // Compute live statistics for StatCards
  const stats = useMemo(() => {
    const totalSales = invoices.reduce((sum, inv) => sum + (Number(inv.total) || 0), 0);
    const invoiceDueTotal = invoices.reduce((sum, inv) => sum + (Number(inv.dueAmount) || 0), 0);
    const customerBalanceTotal = customers.reduce((sum, c) => sum + (Number(c.pendingBalance) || 0), 0);
    const customerDueTotal = Math.max(invoiceDueTotal, customerBalanceTotal);

    const supplierDueTotal = suppliers.reduce((sum, s) => sum + (Number(s.pendingBalance) || 0), 0);

    const pendingCheques = cheques
      .filter((c) => (c.status === "pending" || c.status === "deposited" || c.status === "transferred") && !c.isDeleted)
      .reduce((sum, c) => sum + (Number(c.amount) || 0), 0);

    const totalExpenses = expenses.reduce((sum, exp) => sum + (Number(exp.amount) || 0), 0);
    const currentCashBalance = banks.reduce((sum, b) => sum + (Number(b.currentBalance) || 0), 0);
    const netProfit = Math.max(0, totalSales - totalExpenses);

    return {
      totalSales,
      currentCashBalance,
      totalExpenses,
      totalCustomers: customers.length,
      customerDueTotal,
      supplierDueTotal,
      pendingCheques,
      netProfit,
    };
  }, [invoices, customers, suppliers, cheques, expenses, banks]);

  if (loading) {
    return (
      <div className="space-y-6 pb-20">
        <div className="h-28 bg-slate-200/70 rounded-2xl animate-pulse" />
        <div className="h-28 bg-slate-200/70 rounded-2xl animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-32 bg-slate-200/70 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 max-w-[1600px] mx-auto">
      {/* 1. Header & Quick Actions (1st Section) */}
      <WelcomeHeader />
      <QuickActions />

      {/* 2. Key Metrics & Financial Overview */}
      <StatCards stats={stats} />

      {/* 3. Pending Cheques List with In / Out / Transferred filter */}
      <DashboardPendingCheques cheques={cheques} />

      {/* 4. Customer Pending Payments & Supplier Payments Due */}
      <PendingDuesSection customers={customers} suppliers={suppliers} />

      {/* 5. Invoices with Due Payment (showing customer name, amount due, and '53 days overdue') */}
      <DueInvoicesList invoices={invoices} banks={banks} />

      {/* 6. Recent Activities & Recent Notes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <RecentActivities transactions={transactions} invoices={invoices} />
        </div>
        <div className="lg:col-span-1">
          <NotesWidget />
        </div>
      </div>

      {/* 7. Charts & Business Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <SalesPerformanceChart />
        <ChequeAnalytics />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <MonthlySalesProfitChart />
        <BankSummary />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <TopSellingProducts />
        <InventoryHealth />
      </div>
    </div>
  );
}
