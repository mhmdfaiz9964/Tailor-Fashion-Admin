"use client";

import { useState } from "react";
import { Cheque } from "@/types";
import { deleteCheque } from "@/lib/services/cheques";
import { useAuth } from "@/contexts/AuthContext";
import { Trash2, AlertTriangle } from "lucide-react";
import toast from "react-hot-toast";

interface DeleteChequeModalProps {
  cheque: Cheque | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function DeleteChequeModal({
  cheque,
  onClose,
  onSuccess,
}: DeleteChequeModalProps) {
  const { user } = useAuth();
  const [deleting, setDeleting] = useState(false);

  if (!cheque) return null;

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteCheque(cheque.id!, user?.email || "Admin");
      toast.success(`Cheque #${cheque.chequeNo} deleted safely.`);
      onSuccess();
      onClose();
    } catch (err: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
      toast.error(err.message || "Failed to delete cheque.");
    } finally {
      setDeleting(false);
    }
  };

  const isTransferred = cheque.status === "transferred" || cheque.isTransferred;
  const isCleared = cheque.status === "cleared";

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
        <div className="p-6 text-center">
          <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 mx-auto flex items-center justify-center mb-4">
            <AlertTriangle className="w-6 h-6" />
          </div>

          <h3 className="text-xl font-bold text-slate-900">Are you sure you want to delete this cheque?</h3>
          <p className="text-sm text-slate-500 mt-2">
            Cheque <span className="font-mono font-bold text-slate-900">#{cheque.chequeNo}</span> for{" "}
            <span className="font-bold text-slate-900">{cheque.currency || "Rs."} {cheque.amount.toLocaleString()}</span> ({cheque.partyName})
          </p>

          {(isTransferred || isCleared) && (
            <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-left text-xs text-amber-900">
              <p className="font-semibold mb-1">Important Notice:</p>
              {isTransferred && (
                <p>• This cheque has already been transferred to <strong>{cheque.transferredToPartyName}</strong>.</p>
              )}
              {isCleared && (
                <p>• This cheque was already marked as cleared in your bank accounts.</p>
              )}
              <p className="mt-1 text-slate-600">
                Safe soft-deletion will preserve audit records while removing it from active lists.
              </p>
            </div>
          )}

          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              disabled={deleting}
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-900 transition"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm shadow-sm transition flex items-center gap-2 disabled:opacity-50"
            >
              <Trash2 className="w-4 h-4" />
              {deleting ? "Deleting..." : "Yes, Delete Cheque"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
