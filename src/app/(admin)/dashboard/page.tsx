"use client";

import { useEffect, useState } from "react";
import WelcomeHeader from "@/components/dashboard/WelcomeHeader";
import StatCards from "@/components/dashboard/StatCards";
import SalesPerformanceChart from "@/components/dashboard/SalesPerformanceChart";
import MonthlySalesProfitChart from "@/components/dashboard/MonthlySalesProfitChart";
import ChequeAnalytics from "@/components/dashboard/ChequeAnalytics";
import BankSummary from "@/components/dashboard/BankSummary";
import InventoryHealth from "@/components/dashboard/InventoryHealth";
import TopSellingProducts from "@/components/dashboard/TopSellingProducts";
import RecentActivities from "@/components/dashboard/RecentActivities";
import QuickActions from "@/components/dashboard/QuickActions";
import InvestorsWidget from "@/components/dashboard/InvestorsWidget";
import NotesWidget from "@/components/dashboard/NotesWidget";

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);

  // In a real application, we would use Firebase onSnapshot hooks here
  // to populate this state with real-time data from Firestore.
  // For the initial deployment (since creation forms don't exist yet),
  // we simulate the data load to show the premium empty/placeholder states.
  const [stats] = useState({
    totalSales: 2450000,
    currentCashBalance: 154000,
    totalExpenses: 85000,
    totalCustomers: 450,
    customerDueTotal: 250000,
    supplierDueTotal: 180000,
    pendingCheques: 125000,
    netProfit: 600000
  });

  useEffect(() => {
    // Simulate Firebase connection load
    const timer = setTimeout(() => setLoading(false), 1000);
    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-24 bg-slate-200 rounded-xl animate-pulse"></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-32 bg-slate-200 rounded-xl animate-pulse"></div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-72 bg-slate-200 rounded-xl animate-pulse"></div>
          <div className="h-72 bg-slate-200 rounded-xl animate-pulse"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20"> {/* pb-20 prevents floating action button overlap */}
      <WelcomeHeader />
      
      <StatCards stats={stats} />
      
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <QuickActions />
        <InvestorsWidget />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <RecentActivities />
        <NotesWidget />
      </div>
    </div>
  );
}
