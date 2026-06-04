import { FileText, ShoppingCart, UserPlus, FileCheck, Building2 } from "lucide-react";

export default function RecentActivities() {
  const activities = [
    { id: 1, type: 'sale', title: "New sale created", desc: "Invoice #INV-2023-001 generated for Aman Traders", time: "10 mins ago", icon: ShoppingCart, color: "text-blue-600", bg: "bg-blue-50" },
    { id: 2, type: 'cheque', title: "Cheque marked paid", desc: "Cheque #CHQ-8890 cleared in HDFC Current", time: "1 hour ago", icon: FileCheck, color: "text-green-600", bg: "bg-green-50" },
    { id: 3, type: 'customer', title: "Customer added", desc: "New wholesale customer 'Fashion Hub' registered", time: "3 hours ago", icon: UserPlus, color: "text-purple-600", bg: "bg-purple-50" },
    { id: 4, type: 'invoice', title: "Invoice updated", desc: "Invoice #INV-2023-005 payment terms updated", time: "5 hours ago", icon: FileText, color: "text-orange-600", bg: "bg-orange-50" },
    { id: 5, type: 'bank', title: "Bank transfer", desc: "Rs. 50,000 transferred to SBI Cash Credit", time: "1 day ago", icon: Building2, color: "text-indigo-600", bg: "bg-indigo-50" },
  ];

  return (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm col-span-1 lg:col-span-2">
      <div className="mb-6">
        <h3 className="text-lg font-bold text-slate-900">Recent Activities</h3>
        <p className="text-sm text-slate-500">System timeline updates</p>
      </div>

      <div className="space-y-6">
        {activities.map((act, index) => {
          const Icon = act.icon;
          return (
            <div key={act.id} className="flex gap-4 relative">
              {/* Timeline line */}
              {index !== activities.length - 1 && (
                <div className="absolute left-5 top-10 bottom-[-24px] w-0.5 bg-slate-100"></div>
              )}
              
              <div className={`w-10 h-10 rounded-full shrink-0 flex items-center justify-center z-10 ${act.bg} ${act.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              
              <div className="pt-2">
                <p className="font-bold text-slate-900 text-sm">{act.title}</p>
                <p className="text-sm text-slate-600 mt-0.5">{act.desc}</p>
                <p className="text-xs font-medium text-slate-400 mt-1">{act.time}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
