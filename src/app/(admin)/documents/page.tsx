"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { 
  FolderLock, Upload, Search, FileText, Image as ImageIcon, 
  Trash2, Download, Share2, Eye, X, 
  Building2, User, CheckCircle2, AlertCircle, File, ExternalLink
} from "lucide-react";
import { 
  VaultDocument, 
  listenVaultDocuments, 
  uploadVaultDocument, 
  deleteVaultDocument 
} from "@/lib/services/documents";
import DateRangeFilter, { DateRangeValue, isDateInFilter } from "@/components/ui/DateRangeFilter";
import { listenCustomers } from "@/lib/services/customers";
import { listenSuppliers } from "@/lib/services/suppliers";
import { Customer, Supplier } from "@/types";

const CATEGORIES: VaultDocument["category"][] = [
  "Contract & Agreements",
  "Tax & Legal",
  "Financial & Banking",
  "Bills & Receipts",
  "Identity & Passports",
  "Product Specs & Certificates",
  "Other",
];

export default function DocumentVaultPage() {
  const [documents, setDocuments] = useState<VaultDocument[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<DateRangeValue>({ preset: "all", startDate: "", endDate: "" });

  // Upload Modal State
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadCategory, setUploadCategory] = useState<VaultDocument["category"]>("Contract & Agreements");
  const [uploadTags, setUploadTags] = useState("");
  const [uploadNotes, setUploadNotes] = useState("");
  const [uploadPartyType, setUploadPartyType] = useState<"general" | "customer" | "supplier">("general");
  const [uploadPartyId, setUploadPartyId] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Preview Modal State
  const [previewDoc, setPreviewDoc] = useState<VaultDocument | null>(null);

  useEffect(() => {
    const unsubDocs = listenVaultDocuments((data) => {
      setDocuments(data);
      setLoading(false);
    });
    const unsubC = listenCustomers(setCustomers);
    const unsubS = listenSuppliers(setSuppliers);

    return () => {
      unsubDocs();
      unsubC();
      unsubS();
    };
  }, []);

  const handleFileDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      setUploadFile(file);
      if (!uploadTitle) setUploadTitle(file.name.replace(/\.[^/.]+$/, ""));
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setUploadFile(file);
      if (!uploadTitle) setUploadTitle(file.name.replace(/\.[^/.]+$/, ""));
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      setUploadError("Please choose or drag a file to upload.");
      return;
    }
    setUploading(true);
    setUploadError("");

    try {
      let partyName = "";
      if (uploadPartyType === "customer") {
        const c = customers.find(x => x.id === uploadPartyId);
        if (c) partyName = c.name;
      } else if (uploadPartyType === "supplier") {
        const s = suppliers.find(x => x.id === uploadPartyId);
        if (s) partyName = s.companyName || s.name;
      }

      const tagsArray = uploadTags
        .split(",")
        .map(t => t.trim())
        .filter(Boolean);

      await uploadVaultDocument(uploadFile, {
        title: uploadTitle.trim() || uploadFile.name,
        category: uploadCategory,
        tags: tagsArray,
        notes: uploadNotes,
        relatedPartyType: uploadPartyType,
        relatedPartyName: partyName,
      });

      // Reset and close
      setUploadFile(null);
      setUploadTitle("");
      setUploadTags("");
      setUploadNotes("");
      setUploadPartyType("general");
      setUploadPartyId("");
      setIsUploadOpen(false);
    } catch (err: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
      console.error(err);
      setUploadError(err.message || "Failed to upload document.");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (docItem: VaultDocument) => {
    if (!confirm(`Are you sure you want to permanently delete document "${docItem.title}"?`)) return;
    try {
      await deleteVaultDocument(docItem.id!, docItem.storagePath);
    } catch (err) {
      console.error(err);
      alert("Failed to delete document.");
    }
  };

  const copyShareLink = (url: string) => {
    navigator.clipboard.writeText(url);
    alert("Secure document link copied to clipboard!");
  };

  // Filtered List
  const filteredDocs = useMemo(() => {
    return documents.filter((doc) => {
      if (selectedCategory !== "all" && doc.category !== selectedCategory) return false;
      if (!isDateInFilter(doc.createdAt, dateFilter)) return false;

      if (!search.trim()) return true;
      const q = search.toLowerCase();
      const matchTitle = doc.title.toLowerCase().includes(q);
      const matchFile = doc.fileName.toLowerCase().includes(q);
      const matchParty = (doc.relatedPartyName || "").toLowerCase().includes(q);
      const matchTags = doc.tags?.some(t => t.toLowerCase().includes(q));
      const matchNotes = (doc.notes || "").toLowerCase().includes(q);

      return matchTitle || matchFile || matchParty || matchTags || matchNotes;
    });
  }, [documents, selectedCategory, dateFilter, search]);

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return "Unknown size";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <FolderLock className="w-6 h-6 text-primary" />
            Document Vault
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Secure cloud repository for business contracts, legal papers, invoices, and certificates
          </p>
        </div>

        <button
          onClick={() => setIsUploadOpen(true)}
          className="bg-primary text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-[#003818] transition flex items-center shadow-sm w-fit"
        >
          <Upload className="w-4 h-4 mr-2" />
          Upload Document
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Documents</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{documents.length}</p>
            <p className="text-xs text-slate-400 mt-0.5">Securely cataloged</p>
          </div>
          <div className="w-12 h-12 bg-primary/10 text-primary rounded-2xl flex items-center justify-center">
            <FileText className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Storage Categories</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{CATEGORIES.length}</p>
            <p className="text-xs text-slate-400 mt-0.5">Organized folders</p>
          </div>
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center">
            <FolderLock className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Filtered Results</p>
            <p className="text-2xl font-black text-emerald-600 mt-1">{filteredDocs.length}</p>
            <p className="text-xs text-slate-400 mt-0.5">Active matching view</p>
          </div>
          <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Main Filter & File List Container */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        {/* Filter Bar */}
        <div className="p-4 border-b border-slate-200/80 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Search input */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search documents by title, tags, or party..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-primary"
              />
            </div>

            {/* Universal Date Filter */}
            <DateRangeFilter value={dateFilter} onChange={setDateFilter} />
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            <button
              onClick={() => setSelectedCategory("all")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                selectedCategory === "all"
                  ? "bg-primary text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              All Files ({documents.length})
            </button>
            {CATEGORIES.map((cat) => {
              const count = documents.filter((d) => d.category === cat).length;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                    selectedCategory === cat
                      ? "bg-primary text-white shadow-sm"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Content Table or Empty State */}
        {loading ? (
          <div className="p-16 text-center text-slate-500">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
            <p className="text-xs font-medium">Loading vault files...</p>
          </div>
        ) : filteredDocs.length === 0 ? (
          <div className="p-16 text-center text-slate-500 space-y-3">
            <div className="w-14 h-14 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto">
              <FolderLock className="w-7 h-7" />
            </div>
            <h4 className="font-bold text-slate-900 text-base">No Documents Found</h4>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              {search || selectedCategory !== "all" || dateFilter.preset !== "all"
                ? "No files match your search criteria. Try adjusting filters."
                : "Your document vault is empty. Click 'Upload Document' to store your first file safely."}
            </p>
            <button
              onClick={() => setIsUploadOpen(true)}
              className="px-4 py-2 bg-primary text-white text-xs font-bold rounded-xl hover:bg-[#003818] transition shadow-sm"
            >
              + Upload First File
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-semibold">
                <tr>
                  <th className="px-6 py-3.5">Document Title & File</th>
                  <th className="px-6 py-3.5">Category</th>
                  <th className="px-6 py-3.5">Linked Party</th>
                  <th className="px-6 py-3.5">Uploaded Date</th>
                  <th className="px-6 py-3.5">File Size</th>
                  <th className="px-6 py-3.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800">
                {filteredDocs.map((doc) => {
                  const isPdf = doc.fileName?.toLowerCase().endsWith(".pdf") || doc.fileType?.includes("pdf");
                  const isImage = doc.fileType?.startsWith("image/") || /\.(jpg|jpeg|png|webp)$/i.test(doc.fileName);

                  return (
                    <tr key={doc.id} className="hover:bg-slate-50/80 transition">
                      {/* Document Title & File */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            isPdf ? "bg-rose-50 text-rose-600" : isImage ? "bg-blue-50 text-blue-600" : "bg-emerald-50 text-emerald-600"
                          }`}>
                            {isPdf ? <FileText className="w-5 h-5" /> : isImage ? <ImageIcon className="w-5 h-5" /> : <File className="w-5 h-5" />}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 text-sm">{doc.title}</p>
                            <p className="text-[11px] text-slate-400 font-mono mt-0.5">{doc.fileName}</p>
                            {doc.tags && doc.tags.length > 0 && (
                              <div className="flex items-center gap-1 mt-1">
                                {doc.tags.map((t, idx) => (
                                  <span key={idx} className="px-1.5 py-0.2 rounded text-[9px] font-semibold bg-slate-100 text-slate-600">
                                    #{t}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="px-6 py-4">
                        <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 text-slate-700">
                          {doc.category}
                        </span>
                      </td>

                      {/* Linked Party */}
                      <td className="px-6 py-4">
                        {doc.relatedPartyName ? (
                          <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                            {doc.relatedPartyType === "customer" ? <User className="w-3.5 h-3.5 text-emerald-600" /> : <Building2 className="w-3.5 h-3.5 text-blue-600" />}
                            <span>{doc.relatedPartyName}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">General Business</span>
                        )}
                      </td>

                      {/* Date */}
                      <td className="px-6 py-4 text-slate-600 font-medium">
                        {doc.createdAt ? new Date(doc.createdAt).toLocaleDateString("en-GB") : "-"}
                      </td>

                      {/* File Size */}
                      <td className="px-6 py-4 font-mono text-slate-500">
                        {formatFileSize(doc.fileSize)}
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Preview Button */}
                          <button
                            onClick={() => setPreviewDoc(doc)}
                            title="Preview Document"
                            className="p-1.5 text-slate-500 hover:text-primary hover:bg-primary/10 rounded-lg transition"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Direct Download */}
                          <a
                            href={doc.fileUrl}
                            download={doc.fileName}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Download File"
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                          >
                            <Download className="w-4 h-4" />
                          </a>

                          {/* Copy Share Link */}
                          <button
                            onClick={() => copyShareLink(doc.fileUrl)}
                            title="Copy File URL"
                            className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition"
                          >
                            <Share2 className="w-4 h-4" />
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => handleDelete(doc)}
                            title="Delete Document"
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* UPLOAD MODAL */}
      {isUploadOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200">
            <div className="p-5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FolderLock className="w-5 h-5 text-primary" />
                <h3 className="font-bold text-slate-900 text-base">Upload Document to Vault</h3>
              </div>
              <button
                onClick={() => setIsUploadOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="p-6 space-y-4">
              {uploadError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}

              {/* Drag & Drop Area */}
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleFileDrop}
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 hover:border-primary rounded-2xl p-6 text-center cursor-pointer transition bg-slate-50/50 hover:bg-primary/5"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={handleFileSelect}
                />
                <Upload className="w-8 h-8 text-primary mx-auto mb-2" />
                {uploadFile ? (
                  <div>
                    <p className="font-bold text-slate-900 text-sm">{uploadFile.name}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{formatFileSize(uploadFile.size)}</p>
                    <span className="text-[11px] text-primary font-bold mt-1 inline-block">Click to replace file</span>
                  </div>
                ) : (
                  <div>
                    <p className="font-bold text-slate-800 text-sm">Drag & drop your file here, or browse</p>
                    <p className="text-xs text-slate-400 mt-1">PDF, Images, Word documents, Excel sheets (Up to 25MB)</p>
                  </div>
                )}
              </div>

              {/* Document Title */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Document Title *
                </label>
                <input
                  type="text"
                  required
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder="e.g. Supplier Annual Contract 2026, Tax Registration Form"
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              {/* Category */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Category *
                </label>
                <select
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value as VaultDocument["category"])}
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs font-semibold bg-white outline-none focus:ring-1 focus:ring-primary"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              {/* Linked Party (Optional) */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Party Type
                  </label>
                  <select
                    value={uploadPartyType}
                    onChange={(e) => {
                      setUploadPartyType(e.target.value as "general" | "customer" | "supplier");
                      setUploadPartyId("");
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold bg-white outline-none"
                  >
                    <option value="general">General / Internal</option>
                    <option value="customer">Customer</option>
                    <option value="supplier">Supplier</option>
                  </select>
                </div>

                {uploadPartyType === "customer" && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                      Select Customer
                    </label>
                    <select
                      value={uploadPartyId}
                      onChange={(e) => setUploadPartyId(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold bg-white outline-none"
                    >
                      <option value="">-- Choose Customer --</option>
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                {uploadPartyType === "supplier" && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                      Select Supplier
                    </label>
                    <select
                      value={uploadPartyId}
                      onChange={(e) => setUploadPartyId(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold bg-white outline-none"
                    >
                      <option value="">-- Choose Supplier --</option>
                      {suppliers.map((s) => (
                        <option key={s.id} value={s.id}>{s.companyName || s.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Tags */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Tags (Comma separated)
                </label>
                <input
                  type="text"
                  value={uploadTags}
                  onChange={(e) => setUploadTags(e.target.value)}
                  placeholder="e.g. agreement, pettah, urgent, 2026"
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Notes & Remarks
                </label>
                <textarea
                  rows={2}
                  value={uploadNotes}
                  onChange={(e) => setUploadNotes(e.target.value)}
                  placeholder="Optional description, context, or expiry notes..."
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs outline-none resize-none focus:ring-1 focus:ring-primary"
                />
              </div>

              {/* Submit Buttons */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setIsUploadOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={uploading}
                  className="px-6 py-2.5 bg-primary hover:bg-[#003818] text-white rounded-xl text-xs font-bold shadow-md transition flex items-center gap-1.5 disabled:opacity-50"
                >
                  {uploading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                      <span>Uploading to Vault...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      <span>Save Document</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PREVIEW MODAL */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden border border-slate-200 flex flex-col">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h4 className="font-bold text-slate-900 text-sm">{previewDoc.title}</h4>
                <p className="text-[11px] text-slate-500 font-mono">{previewDoc.fileName} &middot; {previewDoc.category}</p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={previewDoc.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1.5 text-slate-600 hover:text-primary transition"
                  title="Open full page in new tab"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
                <button
                  onClick={() => setPreviewDoc(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 p-4 overflow-auto flex items-center justify-center bg-slate-100">
              {previewDoc.fileType?.startsWith("image/") || /\.(jpg|jpeg|png|webp)$/i.test(previewDoc.fileName) ? (
                <img src={previewDoc.fileUrl} alt={previewDoc.title} className="max-w-full max-h-[70vh] object-contain rounded-lg shadow-sm" />
              ) : previewDoc.fileName?.toLowerCase().endsWith(".pdf") || previewDoc.fileType?.includes("pdf") ? (
                <iframe src={previewDoc.fileUrl} className="w-full h-[70vh] rounded-lg border border-slate-300" title={previewDoc.title} />
              ) : (
                <div className="text-center p-8 space-y-3">
                  <FileText className="w-16 h-16 text-slate-400 mx-auto" />
                  <p className="text-sm font-bold text-slate-800">Preview not available for this file type</p>
                  <a
                    href={previewDoc.fileUrl}
                    download={previewDoc.fileName}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center px-4 py-2 bg-primary text-white rounded-xl text-xs font-bold"
                  >
                    <Download className="w-4 h-4 mr-1.5" /> Download File Directly
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
