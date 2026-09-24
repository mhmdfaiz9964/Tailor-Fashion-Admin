"use client";

import { useEffect, useState } from "react";
import { FileText, Plus, BookOpen, ExternalLink, StickyNote, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { listenNotes } from "@/lib/services/notebook";
import { NotebookNote } from "@/types";

export default function NotesWidget() {
  const [notes, setNotes] = useState<NotebookNote[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = listenNotes((data) => {
      setNotes(data || []);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  return (
    <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Recent Notes</h3>
              <p className="text-xs text-slate-500">Quick notebook memos & reminders</p>
            </div>
          </div>
          <Link
            href="/notebook"
            className="w-8 h-8 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 flex items-center justify-center transition"
            title="Open Notebook"
          >
            <Plus className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="space-y-2 py-4">
            <div className="h-10 bg-slate-100 rounded-lg animate-pulse" />
            <div className="h-10 bg-slate-100 rounded-lg animate-pulse" />
          </div>
        ) : notes.length === 0 ? (
          <div className="p-8 text-center text-slate-400">
            <StickyNote className="w-8 h-8 mx-auto mb-2 text-slate-300" />
            <p className="text-xs font-semibold text-slate-600">No notes written yet</p>
            <p className="text-[11px] text-slate-400 mt-1">Keep track of tailoring orders, customer sizes and reminders in Notebook.</p>
            <Link
              href="/notebook"
              className="mt-3 inline-block px-3 py-1.5 bg-primary text-white rounded-lg text-xs font-bold hover:bg-[#003818] transition"
            >
              Open Notebook
            </Link>
          </div>
        ) : (
          <div className="space-y-2.5">
            {notes.slice(0, 4).map((note) => (
              <Link
                key={note.id}
                href="/notebook"
                className="flex items-start p-3 rounded-xl border border-slate-100 hover:bg-amber-50/40 hover:border-amber-200/60 transition group"
              >
                <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center mr-3 shrink-0 group-hover:scale-105 transition">
                  <StickyNote className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-slate-900 text-xs truncate group-hover:text-amber-900">
                    {note.title || "Untitled Note"}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                    {note.content || "No preview available"}
                  </p>
                  <span className="text-[10px] text-slate-400 mt-1 block">
                    {note.updatedAt ? new Date(note.updatedAt).toLocaleDateString() : "-"}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="pt-4 mt-4 border-t border-slate-100 text-center">
        <Link
          href="/notebook"
          className="text-xs font-semibold text-primary hover:underline flex items-center justify-center gap-1"
        >
          View Full Tailor Notebook <ExternalLink className="w-3 h-3" />
        </Link>
      </div>
    </div>
  );
}
