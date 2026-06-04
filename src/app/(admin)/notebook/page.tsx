"use client";

import { useEffect, useState } from "react";
import { NotebookNote } from "@/types";
import { listenNotes, deleteNote, createNote, updateNote } from "@/lib/services/notebook";
import { useAuth } from "@/contexts/AuthContext";
import { Search, FileText, Trash2, Eye, Plus, X, Edit, Save } from "lucide-react";
import toast from "react-hot-toast";

export default function NotebookPage() {
  const { user, profile } = useAuth();
  const [notes, setNotes] = useState<NotebookNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Pagination
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [viewNote, setViewNote] = useState<NotebookNote | null>(null);

  // Form State
  const [body, setBody] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const unsub = listenNotes((data) => {
      setNotes(data);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const filtered = notes.filter(n => {
    if (!search) return true;
    const q = search.toLowerCase();
    return n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q);
  });

  const totalPages = Math.ceil(filtered.length / pageSize) || 1;
  const paginatedNotes = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleAddNote = async () => {
    if (!body.trim()) return toast.error("Note cannot be empty");
    
    setSaving(true);
    try {
      const lines = body.trim().split("\n");
      const generatedTitle = lines[0].substring(0, 50) + (lines[0].length > 50 ? "..." : "");

      await createNote({
        title: generatedTitle,
        body: body.trim(),
        status: "open",
        createdBy: profile?.fullName || user?.email || "Unknown"
      });
      
      toast.success("Note saved!");
      setBody("");
      setIsAddModalOpen(false);
    } catch (e: any /* eslint-disable-line @typescript-eslint/no-explicit-any */) {
      toast.error(e.message || "Failed to save note");
    }
    setSaving(false);
  };

  const handleUpdateNote = async () => {
    if (!viewNote || !body.trim()) return;
    setSaving(true);
    try {
      const lines = body.trim().split("\n");
      const generatedTitle = lines[0].substring(0, 50) + (lines[0].length > 50 ? "..." : "");

      await updateNote(viewNote.id!, {
        title: generatedTitle,
        body: body.trim()
      });
      
      toast.success("Note updated!");
      setViewNote(null);
    } catch (e: any /* eslint-disable-line @typescript-eslint/no-explicit-any */) {
      toast.error(e.message || "Failed to update note");
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this note?")) {
      try {
        await deleteNote(id);
        toast.success("Note deleted");
        if (viewNote?.id === id) setViewNote(null);
      } catch (e: any /* eslint-disable-line @typescript-eslint/no-explicit-any */) {
        toast.error("Failed to delete note");
      }
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Note Book</h1>
          <p className="text-sm text-slate-500 font-medium mt-1">Simple notebook for your thoughts and to-dos.</p>
        </div>
        <button 
          onClick={() => {
            setBody("");
            setIsAddModalOpen(true);
          }}
          className="px-5 py-2.5 bg-primary text-white rounded-lg text-sm font-bold hover:bg-[#003818] transition flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Add Note
        </button>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 items-center">
        <div className="flex-1 relative w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search notes..." 
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-primary"
          />
        </div>
        <select 
          value={pageSize} 
          onChange={(e) => {
            setPageSize(Number(e.target.value));
            setCurrentPage(1);
          }}
          className="px-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-primary"
        >
          <option value={10}>10 per page</option>
          <option value={25}>25 per page</option>
          <option value={50}>50 per page</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500 animate-pulse">Loading notes...</div>
        ) : paginatedNotes.length === 0 ? (
          <div className="p-12 text-center text-slate-500 flex flex-col items-center">
            <FileText className="w-12 h-12 text-slate-300 mb-3" />
            <p>No notes found. Create your first note!</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-6 py-4 font-medium">Date</th>
                  <th className="px-6 py-4 font-medium w-1/2">Note Preview</th>
                  <th className="px-6 py-4 font-medium">Status</th>
                  <th className="px-6 py-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedNotes.map(n => (
                  <tr key={n.id} className="hover:bg-slate-50 transition group">
                    <td className="px-6 py-4 text-slate-500">
                      {new Date(n.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-bold text-slate-900 truncate max-w-md">{n.title}</p>
                      <p className="text-xs text-slate-500 truncate max-w-md mt-0.5">{n.body}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                        n.status === 'completed' ? 'bg-success/10 text-success' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {n.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={() => setViewNote(n)}
                          className="p-2 text-primary hover:bg-primary/10 rounded-lg transition"
                          title="View / Edit"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => handleDelete(n.id!)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
            <span className="text-sm text-slate-500">
              Showing {(currentPage - 1) * pageSize + 1} to {Math.min(currentPage * pageSize, filtered.length)} of {filtered.length}
            </span>
            <div className="flex gap-1">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => p - 1)}
                className="px-3 py-1 border border-slate-300 rounded text-sm disabled:opacity-50 hover:bg-slate-100 bg-white"
              >
                Prev
              </button>
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(p => p + 1)}
                className="px-3 py-1 border border-slate-300 rounded text-sm disabled:opacity-50 hover:bg-slate-100 bg-white"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add Note Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-lg font-bold text-slate-900">New Note</h2>
              <button onClick={() => setIsAddModalOpen(false)} className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-full transition">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <textarea 
                value={body}
                onChange={e => setBody(e.target.value)}
                rows={10}
                placeholder="Type your note here... The first line will automatically become the title."
                className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary resize-none"
                autoFocus
              />
            </div>
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
              <button onClick={() => setIsAddModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900">
                Cancel
              </button>
              <button 
                onClick={handleAddNote}
                disabled={saving}
                className="px-6 py-2 bg-primary text-white rounded-lg text-sm font-bold hover:bg-[#003818] transition flex items-center gap-2 disabled:opacity-50"
              >
                {saving ? "Saving..." : <><Save className="w-4 h-4" /> Save Note</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View/Edit Note Modal */}
      {viewNote && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-lg font-bold text-slate-900 truncate pr-4">{viewNote.title}</h2>
              <button onClick={() => setViewNote(null)} className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-full transition shrink-0">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <textarea 
                defaultValue={viewNote.body}
                onChange={e => setBody(e.target.value)}
                onFocus={() => {
                  if (body === "") setBody(viewNote.body);
                }}
                rows={12}
                className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary resize-none text-slate-800"
              />
              <div className="flex justify-between items-center mt-4">
                <p className="text-xs text-slate-400">
                  Created by {viewNote.createdBy} on {new Date(viewNote.createdAt).toLocaleString()}
                </p>
              </div>
            </div>
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-between items-center">
              <button 
                onClick={() => handleDelete(viewNote.id!)}
                className="px-4 py-2 text-sm font-bold text-red-600 hover:bg-red-50 rounded-lg flex items-center gap-2 transition"
              >
                <Trash2 className="w-4 h-4" /> Delete
              </button>
              <div className="flex gap-3">
                <button onClick={() => setViewNote(null)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900">
                  Cancel
                </button>
                <button 
                  onClick={handleUpdateNote}
                  disabled={saving || !body.trim() || body === viewNote.body}
                  className="px-6 py-2 bg-primary text-white rounded-lg text-sm font-bold hover:bg-[#003818] transition flex items-center gap-2 disabled:opacity-50"
                >
                  {saving ? "Saving..." : <><Edit className="w-4 h-4" /> Update Note</>}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
