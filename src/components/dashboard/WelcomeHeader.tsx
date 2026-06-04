import { Bell, Search } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

export default function WelcomeHeader() {
  const { profile } = useAuth();
  
  // Real implementation will format actual date
  const today = new Date().toLocaleDateString('en-US', { 
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
  });

  return (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          Good Morning, {profile?.fullName?.split(' ')[0] || "Admin"} 👋
        </h2>
        <p className="text-slate-500 text-sm mt-1">{today}</p>
      </div>
      
      <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search anything..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:bg-white transition"
          />
        </div>
        
        <div className="flex items-center gap-3 self-end sm:self-auto">
          <button className="relative p-2 text-slate-500 hover:text-primary hover:bg-green-50 rounded-full transition">
            <Bell className="w-5 h-5" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-danger rounded-full border-2 border-white"></span>
          </button>
          
          <div className="h-8 w-px bg-slate-200"></div>
          
          <div className="flex items-center gap-3 cursor-pointer">
            <div className="w-10 h-10 bg-primary text-white font-bold rounded-full flex items-center justify-center">
              {profile?.fullName?.charAt(0) || "A"}
            </div>
            <div className="hidden sm:block">
              <p className="text-sm font-bold text-slate-900">{profile?.fullName || "Administrator"}</p>
              <p className="text-xs text-slate-500">TAILOR FASHION</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
