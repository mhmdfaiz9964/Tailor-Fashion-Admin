"use client";

import { useEffect, useState, useMemo } from "react";
import { Invoice, Return } from "@/types";
import { listenInvoices } from "@/lib/services/invoices";
import { listenReturns } from "@/lib/services/returns";
import { 
  Search, Download, Printer, ArrowLeft, 
  IndianRupee, TrendingUp, TrendingDown,
  ShoppingBag, CheckCircle2, AlertCircle, Percent
} from "lucide-react";
import Link from "next/link";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function SalesReportPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [returns, setReturns] = useState<Return[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [quickDate, setQuickDate] = useState<"all" | "today" | "week" | "month" | "year">("all");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [methodFilter, setMethodFilter] = useState("all");

  useEffect(() => {
    const unsubInvoices = listenInvoices((data) => {
      setInvoices(data);
      setLoading(false);
    });
    const unsubReturns = listenReturns((data) => {
      setReturns(data);
    });
    return () => {
      unsubInvoices();
      unsubReturns();
    };
  }, []);

  const handleQuickDate = (preset: "all" | "today" | "week" | "month" | "year") => {
    setQuickDate(preset);
    const now = new Date();
    const todayStr = now.toISOString().split("T")[0];

    if (preset === "all") {
      setStartDate("");
      setEndDate("");
    } else if (preset === "today") {
      setStartDate(todayStr);
      setEndDate(todayStr);
    } else if (preset === "week") {
      const firstDay = new Date(now.setDate(now.getDate() - now.getDay()));
      setStartDate(firstDay.toISOString().split("T")[0]);
      setEndDate(new Date().toISOString().split("T")[0]);
    } else if (preset === "month") {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      setStartDate(firstDay.toISOString().split("T")[0]);
      setEndDate(new Date().toISOString().split("T")[0]);
    } else if (preset === "year") {
      const firstDay = new Date(now.getFullYear(), 0, 1);
      setStartDate(firstDay.toISOString().split("T")[0]);
      setEndDate(new Date().toISOString().split("T")[0]);
    }
  };

  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      if (startDate && new Date(inv.invoiceDate) < new Date(startDate + "T00:00:00")) return false;
      if (endDate && new Date(inv.invoiceDate) > new Date(endDate + "T23:59:59")) return false;
      if (statusFilter !== "all" && inv.status !== statusFilter) return false;
      if (methodFilter !== "all" && inv.paymentMethod !== methodFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          inv.invoiceNo.toLowerCase().includes(q) ||
          inv.customerName.toLowerCase().includes(q) ||
          (inv.customerPhone && inv.customerPhone.includes(q))
        );
      }
      return true;
    });
  }, [invoices, startDate, endDate, statusFilter, methodFilter, search]);

  const filteredReturns = useMemo(() => {
    return returns.filter((ret) => {
      const retDate = ret.createdAt ? new Date(ret.createdAt).toISOString() : new Date().toISOString();
      if (startDate && new Date(retDate) < new Date(startDate + "T00:00:00")) return false;
      if (endDate && new Date(retDate) > new Date(endDate + "T23:59:59")) return false;
      return true;
    });
  }, [returns, startDate, endDate]);

  // Real calculations as required by Section 10
  const numberOfInvoices = filteredInvoices.length;
  
  const totalItemsSold = filteredInvoices.reduce((sum, inv) => {
    const qty = inv.items?.reduce((s, it) => s + (Number(it.qty) || 0), 0) || 0;
    return sum + qty;
  }, 0);

  const grossSales = filteredInvoices.reduce((sum, inv) => {
    const sub = Number(inv.subTotal) || (Number(inv.total) + (Number(inv.discountAmount) || 0));
    return sum + sub;
  }, 0);

  const totalDiscounts = filteredInvoices.reduce((sum, inv) => sum + (Number(inv.discountAmount) || 0), 0);
  const totalSales = filteredInvoices.reduce((sum, inv) => sum + (Number(inv.total) || 0), 0);
  
  const totalReturnsAmount = filteredReturns.reduce((sum, ret) => sum + (Number(ret.totalRefundAmount) || 0), 0);
  const netSales = Math.max(0, totalSales - totalReturnsAmount);
  
  const paymentsReceived = filteredInvoices.reduce((sum, inv) => sum + (Number(inv.paidAmount) || 0), 0);
  const outstandingDue = filteredInvoices.reduce((sum, inv) => sum + (Number(inv.dueAmount) || 0), 0);

  const exportExcel = () => {
    const data = filteredInvoices.map(i => {
      const distinctItems = i.items?.length || 0;
      const totalQty = i.items?.reduce((s, it) => s + (Number(it.qty) || 0), 0) || 0;
      return {
        "Date": i.invoiceDate ? new Date(i.invoiceDate).toLocaleDateString() : "-",
        "Invoice No": i.invoiceNo,
        "Customer": i.customerName,
        "Items Count": distinctItems,
        "Quantity": totalQty,
        "Gross Subtotal (Rs.)": i.subTotal || (i.total + (i.discountAmount || 0)),
        "Discount (Rs.)": i.discountAmount || 0,
        "Total Sales (Rs.)": i.total,
        "Paid (Rs.)": i.paidAmount,
        "Due (Rs.)": i.dueAmount,
        "Status": i.status.toUpperCase(),
        "Payment Method": i.paymentMethod || "cash"
      };
    });

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sales Summary");
    XLSX.writeFile(wb, `Sales_Report_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  const exportPDF = () => {
    const doc = new jsPDF("landscape");
    doc.setFontSize(16);
    doc.text("Tailor Fashion — Comprehensive Sales Report", 14, 15);
    
    doc.setFontSize(10);
    const dateRangeText = startDate || endDate 
      ? `Date Filter: ${startDate || 'Earliest'} to ${endDate || 'Latest'}` 
      : "Date Filter: All Time";
    doc.text(`${dateRangeText} | Generated: ${new Date().toLocaleString()}`, 14, 22);

    autoTable(doc, {
      startY: 28,
      head: [["Date", "Invoice No", "Customer", "Qty", "Gross", "Discount", "Total", "Paid", "Due", "Status", "Method"]],
      body: filteredInvoices.map(i => [
        i.invoiceDate ? new Date(i.invoiceDate).toLocaleDateString() : "-",
        i.invoiceNo,
        i.customerName,
        i.items?.reduce((s, it) => s + (Number(it.qty) || 0), 0) || 0,
        (i.subTotal || (i.total + (i.discountAmount || 0))).toLocaleString(),
        (i.discountAmount || 0).toLocaleString(),
        i.total.toLocaleString(),
        i.paidAmount.toLocaleString(),
        i.dueAmount.toLocaleString(),
        i.status.toUpperCase(),
        i.paymentMethod || "cash"
      ]),
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [0, 75, 33] },
    });

    doc.save(`Sales_Report_${new Date().toISOString().split("T")[0]}.pdf`);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/reports" className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 transition">
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Sales & Revenue Reports</h1>
            <p className="text-sm text-slate-500">Real transaction audit, revenue metrics, and item sales data</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={exportExcel}
            className="px-4 py-2 border border-slate-200 bg-white rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 transition flex items-center gap-2 shadow-sm"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            Export Excel
          </button>
          <button
            onClick={exportPDF}
            className="px-4 py-2 border border-slate-200 bg-white rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 transition flex items-center gap-2 shadow-sm"
          >
            <Printer className="w-4 h-4 text-primary" />
            Export PDF
          </button>
        </div>
      </div>

      {/* Filter Card */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-1">Period:</span>
          {(["all", "today", "week", "month", "year"] as const).map((preset) => (
            <button
              key={preset}
              onClick={() => handleQuickDate(preset)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition capitalize ${
                quickDate === preset
                  ? "bg-primary text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {preset === "all" ? "All Time" : preset === "today" ? "Today" : `This ${preset}`}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">From Date</label>
            <input 
              type="date" 
              value={startDate} 
              onChange={e => { setStartDate(e.target.value); setQuickDate("all"); }} 
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary font-medium" 
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">To Date</label>
            <input 
              type="date" 
              value={endDate} 
              onChange={e => { setEndDate(e.target.value); setQuickDate("all"); }} 
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary font-medium" 
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Status</label>
            <select 
              value={statusFilter} 
              onChange={e => setStatusFilter(e.target.value)} 
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none bg-white text-slate-700 focus:ring-2 focus:ring-primary font-medium"
            >
              <option value="all">All Statuses</option>
              <option value="paid">Paid</option>
              <option value="partial">Partial</option>
              <option value="pending">Pending</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Payment Method</label>
            <select 
              value={methodFilter} 
              onChange={e => setMethodFilter(e.target.value)} 
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none bg-white text-slate-700 focus:ring-2 focus:ring-primary font-medium"
            >
              <option value="all">All Methods</option>
              <option value="cash">Cash</option>
              <option value="bank">Bank Transfer</option>
              <option value="cheque">Cheque</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Search</label>
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input 
                type="text" 
                placeholder="Invoice or customer..." 
                value={search} 
                onChange={e => setSearch(e.target.value)} 
                className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary" 
              />
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards — Exact Requirements from Section 10 */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {/* Gross Sales */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Gross Sales</p>
          <p className="text-xl font-black text-slate-900 mt-1">Rs. {grossSales.toLocaleString()}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Before discounts</p>
        </div>

        {/* Discounts */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Discounts</p>
            <Percent className="w-3.5 h-3.5 text-amber-500" />
          </div>
          <p className="text-xl font-black text-amber-600 mt-1">Rs. {totalDiscounts.toLocaleString()}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Deductions allowed</p>
        </div>

        {/* Total Sales */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Sales</p>
            <IndianRupee className="w-3.5 h-3.5 text-primary" />
          </div>
          <p className="text-xl font-black text-slate-900 mt-1">Rs. {totalSales.toLocaleString()}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">{numberOfInvoices} invoices billed</p>
        </div>

        {/* Returns */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Sales Returns</p>
            <TrendingDown className="w-3.5 h-3.5 text-rose-500" />
          </div>
          <p className="text-xl font-black text-rose-600 mt-1">Rs. {totalReturnsAmount.toLocaleString()}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">{filteredReturns.length} return events</p>
        </div>

        {/* Net Sales */}
        <div className="bg-white p-4 rounded-2xl border border-primary/30 shadow-sm bg-gradient-to-br from-white to-primary/5">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold text-primary uppercase tracking-wider">Net Sales</p>
            <TrendingUp className="w-3.5 h-3.5 text-primary" />
          </div>
          <p className="text-xl font-black text-primary mt-1">Rs. {netSales.toLocaleString()}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Total Sales - Returns</p>
        </div>

        {/* Total Items Sold */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Items Sold</p>
            <ShoppingBag className="w-3.5 h-3.5 text-blue-500" />
          </div>
          <p className="text-xl font-black text-slate-900 mt-1">{totalItemsSold} pcs</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Total quantity moved</p>
        </div>

        {/* Payments Received */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Payments Received</p>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <p className="text-xl font-black text-emerald-600 mt-1">Rs. {paymentsReceived.toLocaleString()}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Collected cash / bank</p>
        </div>

        {/* Outstanding / Due Amounts */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Outstanding Due</p>
            <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
          </div>
          <p className="text-xl font-black text-rose-600 mt-1">Rs. {outstandingDue.toLocaleString()}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Pending collection</p>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200/80 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
            Invoiced Sales Breakdown ({filteredInvoices.length})
          </h2>
          <span className="text-xs text-slate-500">Click any row to open full invoice</span>
        </div>

        {loading ? (
          <div className="p-16 flex flex-col justify-center items-center text-slate-500 gap-3">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <p className="text-sm font-medium">Calculating sales report from database...</p>
          </div>
        ) : filteredInvoices.length === 0 ? (
          <div className="p-16 text-center text-slate-500">
            <p className="font-bold text-slate-700">No invoices matched the selected filters.</p>
            <p className="text-xs mt-1 text-slate-400">Try adjusting the date range or status filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200/80 text-slate-600">
                <tr>
                  <th className="px-5 py-3 font-semibold text-xs uppercase tracking-wider">Date</th>
                  <th className="px-5 py-3 font-semibold text-xs uppercase tracking-wider">Invoice No</th>
                  <th className="px-5 py-3 font-semibold text-xs uppercase tracking-wider">Customer</th>
                  <th className="px-5 py-3 font-semibold text-xs uppercase tracking-wider text-center">Items (Qty)</th>
                  <th className="px-5 py-3 font-semibold text-xs uppercase tracking-wider text-right">Gross Subtotal</th>
                  <th className="px-5 py-3 font-semibold text-xs uppercase tracking-wider text-right">Discount</th>
                  <th className="px-5 py-3 font-semibold text-xs uppercase tracking-wider text-right">Total</th>
                  <th className="px-5 py-3 font-semibold text-xs uppercase tracking-wider text-right">Paid</th>
                  <th className="px-5 py-3 font-semibold text-xs uppercase tracking-wider text-right">Due</th>
                  <th className="px-5 py-3 font-semibold text-xs uppercase tracking-wider text-center">Status</th>
                  <th className="px-5 py-3 font-semibold text-xs uppercase tracking-wider text-center">Method</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800">
                {filteredInvoices.map((i) => {
                  const distinctItems = i.items?.length || 0;
                  const totalQty = i.items?.reduce((s, it) => s + (Number(it.qty) || 0), 0) || 0;
                  const gross = i.subTotal || (i.total + (i.discountAmount || 0));

                  return (
                    <tr 
                      key={i.id} 
                      className="hover:bg-slate-50/80 transition cursor-pointer"
                    >
                      <td className="px-5 py-3.5 text-slate-600 text-xs">
                        {i.invoiceDate ? new Date(i.invoiceDate).toLocaleDateString() : "-"}
                      </td>
                      <td className="px-5 py-3.5 font-mono font-bold text-primary">
                        <Link href={`/invoices/${i.id}`} className="hover:underline">
                          {i.invoiceNo}
                        </Link>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="font-bold text-slate-900">{i.customerName}</span>
                      </td>
                      <td className="px-5 py-3.5 text-center text-xs">
                        <span className="font-semibold text-slate-900">{distinctItems}</span>
                        <span className="text-slate-400 ml-1">({totalQty} pcs)</span>
                      </td>
                      <td className="px-5 py-3.5 text-right text-xs text-slate-600 font-medium">
                        Rs. {gross.toLocaleString()}
                      </td>
                      <td className="px-5 py-3.5 text-right text-xs text-amber-600 font-medium">
                        {i.discountAmount ? `Rs. ${i.discountAmount.toLocaleString()}` : "-"}
                      </td>
                      <td className="px-5 py-3.5 text-right font-black text-slate-900 text-sm">
                        Rs. {i.total.toLocaleString()}
                      </td>
                      <td className="px-5 py-3.5 text-right font-bold text-emerald-600 text-xs">
                        Rs. {i.paidAmount.toLocaleString()}
                      </td>
                      <td className={`px-5 py-3.5 text-right font-bold text-xs ${i.dueAmount > 0 ? 'text-rose-600' : 'text-slate-400'}`}>
                        Rs. {i.dueAmount.toLocaleString()}
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                          i.status === 'paid' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                          i.status === 'partial' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                          'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}>
                          {i.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-center text-xs capitalize text-slate-600">
                        {i.paymentMethod || "cash"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
