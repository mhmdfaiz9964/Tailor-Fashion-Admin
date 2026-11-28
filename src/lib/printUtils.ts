"use client";

import html2canvas from "html2canvas";
import jsPDF from "jspdf";

/**
 * Isolated print utility that mounts ONLY the target HTML into an isolated invisible iframe,
 * attaches all compiled Tailwind / application CSS stylesheets, applies page media rules,
 * and calls the native print dialog.
 * 
 * This completely isolates the print job:
 * - NO web page background, navbar, sidebar, or admin tables are printed.
 * - For "thermal": sets 80mm continuous roll receipt width with zero margins.
 * - For "a4": sets standard A4 portrait sheet (210mm x 297mm) with balanced margins.
 */
export function printIsolatedElement(contentHtml: string, pageType: "a4" | "thermal" = "a4", title = "Invoice") {
  if (typeof window === "undefined") return;

  // 1. Clean up any existing print iframe
  const existingFrame = document.getElementById("agy-isolated-print-iframe");
  if (existingFrame) {
    existingFrame.remove();
  }

  // 2. Create invisible iframe
  const iframe = document.createElement("iframe");
  iframe.id = "agy-isolated-print-iframe";
  iframe.style.position = "fixed";
  iframe.style.right = "100%";
  iframe.style.bottom = "100%";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) return;

  // Gather all active stylesheets from the current document
  const styleNodes = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
    .map((el) => el.outerHTML)
    .join("\n");

  const pageCss = pageType === "thermal"
    ? `
      @page {
        size: 80mm auto;
        margin: 0;
      }
      html, body {
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
        color: #000000 !important;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Courier New", monospace !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      .thermal-container {
        width: 78mm !important;
        max-width: 78mm !important;
        margin: 0 auto !important;
        padding: 3mm 2mm !important;
      }
      * {
        box-sizing: border-box !important;
      }
    `
    : `
      @page {
        size: A4 portrait;
        margin: 8mm 8mm 10mm 8mm;
      }
      html, body {
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
        color: #0f172a !important;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      .a4-container {
        width: 100% !important;
        max-width: 210mm !important;
        margin: 0 auto !important;
        padding: 0 !important;
      }
      * {
        box-sizing: border-box !important;
      }
    `;

  doc.open();
  doc.write(`
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>${title}</title>
        ${styleNodes}
        <style>
          ${pageCss}
        </style>
      </head>
      <body>
        <div class="${pageType === "thermal" ? "thermal-container" : "a4-container"}">
          ${contentHtml}
        </div>
      </body>
    </html>
  `);
  doc.close();

  // Allow styles to register then trigger print
  setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch (e) {
      console.error("Isolated print error:", e);
    }
  }, 450);
}

/**
 * Downloads a clean A4 PDF of the provided HTML element
 */
export async function downloadA4InvoicePDF(element: HTMLElement, filename = "Invoice.pdf") {
  try {
    const canvas = await html2canvas(element, {
      scale: 2.5,
      useCORS: true,
      backgroundColor: "#ffffff",
      logging: false,
    });
    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF("p", "mm", "a4");
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = pageWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;

    while (heightLeft > 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }

    pdf.save(filename.endsWith(".pdf") ? filename : `${filename}.pdf`);
    return true;
  } catch (err) {
    console.error("Failed to generate A4 PDF:", err);
    throw err;
  }
}

/**
 * Downloads a clean thermal receipt PDF calibrated to 80mm width
 */
export async function downloadThermalReceiptPDF(element: HTMLElement, filename = "Receipt.pdf") {
  try {
    const canvas = await html2canvas(element, {
      scale: 2.5,
      useCORS: true,
      backgroundColor: "#ffffff",
      logging: false,
    });
    const imgData = canvas.toDataURL("image/png");
    const receiptWidthMm = 80;
    const receiptHeightMm = Math.max(90, (canvas.height * receiptWidthMm) / canvas.width);

    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: [receiptWidthMm, receiptHeightMm],
    });

    pdf.addImage(imgData, "PNG", 0, 0, receiptWidthMm, receiptHeightMm);
    pdf.save(filename.endsWith(".pdf") ? filename : `${filename}.pdf`);
    return true;
  } catch (err) {
    console.error("Failed to generate Thermal PDF:", err);
    throw err;
  }
}
