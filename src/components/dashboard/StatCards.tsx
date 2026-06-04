import { 
  TrendingUp, Users, Package, FileText, 
  AlertCircle, Briefcase, DollarSign, Wallet 
} from "lucide-react";

interface StatCardsProps {
  stats: {
    totalSales: number;
    currentCashBalance: number;
    totalExpenses: number;
    totalCustomers: number;
    customerDueTotal: number;
    supplierDueTotal: number;
    pendingCheques: number;
    netProfit: number;
  };
}

export default function StatCards({ stats }: StatCardsProps) {
  const formatCurrency = (val: number) => `Rs. ${val.toLocaleString()}`;

  const cards = [
    {
      title: "Total Sales",
      value: formatCurrency(stats.totalSales),
      icon: TrendingUp,
      color: "text-blue-600",
      bg: "bg-blue-50",
      trend: "+12.5%",
      trendUp: true
    },
    {
      title: "Current Cash Balance",
      value: formatCurrency(stats.currentCashBalance),
      icon: DollarSign,
      color: "text-green-600",
      bg: "bg-green-50",
      trend: "Safe",
      trendUp: true
    },
    {
      title: "Customer Due",
      value: formatCurrency(stats.customerDueTotal),
      icon: Users,
      color: "text-purple-600",
      bg: "bg-purple-50",
      trend: "-2%",
      trendUp: true
    },
    {
      title: "Net Profit",
      value: formatCurrency(stats.netProfit),
      icon: Wallet,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
      trend: "+8.1%",
      trendUp: true
    },
    {
      title: "Pending Cheques",
      value: formatCurrency(stats.pendingCheques),
      icon: FileText,
      color: "text-orange-600",
      bg: "bg-orange-50",
      trend: "3 Cheques",
      trendUp: false
    },
    {
      title: "Supplier Due",
      value: formatCurrency(stats.supplierDueTotal),
      icon: Briefcase,
      color: "text-red-600",
      bg: "bg-red-50",
      trend: "Payable",
      trendUp: false
    },
    {
      title: "Total Expenses",
      value: formatCurrency(stats.totalExpenses),
      icon: AlertCircle,
      color: "text-indigo-600",
      bg: "bg-indigo-50",
      trend: "Monthly",
      trendUp: true
    },
    {
      title: "Total Customers",
      value: stats.totalCustomers.toString(),
      icon: Users,
      color: "text-teal-600",
      bg: "bg-teal-50",
      trend: "+15",
      trendUp: true
    }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <div key={idx} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition">
            <div className="flex items-center justify-between mb-4">
              <div className={`w-12 h-12 rounded-full ${card.bg} ${card.color} flex items-center justify-center`}>
                <Icon className="w-6 h-6" />
              </div>
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${card.trendUp ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                {card.trend}
              </span>
            </div>
            <div>
              <h3 className="text-3xl font-bold text-slate-900 mb-1">{card.value}</h3>
              <p className="text-sm font-medium text-slate-500">{card.title}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
