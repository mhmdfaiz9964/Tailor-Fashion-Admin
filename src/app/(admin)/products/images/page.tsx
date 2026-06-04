"use client";

import { useState } from "react";
import { Search, Plus, Filter, Share2, Download, Trash2, Edit } from "lucide-react";

export default function ProductImagesGallery() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedImages, setSelectedImages] = useState<string[]>([]);

  // Placeholder data
  const images = [
    {
      id: "IMG-001",
      productId: "PROD-001",
      url: "https://via.placeholder.com/400x400/f1f5f9/94a3b8?text=Zipper+Image",
      designNo: "DS-501",
      qty: 320,
      salePrice: 65,
      costCode: "CP-45",
      saleCode: "SP-65"
    },
    {
      id: "IMG-002",
      productId: "PROD-002",
      url: "https://via.placeholder.com/400x400/f1f5f9/94a3b8?text=Button+Image",
      designNo: "DS-18B",
      qty: 15,
      salePrice: 5,
      costCode: "CP-2",
      saleCode: "SP-5"
    },
    {
      id: "IMG-003",
      productId: "PROD-003",
      url: "https://via.placeholder.com/400x400/f1f5f9/94a3b8?text=Elastic+Image",
      designNo: "EL-1W",
      qty: 0,
      salePrice: 180,
      costCode: "CP-120",
      saleCode: "SP-180"
    },
    {
      id: "IMG-004",
      productId: "PROD-004",
      url: "https://via.placeholder.com/400x400/f1f5f9/94a3b8?text=Lace+Image",
      designNo: "LC-99",
      qty: 45,
      salePrice: 250,
      costCode: "CP-150",
      saleCode: "SP-250"
    },
  ];

  const toggleSelect = (id: string) => {
    setSelectedImages(prev => 
      prev.includes(id) ? prev.filter(imgId => imgId !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Product Images</h2>
          <div className="flex items-center text-sm text-slate-500 mt-1">
            <span>Home</span>
            <span className="mx-2">›</span>
            <span>Products</span>
            <span className="mx-2">›</span>
            <span className="text-primary font-medium">Gallery</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {selectedImages.length > 0 && (
            <>
              <button className="bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-50 transition flex items-center shadow-sm">
                <Share2 className="w-4 h-4 mr-2" />
                Share ({selectedImages.length})
              </button>
              <button className="bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-50 transition flex items-center shadow-sm">
                <Download className="w-4 h-4 mr-2" />
                Download ({selectedImages.length})
              </button>
            </>
          )}
          <label className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[#003818] transition flex items-center shadow-sm cursor-pointer">
            <Plus className="w-4 h-4 mr-2" />
            Upload Images
            <input 
              type="file" 
              multiple 
              accept="image/*" 
              className="hidden" 
              onChange={(e) => {
                if(e.target.files?.length) {
                  // In a real implementation, this would map to Firebase Storage upload
                  alert(`Started uploading ${e.target.files.length} images to Firebase Storage...`);
                }
              }}
            />
          </label>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by design no..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
            />
          </div>
          <div className="flex items-center gap-2">
            <select className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary text-slate-700">
              <option value="">All Categories</option>
              <option value="Zippers">Zippers</option>
              <option value="Buttons">Buttons</option>
            </select>
            <button className="p-2 border border-slate-300 rounded-lg hover:bg-slate-50 text-slate-600 transition flex items-center justify-center">
              <Filter className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
        {images.map((img) => (
          <div 
            key={img.id} 
            className={`group relative bg-white rounded-xl border overflow-hidden shadow-sm transition-all duration-200 ${
              selectedImages.includes(img.id) ? 'border-primary ring-2 ring-primary/20' : 'border-slate-200 hover:border-primary/50 hover:shadow-md'
            }`}
          >
            {/* Checkbox Overlay */}
            <div className="absolute top-3 left-3 z-10">
              <input
                type="checkbox"
                checked={selectedImages.includes(img.id)}
                onChange={() => toggleSelect(img.id)}
                className="w-5 h-5 rounded border-slate-300 text-primary focus:ring-primary shadow-sm cursor-pointer"
              />
            </div>

            {/* Actions Overlay */}
            <div className={`absolute top-3 right-3 z-10 flex gap-2 transition-opacity duration-200 ${selectedImages.includes(img.id) ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
              <button className="bg-white/90 backdrop-blur text-slate-600 p-1.5 rounded-md hover:text-primary transition shadow-sm">
                <Edit className="w-4 h-4" />
              </button>
              <button className="bg-white/90 backdrop-blur text-slate-600 p-1.5 rounded-md hover:text-danger transition shadow-sm">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            {/* Image */}
            <div className="aspect-square bg-slate-100 relative">
              {/* Using standard img here for prototype since we don't have Next Image configured domains yet */}
              <img 
                src={img.url} 
                alt={`Design ${img.designNo}`}
                className="w-full h-full object-cover"
              />
              
              {/* Bottom Price Overlay */}
              <div className="absolute bottom-3 left-3 bg-white/90 backdrop-blur px-2.5 py-1 rounded-md shadow-sm font-bold text-primary">
                Rs. {img.salePrice}
              </div>
            </div>

            {/* Details Footer */}
            <div className="p-4 border-t border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-slate-900">{img.designNo}</span>
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${img.qty > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  Qty: {img.qty}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>CC: {img.costCode}</span>
                <span>SC: {img.saleCode}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
