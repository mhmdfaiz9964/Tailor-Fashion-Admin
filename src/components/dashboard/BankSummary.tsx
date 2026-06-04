import { Building2, ChevronRight } from "lucide-react";
import Link from "next/link";

export default function BankSummary() {
  const accounts = [
    { name: "HDFC Current", code: "HDFC-001", balance: 1250000 },
    { name: "ICICI Savings", code: "ICICI-002", balance: 450000 },
    { name: "SBI Cash Credit", code: "SBI-003", balance: 890000 },
    { name: "Axis Bank", code: "AXIS-004", balance: 210000 },
  ];

  return (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm col-span-1">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Bank Accounts</h3>
          <p className="text-sm text-slate-500">Top 5 balances</p>
        </div>
        <Link href="/banks" className="text-primary hover:text-[#003818] text-sm font-medium transition flex items-center">
          View All <ChevronRight className="w-4 h-4 ml-1" />
        </Link>
      </div>

      <div className="space-y-3">
        {accounts.map(acc => (
          <div key={acc.code} className="flex items-center justify-between p-3 rounded-lg border border-slate-100 hover:bg-slate-50 transition cursor-pointer">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-slate-900 text-sm">{acc.name}</p>
                <p className="text-xs text-slate-500">{acc.code}</p>
              </div>
            </div>
            <span className="font-bold text-slate-900">Rs. {(acc.balance / 100000).toFixed(1)}L</span>
          </div>
        ))}
      </div>
    </div>
  );
}
