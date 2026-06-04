"use client";

import { useState } from "react";
import { Search, Plus, Edit, Trash2, Box } from "lucide-react";

export default function UnitsPage() {
  const [searchQuery, setSearchQuery] = useState("");

  // Placeholder data
  const units = [
    { id: 1, name: "Pieces", shortName: "Pcs", count: 420 },
    { id: 2, name: "Meters", shortName: "Mtr", count: 85 },
    { id: 3, name: "Gross", shortName: "Grs", count: 12 },
    { id: 4, name: "Rolls", shortName: "Roll", count: 45 },
    { id: 5, name: "Dozen", shortName: "Dzn", count: 18 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Measurement Units</h2>
          <div className="flex items-center text-sm text-slate-500 mt-1">
            <span>Home</span>
            <span className="mx-2">›</span>
            <span>Products</span>
            <span className="mx-2">›</span>
            <span className="text-primary font-medium">Units</span>
          </div>
        </div>
        <button className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[#003818] transition flex items-center shadow-sm">
          <Plus className="w-4 h-4 mr-2" />
          Add Unit
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search units..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-6 py-3 font-medium w-16">ID</th>
                <th className="px-6 py-3 font-medium">Unit Name</th>
                <th className="px-6 py-3 font-medium">Short Name</th>
                <th className="px-6 py-3 font-medium text-center w-32">Products Count</th>
                <th className="px-6 py-3 font-medium text-center w-24">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-800">
              {units.map((unit) => (
                <tr key={unit.id} className="hover:bg-slate-50 transition">
                  <td className="px-6 py-4 text-slate-500">#{unit.id}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <div className="w-8 h-8 rounded bg-blue-50 text-blue-600 flex items-center justify-center mr-3">
                        <Box className="w-4 h-4" />
                      </div>
                      <span className="font-bold text-slate-900">{unit.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 font-medium text-slate-600">{unit.shortName}</td>
                  <td className="px-6 py-4 text-center">
                    <span className="bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full text-xs font-bold">
                      {unit.count}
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
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
