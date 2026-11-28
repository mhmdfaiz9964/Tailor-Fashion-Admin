"use client";

import { useState, useEffect } from "react";
import { 
  ShieldCheck, Plus, Edit, Trash2, 
  X, AlertCircle, Lock, Shield, Check, Minus 
} from "lucide-react";
import Link from "next/link";
import { 
  CustomRole, 
  RolePermission,
  SYSTEM_MODULES, 
  listenRoles, 
  createRole, 
  updateRole, 
  deleteRole 
} from "@/lib/services/roles";

export default function RolesManagementPage() {
  const [roles, setRoles] = useState<CustomRole[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<CustomRole | null>(null);
  const [roleName, setRoleName] = useState("");
  const [roleDescription, setRoleDescription] = useState("");
  const [permissions, setPermissions] = useState<Record<string, Record<string, boolean>>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const unsub = listenRoles((data) => {
      setRoles(data);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const openCreateModal = () => {
    setEditingRole(null);
    setRoleName("");
    setRoleDescription("");
    // Default empty permissions
    const initPerms: Record<string, Record<string, boolean>> = {};
    SYSTEM_MODULES.forEach((m) => {
      initPerms[m.id] = {};
      m.actions.forEach((a) => {
        initPerms[m.id][a] = false;
      });
    });
    setPermissions(initPerms);
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (role: CustomRole) => {
    setEditingRole(role);
    setRoleName(role.name);
    setRoleDescription(role.description || "");
    // Clone role permissions ensuring all modules exist
    const currentPerms: Record<string, Record<string, boolean>> = {};
    SYSTEM_MODULES.forEach((m) => {
      currentPerms[m.id] = {};
      m.actions.forEach((a) => {
        currentPerms[m.id][a] = !!role.permissions?.[m.id]?.[a];
      });
    });
    setPermissions(currentPerms);
    setError("");
    setModalOpen(true);
  };

  const togglePermission = (moduleId: string, action: string) => {
    setPermissions((prev) => ({
      ...prev,
      [moduleId]: {
        ...prev[moduleId],
        [action]: !prev[moduleId]?.[action],
      },
    }));
  };

  const toggleModuleAll = (moduleId: string, enable: boolean) => {
    setPermissions((prev) => {
      const moduleMeta = SYSTEM_MODULES.find((m) => m.id === moduleId);
      const updatedModule: Record<string, boolean> = {};
      moduleMeta?.actions.forEach((a) => {
        updatedModule[a] = enable;
      });
      return {
        ...prev,
        [moduleId]: updatedModule,
      };
    });
  };

  const toggleGlobalAll = (enable: boolean) => {
    const updated: Record<string, Record<string, boolean>> = {};
    SYSTEM_MODULES.forEach((m) => {
      updated[m.id] = {};
      m.actions.forEach((a) => {
        updated[m.id][a] = enable;
      });
    });
    setPermissions(updated);
  };

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleName.trim()) {
      setError("Please specify a role name.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      if (editingRole?.id) {
        await updateRole(editingRole.id, {
          name: roleName.trim(),
          description: roleDescription.trim(),
          permissions: permissions as unknown as Record<string, RolePermission>,
        });
      } else {
        await createRole({
          name: roleName.trim(),
          description: roleDescription.trim(),
          permissions: permissions as unknown as Record<string, RolePermission>,
        });
      }
      setModalOpen(false);
    } catch (err: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
      console.error(err);
      setError(err.message || "Failed to save role.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRole = async (role: CustomRole) => {
    if (role.isSystem) {
      alert("System default roles cannot be deleted to maintain security.");
      return;
    }
    if (!confirm(`Are you sure you want to delete custom role "${role.name}"? Users with this role will lose permissions.`)) {
      return;
    }
    try {
      await deleteRole(role.id!);
    } catch (err) {
      console.error(err);
      alert("Failed to delete role.");
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6 text-primary" />
            Roles & Permissions Management
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Configure secure role-based access control (RBAC) with granular Create, List, Edit, and Delete rules
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/users"
            className="px-4 py-2 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 transition"
          >
            Manage Users & Staff &rarr;
          </Link>
          <button
            onClick={openCreateModal}
            className="bg-primary text-white px-5 py-2 rounded-xl text-xs font-bold hover:bg-[#003818] transition flex items-center shadow-sm"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Create Custom Role
          </button>
        </div>
      </div>

      {/* Roles Grid */}
      {loading ? (
        <div className="p-16 text-center text-slate-500">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
          <p className="text-xs font-semibold">Loading security roles...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {roles.map((role) => {
            const moduleKeys = Object.keys(role.permissions || {});
            const totalPermsCount = moduleKeys.reduce((acc, m) => {
              const actions = Object.values(role.permissions[m] || {});
              return acc + actions.filter(Boolean).length;
            }, 0);

            return (
              <div
                key={role.id || role.name}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 flex flex-col justify-between space-y-4 hover:border-slate-300 transition"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <div className={`p-2 rounded-xl ${role.isSystem ? "bg-amber-50 text-amber-700" : "bg-primary/10 text-primary"}`}>
                        {role.isSystem ? <Lock className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
                      </div>
                      <h3 className="font-bold text-slate-900 text-base">{role.name}</h3>
                    </div>
                    {role.isSystem ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                        System Built-in
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Custom Role
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-500 line-clamp-2 min-h-[32px]">
                    {role.description || "Custom enterprise permission configuration."}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-500 font-medium">Active Privileges:</span>
                    <span className="font-black text-slate-900">{totalPermsCount} permissions active</span>
                  </div>

                  {/* Summary of main modules */}
                  <div className="flex flex-wrap gap-1">
                    {SYSTEM_MODULES.slice(0, 5).map((m) => {
                      const hasRead = role.permissions?.[m.id]?.list || role.permissions?.[m.id]?.access || role.permissions?.[m.id]?.view;
                      const hasWrite = role.permissions?.[m.id]?.create || role.permissions?.[m.id]?.edit;
                      if (!hasRead && !hasWrite) return null;

                      return (
                        <span key={m.id} className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                          {m.name.split("/")[0].trim()}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <button
                    onClick={() => openEditModal(role)}
                    className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    <span>{role.isSystem ? "View Privileges" : "Edit Role"}</span>
                  </button>

                  {!role.isSystem && (
                    <button
                      onClick={() => handleDeleteRole(role)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                      title="Delete custom role"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE / EDIT ROLE MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[92vh] overflow-hidden border border-slate-200 flex flex-col">
            {/* Header */}
            <div className="p-5 border-b border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-primary" />
                <h3 className="font-bold text-slate-900 text-base">
                  {editingRole ? `Edit Role: ${editingRole.name}` : "Create New Custom Role"}
                </h3>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSaveRole} className="p-6 overflow-y-auto space-y-6 flex-1">
              {error && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Role Meta */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Role Name *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={editingRole?.isSystem}
                    value={roleName}
                    onChange={(e) => setRoleName(e.target.value)}
                    placeholder="e.g. Counter Cashier, Head Accountant"
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm outline-none focus:ring-1 focus:ring-primary disabled:bg-slate-50 disabled:text-slate-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Description & Purpose
                  </label>
                  <input
                    type="text"
                    disabled={editingRole?.isSystem}
                    value={roleDescription}
                    onChange={(e) => setRoleDescription(e.target.value)}
                    placeholder="Brief description of this role's responsibilities"
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm outline-none focus:ring-1 focus:ring-primary disabled:bg-slate-50 disabled:text-slate-500"
                  />
                </div>
              </div>

              {/* Permissions Header & Global Toggles */}
              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">Module Permission Matrix</h4>
                  <p className="text-xs text-slate-500">Configure exact Create, List/View, Edit, and Delete privileges per module.</p>
                </div>

                {!editingRole?.isSystem && (
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => toggleGlobalAll(true)}
                      className="px-2.5 py-1 bg-primary/10 text-primary font-bold rounded-lg hover:bg-primary/20 transition"
                    >
                      Grant All
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleGlobalAll(false)}
                      className="px-2.5 py-1 bg-slate-100 text-slate-600 font-bold rounded-lg hover:bg-slate-200 transition"
                    >
                      Revoke All
                    </button>
                  </div>
                )}
              </div>

              {/* Modules Matrix Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                <table className="w-full text-left text-xs whitespace-nowrap">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold uppercase">
                    <tr>
                      <th className="px-4 py-3">Module Name</th>
                      <th className="px-4 py-3 text-center">List / View</th>
                      <th className="px-4 py-3 text-center">Create / Add</th>
                      <th className="px-4 py-3 text-center">Edit / Update</th>
                      <th className="px-4 py-3 text-center">Delete</th>
                      <th className="px-4 py-3 text-center">Quick Toggle</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {SYSTEM_MODULES.map((m) => {
                      const modPerms = permissions[m.id] || {};
                      const hasList = !!(modPerms.list || modPerms.view || modPerms.access);
                      const hasCreate = !!modPerms.create;
                      const hasEdit = !!modPerms.edit;
                      const hasDelete = !!modPerms.delete;

                      const listActionKey = m.actions.includes("list") ? "list" : m.actions.includes("view") ? "view" : "access";

                      return (
                        <tr key={m.id} className="hover:bg-slate-50/60 transition">
                          <td className="px-4 py-3 font-bold text-slate-900">
                            {m.name}
                          </td>

                          {/* List / View */}
                          <td className="px-4 py-3 text-center">
                            <label className="inline-flex items-center cursor-pointer">
                              <input
                                type="checkbox"
                                disabled={editingRole?.isSystem}
                                checked={hasList}
                                onChange={() => togglePermission(m.id, listActionKey)}
                                className="w-4 h-4 rounded text-primary focus:ring-primary border-slate-300 disabled:opacity-50"
                              />
                            </label>
                          </td>

                          {/* Create */}
                          <td className="px-4 py-3 text-center">
                            {m.actions.includes("create") ? (
                              <label className="inline-flex items-center cursor-pointer">
                                <input
                                  type="checkbox"
                                  disabled={editingRole?.isSystem}
                                  checked={hasCreate}
                                  onChange={() => togglePermission(m.id, "create")}
                                  className="w-4 h-4 rounded text-primary focus:ring-primary border-slate-300 disabled:opacity-50"
                                />
                              </label>
                            ) : (
                              <span className="text-slate-300">-</span>
                            )}
                          </td>

                          {/* Edit */}
                          <td className="px-4 py-3 text-center">
                            {m.actions.includes("edit") ? (
                              <label className="inline-flex items-center cursor-pointer">
                                <input
                                  type="checkbox"
                                  disabled={editingRole?.isSystem}
                                  checked={hasEdit}
                                  onChange={() => togglePermission(m.id, "edit")}
                                  className="w-4 h-4 rounded text-primary focus:ring-primary border-slate-300 disabled:opacity-50"
                                />
                              </label>
                            ) : (
                              <span className="text-slate-300">-</span>
                            )}
                          </td>

                          {/* Delete */}
                          <td className="px-4 py-3 text-center">
                            {m.actions.includes("delete") ? (
                              <label className="inline-flex items-center cursor-pointer">
                                <input
                                  type="checkbox"
                                  disabled={editingRole?.isSystem}
                                  checked={hasDelete}
                                  onChange={() => togglePermission(m.id, "delete")}
                                  className="w-4 h-4 rounded text-rose-600 focus:ring-rose-500 border-slate-300 disabled:opacity-50"
                                />
                              </label>
                            ) : (
                              <span className="text-slate-300">-</span>
                            )}
                          </td>

                          {/* Quick Toggle Column */}
                          <td className="px-4 py-3 text-center">
                            {!editingRole?.isSystem ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => toggleModuleAll(m.id, true)}
                                  className="p-1 text-slate-500 hover:text-primary transition"
                                  title="Check all for this module"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleModuleAll(m.id, false)}
                                  className="p-1 text-slate-500 hover:text-rose-600 transition"
                                  title="Uncheck all for this module"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <span className="text-slate-400 text-[10px]">Locked</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Bottom Buttons */}
              <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
                >
                  Close
                </button>

                {!editingRole?.isSystem && (
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-2.5 bg-primary hover:bg-[#003818] text-white rounded-xl text-xs font-bold shadow-md transition flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {saving ? (
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    ) : (
                      <ShieldCheck className="w-4 h-4" />
                    )}
                    <span>{editingRole ? "Update Role Permissions" : "Save Custom Role"}</span>
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
