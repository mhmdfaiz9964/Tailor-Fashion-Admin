"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';

export default function ChequeAnalytics() {
  const data = [
    { name: 'Pending', value: 125000, color: '#F59E0B' }, // Warning Yellow
    { name: 'Paid', value: 345000, color: '#0FA958' },    // Success Green
    { name: 'Returned', value: 45000, color: '#FF3B30' }, // Danger Red
  ];

  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm col-span-1">
      <div className="mb-4">
        <h3 className="text-lg font-bold text-slate-900">Cheque Analytics</h3>
        <p className="text-sm text-slate-500">Status distribution</p>
      </div>

      <div className="h-64 w-full relative">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={80}
              paddingAngle={5}
              dataKey="value"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip 
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              formatter={(value: any) => `Rs. ${Number(value).toLocaleString()}`}
              contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
            />
          </PieChart>
        </ResponsiveContainer>
        {/* Center Text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-sm text-slate-500">Total</span>
          <span className="text-lg font-bold text-slate-900">Rs. {(total / 1000).toFixed(1)}k</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 mt-4">
        {data.map(item => (
          <div key={item.name} className="text-center p-2 bg-slate-50 rounded-lg">
            <div className="flex items-center justify-center gap-1.5 mb-1">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }}></div>
              <span className="text-xs font-medium text-slate-600">{item.name}</span>
            </div>
            <p className="text-sm font-bold text-slate-900">Rs. {(item.value / 1000).toFixed(0)}k</p>
          </div>
        ))}
      </div>
    </div>
  );
}
