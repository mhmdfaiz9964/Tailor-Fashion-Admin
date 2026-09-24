"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Save, ArrowLeft } from "lucide-react";

import { createPayment } from "@/lib/services/payments";
import { listenCustomers } from "@/lib/services/customers";
import { listenBanks } from "@/lib/services/banks";
import { listenSuppliers } from "@/lib/services/suppliers";
import { Customer, BankAccount, PaymentMethod, Supplier } from "@/types";

function CreatePaymentForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefilledInvoiceId = searchParams.get('invoiceId') || '';
  const prefilledCustomerId = searchParams.get('customerId') || '';

  const [loading, setLoading] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [suppliersList, setSuppliersList] = useState<Supplier[]>([]);
  const [banks, setBanks] = useState<BankAccount[]>([]);
  
  const [formData, setFormData] = useState({
    partyType: "customer" as "customer" | "supplier",
    partyId: prefilledCustomerId,
    partyName: "",
    invoiceId: prefilledInvoiceId,
    amount: 0,
    paymentMethod: "cash" as PaymentMethod,
    bankId: "",
    chequeNumber: "",
    reference: "",
    note: "",
    paymentDate: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    const unsubC = listenCustomers(setCustomers);
    const unsubS = listenSuppliers(setSuppliersList);
    const unsubB = listenBanks(b => setBanks(b.filter(x => x.status === 'active')));
    return () => { unsubC(); unsubS(); unsubB(); };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.partyId) return alert("Select a customer");
    if (formData.paymentMethod === 'bank' && !formData.bankId) return alert("Select a bank account");
    if (formData.amount <= 0) return alert("Amount must be greater than 0");

    setLoading(true);
    try {
      let partyName = "";
      if (formData.partyType === "customer") {
        const c = customers.find(x => x.id === formData.partyId);
        if (c) partyName = c.name;
      } else {
        const s = suppliersList.find(x => x.id === formData.partyId);
        if (s) partyName = s.companyName || s.name;
      }

      await createPayment({
        ...formData,
        partyName,
        paymentDate: new Date(formData.paymentDate).toISOString()
      });

      alert("Payment recorded successfully!");
      if (formData.invoiceId) {
        router.push(`/invoices/${formData.invoiceId}`);
      } else {
        router.push("/payments");
      }
    } catch (error) {
      console.error(error);
      alert("Failed to record payment.");
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-12">
      <div className="flex items-center gap-4">
        <button onClick={() => router.back()} className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 transition">
          <ArrowLeft className="w-5 h-5 text-slate-600" />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Record Payment</h2>
          <p className="text-sm text-slate-500">Record incoming or outgoing payments</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 space-y-6">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Party Type</label>
              <select 
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none bg-white"
                value={formData.partyType}
                onChange={e => setFormData({...formData, partyType: e.target.value as any})}
                disabled={!!prefilledCustomerId} // Lock if prefilled
              >
                <option value="customer">Customer (Received)</option>
                <option value="supplier">Supplier (Paid)</option>
              </select>
            </div>
            
            {formData.partyType === 'customer' && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Select Customer *</label>
                <select 
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none bg-white"
                  value={formData.partyId}
                  onChange={e => setFormData({...formData, partyId: e.target.value})}
                  disabled={!!prefilledCustomerId}
                >
                  <option value="">-- Choose Customer --</option>
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>{c.name} (Due: Rs.{(c.pendingBalance || 0).toLocaleString()})</option>
                  ))}
                </select>
              </div>
            )}
            
            {formData.partyType === 'supplier' && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Select Supplier *</label>
                <select 
                  required 
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none bg-white"
                  value={formData.partyId}
                  onChange={e => setFormData({...formData, partyId: e.target.value})}
                  disabled={!!prefilledCustomerId} // Ideally you'd have a prefilledSupplierId, but this is fine for now
                >
                  <option value="">-- Choose Supplier --</option>
                  {suppliersList.map(s => (
                    <option key={s.id} value={s.id}>{s.name} (Payable: Rs.{(s.pendingBalance || 0).toLocaleString()})</option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Invoice Number (Optional)</label>
              <input 
                type="text" 
                className={`w-full px-3 py-2 border border-slate-300 rounded-lg outline-none ${prefilledInvoiceId ? 'bg-slate-50 text-slate-500' : ''}`}
                value={formData.invoiceId}
                onChange={e => setFormData({...formData, invoiceId: e.target.value})}
                placeholder="e.g. INV-123456"
                readOnly={!!prefilledInvoiceId}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Payment Date *</label>
              <input 
                type="date" 
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none"
                value={formData.paymentDate}
                onChange={e => setFormData({...formData, paymentDate: e.target.value})}
              />
            </div>
            
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Amount (Rs.) *</label>
              <input 
                type="number" 
                required
                min="1"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none font-bold text-xl text-primary"
                value={formData.amount || ''}
                onChange={e => setFormData({...formData, amount: Number(e.target.value)})}
                placeholder="0.00"
              />
            </div>

            <div className="md:col-span-2 pt-4 border-t border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Payment Method</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Method *</label>
                  <select 
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none bg-white"
                    value={formData.paymentMethod}
                    onChange={e => setFormData({...formData, paymentMethod: e.target.value as PaymentMethod})}
                  >
                    <option value="cash">Cash</option>
                    <option value="bank">Bank Transfer</option>
                    <option value="cheque">Cheque</option>
                  </select>
                </div>
                
                {formData.paymentMethod === 'bank' && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Select Bank *</label>
                    <select 
                      required
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none bg-white"
                      value={formData.bankId}
                      onChange={e => setFormData({...formData, bankId: e.target.value})}
                    >
                      <option value="">-- Choose Bank --</option>
                      {banks.map(b => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                )}
                {formData.paymentMethod === 'cheque' && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Cheque Number *</label>
                    <input 
                      type="text" 
                      required
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none"
                      value={formData.chequeNumber}
                      onChange={e => setFormData({...formData, chequeNumber: e.target.value})}
                      placeholder="Enter cheque number"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="md:col-span-2 pt-4 border-t border-slate-100">
              <label className="block text-sm font-medium text-slate-700 mb-1">Reference / Note</label>
              <textarea 
                rows={2}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none resize-none"
                placeholder="Optional notes or references..."
                value={formData.note}
                onChange={e => setFormData({...formData, note: e.target.value})}
              />
            </div>
          </div>

        </div>
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button 
            type="submit" 
            disabled={loading}
            className="bg-primary text-white px-8 py-2 rounded-lg font-bold hover:bg-[#003818] transition flex items-center shadow-md disabled:opacity-50"
          >
            {loading ? (
              <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></span>
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            Save Payment
          </button>
        </div>
      </form>
    </div>
  );
}

export default function CreatePaymentPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-slate-500">Loading form...</div>}>
      <CreatePaymentForm />
    </Suspense>
  );
}
