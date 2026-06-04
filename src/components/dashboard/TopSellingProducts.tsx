import { Image as ImageIcon } from "lucide-react";

export default function TopSellingProducts() {
  const products = [
    { id: "PROD-001", name: "Zipper No. 5 YKK", designNo: "DS-501", qtySold: 1250, revenue: 81250, profit: 25000 },
    { id: "PROD-004", name: "Lace White 2inch", designNo: "LC-99", qtySold: 840, revenue: 210000, profit: 84000 },
    { id: "PROD-002", name: "Button Black 18L", designNo: "DS-18B", qtySold: 620, revenue: 3100, profit: 1860 },
    { id: "PROD-005", name: "Thread Poly 500m", designNo: "TH-50", qtySold: 415, revenue: 16600, profit: 6225 },
    { id: "PROD-003", name: "Elastic 1 Inch White", designNo: "EL-1W", qtySold: 390, revenue: 70200, profit: 23400 },
  ];

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm col-span-1 lg:col-span-2 overflow-hidden">
      <div className="p-6 border-b border-slate-200">
        <h3 className="text-lg font-bold text-slate-900">Top Selling Products</h3>
        <p className="text-sm text-slate-500">Highest volume this month</p>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="px-6 py-3 font-medium">Product</th>
              <th className="px-6 py-3 font-medium text-center">Qty Sold</th>
              <th className="px-6 py-3 font-medium text-right">Revenue</th>
              <th className="px-6 py-3 font-medium text-right">Profit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-slate-800">
            {products.map((prod) => (
              <tr key={prod.id} className="hover:bg-slate-50 transition cursor-pointer">
                <td className="px-6 py-4">
                  <div className="flex items-center">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center mr-3 border border-slate-200">
                      <ImageIcon className="w-5 h-5 text-slate-400" />
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">{prod.name}</p>
                      <p className="text-xs text-slate-500">{prod.designNo}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 text-center font-bold">
                  {prod.qtySold.toLocaleString()}
                </td>
                <td className="px-6 py-4 text-right font-bold text-slate-900">
                  Rs. {prod.revenue.toLocaleString()}
                </td>
                <td className="px-6 py-4 text-right font-bold text-success">
                  Rs. {prod.profit.toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
