"use client";

import { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { 
  ArrowLeft, Plus, Trash2, Loader2, Briefcase, 
  Package, DollarSign
} from "lucide-react";
import { Product, Supplier, BankAccount, PurchaseItem, Purchase } from "@/types";
import { listenProducts } from "@/lib/services/products";
import { listenSuppliers } from "@/lib/services/suppliers";
import { listenBanks } from "@/lib/services/banks";
import { listenPurchase, updatePurchase } from "@/lib/services/purchases";
import Link from "next/link";
import toast from "react-hot-toast";

interface ItemRow {
  id: string;
  productId: string;
  productName: string;
  description: string;
  qty: number;
  rate: number;
  salePrice: number;
  unit: string;
  amount: number;
}

export default function EditPurchasePage() {
  const params = useParams();
  const router = useRouter();
  const purchaseId = params.id as string;

  const [originalPurchase, setOriginalPurchase] = useState<Purchase | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [loading, setLoading] = useState(true);

  // Form Fields
  const [purchaseNo, setPurchaseNo] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"credit" | "cash" | "bank" | "cheque">("credit");
  const [bankId, setBankId] = useState("");
  const [chequeNumber, setChequeNumber] = useState("");
  const [paidAmount, setPaidAmount] = useState<number | "">("");
  const [discountAmount, setDiscountAmount] = useState<number | "">("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Items
  const [items, setItems] = useState<ItemRow[]>([]);

  useEffect(() => {
    if (!purchaseId) return;

    const unsubPur = listenPurchase(purchaseId, (pur) => {
      if (pur) {
        setOriginalPurchase(pur);
        setPurchaseNo(pur.purchaseNo || "");
        setSupplierId(pur.supplierId || "");
        setPurchaseDate(pur.purchaseDate || new Date().toISOString().split("T")[0]);
        setPaymentMethod((pur.paymentMethod as "credit" | "cash" | "bank" | "cheque") || "credit");
        setBankId(pur.bankId || "");
        setChequeNumber(pur.chequeNumber || "");
        setPaidAmount(pur.paidAmount !== undefined ? pur.paidAmount : "");
        setDiscountAmount(pur.discountAmount !== undefined ? pur.discountAmount : "");
        setNotes(pur.note || "");

        if (pur.items && pur.items.length > 0) {
          setItems(
            pur.items.map((it, idx) => ({
              id: it.id || idx.toString(),
              productId: it.productId,
              productName: it.description || "",
              description: it.description || "",
              qty: Number(it.qty) || 1,
              rate: Number(it.rate) || 0,
              salePrice: 0,
              unit: "Pcs",
              amount: Number(it.amount) || 0,
            }))
          );
        }
      }
      setLoading(false);
    });

    const unsubP = listenProducts(setProducts);
    const unsubS = listenSuppliers(setSuppliers);
    const unsubB = listenBanks((data) => setBanks(data.filter((b) => b.status === "active")));

    return () => {
      unsubPur();
      unsubP();
      unsubS();
      unsubB();
    };
  }, [purchaseId]);

  const selectedSupplier = useMemo(() => {
    return suppliers.find((s) => s.id === supplierId) || null;
  }, [suppliers, supplierId]);

  const handleItemProductChange = (index: number, prodId: string) => {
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
          description: prod.name,
          rate,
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!originalPurchase) return;
    if (!supplierId) {
      toast.error("Please select a supplier");
      return;
    }

    const validItems = items.filter((it) => it.productId && it.qty > 0);
    if (validItems.length === 0) {
      toast.error("Please add at least one valid product with quantity > 0");
      return;
    }

    setSubmitting(true);
    try {
      const supplierName = selectedSupplier
        ? selectedSupplier.companyName || selectedSupplier.name
        : originalPurchase.supplierName;

      const purchaseItems: PurchaseItem[] = validItems.map((it) => ({
        id: it.id,
        productId: it.productId,
        description: it.description || it.productName || "Product",
        qty: Number(it.qty),
        rate: Number(it.rate),
        amount: Number(it.amount),
      }));

      await updatePurchase(
        originalPurchase.id!,
        {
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
        },
        originalPurchase
      );

      toast.success("Purchase bill updated and inventory synced successfully!");
      router.push(`/purchases/${originalPurchase.id}`);
    } catch (err: unknown) {
      console.error(err);
      const msg = err instanceof Error ? err.message : "Failed to update purchase";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-16 flex flex-col items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
        <p className="text-xs text-slate-500 font-medium mt-3">Loading purchase bill...</p>
      </div>
    );
  }

  if (!originalPurchase) {
    return (
      <div className="p-12 text-center text-slate-500">
        <p className="font-bold text-slate-800">Purchase bill not found.</p>
        <Link href="/purchases" className="mt-4 inline-block text-xs font-bold text-primary underline">
          Back to Purchases
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto pb-20 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href={`/purchases/${originalPurchase.id}`}
            className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 transition"
          >
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </Link>
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Edit Purchase Bill: {originalPurchase.purchaseNo}
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Changes will automatically update inventory and supplier balances.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Bill Metadata */}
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
                    {s.companyName || s.name}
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

        {/* Products Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Package className="w-4 h-4 text-primary" /> Purchase Items
            </h2>
            <button
              type="button"
              onClick={addItemRow}
              className="px-4 py-1.5 bg-primary text-white rounded-xl text-xs font-bold hover:bg-[#003818] transition flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" /> Add Row
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap min-w-[750px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase font-semibold">
                <tr>
                  <th className="px-4 py-3 w-10 text-center">#</th>
                  <th className="px-4 py-3 min-w-[220px]">Product *</th>
                  <th className="px-4 py-3 text-center w-28">Qty *</th>
                  <th className="px-4 py-3 text-right w-36">Cost Price (Rs.) *</th>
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
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} {p.productCode ? `(${p.productCode})` : ""}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="px-4 py-3">
                      <input
                        type="number"
                        required
                        min="1"
                        value={item.qty || ""}
                        onChange={(e) => handleQtyChange(index, Number(e.target.value))}
                        className="w-20 px-2.5 py-2 border border-slate-300 rounded-lg text-center font-bold text-slate-900 focus:outline-none focus:border-primary mx-auto block"
                      />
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

                    <td className="px-4 py-3 text-right font-black text-slate-900 text-sm">
                      Rs. {(item.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>

                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => removeItemRow(index)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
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

        {/* Totals & Notes */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-primary" /> Payment & Notes
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as "credit" | "cash" | "bank" | "cheque")}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-primary bg-white text-slate-800"
                >
                  <option value="credit">Credit (Pay Later)</option>
                  <option value="cash">Cash</option>
                  <option value="bank">Bank Transfer</option>
                  <option value="cheque">Cheque</option>
                </select>
              </div>

              {paymentMethod === "bank" && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Bank Account
                  </label>
                  <select
                    value={bankId}
                    onChange={(e) => setBankId(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-primary bg-white text-slate-800"
                  >
                    <option value="">Select Bank...</option>
                    {banks.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Paid Amount (Rs.)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value === "" ? "" : Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-bold text-emerald-700 focus:outline-none focus:border-primary"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Notes / Terms
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-primary resize-none"
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">
              Financial Breakdown
            </h3>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between items-center text-slate-600">
                <span>Subtotal:</span>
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
                href={`/purchases/${originalPurchase.id}`}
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
                Update Bill & Sync Stock
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
