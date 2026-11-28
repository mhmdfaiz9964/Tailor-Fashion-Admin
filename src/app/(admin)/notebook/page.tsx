"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { 
  getUserNotebook, 
  saveUserNotebook, 
  listenUserNotebook 
} from "@/lib/services/notebook";
import { NotebookPageItem, UserNotebook } from "@/types";
import { 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Trash2, 
  Check, 
  Loader2, 
  Printer, 
  Type, 
  Layers
} from "lucide-react";
import toast from "react-hot-toast";

// Constants for notebook geometry
const LINE_HEIGHT = 36; // px per ruled line
const MAX_LINES_PER_PAGE = 28; // standard notebook lines per page
const TOP_OFFSET = 86; // px from top of paper to first ruled line
const MARGIN_LEFT_DESKTOP = 76; // px
const MARGIN_LEFT_MOBILE = 46; // px
const PADDING_TOP = 8; // px - fine-tuned so font baseline rests directly on the ruled line

type InkColor = "blue" | "black" | "navy" | "green";
type FontStyle = "kalam" | "caveat" | "clean";

export default function NotebookPage() {
  const { user } = useAuth();
  
  // Notebook state
  const [pages, setPages] = useState<NotebookPageItem[]>([
    {
      pageNumber: 1,
      content: "",
      createdAt: Date.now(),
      updatedAt: Date.now()
    }
  ]);
  const [activePageIndex, setActivePageIndex] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "unsaved">("saved");
  
  // Customization
  const [inkColor, setInkColor] = useState<InkColor>("blue");
  const [fontStyle, setFontStyle] = useState<FontStyle>("kalam");
  const [viewMode, setViewMode] = useState<"single" | "continuous">("single");

  // Refs
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isInitialLoad = useRef<boolean>(true);

  // Storage key for instant local backup
  const localStorageKey = user ? `tailor_notebook_${user.uid}` : null;

  // Active page object
  const activePage = pages[activePageIndex] || pages[0] || {
    pageNumber: 1,
    content: "",
    createdAt: Date.now(),
    updatedAt: Date.now()
  };

  // 1. Initial Load & Realtime Sync
  useEffect(() => {
    if (!user) return;

    // Fast load from localStorage first for zero-latency instant rendering
    if (localStorageKey) {
      try {
        const cached = localStorage.getItem(localStorageKey);
        if (cached) {
          const parsed = JSON.parse(cached) as UserNotebook;
          if (parsed && Array.isArray(parsed.pages) && parsed.pages.length > 0) {
            setPages(parsed.pages);
            if (typeof parsed.activePageIndex === "number" && parsed.activePageIndex < parsed.pages.length) {
              setActivePageIndex(parsed.activePageIndex);
            }
            setLoading(false);
          }
        }
      } catch (err) {
        console.error("Local storage load error:", err);
      }
    }

    // Load from Firestore
    getUserNotebook(user.uid)
      .then((data) => {
        if (data && data.pages && data.pages.length > 0) {
          setPages(data.pages);
          if (typeof data.activePageIndex === "number" && data.activePageIndex < data.pages.length) {
            setActivePageIndex(data.activePageIndex);
          }
        }
        setLoading(false);
        isInitialLoad.current = false;
      })
      .catch((err) => {
        console.error("Error fetching notebook from cloud:", err);
        setLoading(false);
        isInitialLoad.current = false;
      });

    // Real-time listener for remote changes (e.g. from another tab or session)
    const unsub = listenUserNotebook(user.uid, (remoteNotebook) => {
      if (!remoteNotebook || !remoteNotebook.pages) return;
      // Only sync if remote is newer and not currently saving
      if (saveStatus !== "saving") {
        setPages((currentPages) => {
          // If remote timestamp is newer
          if (remoteNotebook.updatedAt > (currentPages[0]?.updatedAt || 0)) {
            return remoteNotebook.pages;
          }
          return currentPages;
        });
      }
    });

    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, localStorageKey]);

  // Focus textarea when page changes or loads
  useEffect(() => {
    if (!loading && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [activePageIndex, loading]);

  // Debounced Save to Firestore & instant localStorage sync
  const triggerAutoSave = useCallback((updatedPages: NotebookPageItem[], currentActiveIndex: number) => {
    if (!user) return;
    setSaveStatus("saving");

    // Instant local backup
    if (localStorageKey) {
      try {
        localStorage.setItem(localStorageKey, JSON.stringify({
          userId: user.uid,
          pages: updatedPages,
          activePageIndex: currentActiveIndex,
          updatedAt: Date.now()
        }));
      } catch (e) {
        console.warn("Local storage write error:", e);
      }
    }

    // Clear existing timer
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    // Debounce cloud write (800ms)
    saveTimeoutRef.current = setTimeout(async () => {
      try {
        await saveUserNotebook(user.uid, {
          pages: updatedPages,
          activePageIndex: currentActiveIndex,
          updatedAt: Date.now()
        });
        setSaveStatus("saved");
      } catch (error) {
        console.error("Failed to auto-save notebook:", error);
        setSaveStatus("unsaved");
      }
    }, 800);
  }, [user, localStorageKey]);

  // Flush save on tab close / reload
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (saveStatus === "saving" && user && localStorageKey) {
        try {
          localStorage.setItem(localStorageKey, JSON.stringify({
            userId: user.uid,
            pages,
            activePageIndex,
            updatedAt: Date.now()
          }));
        } catch {
          // Ignore
        }
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [saveStatus, user, pages, activePageIndex, localStorageKey]);

  // Handle content changes on active page
  const handleContentChange = (newText: string, pageIndexToUpdate = activePageIndex) => {
    const now = Date.now();
    const updatedPages = [...pages];
    
    if (!updatedPages[pageIndexToUpdate]) return;

    updatedPages[pageIndexToUpdate] = {
      ...updatedPages[pageIndexToUpdate],
      content: newText,
      updatedAt: now
    };

    setPages(updatedPages);
    triggerAutoSave(updatedPages, pageIndexToUpdate);
  };

  // Keyboard events: handle Enter on last line to auto-flow to next page, and Backspace on empty page
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const textarea = e.currentTarget;
    const value = textarea.value;
    const selectionStart = textarea.selectionStart;

    // Handle Enter at page line capacity
    if (e.key === "Enter" && !e.shiftKey) {
      const lines = value.split("\n");
      // If we've reached the line capacity of this notebook page
      if (lines.length >= MAX_LINES_PER_PAGE && selectionStart >= value.length) {
        e.preventDefault();
        // Go to next page or create next page
        if (activePageIndex < pages.length - 1) {
          setActivePageIndex(activePageIndex + 1);
        } else {
          // Auto-continue onto a new notebook page
          handleAddNewPage();
        }
        return;
      }
    }

    // Handle Backspace at beginning of page
    if (e.key === "Backspace" && selectionStart === 0 && activePageIndex > 0) {
      if (value === "") {
        // If current page is completely empty and user hits backspace, switch to previous page
        e.preventDefault();
        setActivePageIndex(activePageIndex - 1);
      }
    }
  };

  // Click anywhere on ruled lines: place cursor or pad newlines if clicking empty lower line
  const handlePaperClick = (e: React.MouseEvent<HTMLDivElement>, pageIdx = activePageIndex) => {
    const textarea = textareaRef.current;
    if (!textarea || pageIdx !== activePageIndex) return;

    const rect = textarea.getBoundingClientRect();
    const clickY = e.clientY - rect.top - PADDING_TOP;

    if (clickY > 0) {
      const clickedLine = Math.floor(clickY / LINE_HEIGHT);
      const lines = (pages[pageIdx]?.content || "").split("\n");
      
      if (clickedLine >= lines.length && clickedLine < MAX_LINES_PER_PAGE) {
        // User clicked a blank ruled line below existing text
        const neededNewlines = clickedLine - lines.length + 1;
        const newText = (pages[pageIdx]?.content || "") + "\n".repeat(neededNewlines);
        handleContentChange(newText, pageIdx);
        setTimeout(() => {
          textarea.focus();
          textarea.setSelectionRange(newText.length, newText.length);
        }, 10);
        return;
      }
    }
    textarea.focus();
  };

  // Page Operations
  const handleAddNewPage = () => {
    const newPageNum = pages.length + 1;
    const newPage: NotebookPageItem = {
      pageNumber: newPageNum,
      content: "",
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    const updated = [...pages, newPage];
    setPages(updated);
    setActivePageIndex(updated.length - 1);
    triggerAutoSave(updated, updated.length - 1);
    toast.success(`Page ${newPageNum} added`, { icon: "📖", duration: 1500 });
  };

  const handleDeleteCurrentPage = () => {
    if (pages.length <= 1) {
      // Just clear page 1
      if (window.confirm("Clear this page?")) {
        handleContentChange("");
        toast.success("Page cleared");
      }
      return;
    }

    if (window.confirm(`Delete Page ${activePage.pageNumber}?`)) {
      const updated = pages
        .filter((_, idx) => idx !== activePageIndex)
        .map((p, idx) => ({ ...p, pageNumber: idx + 1 }));

      const nextIndex = Math.max(0, activePageIndex - 1);
      setPages(updated);
      setActivePageIndex(nextIndex);
      triggerAutoSave(updated, nextIndex);
      toast.success("Page removed");
    }
  };

  // Format Date matching notebook format: DD/MM/YYYY
  const formatNotebookDate = (timestamp: number) => {
    if (!timestamp) return new Date().toLocaleDateString("en-GB");
    const d = new Date(timestamp);
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  };

  // Ink Color Styles
  const getInkColorClass = () => {
    switch (inkColor) {
      case "blue":
        return "text-[#0f3460] caret-[#0f3460]"; // Rich royal blue ballpoint ink
      case "navy":
        return "text-[#1e293b] caret-[#1e293b]"; // Classic deep blue-black ink
      case "black":
        return "text-[#18181b] caret-[#18181b]"; // Jet black ink
      case "green":
        return "text-[#064e3b] caret-[#064e3b]"; // Dark emerald fountain pen
      default:
        return "text-[#0f3460] caret-[#0f3460]";
    }
  };

  // Font Style
  const getFontStyleFamily = () => {
    switch (fontStyle) {
      case "kalam":
        return "font-['Kalam',cursive,sans-serif] tracking-wide text-[18px]";
      case "caveat":
        return "font-['Caveat',cursive,sans-serif] tracking-wider text-[21px]";
      case "clean":
        return "font-sans font-medium tracking-normal text-[16px]";
      default:
        return "font-['Kalam',cursive,sans-serif] tracking-wide text-[18px]";
    }
  };

  if (loading) {
    return (
      <div className="min-h-[85vh] flex flex-col items-center justify-center">
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-[#c4286f] animate-spin" />
          <p className="text-sm font-semibold text-slate-600">Opening Note Book...</p>
        </div>
      </div>
    );
  }

  // Component to render a single ruled notebook sheet matching the exact reference
  const renderNotebookSheet = (pageItem: NotebookPageItem, index: number, isEditable: boolean) => {
    const isCurrentActive = index === activePageIndex;

    return (
      <div 
        key={pageItem.pageNumber || index}
        onClick={(e) => isEditable && handlePaperClick(e, index)}
        className="notebook-page-sheet relative bg-white mx-auto w-full max-w-[840px] shadow-[0_4px_25px_rgba(0,0,0,0.08),0_1px_4px_rgba(0,0,0,0.04)] border border-slate-200/90 rounded-[2px] transition-all select-text print:shadow-none print:border-none"
        style={{
          minHeight: `${TOP_OFFSET + (MAX_LINES_PER_PAGE * LINE_HEIGHT) + 24}px`,
          height: `${TOP_OFFSET + (MAX_LINES_PER_PAGE * LINE_HEIGHT) + 24}px`,
        }}
      >
        {/* ============================================================== */}
        {/* 1. TOP HEADER SECTION (Clean white space with Page/Date box)    */}
        {/* ============================================================== */}
        <div className="relative h-[86px] w-full px-6 pt-3 flex justify-between items-start">
          {/* Subtle notebook title or clean blank space */}
          <div className="hidden sm:flex items-center gap-2 pl-24 pt-2">
            <span className="text-[11px] font-bold uppercase tracking-widest text-slate-300">
              Note Book
            </span>
          </div>

          {/* Top-Right Page No. & Date Box matching reference image */}
          <div className="ml-auto flex items-stretch border-[1.5px] border-[#c4286f] bg-white rounded-[1px] shadow-[0_1px_2px_rgba(196,40,111,0.06)] overflow-hidden">
            {/* Left section: Page No. & Date rows */}
            <div className="flex flex-col text-[11px] font-semibold text-[#c4286f] w-[130px] sm:w-[140px]">
              {/* Row 1: Page No. */}
              <div className="px-2.5 py-0.5 flex items-center border-b border-[#c4286f]">
                <span className="w-16 shrink-0 font-medium">Page No.:</span>
                <span className="font-bold text-slate-800 text-[12px] pl-1 font-mono">
                  {pageItem.pageNumber}
                </span>
              </div>
              {/* Row 2: Date */}
              <div className="px-2.5 py-0.5 flex items-center">
                <span className="w-16 shrink-0 font-medium">Date:</span>
                <span className="font-bold text-slate-700 text-[11px] pl-1 font-mono">
                  {formatNotebookDate(pageItem.updatedAt || pageItem.createdAt)}
                </span>
              </div>
            </div>

            {/* Right section: Brand badge matching the reference diagonal mark & YOUVA styling */}
            <div className="w-[46px] border-l border-[#c4286f] flex flex-col items-center justify-center relative bg-gradient-to-b from-white to-pink-50/20 px-1">
              {/* Diagonal styling accent */}
              <div className="w-full flex items-center justify-center relative">
                <svg viewBox="0 0 40 34" className="w-8 h-7 text-[#c4286f]" fill="none" stroke="currentColor">
                  {/* Stylized diagonal lines matching physical notebook reference */}
                  <path d="M 6 4 L 20 28 L 34 4" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M 12 16 L 28 16" strokeWidth="1.2" strokeLinecap="round" />
                  <text 
                    x="20" 
                    y="22" 
                    textAnchor="middle" 
                    fontSize="7" 
                    fontWeight="800" 
                    letterSpacing="0.8"
                    fill="#c4286f" 
                    stroke="none"
                    fontFamily="system-ui, -apple-system, sans-serif"
                  >
                    YOUVA
                  </text>
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* 2. TOP DOUBLE HORIZONTAL LINE (Magenta)                         */}
        {/* ============================================================== */}
        <div className="w-full h-[5px] border-t-[1.5px] border-b-[1.5px] border-[#c4286f] bg-transparent my-0" />

        {/* ============================================================== */}
        {/* 3. VERTICAL MARGIN LINE (Runs from top to bottom)              */}
        {/* ============================================================== */}
        <div 
          className="absolute top-0 bottom-0 pointer-events-none z-10"
          style={{
            left: `${MARGIN_LEFT_DESKTOP}px`,
            width: "1.5px",
            backgroundColor: "#c4286f",
          }}
        />
        {/* Mobile vertical line adjustment */}
        <style jsx>{`
          @media (max-width: 640px) {
            .notebook-page-sheet > div:nth-child(3) {
              left: ${MARGIN_LEFT_MOBILE}px !important;
            }
          }
        `}</style>

        {/* ============================================================== */}
        {/* 4. HORIZONTAL RULED LINES BACKGROUND                           */}
        {/* ============================================================== */}
        <div 
          className="absolute inset-x-0 bottom-0 pointer-events-none"
          style={{
            top: `${TOP_OFFSET + 5}px`,
            backgroundImage: `repeating-linear-gradient(to bottom, transparent 0px, transparent ${LINE_HEIGHT - 1}px, #b2bad0 ${LINE_HEIGHT - 1}px, #b2bad0 ${LINE_HEIGHT}px)`,
            backgroundSize: `100% ${LINE_HEIGHT}px`,
            backgroundRepeat: "repeat-y",
          }}
        />

        {/* ============================================================== */}
        {/* 5. WRITABLE CONTENT AREA (Text baseline strictly on ruled line)*/}
        {/* ============================================================== */}
        <div 
          className="relative w-full h-[calc(100%-91px)]"
          style={{
            minHeight: `${MAX_LINES_PER_PAGE * LINE_HEIGHT}px`,
          }}
        >
          {isEditable ? (
            <textarea
              ref={isCurrentActive ? textareaRef : null}
              value={pageItem.content}
              onChange={(e) => handleContentChange(e.target.value, index)}
              onKeyDown={isCurrentActive ? handleKeyDown : undefined}
              placeholder={pageItem.pageNumber === 1 && !pageItem.content ? "Click here and start writing on the notebook lines..." : ""}
              rows={MAX_LINES_PER_PAGE}
              spellCheck={false}
              className={`w-full h-full bg-transparent resize-none border-none outline-none focus:ring-0 focus:outline-none block ${getInkColorClass()} ${getFontStyleFamily()}`}
              style={{
                lineHeight: `${LINE_HEIGHT}px`,
                paddingTop: `${PADDING_TOP}px`,
                paddingBottom: "16px",
                paddingLeft: `${MARGIN_LEFT_DESKTOP + 14}px`,
                paddingRight: "28px",
              }}
            />
          ) : (
            <div
              className={`w-full h-full whitespace-pre-wrap ${getInkColorClass()} ${getFontStyleFamily()}`}
              style={{
                lineHeight: `${LINE_HEIGHT}px`,
                paddingTop: `${PADDING_TOP}px`,
                paddingBottom: "16px",
                paddingLeft: `${MARGIN_LEFT_DESKTOP + 14}px`,
                paddingRight: "28px",
              }}
            >
              {pageItem.content}
            </div>
          )}
        </div>

        {/* Responsive padding for textarea on mobile */}
        <style jsx>{`
          @media (max-width: 640px) {
            textarea {
              padding-left: ${MARGIN_LEFT_MOBILE + 12}px !important;
              padding-right: 14px !important;
            }
          }
        `}</style>
      </div>
    );
  };

  return (
    <div className="notebook-container min-h-screen pb-16 flex flex-col items-center">
      {/* ============================================================== */}
      {/* DISCREET PHYSICAL NOTEBOOK CONTROL BAR                         */}
      {/* Clean, unobtrusive, doesn't feel like SaaS clutter             */}
      {/* ============================================================== */}
      <header className="w-full max-w-[840px] mb-4 flex flex-wrap items-center justify-between gap-3 px-2 print:hidden">
        {/* Left: Page Navigator */}
        <div className="flex items-center gap-1.5 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-full border border-slate-200/90 shadow-sm text-sm">
          <button
            onClick={() => setActivePageIndex(Math.max(0, activePageIndex - 1))}
            disabled={activePageIndex === 0}
            className="p-1 rounded-full text-slate-600 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-transparent transition"
            title="Previous Page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <span className="font-bold text-slate-700 text-xs px-2 select-none">
            Page {activePage.pageNumber} of {pages.length}
          </span>

          <button
            onClick={() => {
              if (activePageIndex < pages.length - 1) {
                setActivePageIndex(activePageIndex + 1);
              } else {
                handleAddNewPage();
              }
            }}
            className="p-1 rounded-full text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition"
            title={activePageIndex < pages.length - 1 ? "Next Page" : "Add Page"}
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <div className="h-4 w-[1px] bg-slate-200 mx-1" />

          <button
            onClick={handleAddNewPage}
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-[#c4286f] hover:bg-pink-50 rounded-full transition"
            title="Add New Page"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Page</span>
          </button>
        </div>

        {/* Center: Save Status Indicator */}
        <div className="flex items-center gap-2 text-xs">
          {saveStatus === "saving" ? (
            <span className="inline-flex items-center gap-1.5 text-amber-600 font-medium bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200/60">
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>Saving...</span>
            </span>
          ) : saveStatus === "saved" ? (
            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200/60">
              <Check className="w-3 h-3 text-emerald-600" />
              <span>All changes saved</span>
            </span>
          ) : (
            <span className="text-slate-400">Offline</span>
          )}
        </div>

        {/* Right: Pen & View Tools */}
        <div className="flex items-center gap-2">
          {/* Pen Ink Selector */}
          <div className="flex items-center bg-white/95 backdrop-blur-md px-2 py-1 rounded-full border border-slate-200/90 shadow-sm gap-1">
            <span className="text-[11px] text-slate-400 font-semibold pl-1 pr-0.5 select-none hidden sm:inline">
              Ink:
            </span>
            <button
              onClick={() => setInkColor("blue")}
              className={`w-5 h-5 rounded-full bg-[#0f3460] transition-transform ${inkColor === "blue" ? "ring-2 ring-offset-1 ring-[#0f3460] scale-110" : "opacity-60 hover:opacity-100"}`}
              title="Royal Blue Ink"
            />
            <button
              onClick={() => setInkColor("black")}
              className={`w-5 h-5 rounded-full bg-[#18181b] transition-transform ${inkColor === "black" ? "ring-2 ring-offset-1 ring-[#18181b] scale-110" : "opacity-60 hover:opacity-100"}`}
              title="Jet Black Ink"
            />
            <button
              onClick={() => setInkColor("green")}
              className={`w-5 h-5 rounded-full bg-[#064e3b] transition-transform ${inkColor === "green" ? "ring-2 ring-offset-1 ring-[#064e3b] scale-110" : "opacity-60 hover:opacity-100"}`}
              title="Emerald Ink"
            />
          </div>

          {/* Font Toggle */}
          <button
            onClick={() => {
              if (fontStyle === "kalam") setFontStyle("caveat");
              else if (fontStyle === "caveat") setFontStyle("clean");
              else setFontStyle("kalam");
            }}
            className="flex items-center gap-1 bg-white/95 px-2.5 py-1.5 rounded-full border border-slate-200/90 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition shadow-sm"
            title="Toggle Handwriting / Clean Font"
          >
            <Type className="w-3.5 h-3.5" />
            <span className="capitalize hidden sm:inline">{fontStyle}</span>
          </button>

          {/* View Mode (Single page vs All pages continuous) */}
          <button
            onClick={() => setViewMode(viewMode === "single" ? "continuous" : "single")}
            className="p-1.5 bg-white/95 rounded-full border border-slate-200/90 text-slate-600 hover:text-slate-900 transition shadow-sm"
            title={viewMode === "single" ? "View all pages stacked" : "Single page view"}
          >
            <Layers className="w-4 h-4" />
          </button>

          {/* Delete Page */}
          <button
            onClick={handleDeleteCurrentPage}
            className="p-1.5 bg-white/95 rounded-full border border-slate-200/90 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition shadow-sm"
            title="Delete / Clear Page"
          >
            <Trash2 className="w-4 h-4" />
          </button>

          {/* Print */}
          <button
            onClick={() => window.print()}
            className="p-1.5 bg-white/95 rounded-full border border-slate-200/90 text-slate-600 hover:text-slate-900 transition shadow-sm hidden sm:block"
            title="Print Notebook"
          >
            <Printer className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* ============================================================== */}
      {/* THE NOTEBOOK PAGE (Exact visual match to the provided image)   */}
      {/* ============================================================== */}
      {viewMode === "single" ? (
        renderNotebookSheet(activePage, activePageIndex, true)
      ) : (
        <div className="w-full flex flex-col gap-10">
          {pages.map((p, idx) => (
            <div key={p.pageNumber || idx} className="relative">
              <div className="text-center pb-2 text-xs font-bold text-slate-400 select-none">
                — Page {p.pageNumber} —
              </div>
              {renderNotebookSheet(p, idx, true)}
            </div>
          ))}
        </div>
      )}

      {/* Bottom Page Thumbnails / Jump Bar if multiple pages */}
      {pages.length > 1 && viewMode === "single" && (
        <footer className="mt-6 flex items-center gap-2 bg-white/90 backdrop-blur-md px-4 py-2 rounded-full border border-slate-200 shadow-sm print:hidden">
          <span className="text-xs font-semibold text-slate-400 mr-1">Pages:</span>
          {pages.map((p, idx) => (
            <button
              key={p.pageNumber || idx}
              onClick={() => setActivePageIndex(idx)}
              className={`w-7 h-7 rounded-full text-xs font-bold transition ${
                idx === activePageIndex 
                  ? "bg-[#c4286f] text-white shadow-sm scale-105" 
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {p.pageNumber}
            </button>
          ))}
          <button
            onClick={handleAddNewPage}
            className="w-7 h-7 rounded-full border border-dashed border-[#c4286f] text-[#c4286f] hover:bg-pink-50 flex items-center justify-center transition"
            title="Add Page"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </footer>
      )}
    </div>
  );
}
