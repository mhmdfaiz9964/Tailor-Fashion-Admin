import { useState, useRef, useEffect } from "react";
import { Search, Plus, X, Upload } from "lucide-react";
import { Product } from "@/types";
import { createProduct } from "@/lib/services/products";
import { uploadImage } from "@/lib/services/storageService";

interface Props {
  products: Product[];
  value: string; // The product name or ID that is typed/selected
  onChange: (productName: string, productId?: string) => void;
  onSelect: (product: Product) => void;
  placeholder?: string;
}

export default function ProductDropdown({ products, value, onChange, onSelect, placeholder }: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState(value || "");
  const [modalOpen, setModalOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // New Product State
  const [newProd, setNewProd] = useState({
    name: "", designNumber: "", productCode: "", costCode: "", cpNumber: "", 
    costPrice: 0, salePrice: 0, stockQty: 0, unit: "Meter", category: "", supplier: "", notes: ""
  });
  const [images, setImages] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSearch(value || "");
  }, [value]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filtered = products.filter(p => {
    const q = search.toLowerCase();
    return (
      (p.name || "").toLowerCase().includes(q) ||
      (p.productCode || "").toLowerCase().includes(q) ||
      (p.designNumber || "").toLowerCase().includes(q) ||
      (p.cpNumber || "").toLowerCase().includes(q) ||
      (p.costCode || "").toLowerCase().includes(q)
    );
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setImages(Array.from(e.target.files));
    }
  };

  const handleSaveProduct = async () => {
    if (!newProd.name) return alert("Product name is required");
    setSaving(true);
    try {
      const imageUrls: string[] = [];
      for (const file of images) {
        const url = await uploadImage(file, `products/${Date.now()}_${file.name}`);
        if (url) imageUrls.push(url);
      }

      const productToSave: any /* eslint-disable-line @typescript-eslint/no-explicit-any */ = {
        name: newProd.name,
        designNumber: newProd.designNumber,
        productCode: newProd.productCode,
        costCode: newProd.costCode,
        cpNumber: newProd.cpNumber,
        costPrice: Number(newProd.costPrice),
        salePrice: Number(newProd.salePrice),
        stockQty: Number(newProd.stockQty),
        unit: newProd.unit,
        category: newProd.category,
        supplier: newProd.supplier,
        notes: newProd.notes,
        images: imageUrls,
        status: "active"
      };

      const saved = await createProduct(productToSave);
      setModalOpen(false);
      
      // Auto fill
      onChange(saved.name, saved.id);
      onSelect(saved as Product);
      
      setNewProd({
        name: "", designNumber: "", productCode: "", costCode: "", cpNumber: "", 
        costPrice: 0, salePrice: 0, stockQty: 0, unit: "Meter", category: "", supplier: "", notes: ""
      });
      setImages([]);
    } catch (e) {
      console.error(e);
      alert("Failed to create product");
    }
    setSaving(false);
  };

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <div className="relative">
        <input 
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            onChange(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          className="w-full font-bold text-slate-900 bg-transparent border-b border-transparent focus:border-slate-300 focus:outline-none py-1 placeholder:font-normal placeholder:text-slate-400"
          placeholder={placeholder || "Search product..."}
        />
        <Search className="absolute right-0 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
      </div>

      {open && (
        <div className="absolute top-full left-0 w-full min-w-[300px] mt-1 bg-white border border-slate-200 rounded-lg shadow-xl z-50 flex flex-col max-h-80">
          <div className="overflow-y-auto p-1 flex-1">
            {filtered.length === 0 ? (
              <div className="p-3 text-center text-sm text-slate-500">No products found.</div>
            ) : (
              filtered.map(p => (
                <div 
                  key={p.id} 
                  onClick={() => { 
                    setSearch(p.name);
                    onChange(p.name, p.id);
                    onSelect(p);
                    setOpen(false); 
                  }}
                  className="flex items-center gap-3 p-2 hover:bg-slate-50 rounded cursor-pointer transition"
                >
                  {p.images?.[0] ? (
                    <img src={p.images[0]} className="w-10 h-10 rounded border object-cover shrink-0" alt="img" />
                  ) : (
                    <div className="w-10 h-10 rounded border bg-slate-50 flex items-center justify-center text-[10px] text-slate-400 shrink-0">Img</div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-slate-900 truncate">{p.name}</p>
                    <p className="text-xs text-slate-500 truncate">{p.productCode} • Stock: {p.stockQty} {p.unit}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-primary text-sm">Rs. {(p.salePrice || 0).toLocaleString()}</p>
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="p-2 border-t border-slate-100 bg-slate-50">
            <button 
              type="button" 
              onClick={() => { setModalOpen(true); setOpen(false); }}
              className="w-full py-2 bg-white border border-primary text-primary rounded text-sm font-bold hover:bg-primary/5 transition flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" /> Create New Product
            </button>
          </div>
        </div>
      )}

      {/* New Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-[100] p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 shrink-0">
              <h3 className="text-lg font-bold text-slate-900">Create New Product</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto flex-1 space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Product Name *</label>
                  <input type="text" value={newProd.name} onChange={e => setNewProd({...newProd, name: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
                  <input type="text" value={newProd.category} onChange={e => setNewProd({...newProd, category: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:border-primary" />
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Product Code</label>
                  <input type="text" value={newProd.productCode} onChange={e => setNewProd({...newProd, productCode: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Design Number</label>
                  <input type="text" value={newProd.designNumber} onChange={e => setNewProd({...newProd, designNumber: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">CP Number</label>
                  <input type="text" value={newProd.cpNumber} onChange={e => setNewProd({...newProd, cpNumber: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Cost Code</label>
                  <input type="text" value={newProd.costCode} onChange={e => setNewProd({...newProd, costCode: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:border-primary" />
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Cost Price</label>
                  <input type="number" value={newProd.costPrice} onChange={e => setNewProd({...newProd, costPrice: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Sale Price</label>
                  <input type="number" value={newProd.salePrice} onChange={e => setNewProd({...newProd, salePrice: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Stock Qty</label>
                  <input type="number" value={newProd.stockQty} onChange={e => setNewProd({...newProd, stockQty: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Unit</label>
                  <select value={newProd.unit} onChange={e => setNewProd({...newProd, unit: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:border-primary bg-white">
                    <option value="Meter">Meter</option>
                    <option value="Yard">Yard</option>
                    <option value="Roll">Roll</option>
                    <option value="Packet">Packet</option>
                    <option value="Piece">Piece</option>
                    <option value="Box">Box</option>
                    <option value="Bundle">Bundle</option>
                    <option value="Kg">Kg</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Supplier</label>
                <input type="text" value={newProd.supplier} onChange={e => setNewProd({...newProd, supplier: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:border-primary" />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Product Images</label>
                <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center hover:bg-slate-50 transition cursor-pointer relative">
                  <input type="file" multiple accept="image/*" onChange={handleFileChange} className="absolute inset-0 opacity-0 cursor-pointer" />
                  <Upload className="w-6 h-6 text-slate-400 mx-auto mb-2" />
                  <p className="text-sm font-medium text-slate-600">Click or drag images to upload</p>
                  <p className="text-xs text-slate-400 mt-1">{images.length} files selected</p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Notes</label>
                <textarea rows={2} value={newProd.notes} onChange={e => setNewProd({...newProd, notes: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:border-primary" />
              </div>

            </div>
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3 shrink-0">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900">Cancel</button>
              <button 
                type="button" 
                onClick={handleSaveProduct}
                disabled={saving}
                className="px-6 py-2 bg-primary text-white rounded-lg text-sm font-bold hover:bg-[#003818] transition disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Product"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
