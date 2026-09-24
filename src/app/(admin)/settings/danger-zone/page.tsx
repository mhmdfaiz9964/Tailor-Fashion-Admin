"use client";

import { useState } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import { resetDemoData } from "@/lib/services/reset";
import { useAuth } from "@/contexts/AuthContext";

export default function DangerZonePage() {
  const { user } = useAuth();
  const [showModal, setShowModal] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [resetting, setResetting] = useState(false);

  const isSuperAdmin = user?.email === "admin@tailorfashion.com" || (user as any)?.role === "super_admin"; // eslint-disable-line @typescript-eslint/no-explicit-any

  const handleReset = async () => {
    if (confirmText !== "RESET") {
      alert("Please type RESET to confirm.");
      return;
    }
    
    if (!window.confirm("Are you absolutely sure? This will permanently delete all business data. This action cannot be undone.")) {
      return;
    }

    setResetting(true);
    try {
      await resetDemoData();
      alert("Business data has been successfully reset.");
      setShowModal(false);
      setConfirmText("");
    } catch (e: any /* eslint-disable-line @typescript-eslint/no-explicit-any */) {
      console.error(e);
      alert("Error resetting data: " + e.message);
    }
    setResetting(false);
  };

  if (!isSuperAdmin) {
    return (
      <div className="p-8 text-center text-slate-500">
        You do not have permission to view this page.
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Danger Zone</h1>
        <p className="text-sm text-slate-500 font-medium mt-1">Destructive actions for system administration.</p>
      </div>

      <div className="border border-red-200 rounded-xl overflow-hidden bg-white">
        <div className="p-6 bg-red-50 border-b border-red-200 flex items-start gap-4">
          <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center text-red-600 shrink-0">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-red-900">Reset Demo Data</h2>
            <p className="text-sm text-red-800 mt-1 max-w-2xl">
              This action will permanently delete all business records (invoices, customers, suppliers, products, purchases, sales, cheques, etc.). 
              Your admin accounts, permissions, and company settings will remain untouched.
            </p>
          </div>
        </div>
        <div className="p-6 flex justify-end">
          <button
            onClick={() => setShowModal(true)}
            className="px-6 py-2.5 bg-red-600 text-white rounded-lg text-sm font-bold hover:bg-red-700 transition flex items-center gap-2"
          >
            <Trash2 className="w-4 h-4" /> Reset Data Now
          </button>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100">
              <h3 className="text-xl font-bold text-slate-900">Confirm Reset</h3>
              <p className="text-sm text-slate-500 mt-1">This action is irreversible.</p>
            </div>
            
            <div className="p-6 space-y-4">
              <p className="text-sm font-medium text-slate-700">
                To confirm you want to delete all business data, type <span className="font-bold text-red-600">RESET</span> below:
              </p>
              <input 
                type="text" 
                value={confirmText}
                onChange={e => setConfirmText(e.target.value)}
                placeholder="RESET"
                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
              />
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
              <button 
                onClick={() => {
                  setShowModal(false);
                  setConfirmText("");
                }} 
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
              >
                Cancel
              </button>
              <button 
                onClick={handleReset}
                disabled={confirmText !== "RESET" || resetting}
                className="px-6 py-2 bg-red-600 text-white rounded-lg text-sm font-bold hover:bg-red-700 transition disabled:opacity-50"
              >
                {resetting ? "Resetting..." : "Confirm & Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
