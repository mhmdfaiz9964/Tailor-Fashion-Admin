import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface AutoTableDoc extends jsPDF {
  lastAutoTable: { finalY: number };
}

export interface StatementEntry {
  date: string;
  type: string;
  reference: string;
  description: string;
  debit: number; // Charges / Invoiced
  credit: number; // Payments / Returns
  runningBalance: number;
}

export interface StatementParty {
  id?: string;
  name: string;
  companyName?: string;
  phone?: string;
  email?: string;
  address?: string;
  partyType: "customer" | "supplier";
  totalBilled: number;
  totalPaid: number;
  pendingBalance: number;
}

export function generateStatementPdf(
  party: StatementParty,
  entries: StatementEntry[],
  dateRangeLabel?: string,
  showCompanyHeader: boolean = false
) {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const isCustomer = party.partyType === "customer";
  const statementTitle = isCustomer ? "CUSTOMER STATEMENT OF ACCOUNT" : "SUPPLIER STATEMENT OF ACCOUNT";
  const primaryColor: [number, number, number] = isCustomer ? [0, 75, 33] : [30, 58, 138]; // Green for customer, Indigo for supplier
  const darkSlate: [number, number, number] = [30, 41, 59];
  const statementDate = new Date().toLocaleDateString("en-GB");

  let startTableY = 44;

  if (showCompanyHeader) {
    // Mode 1: Header Box Enabled
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.rect(14, 14, 182, 24, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(255, 255, 255);
    doc.text("TAILOR FASHION", 20, 24);

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text("Trimming Store & Wholesale Garment Accessories", 20, 30);
    doc.text("Colombo, Sri Lanka | Phone: +94 77 000 0000", 20, 34);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text(statementTitle, 190, 24, { align: "right" });
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(`Generated: ${statementDate}`, 190, 31, { align: "right" });
    if (dateRangeLabel) {
      doc.text(`Period: ${dateRangeLabel}`, 190, 35, { align: "right" });
    }
    startTableY = 44;
  } else {
    // Mode 2: Clean Letterhead (Company Info Disabled)
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text(statementTitle, 105, 36, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(darkSlate[0], darkSlate[1], darkSlate[2]);
    const subtitle = dateRangeLabel
      ? `Generated: ${statementDate}   |   Period: ${dateRangeLabel}`
      : `Generated: ${statementDate}`;
    doc.text(subtitle, 105, 42, { align: "center" });

    doc.setDrawColor(200, 205, 215);
    doc.line(14, 46, 196, 46);
    startTableY = 50;
  }

  // Party Info & Summary Cards
  const displayName = party.companyName ? `${party.companyName} (${party.name})` : party.name;
  autoTable(doc, {
    startY: startTableY,
    theme: "plain",
    styles: { fontSize: 8.5, cellPadding: 2 },
    body: [
      [
        { content: isCustomer ? "CUSTOMER DETAILS:" : "SUPPLIER DETAILS:", styles: { fontStyle: "bold", textColor: primaryColor } },
        { content: "ACCOUNT FINANCIAL SUMMARY:", styles: { fontStyle: "bold", textColor: darkSlate } },
      ],
      [
        { content: `Name: ${displayName}\nPhone: ${party.phone || "N/A"}\nEmail: ${party.email || "N/A"}\nAddress: ${party.address || "N/A"}` },
        {
          content: `Total ${isCustomer ? "Billed" : "Purchased"}: Rs. ${party.totalBilled.toLocaleString(undefined, { minimumFractionDigits: 2 })}\n` +
            `Total Paid: Rs. ${party.totalPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}\n` +
            `Current Balance Due: Rs. ${party.pendingBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
          styles: { fontStyle: "bold" },
        },
      ],
    ],
  });

  // Chronological Table
  const tableRows = entries.map((e) => [
    e.date,
    e.type,
    e.reference,
    e.description,
    e.debit > 0 ? `Rs. ${e.debit.toLocaleString()}` : "-",
    e.credit > 0 ? `Rs. ${e.credit.toLocaleString()}` : "-",
    `Rs. ${e.runningBalance.toLocaleString()}`,
  ]);

  autoTable(doc, {
    startY: (doc as unknown as AutoTableDoc).lastAutoTable.finalY + 4,
    head: [["Date", "Type", "Ref / Doc #", "Description", isCustomer ? "Debit (Billed)" : "Debit (Paid)", isCustomer ? "Credit (Paid)" : "Credit (Billed)", "Balance Due"]],
    body: tableRows.length > 0 ? tableRows : [["-", "-", "-", "No recorded transactions found in this period", "-", "-", "-"]],
    theme: "striped",
    headStyles: {
      fillColor: primaryColor as [number, number, number],
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: "bold",
    },
    styles: {
      fontSize: 7.5,
      cellPadding: 2,
      overflow: "linebreak",
    },
    columnStyles: {
      0: { cellWidth: 20 },
      1: { cellWidth: 22 },
      2: { cellWidth: 25 },
      3: { cellWidth: 45 },
      4: { cellWidth: 23, halign: "right" },
      5: { cellWidth: 23, halign: "right" },
      6: { cellWidth: 24, halign: "right", fontStyle: "bold" },
    },
  });

  // Summary at bottom of table
  const finalY = (doc as unknown as AutoTableDoc).lastAutoTable.finalY + 6;
  doc.setFillColor(245, 247, 250);
  doc.rect(14, finalY, 182, 16, "F");
  doc.setDrawColor(210, 215, 225);
  doc.rect(14, finalY, 182, 16, "D");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(darkSlate[0], darkSlate[1], darkSlate[2]);
  doc.text(`TOTAL OUTSTANDING BALANCE:`, 20, finalY + 10);

  doc.setFontSize(12);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text(`Rs. ${party.pendingBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}`, 190, finalY + 10, { align: "right" });

  // Signatures / Stamp
  const sigY = finalY + 28;
  if (sigY < 270) {
    doc.setDrawColor(180, 190, 205);
    doc.line(20, sigY + 14, 75, sigY + 14);
    doc.line(130, sigY + 14, 185, sigY + 14);

    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(darkSlate[0], darkSlate[1], darkSlate[2]);
    doc.text("TAILOR FASHION ACCOUNTS", 47, sigY + 18, { align: "center" });
    doc.text(isCustomer ? "CUSTOMER CONFIRMATION" : "SUPPLIER CONFIRMATION", 157, sigY + 18, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(150, 155, 165);
    doc.text("Authorized Signature & Stamp", 47, sigY + 22, { align: "center" });
    doc.text("Signature & Acceptance", 157, sigY + 22, { align: "center" });
  }

  // Footer
  doc.setFontSize(7);
  doc.setTextColor(160, 160, 170);
  doc.text(
    `This statement is an official accounting record. Please report any discrepancies within 7 days.`,
    105,
    287,
    { align: "center" }
  );

  doc.save(`${party.partyType}_Statement_${party.name.replace(/[^a-zA-Z0-9]/g, "_")}_${new Date().toISOString().split("T")[0]}.pdf`);
}
