"use client";

import { useState, useEffect, useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { 
  Package, Search, ArrowUpRight, ArrowDownLeft, 
  History, Loader2, X, ChevronLeft, ChevronRight,
  TrendingDown, TrendingUp
} from "lucide-react";
import { Product, Category, StockAdjustment, StockAdjustmentType } from "@/types";
import { listenProducts } from "@/lib/services/products";
import { listenCategories } from "@/lib/services/categories";
import { listenStockAdjustments, adjustStock } from "@/lib/services/stock";
import toast from "react-hot-toast";
import Link from "next/link";

const ITEMS_PER_PAGE = 10;

const ADJUSTMENT_REASONS = [
  "Inventory Count Correction",
  "Damaged Stock",
  "Received Extra Stock",
  "Stock Loss / Theft",
  "Internal Use / Sample",
  "Supplier Return / Defect",
  "Customer Exchange",
  "Other",
];

function StockManagementContent() {
  const searchParams = useSearchParams();
  const preselectedProductId = searchParams.get("productId") || "";

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [adjustments, setAdjustments] = useState<StockAdjustment[]>([]);
  const [loading, setLoading] = useState(true);

  // Active Tab: 'inventory' | 'history'
  const [activeTab, setActiveTab] = useState<"inventory" | "history">("inventory");

  // Filters for Inventory Tab
  const [invSearch, setInvSearch] = useState("");
  const [invCatFilter, setInvCatFilter] = useState("");
  const [invStockFilter, setInvStockFilter] = useState("");
  const [invPage, setInvPage] = useState(1);

  // Filters for History Tab
  const [histSearch, setHistSearch] = useState("");
  const [histTypeFilter, setHistTypeFilter] = useState<string>("all");
  const [histPage, setHistPage] = useState(1);

  // Stock Adjustment Modal State
  const [isAdjModalOpen, setIsAdjModalOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [adjType, setAdjType] = useState<StockAdjustmentType>("increase");
  const [adjQty, setAdjQty] = useState<number | "">("");
  const [adjReason, setAdjReason] = useState(ADJUSTMENT_REASONS[0]);
  const [adjNote, setAdjNote] = useState("");
  const [adjDate, setAdjDate] = useState(new Date().toISOString().split("T")[0]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const unsubProds = listenProducts((data) => {
      setProducts(data);
      setLoading(false);
    });
    const unsubCats = listenCategories(setCategories);
    const unsubAdjs = listenStockAdjustments(setAdjustments);

    return () => {
      unsubProds();
      unsubCats();
      unsubAdjs();
    };
  }, []);

  useEffect(() => {
    if (preselectedProductId && products.length > 0) {
      setSelectedProductId(preselectedProductId);
      setIsAdjModalOpen(true);
    }
  }, [preselectedProductId, products]);

  // Overall Stock Stats
  const stats = useMemo(() => {
    let totalItems = 0;
    let totalValue = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;

    products.forEach((p) => {
      const stock = Number(p.currentStock !== undefined ? p.currentStock : p.stockQty) || 0;
      const cost = Number(p.costPrice) || 0;
      const alert = p.alertStock || 10;

      totalItems += stock;
      totalValue += stock * cost;

      if (stock <= 0) outOfStockCount++;
      else if (stock <= alert) lowStockCount++;
    });

    return { totalItems, totalValue, lowStockCount, outOfStockCount };
  }, [products]);

  // Filtered Inventory
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const q = invSearch.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (p.name && p.name.toLowerCase().includes(q)) ||
        (p.productCode && p.productCode.toLowerCase().includes(q)) ||
        (p.designNumber && p.designNumber.toLowerCase().includes(q));

      const matchesCat = !invCatFilter || p.category === invCatFilter;

      const stock = Number(p.currentStock !== undefined ? p.currentStock : p.stockQty) || 0;
      const alert = p.alertStock || 10;
      let matchesStock = true;
      if (invStockFilter === "in_stock") matchesStock = stock > alert;
      else if (invStockFilter === "low_stock") matchesStock = stock > 0 && stock <= alert;
      else if (invStockFilter === "out_of_stock") matchesStock = stock <= 0;

      return matchesSearch && matchesCat && matchesStock;
    });
  }, [products, invSearch, invCatFilter, invStockFilter]);

  const totalInvPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);
  const paginatedProducts = filteredProducts.slice(
    (invPage - 1) * ITEMS_PER_PAGE,
    invPage * ITEMS_PER_PAGE
  );

  // Filtered Adjustments History
  const filteredAdjustments = useMemo(() => {
    return adjustments.filter((adj) => {
      const q = histSearch.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (adj.productName && adj.productName.toLowerCase().includes(q)) ||
        (adj.productCode && adj.productCode.toLowerCase().includes(q)) ||
        (adj.adjustmentNo && adj.adjustmentNo.toLowerCase().includes(q)) ||
        (adj.reason && adj.reason.toLowerCase().includes(q));

      const matchesType = histTypeFilter === "all" || adj.type === histTypeFilter;
      return matchesSearch && matchesType;
    });
  }, [adjustments, histSearch, histTypeFilter]);

  const totalHistPages = Math.ceil(filteredAdjustments.length / ITEMS_PER_PAGE);
  const paginatedAdjustments = filteredAdjustments.slice(
    (histPage - 1) * ITEMS_PER_PAGE,
    histPage * ITEMS_PER_PAGE
  );

  // Current selected product for modal
  const selectedProduct = useMemo(() => {
    return products.find((p) => p.id === selectedProductId) || null;
  }, [products, selectedProductId]);

  const currentSelectedStock = selectedProduct
    ? Number(selectedProduct.currentStock !== undefined ? selectedProduct.currentStock : selectedProduct.stockQty) || 0
    : 0;

  const resultingStockPreview = useMemo(() => {
    if (adjQty === "" || Number(adjQty) <= 0) return currentSelectedStock;
    const qty = Number(adjQty);
    if (adjType === "increase") return currentSelectedStock + qty;
    return currentSelectedStock - qty;
  }, [currentSelectedStock, adjQty, adjType]);

  const openAdjustmentModal = (prod?: Product) => {
    if (prod) {
      setSelectedProductId(prod.id || "");
    } else if (products.length > 0 && !selectedProductId) {
      setSelectedProductId(products[0].id || "");
    }
    setAdjType("increase");
    setAdjQty("");
    setAdjReason(ADJUSTMENT_REASONS[0]);
    setAdjNote("");
    setAdjDate(new Date().toISOString().split("T")[0]);
    setIsAdjModalOpen(true);
  };

  const handleStockAdjustmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductId) {
      toast.error("Please select a product");
      return;
    }
    const qty = Number(adjQty);
    if (!qty || qty <= 0) {
      toast.error("Please enter a valid positive quantity");
      return;
    }
    if (adjType === "decrease" && currentSelectedStock < qty) {
      toast.error(`Cannot decrease stock below 0. Current stock is ${currentSelectedStock}.`);
      return;
    }

    setSubmitting(true);
    try {
      await adjustStock({
        productId: selectedProductId,
        type: adjType,
        quantity: qty,
        reason: adjReason,
        note: adjNote,
        date: adjDate,
      });

      toast.success(
        `Successfully ${adjType === "increase" ? "increased" : "decreased"} stock by ${qty} units!`
      );
      setIsAdjModalOpen(false);
    } catch (err: unknown) {
      console.error(err);
      const msg = err instanceof Error ? err.message : "Failed to adjust stock";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            Stock Management
          </h1>
          <p className="text-sm text-slate-500 font-medium mt-1">
            Real-time inventory levels, valuation, and audited stock adjustments.
          </p>
        </div>

        <button
          onClick={() => openAdjustmentModal()}
          className="bg-primary hover:bg-[#003818] text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-sm transition flex items-center gap-2 w-fit"
        >
          <History className="w-4 h-4" />
          Stock Adjustment
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-1">
            Total Inventory Units
          </span>
          <p className="text-2xl font-black text-slate-900">{stats.totalItems.toLocaleString()}</p>
          <p className="text-xs text-slate-400 mt-1">Across {products.length} products</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-1">
            Total Stock Value
          </span>
          <p className="text-2xl font-black text-emerald-700">
            Rs. {stats.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-slate-400 mt-1">Based on unit cost price</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-amber-700 block mb-1">
            Low Stock Alerts
          </span>
          <p className="text-2xl font-black text-amber-600">{stats.lowStockCount}</p>
          <p className="text-xs text-slate-400 mt-1">Below minimum threshold</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-rose-700 block mb-1">
            Out of Stock
          </span>
          <p className="text-2xl font-black text-rose-600">{stats.outOfStockCount}</p>
          <p className="text-xs text-slate-400 mt-1">Zero units remaining</p>
        </div>
      </div>

      {/* Main Container */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Tabs Bar */}
        <div className="flex border-b border-slate-200 bg-slate-50/50 px-4 pt-2">
          <button
            onClick={() => setActiveTab("inventory")}
            className={`px-5 py-3 text-sm font-bold border-b-2 flex items-center gap-2 transition ${
              activeTab === "inventory"
                ? "border-primary text-primary bg-white rounded-t-lg shadow-sm"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <Package className="w-4 h-4" />
            Current Stock ({products.length})
          </button>

          <button
            onClick={() => setActiveTab("history")}
            className={`px-5 py-3 text-sm font-bold border-b-2 flex items-center gap-2 transition ${
              activeTab === "history"
                ? "border-primary text-primary bg-white rounded-t-lg shadow-sm"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <History className="w-4 h-4" />
            Adjustment History ({adjustments.length})
          </button>
        </div>

        {/* TAB 1: INVENTORY TABLE */}
        {activeTab === "inventory" && (
          <div>
            {/* Filter Bar */}
            <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row justify-between items-center gap-3">
              <div className="relative flex-1 w-full max-w-md">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by product name, SKU or design no..."
                  value={invSearch}
                  onChange={(e) => {
                    setInvSearch(e.target.value);
                    setInvPage(1);
                  }}
                  className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-primary"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
                <select
                  value={invCatFilter}
                  onChange={(e) => {
                    setInvCatFilter(e.target.value);
                    setInvPage(1);
                  }}
                  className="border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:border-primary"
                >
                  <option value="">All Categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>

                <select
                  value={invStockFilter}
                  onChange={(e) => {
                    setInvStockFilter(e.target.value);
                    setInvPage(1);
                  }}
                  className="border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:border-primary"
                >
                  <option value="">All Stock Status</option>
                  <option value="in_stock">In Stock</option>
                  <option value="low_stock">Low Stock</option>
                  <option value="out_of_stock">Out of Stock</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="p-16 flex flex-col items-center justify-center">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
                <p className="text-xs text-slate-500 mt-2">Loading stock inventory...</p>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="p-16 text-center text-slate-500">
                <Package className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                <p className="font-semibold text-slate-800">No products found</p>
                <p className="text-xs text-slate-400 mt-1">Try clearing your search query or filters.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase tracking-wider font-semibold">
                    <tr>
                      <th className="px-6 py-3.5">Product Name</th>
                      <th className="px-6 py-3.5">SKU / Code</th>
                      <th className="px-6 py-3.5">Category</th>
                      <th className="px-6 py-3.5 text-center">Current Stock</th>
                      <th className="px-6 py-3.5 text-right">Cost Price</th>
                      <th className="px-6 py-3.5 text-right">Stock Valuation</th>
                      <th className="px-6 py-3.5 text-center">Status</th>
                      <th className="px-6 py-3.5 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {paginatedProducts.map((p) => {
                      const stock = Number(p.currentStock !== undefined ? p.currentStock : p.stockQty) || 0;
                      const cost = Number(p.costPrice) || 0;
                      const alert = p.alertStock || 10;
                      const val = stock * cost;

                      return (
                        <tr key={p.id} className="hover:bg-slate-50/80 transition">
                          <td className="px-6 py-4">
                            <Link href={`/products/${p.id}`} className="font-bold text-slate-900 hover:text-primary transition">
                              {p.name}
                            </Link>
                            {p.designNumber && (
                              <span className="text-xs text-slate-400 block font-normal">Design: {p.designNumber}</span>
                            )}
                          </td>
                          <td className="px-6 py-4 font-mono text-slate-600 text-xs">{p.productCode || "-"}</td>
                          <td className="px-6 py-4 text-xs font-semibold text-slate-700">{p.category || "General"}</td>
                          <td className="px-6 py-4 text-center">
                            <span className="font-black text-slate-900 text-base">{stock.toLocaleString()}</span>{" "}
                            <span className="text-xs text-slate-400">{p.unit || "Pcs"}</span>
                          </td>
                          <td className="px-6 py-4 text-right font-medium text-slate-600 text-xs">
                            Rs. {cost.toLocaleString()}
                          </td>
                          <td className="px-6 py-4 text-right font-black text-slate-900">
                            Rs. {val.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td className="px-6 py-4 text-center">
                            {stock <= 0 ? (
                              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-700">Out of Stock</span>
                            ) : stock <= alert ? (
                              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">Low Stock</span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">In Stock</span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-center">
                            <button
                              onClick={() => openAdjustmentModal(p)}
                              className="px-3 py-1.5 bg-slate-100 hover:bg-primary hover:text-white rounded-lg text-xs font-bold text-slate-700 transition flex items-center gap-1 mx-auto"
                            >
                              <History className="w-3.5 h-3.5" /> Adjust
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination */}
            {totalInvPages > 1 && (
              <div className="p-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-slate-500">
                <p>
                  Showing {(invPage - 1) * ITEMS_PER_PAGE + 1} to{" "}
                  {Math.min(invPage * ITEMS_PER_PAGE, filteredProducts.length)} of {filteredProducts.length} entries
                </p>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setInvPage((p) => Math.max(1, p - 1))}
                    disabled={invPage === 1}
                    className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 transition"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  {Array.from({ length: totalInvPages }, (_, i) => i + 1).map((num) => (
                    <button
                      key={num}
                      onClick={() => setInvPage(num)}
                      className={`w-8 h-8 rounded-lg text-xs font-bold transition ${
                        invPage === num
                          ? "bg-primary text-white"
                          : "border border-slate-200 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                  <button
                    onClick={() => setInvPage((p) => Math.min(totalInvPages, p + 1))}
                    disabled={invPage === totalInvPages}
                    className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 transition"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: ADJUSTMENT HISTORY TABLE */}
        {activeTab === "history" && (
          <div>
            {/* Filter Bar */}
            <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row justify-between items-center gap-3">
              <div className="relative flex-1 w-full max-w-md">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by product, adjustment no, or reason..."
                  value={histSearch}
                  onChange={(e) => {
                    setHistSearch(e.target.value);
                    setHistPage(1);
                  }}
                  className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-primary"
                />
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={histTypeFilter}
                  onChange={(e) => {
                    setHistTypeFilter(e.target.value);
                    setHistPage(1);
                  }}
                  className="border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:border-primary"
                >
                  <option value="all">All Adjustments</option>
                  <option value="increase">Stock Increases (+)</option>
                  <option value="decrease">Stock Decreases (-)</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="p-16 flex flex-col items-center justify-center">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
                <p className="text-xs text-slate-500 mt-2">Loading adjustment history...</p>
              </div>
            ) : filteredAdjustments.length === 0 ? (
              <div className="p-16 text-center text-slate-500">
                <History className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                <p className="font-semibold text-slate-800">No stock adjustments recorded yet</p>
                <p className="text-xs text-slate-400 mt-1">Make your first adjustment using the button above.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase tracking-wider font-semibold">
                    <tr>
                      <th className="px-6 py-3.5">Adj No</th>
                      <th className="px-6 py-3.5">Product Name</th>
                      <th className="px-6 py-3.5">Date</th>
                      <th className="px-6 py-3.5">Adjustment Type</th>
                      <th className="px-6 py-3.5 text-center">Qty</th>
                      <th className="px-6 py-3.5">Previous → New Stock</th>
                      <th className="px-6 py-3.5">Reason & Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800 text-xs">
                    {paginatedAdjustments.map((adj) => (
                      <tr key={adj.id} className="hover:bg-slate-50/80 transition">
                        <td className="px-6 py-4 font-mono font-bold text-slate-700">{adj.adjustmentNo}</td>
                        <td className="px-6 py-4 font-bold text-slate-900">
                          <Link href={`/products/${adj.productId}`} className="hover:text-primary transition">
                            {adj.productName}
                          </Link>
                          {adj.productCode && (
                            <span className="text-[11px] text-slate-400 block font-normal font-mono">{adj.productCode}</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-slate-500 font-medium">
                          {new Date(adj.date).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                            adj.type === "increase"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-rose-100 text-rose-800"
                          }`}>
                            {adj.type === "increase" ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                            {adj.type === "increase" ? "Stock Increase" : "Stock Decrease"}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className={`font-black text-sm ${adj.type === "increase" ? "text-emerald-700" : "text-rose-700"}`}>
                            {adj.type === "increase" ? "+" : "-"}{adj.quantity}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-semibold text-slate-700">
                          <span className="text-slate-400">{adj.previousStock}</span>
                          <span className="mx-2 text-slate-300">→</span>
                          <span className="text-slate-900 font-black">{adj.newStock}</span>
                        </td>
                        <td className="px-6 py-4 text-slate-600 max-w-xs truncate">
                          <span className="font-semibold text-slate-800">{adj.reason}</span>
                          {adj.note && <span className="text-slate-400 ml-1">({adj.note})</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination for History */}
            {totalHistPages > 1 && (
              <div className="p-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-slate-500">
                <p>
                  Showing {(histPage - 1) * ITEMS_PER_PAGE + 1} to{" "}
                  {Math.min(histPage * ITEMS_PER_PAGE, filteredAdjustments.length)} of {filteredAdjustments.length} entries
                </p>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setHistPage((p) => Math.max(1, p - 1))}
                    disabled={histPage === 1}
                    className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 transition"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  {Array.from({ length: totalHistPages }, (_, i) => i + 1).map((num) => (
                    <button
                      key={num}
                      onClick={() => setHistPage(num)}
                      className={`w-8 h-8 rounded-lg text-xs font-bold transition ${
                        histPage === num
                          ? "bg-primary text-white"
                          : "border border-slate-200 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                  <button
                    onClick={() => setHistPage((p) => Math.min(totalHistPages, p + 1))}
                    disabled={histPage === totalHistPages}
                    className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 transition"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Stock Adjustment Modal */}
      {isAdjModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <History className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Stock Adjustment</h3>
                  <p className="text-xs text-slate-400">Increase or decrease real inventory quantity</p>
                </div>
              </div>
              <button
                onClick={() => setIsAdjModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleStockAdjustmentSubmit} className="space-y-4 pt-4">
              {/* Product Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Select Product *
                </label>
                <select
                  required
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-primary bg-white"
                >
                  <option value="">-- Choose Product --</option>
                  {products.map((p) => {
                    const st = p.currentStock !== undefined ? p.currentStock : (p.stockQty || 0);
                    return (
                      <option key={p.id} value={p.id}>
                        {p.name} (Current: {st} {p.unit || "Pcs"})
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Adjustment Type Toggle */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Adjustment Type *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setAdjType("increase")}
                    className={`py-2.5 px-4 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition ${
                      adjType === "increase"
                        ? "bg-emerald-50 border-emerald-500 text-emerald-800 ring-2 ring-emerald-500/20 shadow-sm"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
                    + Increase Stock
                  </button>

                  <button
                    type="button"
                    onClick={() => setAdjType("decrease")}
                    className={`py-2.5 px-4 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition ${
                      adjType === "decrease"
                        ? "bg-rose-50 border-rose-500 text-rose-800 ring-2 ring-rose-500/20 shadow-sm"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <ArrowUpRight className="w-4 h-4 text-rose-600" />
                    - Decrease Stock
                  </button>
                </div>
              </div>

              {/* Quantity */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Quantity *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="e.g. 10"
                    value={adjQty}
                    onChange={(e) => setAdjQty(e.target.value === "" ? "" : Math.max(1, Number(e.target.value)))}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-base font-bold text-slate-900 focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={adjDate}
                    onChange={(e) => setAdjDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-primary text-slate-700"
                  />
                </div>
              </div>

              {/* Dynamic Stock Calculation Preview Box */}
              {selectedProduct && (
                <div className={`p-3.5 rounded-xl border flex items-center justify-between text-xs ${
                  resultingStockPreview < 0 ? "bg-rose-50 border-rose-200" : "bg-slate-50 border-slate-200"
                }`}>
                  <div>
                    <span className="text-slate-500 block">Current Stock:</span>
                    <strong className="text-slate-900 text-sm">{currentSelectedStock} {selectedProduct.unit}</strong>
                  </div>
                  <span className="text-slate-400 font-bold text-base">→</span>
                  <div className="text-right">
                    <span className="text-slate-500 block">Resulting Stock:</span>
                    <strong className={`text-sm font-black ${
                      resultingStockPreview < 0 ? "text-rose-600" : "text-emerald-700"
                    }`}>
                      {resultingStockPreview} {selectedProduct.unit}
                    </strong>
                  </div>
                </div>
              )}

              {/* Reason Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Reason *
                </label>
                <select
                  required
                  value={adjReason}
                  onChange={(e) => setAdjReason(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-primary bg-white text-slate-700"
                >
                  {ADJUSTMENT_REASONS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>

              {/* Optional Note */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Additional Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Broken zipper teeth during warehouse inspection..."
                  value={adjNote}
                  onChange={(e) => setAdjNote(e.target.value)}
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-primary resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAdjModalOpen(false)}
                  disabled={submitting}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || (adjType === "decrease" && currentSelectedStock < Number(adjQty))}
                  className="px-6 py-2 bg-primary text-white rounded-xl text-sm font-bold hover:bg-[#003818] transition flex items-center gap-2 shadow-sm disabled:opacity-50"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Submit Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function StockManagementPage() {
  return (
    <Suspense fallback={<div className="p-16 text-center text-slate-500">Loading stock management...</div>}>
      <StockManagementContent />
    </Suspense>
  );
}
