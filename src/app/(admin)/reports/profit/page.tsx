"use client";

import { useEffect, useState } from "react";
import { Invoice, Expense, Purchase } from "@/types";
import { listenInvoices } from "@/lib/services/invoices";
import { listenExpenses } from "@/lib/services/expenses";
import { listenPurchases } from "@/lib/services/purchases";
import { ArrowLeft, Printer, Download } from "lucide-react";
import Link from "next/link";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function ProfitReportPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  useEffect(() => {
    let invoicesData: Invoice[] = [];
    let expensesData: Expense[] = [];
    let purchasesData: Purchase[] = [];
    let loadCount = 0;

    const checkLoaded = () => {
      loadCount++;
      if (loadCount === 3) {
        setInvoices(invoicesData);
        setExpenses(expensesData);
        setPurchases(purchasesData);
        setLoading(false);
      }
    };

    const unsubI = listenInvoices(d => { invoicesData = d; checkLoaded(); });
    const unsubE = listenExpenses(d => { expensesData = d; checkLoaded(); });
    const unsubP = listenPurchases(d => { purchasesData = d; checkLoaded(); });

    return () => { unsubI(); unsubE(); unsubP(); };
  }, []);

  const filterByDate = (dateString: string) => {
    if (!startDate && !endDate) return true;
    const d = new Date(dateString);
    if (startDate && d < new Date(startDate)) return false;
    if (endDate && d > new Date(endDate)) return false;
    return true;
  };

  const filteredInvoices = invoices.filter(i => filterByDate(i.invoiceDate));
  const filteredExpenses = expenses.filter(e => filterByDate(e.expenseDate));
  const filteredPurchases = purchases.filter(p => filterByDate(p.purchaseDate));

  const totalRevenue = filteredInvoices.reduce((sum, i) => sum + i.total, 0);
  const totalCollected = filteredInvoices.reduce((sum, i) => sum + i.paidAmount, 0);

  const cogs = filteredPurchases.reduce((sum, p) => sum + p.grandTotal, 0);
  const totalExpensesAmount = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);

  const totalCost = cogs + totalExpensesAmount;
  const grossProfit = totalRevenue - cogs;
  const netProfit = totalRevenue - totalCost;

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.text("Profit & Loss Report", 14, 15);
    
    autoTable(doc, {
      startY: 20,
      head: [['Metric', 'Amount (Rs)']],
      body: [
        ['Total Revenue (Sales)', totalRevenue.toLocaleString()],
        ['Total Revenue Collected', totalCollected.toLocaleString()],
        ['Cost of Goods Sold (Purchases)', cogs.toLocaleString()],
        ['Gross Profit', grossProfit.toLocaleString()],
        ['Total Operating Expenses', totalExpensesAmount.toLocaleString()],
        ['Net Profit', netProfit.toLocaleString()],
      ],
    });
    
    doc.save("Profit_Loss_Report.pdf");
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      <div className="flex items-center gap-4">
        <Link href="/reports" className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 transition">
          <ArrowLeft className="w-5 h-5 text-slate-600" />
        </Link>
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Profit & Loss Report</h1>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
        <div className="flex items-center gap-2 flex-1">
          <input type="date" value={startDate} onChange={e=>setStartDate(e.target.value)} className="px-3 py-2 border rounded-lg text-sm w-full" />
          <span className="text-slate-400 font-bold">to</span>
          <input type="date" value={endDate} onChange={e=>setEndDate(e.target.value)} className="px-3 py-2 border rounded-lg text-sm w-full" />
        </div>
        <button onClick={exportPDF} className="p-2 border rounded-lg hover:bg-slate-50 text-slate-600 flex items-center gap-2">
          <Printer className="w-4 h-4" /> <span className="text-sm font-bold">PDF</span>
        </button>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-500">Calculating profit...</div>
      ) : (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 bg-slate-50">
              <h2 className="text-lg font-bold text-slate-900">Income</h2>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                <span className="text-slate-600 font-medium">Total Sales Revenue</span>
                <span className="text-lg font-bold text-slate-900">Rs. {totalRevenue.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-500 pl-4">Revenue Collected</span>
                <span className="text-success font-bold">Rs. {totalCollected.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-500 pl-4">Pending Collection</span>
                <span className="text-orange-500 font-bold">Rs. {(totalRevenue - totalCollected).toLocaleString()}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 bg-slate-50">
              <h2 className="text-lg font-bold text-slate-900">Cost of Goods Sold (COGS)</h2>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                <span className="text-slate-600 font-medium">Total Purchases</span>
                <span className="text-lg font-bold text-red-600">Rs. {cogs.toLocaleString()}</span>
              </div>
            </div>
          </div>

          <div className="bg-emerald-50 rounded-xl border border-emerald-200 p-6 flex justify-between items-center">
            <h2 className="text-xl font-bold text-emerald-900">Gross Profit</h2>
            <span className="text-2xl font-black text-emerald-700">Rs. {grossProfit.toLocaleString()}</span>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 bg-slate-50">
              <h2 className="text-lg font-bold text-slate-900">Operating Expenses</h2>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                <span className="text-slate-600 font-medium">Total Expenses</span>
                <span className="text-lg font-bold text-red-600">Rs. {totalExpensesAmount.toLocaleString()}</span>
              </div>
            </div>
          </div>

          <div className={`p-6 rounded-xl border flex justify-between items-center ${netProfit >= 0 ? 'bg-primary text-white border-primary' : 'bg-red-600 text-white border-red-600'}`}>
            <h2 className="text-2xl font-black">Net Profit</h2>
            <span className="text-3xl font-black">Rs. {netProfit.toLocaleString()}</span>
          </div>
        </div>
      )}
    </div>
  );
}
