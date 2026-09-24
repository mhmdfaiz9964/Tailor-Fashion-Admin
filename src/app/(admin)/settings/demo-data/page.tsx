"use client";

import { useState } from "react";
import { db } from "@/lib/firebase";
import { collection, doc, setDoc, getDocs, query, deleteDoc, where, writeBatch } from "firebase/firestore";
import { AlertCircle, CheckCircle, Loader2, Trash2, Database, Rocket } from "lucide-react";
import Link from "next/link";

// Demo data sets
const DEMO_CUSTOMERS = [
  { name: "Ahmed Khan", companyName: "Ahmed Textile Mills", phone: "+94 77 123 4567", email: "ahmed@textiles.lk", address: "No. 45, Main Street, Pettah, Colombo 11", city: "Colombo", status: "active" },
  { name: "Fathima Rizwan", companyName: "Fathima Fashion House", phone: "+94 77 234 5678", email: "fathima@fashion.lk", address: "23 Galle Road, Dehiwala", city: "Dehiwala", status: "active" },
  { name: "Mohamed Irfan", companyName: "Irfan Tailoring & Co", phone: "+94 77 345 6789", email: "irfan@tailoring.lk", address: "67 Kandy Road, Kadawatha", city: "Kadawatha", status: "active" },
  { name: "Nusrath Ali", companyName: "Nusrath Garments", phone: "+94 77 456 7890", email: "nusrath@garments.lk", address: "12 Temple Road, Nugegoda", city: "Nugegoda", status: "active" },
  { name: "Rizwan Cassim", companyName: "RC Fashion Outlet", phone: "+94 77 567 8901", email: "rizwan@rcfashion.lk", address: "89 High Level Road, Maharagama", city: "Maharagama", status: "active" },
  { name: "Safiya Mohamed", companyName: "Safiya Boutique", phone: "+94 77 678 9012", email: "safiya@boutique.lk", address: "34 Sea Street, Colombo 11", city: "Colombo", status: "active" },
  { name: "Imran Shafi", companyName: "Shafi Brothers Trading", phone: "+94 77 789 0123", email: "imran@shafibrothers.lk", address: "56 Dam Street, Colombo 12", city: "Colombo", status: "active" },
  { name: "Zainab Farook", companyName: "Zainab Embroidery Works", phone: "+94 77 890 1234", email: "zainab@embroidery.lk", address: "78 Baseline Road, Colombo 09", city: "Colombo", status: "active" },
  { name: "Rashid Hameed", companyName: "Hameed & Sons", phone: "+94 77 901 2345", email: "rashid@hameed.lk", address: "15 Station Road, Bambalapitiya", city: "Colombo", status: "active" },
  { name: "Amina Faris", companyName: "Amina Collection", phone: "+94 77 012 3456", email: "amina@collection.lk", address: "42 Duplication Road, Colombo 04", city: "Colombo", status: "active" },
  { name: "Ismail Fareed", companyName: "Fareed Fabrics", phone: "+94 77 111 2233", email: "ismail@fabrics.lk", address: "91 Olcott Mawatha, Colombo 11", city: "Colombo", status: "active" },
  { name: "Haseena Nazeer", companyName: "Haseena Designs", phone: "+94 77 222 3344", email: "haseena@designs.lk", address: "27 Union Place, Colombo 02", city: "Colombo", status: "active" },
];

const DEMO_SUPPLIERS = [
  { name: "Kamal Perera", companyName: "Kamal Fabric Wholesale", phone: "+94 77 333 4455", email: "kamal@wholesale.lk", address: "No 12, China Bay Rd, Trincomalee", city: "Trincomalee", status: "active" },
  { name: "Ranjith Silva", companyName: "Silva Textiles Import", phone: "+94 77 444 5566", email: "ranjith@textiles.lk", address: "45 Fort Rd, Galle", city: "Galle", status: "active" },
  { name: "Abdul Wahab", companyName: "Wahab Trading Company", phone: "+94 77 555 6677", email: "wahab@trading.lk", address: "78 Main St, Kandy", city: "Kandy", status: "active" },
  { name: "Priya Kumari", companyName: "Priya Thread & Accessories", phone: "+94 77 666 7788", email: "priya@thread.lk", address: "33 Havelock Rd, Colombo 05", city: "Colombo", status: "active" },
  { name: "Nazeer Ahmed", companyName: "Nazeer Zipper & Buttons", phone: "+94 77 777 8899", email: "nazeer@zippers.lk", address: "56 1st Cross Street, Pettah", city: "Colombo", status: "active" },
  { name: "Lakshmi Devi", companyName: "Lakshmi Lining Materials", phone: "+94 77 888 9900", email: "lakshmi@lining.lk", address: "22 Bankshall St, Colombo 11", city: "Colombo", status: "active" },
  { name: "Haroon Rashid", companyName: "Haroon Wholesale Fabrics", phone: "+94 77 999 0011", email: "haroon@fabrics.lk", address: "14 Messenger St, Colombo 12", city: "Colombo", status: "active" },
  { name: "Suren Fernando", companyName: "Fernando & Sons Packaging", phone: "+94 77 100 2233", email: "suren@packaging.lk", address: "67 Galle Face Terrace, Colombo 03", city: "Colombo", status: "active" },
];

const DEMO_PRODUCTS = [
  { name: "Cotton Poplin White", productCode: "CPW-001", designNumber: "D-101", cpNumber: "CP-1001", costCode: "CC-A1", costPrice: 250, salePrice: 450, stockQty: 500, unit: "Meter", category: "Cotton", description: "Premium white cotton poplin fabric" },
  { name: "Silk Satin Black", productCode: "SSB-002", designNumber: "D-102", cpNumber: "CP-1002", costCode: "CC-A2", costPrice: 800, salePrice: 1400, stockQty: 200, unit: "Meter", category: "Silk", description: "High quality black silk satin" },
  { name: "Polyester Lining Blue", productCode: "PLB-003", designNumber: "D-103", cpNumber: "CP-1003", costCode: "CC-B1", costPrice: 120, salePrice: 220, stockQty: 1000, unit: "Meter", category: "Lining", description: "Navy blue polyester lining" },
  { name: "Wool Blend Grey", productCode: "WBG-004", designNumber: "D-104", cpNumber: "CP-1004", costCode: "CC-B2", costPrice: 650, salePrice: 1100, stockQty: 150, unit: "Meter", category: "Wool", description: "Premium grey wool blend suiting" },
  { name: "Invisible Zipper 20cm", productCode: "IZ-005", designNumber: "", cpNumber: "CP-2001", costCode: "CC-C1", costPrice: 25, salePrice: 50, stockQty: 5000, unit: "Piece", category: "Accessories", description: "Invisible zipper, 20cm length" },
  { name: "Metal Buttons Gold (Set)", productCode: "MBG-006", designNumber: "", cpNumber: "CP-2002", costCode: "CC-C2", costPrice: 35, salePrice: 75, stockQty: 2000, unit: "Packet", category: "Accessories", description: "Gold metal buttons, 6 per set" },
  { name: "Interfacing Medium Weight", productCode: "IMW-007", designNumber: "D-201", cpNumber: "CP-3001", costCode: "CC-D1", costPrice: 80, salePrice: 150, stockQty: 800, unit: "Meter", category: "Interfacing", description: "Medium weight fusible interfacing" },
  { name: "Shoulder Pads Standard", productCode: "SPS-008", designNumber: "", cpNumber: "CP-3002", costCode: "CC-D2", costPrice: 15, salePrice: 35, stockQty: 3000, unit: "Piece", category: "Accessories", description: "Standard shoulder pads for suits" },
  { name: "Sewing Thread White 5000y", productCode: "STW-009", designNumber: "", cpNumber: "CP-4001", costCode: "CC-E1", costPrice: 150, salePrice: 280, stockQty: 500, unit: "Roll", category: "Thread", description: "White sewing thread, 5000 yard roll" },
  { name: "Embroidery Thread Gold", productCode: "ETG-010", designNumber: "", cpNumber: "CP-4002", costCode: "CC-E2", costPrice: 200, salePrice: 380, stockQty: 300, unit: "Roll", category: "Thread", description: "Gold embroidery thread, metallic" },
  { name: "Trouser Hook & Eye", productCode: "THE-011", designNumber: "", cpNumber: "CP-5001", costCode: "CC-F1", costPrice: 8, salePrice: 20, stockQty: 10000, unit: "Piece", category: "Accessories", description: "Trouser hook and eye closure" },
  { name: "Velvet Ribbon 2cm Black", productCode: "VRB-012", designNumber: "D-301", cpNumber: "CP-5002", costCode: "CC-F2", costPrice: 45, salePrice: 90, stockQty: 600, unit: "Meter", category: "Trims", description: "Black velvet ribbon, 2cm width" },
  { name: "Chiffon Peach", productCode: "CHP-013", designNumber: "D-105", cpNumber: "CP-1005", costCode: "CC-A3", costPrice: 350, salePrice: 600, stockQty: 300, unit: "Meter", category: "Chiffon", description: "Soft peach chiffon fabric" },
  { name: "Denim Blue 14oz", productCode: "DB-014", designNumber: "D-106", cpNumber: "CP-1006", costCode: "CC-A4", costPrice: 400, salePrice: 700, stockQty: 250, unit: "Meter", category: "Denim", description: "Heavy weight blue denim 14oz" },
  { name: "Crepe Georgette Maroon", productCode: "CGM-015", designNumber: "D-107", cpNumber: "CP-1007", costCode: "CC-A5", costPrice: 500, salePrice: 850, stockQty: 180, unit: "Meter", category: "Crepe", description: "Maroon crepe georgette, flowing drape" },
];

export default function DemoDataPage() {
  const [status, setStatus] = useState<"idle" | "seeding" | "cleaning" | "done" | "error">("idle");
  const [log, setLog] = useState<string[]>([]);
  const [progress, setProgress] = useState(0);

  const addLog = (msg: string) => {
    setLog((prev) => [...prev, msg]);
  };

  // Delete unnamed customers/suppliers AND optionally all demo data
  const cleanUnnamed = async () => {
    setStatus("cleaning");
    setLog([]);
    setProgress(0);

    try {
      // 1. Delete customers without proper names
      addLog("🔍 Scanning for unnamed customers...");
      const custSnap = await getDocs(collection(db, "customers"));
      let deletedCount = 0;
      for (const docSnap of custSnap.docs) {
        const data = docSnap.data();
        const name = data.name || data.companyName || "";
        if (!name.trim() || name === "Unnamed Customer" || name === "undefined") {
          await deleteDoc(doc(db, "customers", docSnap.id));
          deletedCount++;
        }
      }
      addLog(`✅ Deleted ${deletedCount} unnamed customers`);

      // 2. Delete suppliers without proper names
      addLog("🔍 Scanning for unnamed suppliers...");
      const suppSnap = await getDocs(collection(db, "suppliers"));
      let deletedSuppCount = 0;
      for (const docSnap of suppSnap.docs) {
        const data = docSnap.data();
        const name = data.name || data.companyName || "";
        if (!name.trim() || name === "Unnamed Supplier" || name === "undefined") {
          await deleteDoc(doc(db, "suppliers", docSnap.id));
          deletedSuppCount++;
        }
      }
      addLog(`✅ Deleted ${deletedSuppCount} unnamed suppliers`);

      setProgress(100);
      setStatus("done");
      addLog("🎉 Cleanup complete!");
    } catch (e) {
      console.error(e);
      addLog(`❌ Error: ${e instanceof Error ? e.message : "Unknown error"}`);
      setStatus("error");
    }
  };

  // Seed demo data
  const seedDemoData = async () => {
    setStatus("seeding");
    setLog([]);
    setProgress(0);

    try {
      const totalSteps = DEMO_CUSTOMERS.length + DEMO_SUPPLIERS.length + DEMO_PRODUCTS.length;
      let completed = 0;

      // 1. Seed Customers
      addLog("👥 Creating demo customers...");
      for (const cust of DEMO_CUSTOMERS) {
        const ref = doc(collection(db, "customers"));
        await setDoc(ref, {
          ...cust,
          id: ref.id,
          totalOwed: 0,
          totalPaid: 0,
          pendingBalance: 0,
          openingBalance: 0,
          createdAt: Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000, // random past 30 days
          updatedAt: Date.now(),
        });
        completed++;
        setProgress(Math.round((completed / totalSteps) * 100));
      }
      addLog(`✅ Created ${DEMO_CUSTOMERS.length} customers`);

      // 2. Seed Suppliers
      addLog("🚚 Creating demo suppliers...");
      for (const supp of DEMO_SUPPLIERS) {
        const ref = doc(collection(db, "suppliers"));
        await setDoc(ref, {
          ...supp,
          id: ref.id,
          totalBilled: 0,
          totalPaid: 0,
          pendingBalance: 0,
          createdAt: Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000,
          updatedAt: Date.now(),
        });
        completed++;
        setProgress(Math.round((completed / totalSteps) * 100));
      }
      addLog(`✅ Created ${DEMO_SUPPLIERS.length} suppliers`);

      // 3. Seed Products
      addLog("📦 Creating demo products...");
      for (const prod of DEMO_PRODUCTS) {
        const ref = doc(collection(db, "products"));
        await setDoc(ref, {
          ...prod,
          id: ref.id,
          images: [],
          notes: "",
          supplier: "",
          status: "active",
          currentStock: prod.stockQty,
          createdAt: Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000,
          updatedAt: Date.now(),
        });
        completed++;
        setProgress(Math.round((completed / totalSteps) * 100));
      }
      addLog(`✅ Created ${DEMO_PRODUCTS.length} products`);

      setProgress(100);
      setStatus("done");
      addLog("🎉 All demo data seeded successfully!");
    } catch (e) {
      console.error(e);
      addLog(`❌ Error: ${e instanceof Error ? e.message : "Unknown error"}`);
      setStatus("error");
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Demo Data Manager</h2>
        <p className="text-slate-500 mt-1">Seed demo data for testing or clean up invalid records.</p>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Clean Unnamed Records</h3>
              <p className="text-xs text-slate-500">Delete customers/suppliers with empty or invalid names</p>
            </div>
          </div>
          <button
            onClick={cleanUnnamed}
            disabled={status === "cleaning" || status === "seeding"}
            className="w-full px-4 py-2.5 bg-red-500 text-white rounded-xl text-sm font-bold hover:bg-red-600 transition disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {status === "cleaning" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            {status === "cleaning" ? "Cleaning..." : "Clean Now"}
          </button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Seed Demo Data</h3>
              <p className="text-xs text-slate-500">Create {DEMO_CUSTOMERS.length} customers, {DEMO_SUPPLIERS.length} suppliers, {DEMO_PRODUCTS.length} products</p>
            </div>
          </div>
          <button
            onClick={seedDemoData}
            disabled={status === "cleaning" || status === "seeding"}
            className="w-full px-4 py-2.5 bg-primary text-white rounded-xl text-sm font-bold hover:bg-[#003818] transition disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {status === "seeding" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Rocket className="w-4 h-4" />}
            {status === "seeding" ? "Seeding..." : "Seed Data"}
          </button>
        </div>
      </div>

      {/* Progress */}
      {(status === "seeding" || status === "cleaning") && (
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-700">Progress</span>
            <span className="text-sm font-bold text-primary">{progress}%</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div className="bg-primary h-full rounded-full transition-all duration-300" style={{ width: `${progress}%` }}></div>
          </div>
        </div>
      )}

      {/* Log Output */}
      {log.length > 0 && (
        <div className="bg-slate-900 rounded-xl p-4 overflow-hidden">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-3 h-3 rounded-full bg-red-500"></div>
            <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
            <div className="w-3 h-3 rounded-full bg-green-500"></div>
            <span className="text-xs text-slate-400 ml-2">Console Output</span>
          </div>
          <div className="space-y-1 max-h-60 overflow-y-auto font-mono text-sm">
            {log.map((msg, i) => (
              <p key={i} className={`${msg.startsWith("❌") ? "text-red-400" : msg.startsWith("✅") || msg.startsWith("🎉") ? "text-green-400" : "text-slate-300"}`}>
                {msg}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* Status Banner */}
      {status === "done" && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center gap-3">
          <CheckCircle className="w-5 h-5 text-green-600 shrink-0" />
          <div>
            <p className="font-bold text-green-700">Operation Complete!</p>
            <p className="text-sm text-green-600">Go to <Link href="/customers" className="underline font-bold">Customers</Link> or <Link href="/suppliers" className="underline font-bold">Suppliers</Link> to see the data.</p>
          </div>
        </div>
      )}

      {status === "error" && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
          <p className="font-bold text-red-700">Something went wrong. Check the console output above.</p>
        </div>
      )}
    </div>
  );
}
