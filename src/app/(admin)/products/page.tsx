"use client";

import { useState } from "react";
import { Search, Plus, Filter, MoreVertical, Edit, Trash2, Image as ImageIcon, Share2, Download } from "lucide-react";

export default function ProductsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);

  // Placeholder data
  const products = [
    {
      id: "PROD-001",
      name: "Zipper No. 5 YKK",
      designNo: "DS-501",
      code: "ZIP-005",
      costCode: "CP-45",
      saleCode: "SP-65",
      costPrice: 45,
      salePrice: 65,
      qty: 320,
      unit: "Pcs",
      category: "Zippers",
      supplier: "YKK Supplies",
      status: "In Stock"
    },
    {
      id: "PROD-002",
      name: "Button Black 18L",
      designNo: "DS-18B",
      code: "BTN-018",
      costCode: "CP-2",
      saleCode: "SP-5",
      costPrice: 2,
      salePrice: 5,
      qty: 15,
      unit: "Gross",
      category: "Buttons",
      supplier: "Local Vendor",
      status: "Low Stock"
    },
    {
      id: "PROD-003",
      name: "Elastic 1 Inch White",
      designNo: "EL-1W",
      code: "ELS-001",
      costCode: "CP-120",
      saleCode: "SP-180",
      costPrice: 120,
      salePrice: 180,
      qty: 0,
      unit: "Roll",
      category: "Elastic",
      supplier: "Elastic Co",
      status: "Out of Stock"
    },
  ];

  const toggleSelect = (id: string) => {
    setSelectedProducts(prev => 
      prev.includes(id) ? prev.filter(pId => pId !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedProducts.length === products.length) {
      setSelectedProducts([]);
    } else {
      setSelectedProducts(products.map(p => p.id));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Products</h2>
          <div className="flex items-center text-sm text-slate-500 mt-1">
            <span>Home</span>
            <span className="mx-2">›</span>
            <span className="text-primary font-medium">Products</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {selectedProducts.length > 0 && (
            <>
              <button className="bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-50 transition flex items-center">
                <Share2 className="w-4 h-4 mr-2" />
                Share
              </button>
              <button className="bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-50 transition flex items-center">
                <Download className="w-4 h-4 mr-2" />
                Marketing Img
              </button>
            </>
          )}
          <button className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[#003818] transition flex items-center shadow-sm">
            <Plus className="w-4 h-4 mr-2" />
            Add Product
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, code or design no..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary text-slate-700">
              <option value="">Category</option>
              <option value="Zippers">Zippers</option>
              <option value="Buttons">Buttons</option>
            </select>
            <select className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary text-slate-700">
              <option value="">Supplier</option>
              <option value="YKK">YKK Supplies</option>
            </select>
            <select className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary text-slate-700">
              <option value="">Stock Status</option>
              <option value="Low">Low Stock</option>
              <option value="Out">Out of Stock</option>
            </select>
            <button className="p-2 border border-slate-300 rounded-lg hover:bg-slate-50 text-slate-600 transition flex items-center justify-center">
              <Filter className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-6 py-3 font-medium w-12 text-center">
                  <input 
                    type="checkbox" 
                    className="rounded border-slate-300 text-primary focus:ring-primary"
                    checked={selectedProducts.length === products.length && products.length > 0}
                    onChange={toggleSelectAll}
                  />
                </th>
                <th className="px-6 py-3 font-medium">Product Details</th>
                <th className="px-6 py-3 font-medium">Design & Code</th>
                <th className="px-6 py-3 font-medium">Category / Supplier</th>
                <th className="px-6 py-3 font-medium">Qty</th>
                <th className="px-6 py-3 font-medium">Sale Price</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-800">
              {products.map((product) => (
                <tr key={product.id} className={`hover:bg-slate-50 transition ${selectedProducts.includes(product.id) ? 'bg-green-50/50' : ''}`}>
                  <td className="px-6 py-4 text-center">
                    <input 
                      type="checkbox" 
                      className="rounded border-slate-300 text-primary focus:ring-primary"
                      checked={selectedProducts.includes(product.id)}
                      onChange={() => toggleSelect(product.id)}
                    />
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center mr-3 border border-slate-200">
                        <ImageIcon className="w-5 h-5 text-slate-400" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-900">{product.name}</p>
                        <p className="text-xs text-slate-500">Unit: {product.unit}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <p className="font-medium text-slate-700">{product.code}</p>
                    <p className="text-xs text-slate-500">Design: {product.designNo}</p>
                  </td>
                  <td className="px-6 py-4">
                    <p className="font-medium text-slate-700">{product.category}</p>
                    <p className="text-xs text-slate-500">{product.supplier}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-bold">{product.qty}</span> <span className="text-xs text-slate-500">{product.unit}</span>
                  </td>
                  <td className="px-6 py-4">
                    <p className="font-bold text-primary">Rs. {product.salePrice}</p>
                    <p className="text-xs text-slate-500">CP Code: {product.costCode}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                      product.status === 'In Stock' ? 'bg-green-100 text-green-700' : 
                      product.status === 'Low Stock' ? 'bg-orange-100 text-orange-700' : 
                      'bg-red-100 text-red-700'
                    }`}>
                      {product.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button className="p-1.5 text-slate-400 hover:text-primary transition rounded" title="Edit">
                        <Edit className="w-4 h-4" />
                      </button>
                      <button className="p-1.5 text-slate-400 hover:text-danger transition rounded" title="Delete">
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <button className="p-1.5 text-slate-400 hover:text-slate-700 transition rounded">
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        <div className="p-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-slate-500">
          <p>Showing 1 to 3 of 3 entries</p>
          <div className="flex items-center gap-1">
            <button className="px-3 py-1 border border-slate-300 rounded hover:bg-slate-50 disabled:opacity-50">Previous</button>
            <button className="px-3 py-1 border border-primary bg-primary text-white rounded">1</button>
            <button className="px-3 py-1 border border-slate-300 rounded hover:bg-slate-50 disabled:opacity-50">Next</button>
          </div>
        </div>
      </div>
    </div>
  );
}
