import { CheckCircle2, AlertTriangle, XCircle } from "lucide-react";

export default function InventoryHealth() {
  const data = [
    { title: "Healthy Stock", count: 850, icon: CheckCircle2, color: "text-green-600", bg: "bg-green-50" },
    { title: "Low Stock", count: 42, icon: AlertTriangle, color: "text-orange-600", bg: "bg-orange-50" },
    { title: "Out of Stock", count: 12, icon: XCircle, color: "text-red-600", bg: "bg-red-50" },
  ];

  return (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm col-span-1">
      <div className="mb-4">
        <h3 className="text-lg font-bold text-slate-900">Inventory Health</h3>
        <p className="text-sm text-slate-500">Stock level overview</p>
      </div>

      <div className="space-y-4">
        {data.map(item => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="flex items-center justify-between p-3 rounded-lg border border-slate-100 hover:bg-slate-50 transition">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full ${item.bg} ${item.color} flex items-center justify-center`}>
                  <Icon className="w-5 h-5" />
                </div>
                <span className="font-medium text-slate-700">{item.title}</span>
              </div>
              <span className="text-lg font-bold text-slate-900">{item.count}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
