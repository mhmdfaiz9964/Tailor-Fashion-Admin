import { getTransactions } from "@/lib/services/transactions";
import { Customer, Supplier } from "@/types";
import { where } from "firebase/firestore";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export const downloadCustomerLedger = async (customer: Customer) => {
  if (!customer.id) return;
  const doc = new jsPDF();
  doc.setFontSize(20);
  doc.text("Customer Ledger", 14, 20);
  
  doc.setFontSize(12);
  doc.text(`Customer: ${customer.name} ${customer.companyName ? `(${customer.companyName})` : ''}`, 14, 30);
  doc.text(`Phone: ${customer.phone}`, 14, 38);
  if (customer.email) doc.text(`Email: ${customer.email}`, 14, 46);
  
  doc.text(`Total Billed: Rs. ${customer.totalOwed.toLocaleString()}`, 130, 30);
  doc.text(`Total Paid: Rs. ${customer.totalPaid.toLocaleString()}`, 130, 38);
  doc.text(`Current Due: Rs. ${customer.pendingBalance.toLocaleString()}`, 130, 46);

  // Fetch all transactions for this customer
  const transactions = await getTransactions([where("customerId", "==", customer.id)]);
  
  let runningBalance = 0; // Negative means they owe us (debit for them, credit for us, wait. "totalOwed" is debit. When we sell, we debit their ledger. When they pay, we credit.)
  // Actually, standard accounting:
  // Invoice -> increases their balance (they owe us more) -> positive
  // Payment -> decreases their balance -> negative

  const rows = transactions.map(t => {
    let debit = 0;
    let credit = 0;
    
    // If it's a sale/invoice, it increases what they owe us
    if (t.sourceType === "sale" || t.sourceType === "invoice") {
      debit = t.amount;
      runningBalance += debit;
    } 
    // If it's a payment or return, it decreases what they owe us
    else if (t.sourceType === "payment" || t.sourceType === "return" || t.type === "credit") {
      credit = t.amount;
      runningBalance -= credit;
    }

    return [
      new Date(t.createdAt).toLocaleDateString(),
      t.sourceType.toUpperCase(),
      t.reference || "-",
      debit > 0 ? debit.toLocaleString() : "-",
      credit > 0 ? credit.toLocaleString() : "-",
      runningBalance.toLocaleString()
    ];
  });

  autoTable(doc, {
    startY: 55,
    head: [['Date', 'Type', 'Ref', 'Debit (Invoice)', 'Credit (Payment)', 'Running Balance']],
    body: rows,
  });

  doc.save(`Ledger_${customer.name.replace(/\s+/g, '_')}.pdf`);
};

export const downloadSupplierLedger = async (supplier: Supplier) => {
  if (!supplier.id) return;
  const doc = new jsPDF();
  doc.setFontSize(20);
  doc.text("Supplier Ledger", 14, 20);
  
  doc.setFontSize(12);
  doc.text(`Supplier: ${supplier.name} ${supplier.companyName ? `(${supplier.companyName})` : ''}`, 14, 30);
  doc.text(`Phone: ${supplier.phone}`, 14, 38);
  if (supplier.email) doc.text(`Email: ${supplier.email}`, 14, 46);
  
  doc.text(`Total Billed: Rs. ${supplier.totalBilled.toLocaleString()}`, 130, 30);
  doc.text(`Total Paid: Rs. ${supplier.totalPaid.toLocaleString()}`, 130, 38);
  doc.text(`Current Due: Rs. ${supplier.pendingBalance.toLocaleString()}`, 130, 46);

  // Fetch all transactions for this supplier
  const transactions = await getTransactions([where("supplierId", "==", supplier.id)]);
  
  let runningBalance = 0; 
  // Purchase -> increases what we owe them -> Credit their ledger
  // Payment -> decreases what we owe them -> Debit their ledger

  const rows = transactions.map(t => {
    let debit = 0;
    let credit = 0;
    
    if (t.sourceType === "purchase") {
      credit = t.amount;
      runningBalance += credit;
    } else if (t.sourceType === "payment" || t.sourceType === "return" || t.type === "debit") {
      debit = t.amount;
      runningBalance -= debit;
    }

    return [
      new Date(t.createdAt).toLocaleDateString(),
      t.sourceType.toUpperCase(),
      t.reference || "-",
      debit > 0 ? debit.toLocaleString() : "-",
      credit > 0 ? credit.toLocaleString() : "-",
      runningBalance.toLocaleString()
    ];
  });

  autoTable(doc, {
    startY: 55,
    head: [['Date', 'Type', 'Ref', 'Debit (Payment)', 'Credit (Purchase)', 'Running Balance']],
    body: rows,
  });

  doc.save(`Ledger_${supplier.name.replace(/\s+/g, '_')}.pdf`);
};
