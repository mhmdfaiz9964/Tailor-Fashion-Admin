"use client";

import { useState, useEffect } from "react";
import { Plus, Search, Filter, MoreVertical, Edit, Trash2, Mail, Phone, User } from "lucide-react";
import Link from "next/link";
import { Customer } from "@/types";
import { listenCustomers } from "@/lib/services/customers";
import { downloadCustomerLedger } from "@/lib/utils/ledgerExport";
import { Download } from "lucide-react";

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const unsubscribe = listenCustomers((data) => {
      setCustomers(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const filteredCustomers = customers.filter(c => 
    (c.name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.companyName || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.phone || "").includes(searchQuery)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Customers</h2>
          <div className="flex items-center text-sm text-slate-500 mt-1">
            <span>Home</span>
            <span className="mx-2">›</span>
            <span className="text-primary font-medium">Customers</span>
          </div>
        </div>
        <Link href="/customers/create" className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[#003818] transition flex items-center shadow-sm w-fit">
          <Plus className="w-4 h-4 mr-2" />
          Add Customer
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, company, or phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
            />
          </div>
          <div className="flex items-center gap-2">
            <select className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary text-slate-700 bg-white">
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <button className="p-2 border border-slate-300 rounded-lg hover:bg-slate-50 text-slate-600 transition flex items-center justify-center">
              <Filter className="w-4 h-4" />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-8 flex justify-center items-center text-slate-500">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-4">
              <User className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">No Customers Found</h3>
            <p className="text-slate-500 mt-1">Get started by creating a new customer.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-6 py-3 font-medium">Customer Details</th>
                  <th className="px-6 py-3 font-medium">Contact Info</th>
                  <th className="px-6 py-3 font-medium text-right">Total Billed</th>
                  <th className="px-6 py-3 font-medium text-right">Pending Balance</th>
                  <th className="px-6 py-3 font-medium text-center">Status</th>
                  <th className="px-6 py-3 font-medium text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800">
                {filteredCustomers.map((customer) => (
                  <tr key={customer.id} className="hover:bg-slate-50 transition group">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="w-10 h-10 rounded-full bg-primary text-white font-bold flex items-center justify-center mr-3 shadow-sm">
                          {(customer.name || "?").charAt(0)}
                        </div>
                        <div>
                          <Link href={`/customers/${customer.id}`} className="font-bold text-slate-900 hover:text-primary transition">
                            {customer.name}
                          </Link>
                          <p className="text-xs text-slate-500 font-medium">{customer.companyName || "Individual"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center text-slate-600">
                          <Phone className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
                          {customer.phone}
                        </div>
                        {customer.email && (
                          <div className="flex items-center text-slate-500 text-xs">
                            <Mail className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
                            {customer.email}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <p className="font-bold text-slate-900">Rs. {(customer.totalOwed || 0).toLocaleString()}</p>
                      <p className="text-xs text-slate-500">Paid: Rs. {(customer.totalPaid || 0).toLocaleString()}</p>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className={`font-bold text-base ${customer.pendingBalance > 0 ? 'text-danger' : 'text-success'}`}>
                        Rs. {(customer.pendingBalance || 0).toLocaleString()}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${customer.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-700'}`}>
                        {customer.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button className="p-1.5 text-slate-400 hover:text-primary transition rounded">
                          <Edit className="w-4 h-4" />
                        </button>
                        <button className="p-1.5 text-slate-400 hover:text-danger transition rounded">
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <button onClick={() => downloadCustomerLedger(customer)} className="p-1.5 text-slate-400 hover:text-success transition rounded" title="Download Ledger">
                          <Download className="w-4 h-4" />
                        </button>
                        <Link href={`/customers/${customer.id}`} className="p-1.5 text-slate-400 hover:text-slate-700 transition rounded">
                          <MoreVertical className="w-4 h-4" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
