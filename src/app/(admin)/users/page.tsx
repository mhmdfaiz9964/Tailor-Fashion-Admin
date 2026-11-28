"use client";

import { useState, useEffect } from "react";
import { 
  Users, Plus, Edit, Trash2, CheckCircle2, 
  X, AlertCircle, ShieldCheck, 
  Search, UserCheck, UserX
} from "lucide-react";
import Link from "next/link";
import { 
  ManagedUser, 
  CustomRole, 
  listenUsers, 
  listenRoles, 
  createManagedUser, 
  updateManagedUser, 
  deleteManagedUser 
} from "@/lib/services/roles";

export default function UsersManagementPage() {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [roles, setRoles] = useState<CustomRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  // Create / Edit User Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [role, setRole] = useState("Staff");
  const [status, setStatus] = useState<"Active" | "Inactive">("Active");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const unsubU = listenUsers((data) => {
      setUsers(data);
      setLoading(false);
    });
    const unsubR = listenRoles((data) => {
      setRoles(data);
    });
    return () => {
      unsubU();
      unsubR();
    };
  }, []);

  const openCreateModal = () => {
    setEditingUser(null);
    setFullName("");
    setEmail("");
    setMobile("");
    setRole(roles[0]?.name || "Cashier / Counter");
    setStatus("Active");
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (u: ManagedUser) => {
    setEditingUser(u);
    setFullName(u.fullName);
    setEmail(u.email);
    setMobile(u.mobile || "");
    setRole(u.role);
    setStatus(u.status || "Active");
    setError("");
    setModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) {
      setError("Please provide both full name and email.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      if (editingUser?.id) {
        await updateManagedUser(editingUser.id, {
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          mobile: mobile.trim(),
          role,
          status,
        });
      } else {
        await createManagedUser({
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          mobile: mobile.trim(),
          role,
          status,
        });
      }
      setModalOpen(false);
    } catch (err: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
      console.error(err);
      setError(err.message || "Failed to save user.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUser = async (u: ManagedUser) => {
    if (!confirm(`Are you sure you want to delete user "${u.fullName}" (${u.email})?`)) {
      return;
    }
    try {
      await deleteManagedUser(u.id!);
    } catch (err) {
      console.error(err);
      alert("Failed to delete user.");
    }
  };

  const toggleStatus = async (u: ManagedUser) => {
    const newStatus = u.status === "Active" ? "Inactive" : "Active";
    try {
      await updateManagedUser(u.id!, { status: newStatus });
    } catch (err) {
      console.error(err);
      alert("Failed to change user status.");
    }
  };

  const filteredUsers = users.filter((u) => {
    if (roleFilter !== "all" && u.role !== roleFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      u.fullName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.mobile && u.mobile.includes(q)) ||
      u.role.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <Users className="w-6 h-6 text-primary" />
            Users & Staff Management
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Create user accounts, assign security roles, and control active login status
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/roles"
            className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 transition flex items-center gap-1.5 shadow-xs"
          >
            <ShieldCheck className="w-4 h-4 text-primary" />
            Roles & Permissions Matrix
          </Link>
          <button
            onClick={openCreateModal}
            className="bg-primary text-white px-5 py-2 rounded-xl text-xs font-bold hover:bg-[#003818] transition flex items-center shadow-sm"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Create New User
          </button>
        </div>
      </div>

      {/* Users Container */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        {/* Filter Bar */}
        <div className="p-4 border-b border-slate-200/80 flex flex-col sm:flex-row justify-between items-center gap-3">
          <div className="relative flex-1 w-full max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search users by name, email, or role..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-primary"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:border-primary w-full sm:w-auto"
            >
              <option value="all">All Roles ({users.length})</option>
              {roles.map((r) => (
                <option key={r.id || r.name} value={r.name}>{r.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Table Content */}
        {loading ? (
          <div className="p-16 text-center text-slate-500">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
            <p className="text-xs font-medium">Loading system users...</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-16 text-center text-slate-500 space-y-3">
            <div className="w-14 h-14 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto">
              <Users className="w-7 h-7" />
            </div>
            <h4 className="font-bold text-slate-900 text-base">No Users Found</h4>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              {search || roleFilter !== "all"
                ? "No users match your current search query."
                : "No staff users have been created yet. Click 'Create New User' to add one."}
            </p>
            <button
              onClick={openCreateModal}
              className="px-4 py-2 bg-primary text-white text-xs font-bold rounded-xl hover:bg-[#003818] transition shadow-sm"
            >
              + Create User
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-semibold">
                <tr>
                  <th className="px-6 py-3.5">User Details</th>
                  <th className="px-6 py-3.5">Assigned Role</th>
                  <th className="px-6 py-3.5">Contact Mobile</th>
                  <th className="px-6 py-3.5 text-center">Status</th>
                  <th className="px-6 py-3.5">Registered Date</th>
                  <th className="px-6 py-3.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800">
                {filteredUsers.map((u) => {
                  const isActive = u.status === "Active" || !u.status;
                  return (
                    <tr key={u.id || u.uid} className="hover:bg-slate-50/80 transition">
                      {/* User Name & Email */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-primary/10 text-primary font-black text-sm flex items-center justify-center shrink-0">
                            {u.fullName?.charAt(0).toUpperCase() || "U"}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 text-sm">{u.fullName}</p>
                            <p className="text-[11px] text-slate-400 font-mono mt-0.5">{u.email}</p>
                          </div>
                        </div>
                      </td>

                      {/* Role */}
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-800 border border-slate-200">
                          <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                          {u.role}
                        </span>
                      </td>

                      {/* Mobile */}
                      <td className="px-6 py-4 text-slate-600 font-mono">
                        {u.mobile || "-"}
                      </td>

                      {/* Status */}
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => toggleStatus(u)}
                          title={`Click to ${isActive ? "Deactivate" : "Activate"} user`}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition ${
                            isActive
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                              : "bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
                          }`}
                        >
                          {isActive ? <UserCheck className="w-3.5 h-3.5" /> : <UserX className="w-3.5 h-3.5" />}
                          <span>{isActive ? "Active" : "Inactive"}</span>
                        </button>
                      </td>

                      {/* Date */}
                      <td className="px-6 py-4 text-slate-500 font-medium">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString("en-GB") : "-"}
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => openEditModal(u)}
                            title="Edit user details"
                            className="p-1.5 text-slate-500 hover:text-primary hover:bg-primary/10 rounded-lg transition"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteUser(u)}
                            title="Delete user"
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CREATE / EDIT USER MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
            <div className="p-5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-primary" />
                <h3 className="font-bold text-slate-900 text-base">
                  {editingUser ? "Edit User Account" : "Create New User Account"}
                </h3>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="p-6 space-y-4">
              {error && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Full Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. John Doe"
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              {/* Email */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@tailorfashion.com"
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm outline-none focus:ring-1 focus:ring-primary font-mono text-xs"
                />
              </div>

              {/* Mobile Phone */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Contact Mobile Number
                </label>
                <input
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="+94 77 123 4567"
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              {/* Role Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Security Role *
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs font-semibold bg-white outline-none focus:ring-1 focus:ring-primary"
                >
                  {roles.map((r) => (
                    <option key={r.id || r.name} value={r.name}>{r.name}</option>
                  ))}
                  {roles.length === 0 && (
                    <>
                      <option value="Super Admin">Super Admin</option>
                      <option value="Admin">Admin</option>
                      <option value="Cashier / Counter">Cashier / Counter</option>
                      <option value="Accountant">Accountant</option>
                    </>
                  )}
                </select>
              </div>

              {/* Status */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Account Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as "Active" | "Inactive")}
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs font-semibold bg-white outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="Active">Active (Permitted to Login)</option>
                  <option value="Inactive">Inactive (Suspended)</option>
                </select>
              </div>

              {/* Submit Buttons */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 bg-primary hover:bg-[#003818] text-white rounded-xl text-xs font-bold shadow-md transition flex items-center gap-1.5 disabled:opacity-50"
                >
                  {saving ? (
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  <span>{editingUser ? "Save Changes" : "Create User"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
