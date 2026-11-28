"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { 
  Search, ShoppingCart, Trash2, Plus, Minus, CreditCard, 
  Wallet, Landmark, FileText, CheckCircle2, 
  X, ArrowLeftRight, 
  Grid, List, Image as ImageIcon, EyeOff, 
  DollarSign, Store, Download, Receipt, Eye
} from "lucide-react";
import Link from "next/link";
import { Product, Customer } from "@/types";
import { listenProducts } from "@/lib/services/products";
import { listenCustomers, createCustomer } from "@/lib/services/customers";
import { createInvoice } from "@/lib/services/invoices";
import { createCheque } from "@/lib/services/cheques";
import { printIsolatedElement, downloadA4InvoicePDF, downloadThermalReceiptPDF } from "@/lib/printUtils";
import A4InvoiceTemplate from "@/components/invoices/A4InvoiceTemplate";
import ThermalReceiptTemplate from "@/components/invoices/ThermalReceiptTemplate";
import InvoicePrintModal from "@/components/invoices/InvoicePrintModal";
import toast from "react-hot-toast";

interface CartItem {
  id: string; // unique cart key
  productId: string;
  name: string;
  productCode: string;
  image?: string;
  unit: string;
  qty: number;
  rate: number;
  amount: number;
  availableStock: number;
}

export default function POSPage() {
  // Data States
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);

  // Layout Preferences (Customizable by user)
  const [catalogMode, setCatalogMode] = useState<"catalog" | "search_only">("catalog");
  const [cartPosition, setCartPosition] = useState<"right" | "left">("right");
  const [displayFormat, setDisplayFormat] = useState<"grid" | "list">("grid");
  const [showImages, setShowImages] = useState<boolean>(true);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Cart State
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [walkinName, setWalkinName] = useState<string>("Walk-in Customer");
  const [walkinPhone, setWalkinPhone] = useState<string>("");
  const [discountType, setDiscountType] = useState<"percentage" | "amount">("amount");
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [notes, setNotes] = useState<string>("");

  // Payment Checkout Modal State
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "credit" | "cheque">("cash");
  const [amountTendered, setAmountTendered] = useState<number>(0);

  // Cheque Fields
  const [chequeNo, setChequeNo] = useState("");
  const [chequeBank, setChequeBank] = useState("");
  const [chequeBranch, setChequeBranch] = useState("");
  const [chequeDate, setChequeDate] = useState(new Date().toISOString().split("T")[0]);

  // Quick Customer Registration (for instant counter credit)
  const [isQuickCustomerOpen, setIsQuickCustomerOpen] = useState(false);
  const [quickCustomerName, setQuickCustomerName] = useState("");
  const [quickCustomerPhone, setQuickCustomerPhone] = useState("");
  const [quickCustomerAddress, setQuickCustomerAddress] = useState("");
  const [savingCustomer, setSavingCustomer] = useState(false);

  // Post-Sale Print Modal State
  const [completedSale, setCompletedSale] = useState<{
    invoiceNo: string;
    date: string;
    customerName: string;
    customerPhone: string;
    items: CartItem[];
    subTotal: number;
    discount: number;
    total: number;
    paidAmount: number;
    changeAmount: number;
    paymentMethod: string;
    chequeNo?: string;
    chequeBank?: string;
  } | null>(null);

  const [savingOrder, setSavingOrder] = useState(false);
  const [posPrintTab, setPosPrintTab] = useState<"thermal" | "a4">("thermal");
  const [showFullPrintModal, setShowFullPrintModal] = useState(false);
  const posThermalPrintRef = useRef<HTMLDivElement>(null);
  const posA4PrintRef = useRef<HTMLDivElement>(null);

  const handlePrintThermal = () => {
    if (!posThermalPrintRef.current || !completedSale) return;
    printIsolatedElement(posThermalPrintRef.current.innerHTML, "thermal", `Receipt-${completedSale.invoiceNo}`);
  };

  const handlePrintA4 = () => {
    if (!posA4PrintRef.current || !completedSale) return;
    printIsolatedElement(posA4PrintRef.current.innerHTML, "a4", `Invoice-${completedSale.invoiceNo}`);
  };

  const handleDownloadThermalPDF = async () => {
    if (!posThermalPrintRef.current || !completedSale) return;
    try {
      await downloadThermalReceiptPDF(posThermalPrintRef.current, `Receipt-${completedSale.invoiceNo}.pdf`);
      toast.success("Thermal Receipt PDF downloaded!");
    } catch (e) {
      console.error(e);
      toast.error("Failed to download PDF");
    }
  };

  const handleDownloadA4PDF = async () => {
    if (!posA4PrintRef.current || !completedSale) return;
    try {
      await downloadA4InvoicePDF(posA4PrintRef.current, `Invoice-${completedSale.invoiceNo}.pdf`);
      toast.success("A4 Invoice PDF downloaded!");
    } catch (e) {
      console.error(e);
      toast.error("Failed to download PDF");
    }
  };

  // Load preferences from localStorage on mount
  useEffect(() => {
    try {
      const savedCatalogMode = localStorage.getItem("pos_catalogMode") as "catalog" | "search_only";
      if (savedCatalogMode) setCatalogMode(savedCatalogMode);
      const savedCartPos = localStorage.getItem("pos_cartPosition") as "right" | "left";
      if (savedCartPos) setCartPosition(savedCartPos);
      const savedDisplay = localStorage.getItem("pos_displayFormat") as "grid" | "list";
      if (savedDisplay) setDisplayFormat(savedDisplay);
      const savedImages = localStorage.getItem("pos_showImages");
      if (savedImages !== null) setShowImages(savedImages === "true");
    } catch {
      // localStorage may fail in restricted iframes
    }

    const unsubP = listenProducts((data) => {
      setProducts(data);
      setLoading(false);
    });
    const unsubC = listenCustomers(setCustomers);

    return () => {
      unsubP();
      unsubC();
    };
  }, []);

  // Save layout preference helpers
  const updateLayoutPref = (key: string, val: string | number | boolean) => {
    try {
      localStorage.setItem(`pos_${key}`, String(val));
    } catch {}
  };

  // Categories list
  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [products]);

  // Filtered Products
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (selectedCategory !== "all" && p.category !== selectedCategory) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      const matchName = p.name?.toLowerCase().includes(q);
      const matchCode = (p.productCode || "").toLowerCase().includes(q);
      const matchDesign = (p.designNumber || "").toLowerCase().includes(q);
      return matchName || matchCode || matchDesign;
    });
  }, [products, selectedCategory, searchQuery]);

  // Cart Calculations
  const subTotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.amount, 0);
  }, [cart]);

  const discountAmount = useMemo(() => {
    if (discountType === "percentage") {
      return (subTotal * Math.min(100, Math.max(0, discountValue))) / 100;
    }
    return Math.min(subTotal, Math.max(0, discountValue));
  }, [subTotal, discountType, discountValue]);

  const grandTotal = Math.max(0, subTotal - discountAmount);
  const changeDue = Math.max(0, amountTendered - grandTotal);

  // Add Product to Cart
  const addToCart = (product: Product) => {
    const existingIndex = cart.findIndex((item) => item.productId === product.id);
    const currentStock = product.currentStock !== undefined ? product.currentStock : (product.stockQty || 999);
    const rate = Number(product.salePrice) || 0;

    if (existingIndex > -1) {
      const updated = [...cart];
      const newQty = updated[existingIndex].qty + 1;
      updated[existingIndex].qty = newQty;
      updated[existingIndex].amount = newQty * updated[existingIndex].rate;
      setCart(updated);
    } else {
      const newItem: CartItem = {
        id: `cart-${Date.now()}-${Math.random()}`,
        productId: product.id || "",
        name: product.name,
        productCode: product.productCode || product.designNumber || "",
        image: product.images?.[0] || "",
        unit: product.unit || "Pcs",
        qty: 1,
        rate: rate,
        amount: rate * 1,
        availableStock: currentStock,
      };
      setCart([...cart, newItem]);
    }
  };

  // Barcode / Enter key search handler
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (filteredProducts.length === 1) {
        addToCart(filteredProducts[0]);
        setSearchQuery("");
      } else if (filteredProducts.length > 1) {
        // Find exact SKU match if available
        const exact = filteredProducts.find(
          p => p.productCode?.toLowerCase() === searchQuery.trim().toLowerCase()
        );
        if (exact) {
          addToCart(exact);
          setSearchQuery("");
        }
      }
    }
  };

  const updateCartQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const newQty = Math.max(1, item.qty + delta);
            return { ...item, qty: newQty, amount: newQty * item.rate };
          }
          return item;
        })
    );
  };

  const setCartItemQtyDirect = (id: string, val: number) => {
    const qty = Math.max(1, val || 1);
    setCart((prev) =>
      prev.map((item) => (item.id === id ? { ...item, qty, amount: qty * item.rate } : item))
    );
  };

  const removeFromCart = (id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const clearCart = () => {
    if (cart.length === 0) return;
    if (confirm("Clear all items from current cart?")) {
      setCart([]);
      setDiscountValue(0);
      setNotes("");
    }
  };

  // Quick Register Customer from POS
  const handleQuickCreateCustomer = async () => {
    if (!quickCustomerName.trim()) {
      alert("Please enter customer name.");
      return;
    }
    setSavingCustomer(true);
    try {
      const created = await createCustomer({
        name: quickCustomerName.trim(),
        phone: quickCustomerPhone.trim(),
        address: quickCustomerAddress.trim(),
        email: "",
        status: "active",
      });
      setSelectedCustomerId(created.id || "");
      setIsQuickCustomerOpen(false);
      setQuickCustomerName("");
      setQuickCustomerPhone("");
      setQuickCustomerAddress("");
    } catch (err) {
      console.error(err);
      alert("Failed to register customer.");
    } finally {
      setSavingCustomer(false);
    }
  };

  // Open Checkout
  const handleOpenCheckout = () => {
    if (cart.length === 0) {
      alert("Cart is empty! Please add products before checkout.");
      return;
    }
    setAmountTendered(grandTotal);
    setCheckoutModalOpen(true);
  };

  // Complete Order
  const handleCompleteSale = async () => {
    if (cart.length === 0) return;

    if (paymentMethod === "credit" && !selectedCustomerId) {
      alert("Please select a registered customer for credit sales.");
      return;
    }

    if (paymentMethod === "cheque" && !chequeNo.trim()) {
      alert("Please enter the Cheque Number.");
      return;
    }

    setSavingOrder(true);
    try {
      const selectedCustomer = customers.find((c) => c.id === selectedCustomerId);
      const customerName = selectedCustomer ? selectedCustomer.name : (walkinName.trim() || "Walk-in Customer");
      const customerPhone = selectedCustomer ? selectedCustomer.phone : walkinPhone;
      const invoiceNo = String(Date.now()).slice(-6);

      const isCredit = paymentMethod === "credit";
      const paidAmount = isCredit ? 0 : grandTotal;
      const dueAmount = isCredit ? grandTotal : 0;
      const invoiceStatus: "paid" | "partial" | "pending" = isCredit ? "pending" : "paid";

      // 1. Create Invoice
      await createInvoice({
        invoiceNo,
        prefix: "POS-",
        customerId: selectedCustomerId || "",
        customerName,
        customerPhone,
        customerEmail: selectedCustomer?.email || "",
        customerAddress: selectedCustomer?.address || "",
        invoiceDate: new Date().toISOString().split("T")[0],
        dueDate: isCredit ? new Date(Date.now() + 14 * 86400000).toISOString().split("T")[0] : "",
        paymentTerms: isCredit ? "Net 14 Days" : "Due on Receipt",
        items: cart.map((c) => ({
          id: c.id,
          productId: c.productId,
          productName: c.name,
          productImage: c.image || "",
          code: c.productCode,
          qty: c.qty,
          unit: c.unit,
          rate: c.rate,
          amount: c.amount,
        })),
        subTotal,
        discountType,
        discountValue,
        discountAmount,
        advance: isCredit ? 0 : grandTotal,
        total: grandTotal,
        paidAmount,
        dueAmount,
        paymentMethod: paymentMethod === "credit" ? "credit" : paymentMethod === "cheque" ? "cheque" : "cash",
        bankId: "",
        chequeNumber: paymentMethod === "cheque" ? chequeNo : "",
        notes: notes.trim() || `POS Quick Counter Sale (${paymentMethod.toUpperCase()})`,
        status: invoiceStatus,
        showCompanyHeader: false,
        isDeleted: false,
      } as any); // eslint-disable-line @typescript-eslint/no-explicit-any

      // 2. If Cheque selected, record cheque document in cheques collection
      if (paymentMethod === "cheque" && chequeNo) {
        await createCheque({
          chequeNo,
          type: "in",
          partyType: selectedCustomerId ? "customer" : "third_party",
          partyId: selectedCustomerId || "",
          partyName: customerName,
          amount: grandTotal,
          currency: "LKR",
          bankName: chequeBank.trim() || "Customer Bank",
          branch: chequeBranch.trim(),
          accountNumber: "",
          chequeDate: chequeDate || new Date().toISOString().split("T")[0],
          status: "pending",
          reference: `POS-${invoiceNo}`,
          notes: `POS Counter payment for Invoice POS-${invoiceNo}`,
        });
      }

      // 3. Set completed sale data for dual-print modal
      setCompletedSale({
        invoiceNo: `POS-${invoiceNo}`,
        date: new Date().toLocaleString("en-GB"),
        customerName,
        customerPhone,
        items: [...cart],
        subTotal,
        discount: discountAmount,
        total: grandTotal,
        paidAmount: paymentMethod === "cash" ? amountTendered : paidAmount,
        changeAmount: paymentMethod === "cash" ? changeDue : 0,
        paymentMethod: paymentMethod.toUpperCase(),
        chequeNo: paymentMethod === "cheque" ? chequeNo : undefined,
        chequeBank: paymentMethod === "cheque" ? chequeBank : undefined,
      });

      // Clear cart
      setCart([]);
      setDiscountValue(0);
      setNotes("");
      setCheckoutModalOpen(false);
    } catch (err) {
      console.error(err);
      alert("Failed to process sale. Please try again.");
    } finally {
      setSavingOrder(false);
    }
  };

  // Reset for next sale
  const handleStartNextSale = () => {
    setCompletedSale(null);
    setSelectedCustomerId("");
    setWalkinName("Walk-in Customer");
    setWalkinPhone("");
    setAmountTendered(0);
    setChequeNo("");
    setChequeBank("");
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  };

  return (
    <div className="space-y-4 max-w-[1600px] mx-auto pb-12">
      {/* Top POS Header & Quick Customization Controls */}
      <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center shadow-sm">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
              Point of Sale (POS)
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                Live Counter
              </span>
            </h1>
            <p className="text-xs text-slate-500">Fast checkout, flexible layout & instant dual printing</p>
          </div>
        </div>

        {/* Quick Customization Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Catalog vs Search Only toggle */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold text-slate-600">
            <button
              onClick={() => {
                setCatalogMode("catalog");
                updateLayoutPref("catalogMode", "catalog");
              }}
              className={`px-3 py-1.5 rounded-lg transition ${
                catalogMode === "catalog" ? "bg-white text-slate-900 shadow-sm" : "hover:text-slate-900"
              }`}
              title="Show Product Catalog & Categories"
            >
              Catalog View
            </button>
            <button
              onClick={() => {
                setCatalogMode("search_only");
                updateLayoutPref("catalogMode", "search_only");
              }}
              className={`px-3 py-1.5 rounded-lg transition ${
                catalogMode === "search_only" ? "bg-white text-primary shadow-sm" : "hover:text-slate-900"
              }`}
              title="Only Search Bar (Barcode Scanning Mode)"
            >
              Search Only
            </button>
          </div>

          {/* Cart Position (Left vs Right) */}
          <button
            onClick={() => {
              const next = cartPosition === "right" ? "left" : "right";
              setCartPosition(next);
              updateLayoutPref("cartPosition", next);
            }}
            className="px-3 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
            title={`Cart is on ${cartPosition.toUpperCase()}. Click to switch to ${cartPosition === "right" ? "LEFT" : "RIGHT"}.`}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>Cart: {cartPosition === "right" ? "Right" : "Left"}</span>
          </button>

          {/* Grid vs List Format (when catalog visible) */}
          {catalogMode === "catalog" && (
            <div className="flex items-center bg-slate-100 p-1 rounded-xl text-slate-600">
              <button
                onClick={() => {
                  setDisplayFormat("grid");
                  updateLayoutPref("displayFormat", "grid");
                }}
                className={`p-1.5 rounded-lg transition ${
                  displayFormat === "grid" ? "bg-white text-slate-900 shadow-sm" : "hover:text-slate-900"
                }`}
                title="Grid Format"
              >
                <Grid className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setDisplayFormat("list");
                  updateLayoutPref("displayFormat", "list");
                }}
                className={`p-1.5 rounded-lg transition ${
                  displayFormat === "list" ? "bg-white text-slate-900 shadow-sm" : "hover:text-slate-900"
                }`}
                title="List / Table Format"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Image Toggle */}
          {catalogMode === "catalog" && (
            <button
              onClick={() => {
                const next = !showImages;
                setShowImages(next);
                updateLayoutPref("showImages", next);
              }}
              className={`px-3 py-2 border rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                showImages ? "bg-slate-50 border-slate-200 text-slate-700" : "bg-slate-100 border-slate-300 text-slate-500"
              }`}
              title="Toggle Product Images on / off"
            >
              {showImages ? <ImageIcon className="w-3.5 h-3.5 text-primary" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>{showImages ? "Images" : "No Images"}</span>
            </button>
          )}

          {/* Back link */}
          <Link
            href="/invoices"
            className="px-3 py-2 text-slate-500 hover:text-slate-900 text-xs font-semibold rounded-xl border border-slate-200 hover:bg-slate-50 transition"
          >
            Invoices List
          </Link>
        </div>
      </div>

      {/* Main Layout Area: Responsive Flex/Grid with dynamic Cart Position */}
      <div className={`flex flex-col lg:flex-row gap-4 items-start ${
        cartPosition === "left" ? "lg:flex-row-reverse" : ""
      }`}>
        {/* PRODUCTS AREA (Catalog or Search-Only) */}
        <div className="flex-1 w-full space-y-4">
          {/* Barcode & Search Input Bar */}
          <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Scan Barcode or Search by Name, Item Number, SKU (Press Enter to Add)..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-primary focus:border-primary transition"
                autoFocus
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {searchQuery && (
              <span className="text-xs font-bold text-slate-500 shrink-0">
                {filteredProducts.length} results
              </span>
            )}
          </div>

          {/* If Search-Only Mode is active */}
          {catalogMode === "search_only" ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-8 text-center space-y-3">
              <div className="w-14 h-14 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mx-auto">
                <Search className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Barcode & Quick Search Mode Active</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Type an Item Number or scan a barcode above. If an item matches exactly, press <kbd className="px-1.5 py-0.5 bg-slate-100 border rounded font-mono font-bold">Enter</kbd> to add it directly to cart.
              </p>
              {searchQuery && filteredProducts.length > 0 && (
                <div className="mt-4 border border-slate-200 rounded-xl overflow-hidden max-w-2xl mx-auto text-left divide-y divide-slate-100">
                  {filteredProducts.slice(0, 5).map((p) => (
                    <div
                      key={p.id}
                      onClick={() => {
                        addToCart(p);
                        setSearchQuery("");
                      }}
                      className="p-3 hover:bg-slate-50 flex items-center justify-between cursor-pointer transition"
                    >
                      <div>
                        <p className="font-bold text-slate-900 text-sm">{p.name}</p>
                        <p className="text-xs text-slate-400 font-mono">Item #: {p.productCode || p.designNumber || "-"}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-black text-primary text-sm">Rs. {(Number(p.salePrice) || 0).toLocaleString()}</p>
                        <span className="text-[11px] text-emerald-600 font-bold">+ Click to Add</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* Catalog Mode Active */
            <div className="space-y-3">
              {/* Category Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                <button
                  onClick={() => setSelectedCategory("all")}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                    selectedCategory === "all"
                      ? "bg-primary text-white shadow-sm"
                      : "bg-white border border-slate-200 text-slate-600 hover:border-slate-300"
                  }`}
                >
                  All Items ({products.length})
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                      selectedCategory === cat
                        ? "bg-primary text-white shadow-sm"
                        : "bg-white border border-slate-200 text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Product List or Grid */}
              {loading ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
                  <p className="text-xs font-semibold">Loading product inventory...</p>
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400">
                  <p className="font-bold text-slate-700">No products match your search</p>
                  <p className="text-xs mt-1">Try another keyword or category.</p>
                </div>
              ) : displayFormat === "grid" ? (
                /* GRID FORMAT */
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
                  {filteredProducts.map((p) => {
                    const price = Number(p.salePrice) || 0;
                    const stock = p.currentStock !== undefined ? p.currentStock : (p.stockQty || 0);

                    return (
                      <div
                        key={p.id}
                        onClick={() => addToCart(p)}
                        className="bg-white rounded-2xl border border-slate-200/80 hover:border-primary hover:shadow-md transition-all p-3 flex flex-col justify-between cursor-pointer group select-none relative overflow-hidden"
                      >
                        {showImages && (
                          <div className="w-full h-28 bg-slate-100 rounded-xl mb-2.5 overflow-hidden flex items-center justify-center text-slate-300 relative">
                            {p.images && p.images.length > 0 ? (
                              <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                            ) : (
                              <ImageIcon className="w-8 h-8" />
                            )}
                            <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-white/90 text-slate-700 backdrop-blur-sm shadow-xs">
                              {stock} in stock
                            </span>
                          </div>
                        )}

                        <div>
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <span className="text-[10px] font-mono text-slate-400 truncate">
                              #{p.productCode || p.designNumber || "N/A"}
                            </span>
                            {!showImages && (
                              <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                                {stock} left
                              </span>
                            )}
                          </div>
                          <h4 className="font-bold text-slate-900 text-xs line-clamp-2 group-hover:text-primary transition leading-snug">
                            {p.name}
                          </h4>
                        </div>

                        <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between">
                          <span className="font-black text-sm text-slate-900">
                            Rs. {price.toLocaleString()}
                          </span>
                          <span className="w-6 h-6 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold text-xs group-hover:bg-primary group-hover:text-white transition">
                            +
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* LIST FORMAT */
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                  <table className="w-full text-left text-xs whitespace-nowrap">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-semibold">
                      <tr>
                        {showImages && <th className="px-4 py-2.5 w-12">Photo</th>}
                        <th className="px-4 py-2.5">Item Name</th>
                        <th className="px-4 py-2.5">Item Number</th>
                        <th className="px-4 py-2.5">Category</th>
                        <th className="px-4 py-2.5 text-center">Stock</th>
                        <th className="px-4 py-2.5 text-right">Unit Price</th>
                        <th className="px-4 py-2.5 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-800">
                      {filteredProducts.map((p) => {
                        const price = Number(p.salePrice) || 0;
                        const stock = p.currentStock !== undefined ? p.currentStock : (p.stockQty || 0);

                        return (
                          <tr
                            key={p.id}
                            onClick={() => addToCart(p)}
                            className="hover:bg-slate-50 transition cursor-pointer"
                          >
                            {showImages && (
                              <td className="px-4 py-2">
                                <div className="w-8 h-8 rounded-lg bg-slate-100 overflow-hidden flex items-center justify-center text-slate-300">
                                  {p.images && p.images[0] ? (
                                    <img src={p.images[0]} alt="" className="w-full h-full object-cover" />
                                  ) : (
                                    <ImageIcon className="w-4 h-4" />
                                  )}
                                </div>
                              </td>
                            )}
                            <td className="px-4 py-2 font-bold text-slate-900">{p.name}</td>
                            <td className="px-4 py-2 font-mono text-slate-500">{p.productCode || p.designNumber || "-"}</td>
                            <td className="px-4 py-2 text-slate-500">{p.category || "-"}</td>
                            <td className="px-4 py-2 text-center font-bold text-slate-700">{stock}</td>
                            <td className="px-4 py-2 text-right font-black text-slate-900">Rs. {price.toLocaleString()}</td>
                            <td className="px-4 py-2 text-center">
                              <span className="px-2 py-1 bg-primary text-white rounded-md text-[10px] font-bold">
                                + Add
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* CART SIDEBAR AREA */}
        <div className="w-full lg:w-[420px] shrink-0 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col sticky top-4">
          {/* Cart Header & Customer Selector */}
          <div className="p-4 border-b border-slate-200/80 bg-slate-50/70 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-primary" />
                <h3 className="font-bold text-slate-900 text-sm">Current Order</h3>
                <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                  {cart.reduce((s, i) => s + i.qty, 0)} items
                </span>
              </div>
              {cart.length > 0 && (
                <button
                  onClick={clearCart}
                  className="text-xs text-rose-600 hover:text-rose-700 font-bold transition flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Clear
                </button>
              )}
            </div>

            {/* Customer Dropdown */}
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Customer Account
              </label>
              <select
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold bg-white focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="">Walk-in Customer (Instant Cash)</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.phone ? `(${c.phone})` : ""} - Due: Rs. {(c.pendingBalance || 0).toLocaleString()}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 max-h-[380px] overflow-y-auto p-3 space-y-2 divide-y divide-slate-100">
            {cart.length === 0 ? (
              <div className="py-12 text-center text-slate-400 space-y-2">
                <ShoppingCart className="w-10 h-10 mx-auto text-slate-300" />
                <p className="text-xs font-bold text-slate-700">Your cart is empty</p>
                <p className="text-[11px]">Click items or scan barcodes to begin sale</p>
              </div>
            ) : (
              cart.map((item) => (
                <div key={item.id} className="pt-2 first:pt-0 flex items-center justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <h5 className="font-bold text-xs text-slate-900 truncate leading-snug">{item.name}</h5>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] text-slate-400 font-mono">#{item.productCode || "ITEM"}</span>
                      <span className="text-[10px] text-slate-400">@ Rs. {item.rate}</span>
                    </div>
                  </div>

                  {/* Quantity adjustment */}
                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                    <button
                      onClick={() => updateCartQty(item.id, -1)}
                      className="w-5 h-5 flex items-center justify-center rounded bg-white text-slate-700 hover:bg-slate-200 transition text-xs font-bold"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <input
                      type="number"
                      min="1"
                      value={item.qty}
                      onChange={(e) => setCartItemQtyDirect(item.id, parseInt(e.target.value) || 1)}
                      className="w-9 text-center bg-transparent font-bold text-xs text-slate-900 outline-none"
                    />
                    <button
                      onClick={() => updateCartQty(item.id, 1)}
                      className="w-5 h-5 flex items-center justify-center rounded bg-white text-slate-700 hover:bg-slate-200 transition text-xs font-bold"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Amount and delete */}
                  <div className="text-right min-w-[70px]">
                    <div className="font-black text-xs text-slate-900">
                      Rs. {item.amount.toLocaleString()}
                    </div>
                    <button
                      onClick={() => removeFromCart(item.id)}
                      className="text-[10px] text-rose-500 hover:text-rose-700 font-bold"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Cart Pricing Summary & Discount */}
          <div className="p-4 border-t border-slate-200/80 bg-slate-50/50 space-y-2.5">
            {/* Discount selector */}
            <div className="flex items-center gap-2">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider shrink-0">Discount:</label>
              <div className="flex items-center gap-1 flex-1">
                <input
                  type="number"
                  min="0"
                  value={discountValue || ""}
                  onChange={(e) => setDiscountValue(parseFloat(e.target.value) || 0)}
                  placeholder="0"
                  className="w-full px-2.5 py-1 text-xs border border-slate-300 rounded-lg outline-none font-bold bg-white"
                />
                <button
                  type="button"
                  onClick={() => setDiscountType(discountType === "amount" ? "percentage" : "amount")}
                  className="px-2 py-1 bg-slate-200 hover:bg-slate-300 rounded-lg text-xs font-bold text-slate-700 shrink-0"
                >
                  {discountType === "amount" ? "Rs" : "%"}
                </button>
              </div>
            </div>

            {/* Calculations */}
            <div className="space-y-1.5 text-xs text-slate-600 pt-1">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span className="font-bold text-slate-800">Rs. {subTotal.toLocaleString()}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-rose-600">
                  <span>Discount:</span>
                  <span className="font-bold">- Rs. {discountAmount.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-black text-slate-900 pt-1.5 border-t border-slate-200">
                <span>Net Total:</span>
                <span className="text-primary text-xl">Rs. {grandTotal.toLocaleString()}</span>
              </div>
            </div>

            {/* Pay Now Checkout Button */}
            <button
              onClick={handleOpenCheckout}
              disabled={cart.length === 0}
              className="w-full py-3 bg-primary hover:bg-[#003818] text-white rounded-xl font-bold text-sm shadow-md transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              <DollarSign className="w-4 h-4" />
              <span>Checkout & Pay (Rs. {grandTotal.toLocaleString()})</span>
            </button>
          </div>
        </div>
      </div>

      {/* CHECKOUT & PAYMENT MODAL */}
      {checkoutModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200">
            <div className="p-5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Select Payment Method</h3>
                <p className="text-xs text-slate-500">Payable Amount: <strong className="text-primary">Rs. {grandTotal.toLocaleString()}</strong></p>
              </div>
              <button
                onClick={() => setCheckoutModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Payment Method Selector Tabs */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("cash")}
                  className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition ${
                    paymentMethod === "cash"
                      ? "border-emerald-600 bg-emerald-50 text-emerald-800 font-bold ring-2 ring-emerald-600/20"
                      : "border-slate-200 hover:border-slate-300 text-slate-600"
                  }`}
                >
                  <Wallet className="w-5 h-5" />
                  <span className="text-xs">Cash</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod("credit")}
                  className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition ${
                    paymentMethod === "credit"
                      ? "border-amber-600 bg-amber-50 text-amber-800 font-bold ring-2 ring-amber-600/20"
                      : "border-slate-200 hover:border-slate-300 text-slate-600"
                  }`}
                >
                  <CreditCard className="w-5 h-5" />
                  <span className="text-xs">Credit (Due)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod("cheque")}
                  className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition ${
                    paymentMethod === "cheque"
                      ? "border-purple-600 bg-purple-50 text-purple-800 font-bold ring-2 ring-purple-600/20"
                      : "border-slate-200 hover:border-slate-300 text-slate-600"
                  }`}
                >
                  <Landmark className="w-5 h-5" />
                  <span className="text-xs">Cheque</span>
                </button>
              </div>

              {/* CASH INPUTS */}
              {paymentMethod === "cash" && (
                <div className="space-y-3 bg-emerald-50/50 p-4 rounded-xl border border-emerald-100">
                  <label className="block text-xs font-bold text-slate-700 uppercase">
                    Amount Tendered by Customer (Rs.)
                  </label>
                  <input
                    type="number"
                    min={grandTotal}
                    value={amountTendered || ""}
                    onChange={(e) => setAmountTendered(parseFloat(e.target.value) || 0)}
                    className="w-full px-3.5 py-2.5 text-xl font-black text-slate-900 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                  />

                  {/* Quick tender suggestions */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setAmountTendered(grandTotal)}
                      className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold hover:bg-slate-50"
                    >
                      Exact (Rs. {grandTotal})
                    </button>
                    {[500, 1000, 2000, 5000, 10000].map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setAmountTendered(t)}
                        className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-semibold hover:bg-slate-50"
                      >
                        Rs. {t.toLocaleString()}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-emerald-200/60 text-sm">
                    <span className="font-semibold text-slate-600">Change Due to Customer:</span>
                    <span className="font-black text-lg text-emerald-700">Rs. {changeDue.toLocaleString()}</span>
                  </div>
                </div>
              )}

              {/* CREDIT INPUTS */}
              {paymentMethod === "credit" && (
                <div className="space-y-3 bg-amber-50/70 p-4 rounded-xl border border-amber-200 text-xs">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-amber-900 uppercase">Credit Customer Assignment *</p>
                    <button
                      type="button"
                      onClick={() => setIsQuickCustomerOpen(!isQuickCustomerOpen)}
                      className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
                    >
                      {isQuickCustomerOpen ? "Choose Existing" : "+ New Customer"}
                    </button>
                  </div>

                  {isQuickCustomerOpen ? (
                    <div className="p-3 bg-white rounded-xl border border-amber-300 space-y-2.5 shadow-sm">
                      <p className="font-bold text-slate-800 text-[11px]">Instant Customer Registration</p>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 uppercase mb-0.5">Name *</label>
                        <input
                          type="text"
                          placeholder="e.g. John Doe"
                          value={quickCustomerName}
                          onChange={(e) => setQuickCustomerName(e.target.value)}
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-0.5">Phone</label>
                          <input
                            type="text"
                            placeholder="077xxxxxxx"
                            value={quickCustomerPhone}
                            onChange={(e) => setQuickCustomerPhone(e.target.value)}
                            className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs outline-none focus:ring-1 focus:ring-primary"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-0.5">City / Address</label>
                          <input
                            type="text"
                            placeholder="Colombo"
                            value={quickCustomerAddress}
                            onChange={(e) => setQuickCustomerAddress(e.target.value)}
                            className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs outline-none focus:ring-1 focus:ring-primary"
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleQuickCreateCustomer}
                        disabled={savingCustomer}
                        className="w-full py-1.5 bg-primary text-white font-bold rounded-lg hover:bg-[#003818] transition text-xs shadow-sm disabled:opacity-50"
                      >
                        {savingCustomer ? "Registering..." : "Register & Assign Credit"}
                      </button>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Select Customer Account *
                      </label>
                      <select
                        value={selectedCustomerId}
                        onChange={(e) => setSelectedCustomerId(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold bg-white outline-none focus:ring-1 focus:ring-primary"
                      >
                        <option value="">-- Choose Customer --</option>
                        {customers.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} {c.phone ? `(${c.phone})` : ""} - Current Due: Rs. {(c.pendingBalance || 0).toLocaleString()}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {selectedCustomerId ? (
                    <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 flex items-center justify-between">
                      <span className="font-semibold">Selected: {customers.find(c => c.id === selectedCustomerId)?.name}</span>
                      <span className="font-bold">Total: Rs. {grandTotal.toLocaleString()}</span>
                    </div>
                  ) : (
                    <p className="text-[11px] text-amber-800">
                      This order of <strong>Rs. {grandTotal.toLocaleString()}</strong> will be added to the customer&apos;s pending balance ledger.
                    </p>
                  )}
                </div>
              )}

              {/* CHEQUE INPUTS */}
              {paymentMethod === "cheque" && (
                <div className="space-y-3 bg-purple-50/50 p-4 rounded-xl border border-purple-200">
                  <p className="text-xs font-bold text-purple-900 uppercase">Cheque Details *</p>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Cheque Number *</label>
                      <input
                        type="text"
                        required
                        value={chequeNo}
                        onChange={(e) => setChequeNo(e.target.value)}
                        placeholder="e.g. CHQ-990812"
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-mono outline-none focus:ring-1 focus:ring-purple-600 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Bank Name *</label>
                      <input
                        type="text"
                        required
                        value={chequeBank}
                        onChange={(e) => setChequeBank(e.target.value)}
                        placeholder="e.g. Commercial Bank"
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs outline-none focus:ring-1 focus:ring-purple-600 bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Branch</label>
                      <input
                        type="text"
                        value={chequeBranch}
                        onChange={(e) => setChequeBranch(e.target.value)}
                        placeholder="e.g. Pettah Branch"
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs outline-none focus:ring-1 focus:ring-purple-600 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Cheque Date *</label>
                      <input
                        type="date"
                        required
                        value={chequeDate}
                        onChange={(e) => setChequeDate(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs outline-none focus:ring-1 focus:ring-purple-600 bg-white"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setCheckoutModalOpen(false)}
                className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
              >
                Back to Cart
              </button>

              <button
                type="button"
                onClick={handleCompleteSale}
                disabled={savingOrder}
                className="px-6 py-2.5 bg-primary hover:bg-[#003818] text-white rounded-xl text-xs font-bold shadow-md transition flex items-center gap-1.5 disabled:opacity-50"
              >
                {savingOrder ? (
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>Complete Sale & Print</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DUAL PRINT & SALE COMPLETED MODAL */}
      {completedSale && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-200 my-auto max-h-[92vh] flex flex-col">
            {/* Header */}
            <div className="p-5 bg-[#004b21] text-white text-center space-y-1 shrink-0">
              <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-1.5">
                <CheckCircle2 className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-lg sm:text-xl font-black">Sale Completed Successfully!</h3>
              <p className="text-xs text-white/90">Invoice #{completedSale.invoiceNo} &middot; Rs. {completedSale.total.toLocaleString()}</p>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4 overflow-y-auto flex-1">
              {/* Dual Print Action Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handlePrintThermal}
                  className="p-3.5 rounded-xl border-2 border-emerald-600 bg-emerald-50/50 hover:bg-emerald-100/60 transition flex items-center gap-3 text-left group shadow-xs"
                >
                  <div className="w-10 h-10 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition">
                    <Receipt className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="font-bold text-xs text-slate-900 block">Print Thermal Receipt</span>
                    <span className="text-[10px] text-slate-500">80mm POS Slip (Instant)</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={handlePrintA4}
                  className="p-3.5 rounded-xl border-2 border-blue-600 bg-blue-50/50 hover:bg-blue-100/60 transition flex items-center gap-3 text-left group shadow-xs"
                >
                  <div className="w-10 h-10 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="font-bold text-xs text-slate-900 block">Print A4 Clean Invoice</span>
                    <span className="text-[10px] text-slate-500">Full Standard A4 Sheet</span>
                  </div>
                </button>
              </div>

              {/* PDF & Fullscreen Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                <span className="font-bold text-slate-700">Export PDF:</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadThermalPDF}
                    className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-bold text-slate-700 hover:bg-slate-100 transition flex items-center gap-1 shadow-2xs"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Thermal PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadA4PDF}
                    className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-bold text-slate-700 hover:bg-slate-100 transition flex items-center gap-1 shadow-2xs"
                  >
                    <Download className="w-3.5 h-3.5 text-blue-600" />
                    <span>A4 PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowFullPrintModal(true)}
                    className="px-3 py-1.5 bg-primary text-white rounded-lg font-bold hover:bg-[#003818] transition flex items-center gap-1 shadow-xs"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Full Preview</span>
                  </button>
                </div>
              </div>

              {/* Preview Format Tabs */}
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                  Receipt & Invoice Preview
                </span>
                <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setPosPrintTab("thermal")}
                    className={`px-3 py-1 rounded-md transition ${
                      posPrintTab === "thermal" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    80mm Thermal
                  </button>
                  <button
                    type="button"
                    onClick={() => setPosPrintTab("a4")}
                    className={`px-3 py-1 rounded-md transition ${
                      posPrintTab === "a4" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    A4 Invoice
                  </button>
                </div>
              </div>

              {/* Embedded Live Preview Box */}
              <div className="border border-slate-200 rounded-xl p-3 bg-slate-100/70 max-h-64 overflow-y-auto flex justify-center">
                {posPrintTab === "thermal" ? (
                  <div className="shadow-md rounded-sm bg-white border border-slate-200 my-1">
                    <ThermalReceiptTemplate invoice={completedSale} />
                  </div>
                ) : (
                  <div className="shadow-md rounded-sm bg-white border border-slate-200 w-full my-1 transform scale-[0.85] origin-top">
                    <A4InvoiceTemplate invoice={completedSale} />
                  </div>
                )}
              </div>

              {/* Hidden Dedicated Render Trees for Isolated Printing */}
              <div className="hidden" aria-hidden="true">
                <div ref={posThermalPrintRef}>
                  <ThermalReceiptTemplate invoice={completedSale} />
                </div>
                <div ref={posA4PrintRef}>
                  <A4InvoiceTemplate invoice={completedSale} />
                </div>
              </div>

              {/* Start next sale button */}
              <button
                type="button"
                onClick={handleStartNextSale}
                className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs sm:text-sm transition flex items-center justify-center gap-2 shadow-sm"
              >
                <span>Start Next Sale &rarr;</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Invoice Print & Customizer Modal */}
      {showFullPrintModal && completedSale && (
        <InvoicePrintModal
          invoice={completedSale}
          initialFormat={posPrintTab}
          onClose={() => setShowFullPrintModal(false)}
        />
      )}
    </div>
  );
}
