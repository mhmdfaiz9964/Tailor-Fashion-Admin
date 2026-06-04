import { Users, TrendingUp, DollarSign, Clock } from "lucide-react";

export default function InvestorsWidget() {
  const stats = [
    { label: "Total Investment", value: "Rs. 50.0L", icon: Users, color: "text-blue-600", bg: "bg-blue-50" },
    { label: "Profit Share Due", value: "Rs. 2.5L", icon: TrendingUp, color: "text-orange-600", bg: "bg-orange-50" },
    { label: "Paid Profit", value: "Rs. 12.0L", icon: DollarSign, color: "text-green-600", bg: "bg-green-50" },
    { label: "Pending Profit", value: "Rs. 1.2L", icon: Clock, color: "text-red-600", bg: "bg-red-50" },
  ];

  return (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm col-span-1">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Investors Summary</h3>
          <p className="text-sm text-slate-500">Capital overview</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {stats.map(stat => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="p-4 border border-slate-100 rounded-xl bg-slate-50 flex flex-col justify-center items-center text-center hover:shadow-sm transition">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-2 ${stat.bg} ${stat.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <p className="text-lg font-bold text-slate-900">{stat.value}</p>
              <p className="text-xs font-medium text-slate-500">{stat.label}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
