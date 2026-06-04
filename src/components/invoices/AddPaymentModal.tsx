import { useState, useEffect } from "react";
import { X, CheckCircle } from "lucide-react";
import { BankAccount, Invoice } from "@/types";
import { collection, writeBatch, increment } from "firebase/firestore";
import { db } from "@/lib/firebase";

interface Props {
  invoice: Invoice;
  banks: BankAccount[];
  onClose: () => void;
  onSuccess: () => void;
}

export default function AddPaymentModal({ invoice, banks, onClose, onSuccess }: Props) {
  const [amount, setAmount] = useState<number>(invoice.dueAmount);
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split("T")[0]);
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "bank" | "cheque">("cash");
  const [bankId, setBankId] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  // Auto select full due amount
  useEffect(() => {
    setAmount(invoice.dueAmount);
  }, [invoice.dueAmount]);

  const handleSave = async () => {
    if (amount <= 0) return alert("Amount must be greater than 0");
    if (amount > invoice.dueAmount) return alert("Amount cannot exceed the due amount");
    if (paymentMethod === "bank" && !bankId) return alert("Please select a bank account");

    setLoading(true);
    try {
      const batch = writeBatch(db);

      const paymentRef = fdoc(collection(db, "payments"));
      const txRef = fdoc(collection(db, "transactions"));
      const invRef = fdoc(db, "invoices", invoice.id!);
      const custRef = fdoc(db, "customers", invoice.customerId);

      // Create Payment
      batch.set(paymentRef, {
        id: paymentRef.id,
        partyType: "customer",
        partyId: invoice.customerId,
        partyName: invoice.customerName,
        invoiceId: invoice.id,
        amount,
        paymentMethod,
        bankId,
        reference: invoice.invoiceNo,
        note,
        paymentDate,
        transactionId: txRef.id,
        createdAt: Date.now(),
        updatedAt: Date.now() });

      // Create Transaction
      batch.set(txRef, {
        id: txRef.id,
        type: "credit",
        sourceType: "payment",
        sourceId: paymentRef.id,
        customerId: invoice.customerId,
        bankId,
        amount,
        paymentMethod,
        reference: invoice.invoiceNo,
        note: `Payment for Invoice ${invoice.prefix}${invoice.invoiceNo}`,
        date: paymentDate,
        createdAt: Date.now()
      });

      // Update Invoice
      const newPaid = invoice.paidAmount + amount;
      const newDue = invoice.dueAmount - amount;
      const newStatus = newDue <= 0 ? "paid" : "partial";
      
      batch.update(invRef, {
        paidAmount: newPaid,
        dueAmount: newDue,
        status: newStatus,
        updatedAt: Date.now()
      });

      // Update Customer
      batch.update(custRef, {
        totalPaid: increment(amount),
        pendingBalance: increment(-amount),
        updatedAt: Date.now()
      });

      // Update Bank if bank transfer
      if (paymentMethod === "bank" && bankId) {
        const bankRef = fdoc(db, "banks", bankId);
        batch.update(bankRef, {
          currentBalance: increment(amount),
          totalCredit: increment(amount),
          updatedAt: Date.now()
        });
      }

      await batch.commit();
      alert("Payment recorded successfully");
      onSuccess();
    } catch (e) {
      console.error(e);
      alert("Failed to record payment");
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-[100] p-4 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Add Payment</h3>
            <p className="text-xs text-slate-500">Invoice: {invoice.prefix}{invoice.invoiceNo} • Due: Rs. {invoice.dueAmount.toLocaleString()}</p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Amount (Rs) *</label>
              <input 
                type="number" 
                max={invoice.dueAmount}
                value={amount} 
                onChange={e => setAmount(Number(e.target.value))} 
                className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:border-primary font-bold text-slate-900 bg-primary/5 border-primary/20" 
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Date *</label>
              <input 
                type="date" 
                value={paymentDate} 
                onChange={e => setPaymentDate(e.target.value)} 
                className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:border-primary" 
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">Payment Method *</label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { id: 'cash', label: 'Cash' },
                { id: 'bank', label: 'Bank' },
                { id: 'cheque', label: 'Cheque' }
              ].map(method => (
                <label key={method.id} className={`
                  relative flex items-center justify-center p-3 border rounded-lg cursor-pointer transition-all
                  ${paymentMethod === method.id 
                    ? 'border-primary bg-primary/5 text-primary ring-1 ring-primary' 
                    : 'border-slate-200 bg-white hover:border-primary/50 text-slate-600'}
                `}>
                  <input 
                    type="radio" 
                    name="modalPaymentMethod" 
                    value={method.id} 
                    checked={paymentMethod === method.id}
                    onChange={() => setPaymentMethod(method.id as any)}
                    className="sr-only" 
                  />
                  <span className="text-sm font-bold">{method.label}</span>
                  {paymentMethod === method.id && (
                    <CheckCircle className="absolute top-1.5 right-1.5 w-3 h-3 text-primary" />
                  )}
                </label>
              ))}
            </div>
          </div>

          {paymentMethod === "bank" && (
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
              <label className="block text-xs font-bold text-slate-700 mb-1">Select Bank Account *</label>
              <select 
                value={bankId} 
                onChange={e => setBankId(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg text-sm bg-white focus:outline-none focus:border-primary"
              >
                <option value="">-- Choose Bank --</option>
                {banks.map(b => (
                  <option key={b.id} value={b.id}>{b.name} - {b.accountNumber}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Notes</label>
            <textarea 
              rows={2} 
              value={note} 
              onChange={e => setNote(e.target.value)} 
              className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:border-primary" 
              placeholder="Any additional notes..."
            />
          </div>

        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900">Cancel</button>
          <button 
            type="button" 
            onClick={handleSave}
            disabled={loading}
            className="px-6 py-2 bg-primary text-white rounded-lg text-sm font-bold hover:bg-[#003818] transition disabled:opacity-50"
          >
            {loading ? "Processing..." : "Confirm Payment"}
          </button>
        </div>

      </div>
    </div>
  );
}
