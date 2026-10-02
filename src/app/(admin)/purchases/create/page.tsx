"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { 
  ArrowLeft, Plus, Trash2, Loader2, Briefcase, 
  Package, DollarSign, X 
} from "lucide-react";
import { Product, Supplier, BankAccount, PurchaseItem } from "@/types";
import { listenProducts, createProduct } from "@/lib/services/products";
import { listenSuppliers } from "@/lib/services/suppliers";
import { listenBanks } from "@/lib/services/banks";
import { listenCategories } from "@/lib/services/categories";
import { createPurchase } from "@/lib/services/purchases";
import Link from "next/link";
import toast from "react-hot-toast";

interface ItemRow {
  id: string;
  productId: string;
  productName: string;
  description: string;
  qty: number;
  rate: number; // Cost price
  salePrice: number;
  unit: string;
  amount: number;
}

export default function CreatePurchasePage() {
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [categories, setCategories] = useState<{ id?: string; name: string }[]>([]);

  // Form Fields
  const [purchaseNo, setPurchaseNo] = useState(`PUR-${Date.now().toString().slice(-6)}`);
  const [supplierId, setSupplierId] = useState("");
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split("T")[0]);
  const [paymentMethod, setPaymentMethod] = useState<"credit" | "cash" | "bank" | "cheque">("credit");
  const [bankId, setBankId] = useState("");
  const [chequeNumber, setChequeNumber] = useState("");
  const [paidAmount, setPaidAmount] = useState<number | "">("");
  const [discountAmount, setDiscountAmount] = useState<number | "">("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Items
  const [items, setItems] = useState<ItemRow[]>([
    {
      id: "1",
      productId: "",
      productName: "",
      description: "",
      qty: 1,
      rate: 0,
      salePrice: 0,
      unit: "Pcs",
      amount: 0,
    },
  ]);

  // Inline Product Creation Modal State
  const [isNewProdModalOpen, setIsNewProdModalOpen] = useState(false);
  const [activeItemIndexForNewProd, setActiveItemIndexForNewProd] = useState<number | null>(null);
  const [newProdName, setNewProdName] = useState("");
  const [newProdSku, setNewProdSku] = useState("");
  const [newProdCategory, setNewProdCategory] = useState("");
  const [newProdUnit, setNewProdUnit] = useState("Pcs");
  const [newProdCostPrice, setNewProdCostPrice] = useState<number | "">("");
  const [newProdSalePrice, setNewProdSalePrice] = useState<number | "">("");
  const [savingNewProd, setSavingNewProd] = useState(false);

  useEffect(() => {
    const unsubP = listenProducts((data) => {
      setProducts(data);
    });
    const unsubS = listenSuppliers(setSuppliers);
    const unsubB = listenBanks((data) => setBanks(data.filter((b) => b.status === "active")));
    const unsubC = listenCategories(setCategories);

    return () => {
      unsubP();
      unsubS();
      unsubB();
      unsubC();
    };
  }, []);

  const selectedSupplier = useMemo(() => {
    return suppliers.find((s) => s.id === supplierId) || null;
  }, [suppliers, supplierId]);

  // Handle Item Row changes
  const handleItemProductChange = (index: number, prodId: string) => {
    if (prodId === "__create_new__") {
      setActiveItemIndexForNewProd(index);
      setNewProdName("");
      setNewProdSku(`SKU-${Date.now().toString().slice(-4)}`);
      setNewProdCategory(categories[0]?.name || "General");
      setNewProdUnit("Pcs");
      setNewProdCostPrice("");
      setNewProdSalePrice("");
      setIsNewProdModalOpen(true);
      return;
    }

    const prod = products.find((p) => p.id === prodId);
    setItems((prev) => {
      const updated = [...prev];
      if (prod) {
        const rate = Number(prod.costPrice) || 0;
        const qty = updated[index].qty || 1;
        updated[index] = {
          ...updated[index],
          productId: prod.id || "",
          productName: prod.name,
          description: prod.description || "",
          rate,
          salePrice: Number(prod.salePrice) || 0,
          unit: prod.unit || "Pcs",
          amount: qty * rate,
        };
      } else {
        updated[index] = {
          ...updated[index],
          productId: "",
          productName: "",
          description: "",
          rate: 0,
          salePrice: 0,
          amount: 0,
        };
      }
      return updated;
    });
  };

  const handleQtyChange = (index: number, qtyVal: number) => {
    setItems((prev) => {
      const updated = [...prev];
      const validQty = Math.max(0, qtyVal);
      updated[index].qty = validQty;
      updated[index].amount = validQty * (updated[index].rate || 0);
      return updated;
    });
  };

  const handleRateChange = (index: number, rateVal: number) => {
    setItems((prev) => {
      const updated = [...prev];
      const validRate = Math.max(0, rateVal);
      updated[index].rate = validRate;
      updated[index].amount = (updated[index].qty || 0) * validRate;
      return updated;
    });
  };

  const handleSalePriceChange = (index: number, spVal: number) => {
    setItems((prev) => {
      const updated = [...prev];
      updated[index].salePrice = Math.max(0, spVal);
      return updated;
    });
  };

  const addItemRow = () => {
    setItems((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        productId: "",
        productName: "",
        description: "",
        qty: 1,
        rate: 0,
        salePrice: 0,
        unit: "Pcs",
        amount: 0,
      },
    ]);
  };

  const removeItemRow = (index: number) => {
    if (items.length <= 1) {
      toast.error("A purchase bill must have at least one item.");
      return;
    }
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  // Calculations
  const subtotal = useMemo(() => {
    return items.reduce((sum, it) => sum + (Number(it.amount) || 0), 0);
  }, [items]);

  const numDiscount = Number(discountAmount) || 0;
  const grandTotal = Math.max(0, subtotal - numDiscount);
  const numPaid = Number(paidAmount) || 0;
  const dueAmount = Math.max(0, grandTotal - numPaid);

  const status: "Paid" | "Partial" | "Pending" = useMemo(() => {
    if (grandTotal === 0) return "Paid";
    if (numPaid >= grandTotal) return "Paid";
    if (numPaid > 0) return "Partial";
    return "Pending";
  }, [grandTotal, numPaid]);

  // Inline Product Creation Handler
  const handleInlineProductSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProdName.trim()) {
      toast.error("Product name is required");
      return;
    }

    setSavingNewProd(true);
    try {
      const created = await createProduct({
        name: newProdName.trim(),
        productCode: newProdSku.trim() || `SKU-${Date.now().toString().slice(-4)}`,
        category: newProdCategory || "General",
        unit: newProdUnit || "Pcs",
        costPrice: Number(newProdCostPrice) || 0,
        salePrice: Number(newProdSalePrice) || 0,
        currentStock: 0, // Starts at 0, purchase bill will add the purchased quantity!
        status: "active",
        images: [],
      });

      toast.success(`Product "${created.name}" created and added!`);

      // Automatically select in the active item row
      if (activeItemIndexForNewProd !== null) {
        const rate = Number(created.costPrice) || 0;
        setItems((prev) => {
          const updated = [...prev];
          const currQty = updated[activeItemIndexForNewProd]?.qty || 1;
          updated[activeItemIndexForNewProd] = {
            ...updated[activeItemIndexForNewProd],
            productId: created.id!,
            productName: created.name,
            description: "",
            rate,
            salePrice: Number(created.salePrice) || 0,
            unit: created.unit || "Pcs",
            amount: currQty * rate,
          };
          return updated;
        });
      }

      setIsNewProdModalOpen(false);
    } catch (err: unknown) {
      console.error(err);
      const msg = err instanceof Error ? err.message : "Failed to create product";
      toast.error(msg);
    } finally {
      setSavingNewProd(false);
    }
  };

  // Submit Purchase
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierId) {
      toast.error("Please select a supplier");
      return;
    }
    if (!purchaseNo.trim()) {
      toast.error("Please enter a purchase bill number");
      return;
    }

    // Filter valid items
    const validItems = items.filter((it) => it.productId && it.qty > 0);
    if (validItems.length === 0) {
      toast.error("Please add at least one valid product with quantity > 0");
      return;
    }

    if (paymentMethod === "bank" && numPaid > 0 && !bankId) {
      toast.error("Please select a bank account for bank payment");
      return;
    }
    if (paymentMethod === "cheque" && numPaid > 0 && !chequeNumber.trim()) {
      toast.error("Please enter the cheque number");
      return;
    }

    setSubmitting(true);
    try {
      const supplierName = selectedSupplier
        ? selectedSupplier.companyName || selectedSupplier.name
        : "Unknown Supplier";

      const purchaseItems: PurchaseItem[] = validItems.map((it) => ({
        id: it.id,
        productId: it.productId,
        description: it.description || "",
        qty: Number(it.qty),
        rate: Number(it.rate),
        amount: Number(it.amount),
      }));

      await createPurchase({
        purchaseNo: purchaseNo.trim(),
        supplierId,
        supplierName,
        items: purchaseItems,
        subtotal,
        discountAmount: numDiscount,
        grandTotal,
        paidAmount: numPaid,
        dueAmount,
        paymentMethod,
        bankId: bankId || undefined,
        chequeNumber: chequeNumber || undefined,
        status,
        purchaseDate,
        note: notes.trim() || undefined,
      });

      toast.success("Purchase recorded successfully! Inventory has been updated.");
      router.push("/purchases");
    } catch (err: unknown) {
      console.error(err);
      const msg = err instanceof Error ? err.message : "Failed to record purchase";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto pb-20 space-y-6">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/purchases"
            className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 transition"
          >
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </Link>
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Create Purchase Bill</h1>
            <p className="text-xs text-slate-500 font-medium">Restock products and update supplier ledger</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Bill Metadata Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-primary" /> Vendor & Bill Information
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Select Supplier *
              </label>
              <select
                required
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-primary bg-white text-slate-800"
              >
                <option value="">-- Choose Supplier --</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.companyName || s.name} (Payable: Rs. {(s.pendingBalance || 0).toLocaleString()})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Bill / Purchase No. *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. BILL-98234"
                value={purchaseNo}
                onChange={(e) => setPurchaseNo(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-mono focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Purchase Date *
              </label>
              <input
                type="date"
                required
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-primary text-slate-700"
              />
            </div>
          </div>
        </div>

        {/* Products Table Card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Package className="w-4 h-4 text-primary" /> Purchase Items
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveItemIndexForNewProd(items.length);
                  addItemRow();
                  setNewProdName("");
                  setNewProdSku(`SKU-${Date.now().toString().slice(-4)}`);
                  setNewProdCategory(categories[0]?.name || "General");
                  setNewProdUnit("Pcs");
                  setNewProdCostPrice("");
                  setNewProdSalePrice("");
                  setIsNewProdModalOpen(true);
                }}
                className="px-3 py-1.5 border border-primary/30 text-primary bg-primary/5 hover:bg-primary/10 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Create New Product
              </button>
              <button
                type="button"
                onClick={addItemRow}
                className="px-4 py-1.5 bg-primary text-white rounded-xl text-xs font-bold hover:bg-[#003818] transition flex items-center gap-1.5 shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" /> Add Row
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap min-w-[750px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase font-semibold">
                <tr>
                  <th className="px-4 py-3 w-10 text-center">#</th>
                  <th className="px-4 py-3 min-w-[220px]">Product *</th>
                  <th className="px-4 py-3 text-center w-28">Qty *</th>
                  <th className="px-4 py-3 text-right w-36">Cost Price (Rs.) *</th>
                  <th className="px-4 py-3 text-right w-36">Sale Price (Rs.)</th>
                  <th className="px-4 py-3 text-right w-36">Subtotal (Rs.)</th>
                  <th className="px-4 py-3 w-12 text-center"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800 text-xs">
                {items.map((item, index) => (
                  <tr key={item.id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3 text-center text-slate-400 font-bold">{index + 1}</td>
                    <td className="px-4 py-3">
                      <select
                        required
                        value={item.productId}
                        onChange={(e) => handleItemProductChange(index, e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium focus:outline-none focus:border-primary bg-white text-slate-800"
                      >
                        <option value="">-- Select Product --</option>
                        <option value="__create_new__" className="font-bold text-primary">
                          ✨ + Create New Product Directly...
                        </option>
                        {products.map((p) => {
                          const curr = p.currentStock !== undefined ? p.currentStock : (p.stockQty || 0);
                          return (
                            <option key={p.id} value={p.id}>
                              {p.name} {p.productCode ? `(${p.productCode})` : ""} — Stock: {curr}
                            </option>
                          );
                        })}
                      </select>
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <input
                          type="number"
                          required
                          min="1"
                          value={item.qty || ""}
                          onChange={(e) => handleQtyChange(index, Number(e.target.value))}
                          className="w-20 px-2.5 py-2 border border-slate-300 rounded-lg text-center font-bold text-slate-900 focus:outline-none focus:border-primary"
                        />
                        <span className="text-[11px] text-slate-400">{item.unit}</span>
                      </div>
                    </td>

                    <td className="px-4 py-3 text-right">
                      <input
                        type="number"
                        required
                        min="0"
                        step="any"
                        value={item.rate || ""}
                        onChange={(e) => handleRateChange(index, Number(e.target.value))}
                        className="w-28 px-2.5 py-2 border border-slate-300 rounded-lg text-right font-semibold text-slate-900 focus:outline-none focus:border-primary ml-auto"
                      />
                    </td>

                    <td className="px-4 py-3 text-right">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        placeholder="Optional"
                        value={item.salePrice || ""}
                        onChange={(e) => handleSalePriceChange(index, Number(e.target.value))}
                        className="w-28 px-2.5 py-2 border border-slate-300 rounded-lg text-right text-slate-600 focus:outline-none focus:border-primary ml-auto"
                      />
                    </td>

                    <td className="px-4 py-3 text-right font-black text-slate-900 text-sm">
                      Rs. {(item.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>

                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => removeItemRow(index)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                        title="Remove Item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Totals & Payment Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Payment Details */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-primary" /> Payment Method & Advance
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Payment Method *
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as "credit" | "cash" | "bank" | "cheque")}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-primary bg-white text-slate-800"
                >
                  <option value="credit">Credit (Pay Later)</option>
                  <option value="cash">Cash (Immediate)</option>
                  <option value="bank">Bank Transfer</option>
                  <option value="cheque">Cheque</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Paid Amount (Rs.)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  placeholder="0.00"
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value === "" ? "" : Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-bold text-emerald-700 focus:outline-none focus:border-primary"
                />
              </div>

              {paymentMethod === "bank" && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Select Bank Account *
                  </label>
                  <select
                    required={numPaid > 0}
                    value={bankId}
                    onChange={(e) => setBankId(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-primary bg-white text-slate-800"
                  >
                    <option value="">-- Choose Bank Account --</option>
                    {banks.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.bankName} - {b.accountCode} (A/C: {b.accountNumber})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {paymentMethod === "cheque" && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Cheque Number *
                  </label>
                  <input
                    type="text"
                    required={numPaid > 0}
                    placeholder="Enter cheque number issued"
                    value={chequeNumber}
                    onChange={(e) => setChequeNumber(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-primary font-mono"
                  />
                </div>
              )}

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Notes / Terms
                </label>
                <textarea
                  rows={2}
                  placeholder="Optional notes or supplier instructions..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-primary resize-none"
                />
              </div>
            </div>
          </div>

          {/* Totals Summary */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">
              Financial Breakdown
            </h3>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between items-center text-slate-600">
                <span>Subtotal ({items.length} items):</span>
                <span className="font-bold text-slate-900">
                  Rs. {subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-600">Discount Amount:</span>
                <div className="w-36">
                  <input
                    type="number"
                    min="0"
                    step="any"
                    placeholder="0.00"
                    value={discountAmount}
                    onChange={(e) => setDiscountAmount(e.target.value === "" ? "" : Number(e.target.value))}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-right text-xs font-semibold focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-between items-center text-base">
                <span className="font-black text-slate-900">Grand Total:</span>
                <span className="font-black text-slate-900 text-xl">
                  Rs. {grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="flex justify-between items-center text-emerald-700">
                <span className="font-bold">Paid / Settled:</span>
                <span className="font-black">
                  - Rs. {numPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 flex justify-between items-center">
                <div>
                  <span className="text-xs font-bold uppercase text-primary block">Outstanding Payable</span>
                  <span className={`text-[11px] font-bold uppercase ${
                    status === "Paid" ? "text-emerald-700" : status === "Partial" ? "text-blue-700" : "text-amber-700"
                  }`}>
                    Status: {status}
                  </span>
                </div>
                <span className="text-2xl font-black text-rose-600">
                  Rs. {dueAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            <div className="pt-6 flex items-center justify-end gap-3">
              <Link
                href="/purchases"
                className="px-5 py-2.5 border border-slate-200 text-slate-700 rounded-xl text-sm font-semibold hover:bg-slate-50 transition"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={submitting}
                className="px-8 py-2.5 bg-primary text-white rounded-xl text-sm font-bold hover:bg-[#003818] transition flex items-center gap-2 shadow-md disabled:opacity-50"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Save & Update Stock
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* Inline Product Creation Modal */}
      {isNewProdModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold">
                  <Package className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Create Product Inline</h3>
                  <p className="text-xs text-slate-400">Instantly add and select for this purchase</p>
                </div>
              </div>
              <button
                onClick={() => setIsNewProdModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleInlineProductSave} className="space-y-3.5 pt-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. YKK Brass Zipper 15cm"
                  value={newProdName}
                  onChange={(e) => setNewProdName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">SKU / Code</label>
                  <input
                    type="text"
                    value={newProdSku}
                    onChange={(e) => setNewProdSku(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-primary font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Category *</label>
                  <select
                    value={newProdCategory}
                    onChange={(e) => setNewProdCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-primary bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Unit</label>
                  <input
                    type="text"
                    value={newProdUnit}
                    onChange={(e) => setNewProdUnit(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Cost Price *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="any"
                    value={newProdCostPrice}
                    onChange={(e) => setNewProdCostPrice(e.target.value === "" ? "" : Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-semibold focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Sale Price</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={newProdSalePrice}
                    onChange={(e) => setNewProdSalePrice(e.target.value === "" ? "" : Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-bold text-primary focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsNewProdModalOpen(false)}
                  disabled={savingNewProd}
                  className="px-4 py-2 border border-slate-200 rounded-xl font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingNewProd}
                  className="px-5 py-2 bg-primary text-white rounded-xl font-bold hover:bg-[#003818] transition flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                >
                  {savingNewProd && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save & Select
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
