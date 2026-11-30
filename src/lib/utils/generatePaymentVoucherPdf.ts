import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Payment } from "@/types";
import { numberToWords } from "./numberToWords";

interface AutoTableDoc extends jsPDF {
  lastAutoTable: { finalY: number };
}

export function generatePaymentVoucherPdf(
  payment: Payment,
  bankAccountName?: string,
  showCompanyHeader: boolean = false
) {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const isPaymentIn = payment.paymentType === "in" || (!payment.paymentType && payment.partyType === "customer");
  const voucherType = isPaymentIn ? "RECEIPT VOUCHER (PAYMENT IN)" : "PAYMENT VOUCHER (PAYMENT OUT)";
  const voucherNo = `VOUC-${payment.id?.slice(-8).toUpperCase() || "NEW"}`;
  const paymentDate = payment.paymentDate ? new Date(payment.paymentDate).toLocaleDateString("en-GB") : new Date().toLocaleDateString("en-GB");
  const amount = Number(payment.amount) || 0;
  const amountWords = numberToWords(amount);

  // Colors
  const primaryColor: [number, number, number] = isPaymentIn ? [0, 75, 33] : [180, 30, 45]; // Emerald or Ruby
  const darkSlate: [number, number, number] = [30, 41, 59];
  const lightGrey: [number, number, number] = [241, 245, 249];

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
    doc.text("Colombo, Sri Lanka | Official Proof of Payment", 20, 34);

    // Voucher Title Badge on right
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(voucherType, 190, 24, { align: "right" });
    doc.setFontSize(10);
    doc.text(`No: ${voucherNo}`, 190, 31, { align: "right" });
    startTableY = 44;
  } else {
    // Mode 2: Pre-printed Physical Letterhead Stationery (Company Info Disabled)
    // Clean blank space left at top (0-30mm) for physical header
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text(voucherType, 105, 36, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(darkSlate[0], darkSlate[1], darkSlate[2]);
    doc.text(`Voucher No: ${voucherNo}   |   Date: ${paymentDate}`, 105, 42, { align: "center" });

    // Underline divider
    doc.setDrawColor(200, 205, 215);
    doc.line(14, 46, 196, 46);
    startTableY = 50;
  }

  // Metadata Table
  autoTable(doc, {
    startY: startTableY,
    theme: "plain",
    styles: { fontSize: 9, cellPadding: 2.5 },
    body: [
      [
        { content: "Voucher Number:", styles: { fontStyle: "bold", textColor: darkSlate, cellWidth: 35 } },
        { content: voucherNo, styles: { cellWidth: 55 } },
        { content: "Payment Date:", styles: { fontStyle: "bold", textColor: darkSlate, cellWidth: 35 } },
        { content: paymentDate, styles: { cellWidth: 55 } },
      ],
      [
        { content: "Party Name:", styles: { fontStyle: "bold", textColor: darkSlate } },
        { content: payment.partyName || "General", styles: { fontStyle: "bold", textColor: primaryColor } },
        { content: "Category / Purpose:", styles: { fontStyle: "bold", textColor: darkSlate } },
        { content: payment.category || (isPaymentIn ? "Customer Settlement" : "Supplier Bill Payment") },
      ],
      [
        { content: "Party Type:", styles: { fontStyle: "bold", textColor: darkSlate } },
        { content: (payment.partyType || "Customer").toUpperCase() },
        { content: "Transaction Ref:", styles: { fontStyle: "bold", textColor: darkSlate } },
        { content: payment.reference || "N/A" },
      ],
      [
        { content: "Payment Method:", styles: { fontStyle: "bold", textColor: darkSlate } },
        { content: (payment.paymentMethod || "cash").toUpperCase() },
        { content: "Related Document:", styles: { fontStyle: "bold", textColor: darkSlate } },
        { content: payment.invoiceId ? `Invoice #${payment.invoiceId}` : payment.purchaseId ? `Bill #${payment.purchaseId}` : "Direct Payment" },
      ],
    ],
  });

  // Cheque / Bank Details if applicable
  const hasExtraMethodDetails = payment.paymentMethod === "cheque" || payment.paymentMethod === "bank";
  if (hasExtraMethodDetails) {
    const methodRows: Array<Array<{ content: string; styles?: { fontStyle?: "bold" | "normal" } }>> = [];
    if (payment.paymentMethod === "cheque") {
      methodRows.push([
        { content: "Cheque Number:", styles: { fontStyle: "bold" } },
        { content: payment.chequeNumber || "N/A" },
        { content: "Cheque Status:", styles: { fontStyle: "bold" } },
        { content: "Recorded / In Process" },
      ]);
    }
    if (payment.paymentMethod === "bank") {
      methodRows.push([
        { content: "Bank Account:", styles: { fontStyle: "bold" } },
        { content: bankAccountName || "Designated Company Account" },
        { content: "Channel:", styles: { fontStyle: "bold" } },
        { content: "Direct Online Transfer / Deposit" },
      ]);
    }

    autoTable(doc, {
      startY: (doc as unknown as AutoTableDoc).lastAutoTable.finalY + 4,
      theme: "striped",
      styles: { fontSize: 8.5, cellPadding: 2 },
      body: methodRows,
    });
  }

  // Amount Highlight Box
  const amountY = (doc as unknown as AutoTableDoc).lastAutoTable.finalY + 8;
  doc.setFillColor(lightGrey[0], lightGrey[1], lightGrey[2]);
  doc.roundedRect(14, amountY, 182, 28, 2, 2, "F");
  doc.setDrawColor(200, 205, 215);
  doc.roundedRect(14, amountY, 182, 28, 2, 2, "D");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(darkSlate[0], darkSlate[1], darkSlate[2]);
  doc.text("TOTAL AMOUNT PAID:", 20, amountY + 8);

  doc.setFontSize(16);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text(`Rs. ${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 20, amountY + 16);

  doc.setFontSize(9);
  doc.setFont("helvetica", "italic");
  doc.setTextColor(80, 90, 105);
  doc.text(`Amount in Words: ${amountWords}`, 20, amountY + 23);

  // Remarks / Notes Box
  const notesY = amountY + 34;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(darkSlate[0], darkSlate[1], darkSlate[2]);
  doc.text("Notes / Narration:", 14, notesY);

  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 110, 125);
  const notesText = payment.note?.trim() || "No additional remarks. Payment recorded and ledger updated successfully.";
  const splitNotes = doc.splitTextToSize(notesText, 182);
  doc.text(splitNotes, 14, notesY + 5);

  // Signatures Section
  const sigY = notesY + 30;
  doc.setDrawColor(180, 190, 205);
  doc.line(18, sigY + 18, 65, sigY + 18);
  doc.line(80, sigY + 18, 128, sigY + 18);
  doc.line(142, sigY + 18, 190, sigY + 18);

  doc.setFontSize(8.5);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(darkSlate[0], darkSlate[1], darkSlate[2]);
  doc.text("PREPARED BY", 41, sigY + 23, { align: "center" });
  doc.text("CHECKED & VERIFIED", 104, sigY + 23, { align: "center" });
  doc.text("RECEIVED / AUTHORIZED BY", 166, sigY + 23, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(150, 155, 165);
  doc.text("Signature & Date", 41, sigY + 27, { align: "center" });
  doc.text("Accounts Department", 104, sigY + 27, { align: "center" });
  doc.text("Party / Payee Signature", 166, sigY + 27, { align: "center" });

  // Footer Disclaimer (Only if company header enabled)
  if (showCompanyHeader) {
    doc.setFontSize(7);
    doc.setTextColor(160, 160, 170);
    doc.text(
      "This is a system-generated payment voucher and serves as official proof of payment. For queries, contact Tailor Fashion Accounts.",
      105,
      285,
      { align: "center" }
    );
  }

  doc.save(`${voucherNo}_${payment.partyName?.replace(/[^a-zA-Z0-9]/g, "_") || "Payment"}.pdf`);
}
