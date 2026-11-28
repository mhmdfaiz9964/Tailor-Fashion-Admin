"use client";

import { useEffect, useState, useMemo } from "react";
import { useParams } from "next/navigation";
import { db } from "@/lib/firebase";
import { doc, onSnapshot, collection, query, getDocs, orderBy, where } from "firebase/firestore";
import { Product, Purchase, Invoice, StockAdjustment, Return } from "@/types";
import { 
  ArrowLeft, Package, ShoppingCart, Briefcase, 
  History, DollarSign, Tag, ArrowDownLeft
} from "lucide-react";
import Link from "next/link";

export default function ProductDetailPage() {
  const params = useParams();
  const productId = params.id as string;

  const [product, setProduct] = useState<Product | null>(null);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [adjustments, setAdjustments] = useState<StockAdjustment[]>([]);
  const [returns, setReturns] = useState<Return[]>([]);
  const [loading, setLoading] = useState(true);

  // Active tab: 'sales' | 'purchases' | 'adjustments' | 'returns'
  const [activeTab, setActiveTab] = useState<"sales" | "purchases" | "adjustments" | "returns">("sales");

  useEffect(() => {
    if (!productId) return;

    // 1. Listen to product
    const unsubProd = onSnapshot(doc(db, "products", productId), (snap) => {
      if (snap.exists()) {
        setProduct({ id: snap.id, ...snap.data() } as Product);
      } else {
        setProduct(null);
      }
      setLoading(false);
    });

    // 2. Fetch purchases containing this product
    getDocs(query(collection(db, "purchases"), orderBy("createdAt", "desc")))
      .then((snap) => {
        const matching = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as Purchase))
          .filter((pur) => pur.items?.some((it) => it.productId === productId));
        setPurchases(matching);
      })
      .catch((err) => console.error("Error loading purchases:", err));

    // 3. Fetch invoices/sales containing this product
    getDocs(query(collection(db, "invoices"), orderBy("createdAt", "desc")))
      .then((snap) => {
        const matching = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as Invoice))
          .filter((inv) => !inv.isDeleted && inv.items?.some((it) => it.productId === productId));
        setInvoices(matching);
      })
      .catch((err) => console.error("Error loading sales:", err));

    // 4. Listen to stock adjustments
    const qAdj = query(collection(db, "stock_adjustments"), where("productId", "==", productId));
    const unsubAdj = onSnapshot(qAdj, (snap) => {
      const data = snap.docs.map((d) => ({ id: d.id, ...d.data() } as StockAdjustment))
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setAdjustments(data);
    }, (err) => {
      console.error("Adjustments listener error:", err);
    });

    // 5. Fetch sales returns containing this product
    getDocs(query(collection(db, "returns"), orderBy("createdAt", "desc")))
      .then((snap) => {
        const matching = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as Return))
          .filter((ret) => ret.items?.some((it) => it.productId === productId));
        setReturns(matching);
      })
      .catch((err) => console.error("Error loading returns:", err));

    return () => {
      unsubProd();
      unsubAdj();
    };
  }, [productId]);

  // Aggregate quantities
  const totalPurchasedQty = useMemo(() => {
    return purchases.reduce((sum, p) => {
      const items = p.items?.filter((it) => it.productId === productId) || [];
      return sum + items.reduce((iSum, it) => iSum + (Number(it.qty) || 0), 0);
    }, 0);
  }, [purchases, productId]);

  const totalSoldQty = useMemo(() => {
    return invoices.reduce((sum, inv) => {
      const items = inv.items?.filter((it) => it.productId === productId) || [];
      return sum + items.reduce((iSum, it) => iSum + (Number(it.qty) || 0), 0);
    }, 0);
  }, [invoices, productId]);

  const totalReturnedQty = useMemo(() => {
    return returns.reduce((sum, ret) => {
      const items = ret.items?.filter((it) => it.productId === productId) || [];
      return sum + items.reduce((iSum, it) => iSum + (Number(it.qtyReturned) || 0), 0);
    }, 0);
  }, [returns, productId]);

  if (loading) {
    return (
      <div className="p-16 flex flex-col items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        <p className="text-xs text-slate-500 font-medium mt-3">Loading product details...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="p-12 text-center text-slate-500 max-w-lg mx-auto">
        <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-slate-800">Product Not Found</h3>
        <p className="text-xs text-slate-500 mt-1">This product does not exist or has been removed.</p>
        <Link
          href="/products"
          className="mt-4 inline-flex items-center px-4 py-2 bg-primary text-white text-xs font-bold rounded-xl"
        >
          Back to Products
        </Link>
      </div>
    );
  }

  const currentStock = product.currentStock !== undefined ? product.currentStock : (product.stockQty || 0);
  const costPrice = Number(product.costPrice) || 0;
  const salePrice = Number(product.salePrice) || 0;
  const stockValue = currentStock * costPrice;
  const margin = salePrice - costPrice;
  const marginPercent = costPrice > 0 ? ((margin / costPrice) * 100).toFixed(1) : "0";

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/products"
            className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 transition"
          >
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">{product.name}</h1>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                currentStock > (product.alertStock || 10)
                  ? "bg-emerald-100 text-emerald-800"
                  : currentStock > 0
                  ? "bg-amber-100 text-amber-800"
                  : "bg-rose-100 text-rose-800"
              }`}>
                {currentStock > (product.alertStock || 10) ? "In Stock" : currentStock > 0 ? "Low Stock" : "Out of Stock"}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Item Number: <span className="font-mono text-slate-600 font-semibold">{product.productCode || "N/A"}</span>
              {product.designNumber && (
                <span className="ml-3">Design Ref: <span className="font-semibold text-slate-600">{product.designNumber}</span></span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/stock?productId=${product.id}`}
            className="px-4 py-2 border border-slate-200 bg-white text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 transition flex items-center gap-1.5"
          >
            <History className="w-3.5 h-3.5" /> Adjust Stock
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider">Current Stock</span>
            <Package className="w-4 h-4 text-primary" />
          </div>
          <p className="text-2xl font-black text-slate-900">{currentStock.toLocaleString()}</p>
          <p className="text-xs text-slate-400 mt-1">Unit: {product.unit || "Pcs"}</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider">Stock Valuation</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-emerald-700">Rs. {stockValue.toLocaleString()}</p>
          <p className="text-xs text-slate-400 mt-1">At cost price (Rs. {costPrice})</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider">Total Sold</span>
            <ShoppingCart className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-black text-slate-900">{totalSoldQty.toLocaleString()}</p>
          <p className="text-xs text-slate-400 mt-1">Across {invoices.length} invoices</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider">Total Purchased</span>
            <Briefcase className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-black text-slate-900">{totalPurchasedQty.toLocaleString()}</p>
          <p className="text-xs text-slate-400 mt-1">Across {purchases.length} purchases</p>
        </div>
      </div>

      {/* Main Details & Specs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Product Information Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <Tag className="w-4 h-4 text-primary" /> Product Specifications
          </h3>

          <div className="space-y-3 text-xs divide-y divide-slate-100">
            <div className="flex justify-between py-2">
              <span className="text-slate-500">Category:</span>
              <span className="font-bold text-slate-900">{product.category || "General"}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-slate-500">Supplier:</span>
              <span className="font-bold text-slate-900">{product.supplierName || product.supplier || "Not specified"}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-slate-500">Cost Price:</span>
              <span className="font-bold text-slate-900">Rs. {costPrice.toLocaleString()}</span>
            </div>
            {product.costPriceCode && (
              <div className="flex justify-between py-2">
                <span className="text-slate-500">CP Code (Secret):</span>
                <span className="font-mono font-bold text-primary">{product.costPriceCode}</span>
              </div>
            )}
            <div className="flex justify-between py-2">
              <span className="text-slate-500">Sale Price:</span>
              <span className="font-black text-primary text-sm">Rs. {salePrice.toLocaleString()}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-slate-500">Gross Margin:</span>
              <span className="font-bold text-emerald-600">
                Rs. {margin.toLocaleString()} ({marginPercent}%)
              </span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-slate-500">Alert Stock Threshold:</span>
              <span className="font-bold text-slate-900">{product.alertStock || 10} {product.unit}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-slate-500">Returns Quantity:</span>
              <span className="font-bold text-rose-600">{totalReturnedQty} {product.unit}</span>
            </div>
          </div>

          {product.description && (
            <div className="pt-2 border-t border-slate-100">
              <span className="text-xs font-bold text-slate-500 uppercase block mb-1">Description</span>
              <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200 leading-relaxed">
                {product.description}
              </p>
            </div>
          )}
        </div>

        {/* Right: History Tabs (Sales, Purchases, Stock Adjustments, Returns) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          {/* Tabs Bar */}
          <div className="flex border-b border-slate-200 bg-slate-50/50 px-4 pt-2 overflow-x-auto">
            <button
              onClick={() => setActiveTab("sales")}
              className={`px-4 py-3 text-xs font-bold border-b-2 flex items-center gap-1.5 transition whitespace-nowrap ${
                activeTab === "sales"
                  ? "border-primary text-primary bg-white rounded-t-lg shadow-sm"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              <ShoppingCart className="w-3.5 h-3.5" /> Sales History ({invoices.length})
            </button>
            <button
              onClick={() => setActiveTab("purchases")}
              className={`px-4 py-3 text-xs font-bold border-b-2 flex items-center gap-1.5 transition whitespace-nowrap ${
                activeTab === "purchases"
                  ? "border-primary text-primary bg-white rounded-t-lg shadow-sm"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" /> Purchase History ({purchases.length})
            </button>
            <button
              onClick={() => setActiveTab("adjustments")}
              className={`px-4 py-3 text-xs font-bold border-b-2 flex items-center gap-1.5 transition whitespace-nowrap ${
                activeTab === "adjustments"
                  ? "border-primary text-primary bg-white rounded-t-lg shadow-sm"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              <History className="w-3.5 h-3.5" /> Stock Adjustments ({adjustments.length})
            </button>
            <button
              onClick={() => setActiveTab("returns")}
              className={`px-4 py-3 text-xs font-bold border-b-2 flex items-center gap-1.5 transition whitespace-nowrap ${
                activeTab === "returns"
                  ? "border-primary text-primary bg-white rounded-t-lg shadow-sm"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              <ArrowDownLeft className="w-3.5 h-3.5" /> Sales Returns ({returns.length})
            </button>
          </div>

          {/* Tab 1: Sales History */}
          {activeTab === "sales" && (
            <div className="flex-1 overflow-x-auto">
              {invoices.length === 0 ? (
                <div className="p-12 text-center text-slate-400 text-xs">No sales recorded for this product yet.</div>
              ) : (
                <table className="w-full text-left text-xs whitespace-nowrap">
                  <thead className="bg-slate-50 border-b border-slate-100 text-slate-600 uppercase font-semibold">
                    <tr>
                      <th className="px-5 py-3">Invoice No</th>
                      <th className="px-5 py-3">Customer</th>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3 text-center">Qty Sold</th>
                      <th className="px-5 py-3 text-right">Rate</th>
                      <th className="px-5 py-3 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {invoices.map((inv) => {
                      const item = inv.items.find((it) => it.productId === productId);
                      if (!item) return null;
                      return (
                        <tr key={inv.id} className="hover:bg-slate-50 transition">
                          <td className="px-5 py-3.5 font-bold font-mono text-primary">
                            <Link href={`/invoices/${inv.id}`} className="hover:underline">
                              {inv.prefix}{inv.invoiceNo}
                            </Link>
                          </td>
                          <td className="px-5 py-3.5 font-semibold text-slate-900">{inv.customerName}</td>
                          <td className="px-5 py-3.5 text-slate-500">{new Date(inv.invoiceDate).toLocaleDateString()}</td>
                          <td className="px-5 py-3.5 text-center font-bold text-slate-900">{item.qty} {item.unit || product.unit}</td>
                          <td className="px-5 py-3.5 text-right font-medium">Rs. {Number(item.rate || 0).toLocaleString()}</td>
                          <td className="px-5 py-3.5 text-right font-black text-emerald-700">Rs. {Number(item.amount || 0).toLocaleString()}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* Tab 2: Purchase History */}
          {activeTab === "purchases" && (
            <div className="flex-1 overflow-x-auto">
              {purchases.length === 0 ? (
                <div className="p-12 text-center text-slate-400 text-xs">No purchase bills recorded for this product yet.</div>
              ) : (
                <table className="w-full text-left text-xs whitespace-nowrap">
                  <thead className="bg-slate-50 border-b border-slate-100 text-slate-600 uppercase font-semibold">
                    <tr>
                      <th className="px-5 py-3">Bill No</th>
                      <th className="px-5 py-3">Supplier</th>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3 text-center">Qty Purchased</th>
                      <th className="px-5 py-3 text-right">Cost Rate</th>
                      <th className="px-5 py-3 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {purchases.map((pur) => {
                      const item = pur.items?.find((it) => it.productId === productId);
                      if (!item) return null;
                      return (
                        <tr key={pur.id} className="hover:bg-slate-50 transition">
                          <td className="px-5 py-3.5 font-bold font-mono text-primary">
                            <Link href={`/purchases/${pur.id}`} className="hover:underline">
                              {pur.purchaseNo}
                            </Link>
                          </td>
                          <td className="px-5 py-3.5 font-semibold text-slate-900">{pur.supplierName}</td>
                          <td className="px-5 py-3.5 text-slate-500">{new Date(pur.purchaseDate).toLocaleDateString()}</td>
                          <td className="px-5 py-3.5 text-center font-bold text-slate-900">{item.qty} {product.unit}</td>
                          <td className="px-5 py-3.5 text-right font-medium">Rs. {Number(item.rate || 0).toLocaleString()}</td>
                          <td className="px-5 py-3.5 text-right font-black text-slate-900">Rs. {Number(item.amount || 0).toLocaleString()}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* Tab 3: Stock Adjustments */}
          {activeTab === "adjustments" && (
            <div className="flex-1 overflow-x-auto">
              {adjustments.length === 0 ? (
                <div className="p-12 text-center text-slate-400 text-xs">No manual stock adjustments recorded for this product.</div>
              ) : (
                <table className="w-full text-left text-xs whitespace-nowrap">
                  <thead className="bg-slate-50 border-b border-slate-100 text-slate-600 uppercase font-semibold">
                    <tr>
                      <th className="px-5 py-3">Adjustment No</th>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3">Type</th>
                      <th className="px-5 py-3 text-center">Quantity</th>
                      <th className="px-5 py-3">Reason / Note</th>
                      <th className="px-5 py-3 text-right">Resulting Stock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {adjustments.map((adj) => (
                      <tr key={adj.id} className="hover:bg-slate-50 transition">
                        <td className="px-5 py-3.5 font-mono font-bold text-slate-700">{adj.adjustmentNo}</td>
                        <td className="px-5 py-3.5 text-slate-500">{new Date(adj.date).toLocaleDateString()}</td>
                        <td className="px-5 py-3.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            adj.type === "increase" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                          }`}>
                            {adj.type === "increase" ? "+ Increase" : "- Decrease"}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-center font-bold">
                          {adj.type === "increase" ? "+" : "-"}{adj.quantity} {product.unit}
                        </td>
                        <td className="px-5 py-3.5 text-slate-600">{adj.reason} {adj.note ? `(${adj.note})` : ""}</td>
                        <td className="px-5 py-3.5 text-right font-black text-slate-900">{adj.newStock} {product.unit}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* Tab 4: Sales Returns */}
          {activeTab === "returns" && (
            <div className="flex-1 overflow-x-auto">
              {returns.length === 0 ? (
                <div className="p-12 text-center text-slate-400 text-xs">No returns recorded for this product.</div>
              ) : (
                <table className="w-full text-left text-xs whitespace-nowrap">
                  <thead className="bg-slate-50 border-b border-slate-100 text-slate-600 uppercase font-semibold">
                    <tr>
                      <th className="px-5 py-3">Return No</th>
                      <th className="px-5 py-3">Customer</th>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3 text-center">Qty Returned</th>
                      <th className="px-5 py-3 text-right">Refund Rate</th>
                      <th className="px-5 py-3 text-right">Total Refund</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {returns.map((ret) => {
                      const item = ret.items?.find((it) => it.productId === productId);
                      if (!item) return null;
                      return (
                        <tr key={ret.id} className="hover:bg-slate-50 transition">
                          <td className="px-5 py-3.5 font-bold font-mono text-primary">{ret.returnNo}</td>
                          <td className="px-5 py-3.5 font-semibold text-slate-900">{ret.customerName}</td>
                          <td className="px-5 py-3.5 text-slate-500">{new Date(ret.returnDate).toLocaleDateString()}</td>
                          <td className="px-5 py-3.5 text-center font-bold text-rose-600">+{item.qtyReturned} {product.unit}</td>
                          <td className="px-5 py-3.5 text-right font-medium">Rs. {Number(item.rate || 0).toLocaleString()}</td>
                          <td className="px-5 py-3.5 text-right font-black text-rose-700">Rs. {Number(item.amount || 0).toLocaleString()}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
