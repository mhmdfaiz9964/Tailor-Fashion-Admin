import Link from "next/link";
import { AlertTriangle, Settings as SettingsIcon, Building, ShieldCheck } from "lucide-react";

export default function SettingsPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">System Settings</h1>
        <p className="text-sm text-slate-500 font-medium mt-1">Manage global application settings and controls.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* We can add company profile later if needed */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:border-primary transition cursor-pointer">
          <Building className="w-8 h-8 text-primary mb-4" />
          <h2 className="text-lg font-bold text-slate-900">Company Profile</h2>
          <p className="text-sm text-slate-500 mt-1">Update logo, address, and global contact details.</p>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:border-primary transition cursor-pointer">
          <ShieldCheck className="w-8 h-8 text-indigo-600 mb-4" />
          <h2 className="text-lg font-bold text-slate-900">Roles & Permissions</h2>
          <p className="text-sm text-slate-500 mt-1">Manage what your staff can access across the ERP.</p>
        </div>

        <Link href="/settings/danger-zone" className="block">
          <div className="bg-white p-6 rounded-xl border border-red-200 shadow-sm hover:border-red-500 transition cursor-pointer group">
            <AlertTriangle className="w-8 h-8 text-red-500 mb-4 group-hover:scale-110 transition-transform" />
            <h2 className="text-lg font-bold text-red-900">Danger Zone</h2>
            <p className="text-sm text-slate-500 mt-1">Reset demo data and destructive administrative actions.</p>
          </div>
        </Link>
      </div>
    </div>
  );
}
