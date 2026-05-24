/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { InvoiceRecord } from "../types";
import { saveAs } from "file-saver";
import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
import JSZip from "jszip";

/**
 * Format currency value
 */
const formatValue = (amount: number, currency: string) => {
  const symbol = currency === "USD" ? "$" : "₹";
  return `${symbol}${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

/**
 * Elegant and robust file downloader that falls back to native HTML anchor logic
 * if third-party libraries like file-saver fail due to sandbox/iframe restrictions.
 */
const saveFile = (blob: Blob, filename: string) => {
  try {
    saveAs(blob, filename);
  } catch (err) {
    console.warn("saveAs failed, falling back to anchor tag creation", err);
    try {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 150);
    } catch (fallbackErr) {
      console.error("In-browser anchor fallback also failed:", fallbackErr);
    }
  }
};

/**
 * EXPORT 1: Export to JSON format
 */
export const exportToJSON = (invoice: InvoiceRecord) => {
  try {
    const jsonString = JSON.stringify(invoice, null, 2);
    const blob = new Blob([jsonString], { type: "application/json;charset=utf-8" });
    const cleanFileName = (invoice.fileName || "extracted_invoice.png").replace(/\.[^/.]+$/, "");
    saveFile(blob, `${cleanFileName}_data.json`);
    return true;
  } catch (error) {
    console.error("Error exporting to JSON:", error);
    return false;
  }
};

/**
 * EXPORT 2: Export to Excel (multiple sheets)
 */
export const exportToExcel = (invoice: InvoiceRecord) => {
  try {
    const wb = XLSX.utils.book_new();

    // 1. Overview Sheet Data
    const overviewData = [
      ["SmartInvoice AI — Extraction Summary Report", ""],
      ["", ""],
      ["METADATA", ""],
      ["Record ID", invoice.id],
      ["Original File Name", invoice.fileName],
      ["File Size", invoice.fileSize],
      ["OCR Extraction Confidence", `${invoice.confidenceScore}%`],
      ["Status", invoice.status],
      ["Extracted Timestamp", invoice.uploadedAt],
      ["", ""],
      ["INVOICE KEY DETAILS", ""],
      ["Invoice Number", invoice.invoiceNumber],
      ["Invoice Date", invoice.invoiceDate],
      ["Due Date", invoice.dueDate],
      ["PO Reference Number", invoice.poNumber],
      ["Currency", invoice.currency],
      ["", ""],
      ["SENDER INFO (VENDOR)", ""],
      ["Vendor Name", invoice.vendorName],
      ["Tax ID / GSTIN", invoice.vendorTaxId],
      ["Email Address", invoice.vendorEmail],
      ["Contact Phone", invoice.vendorPhone],
      ["Address", invoice.vendorAddress],
      ["", ""],
      ["RECEIVER INFO (CUSTOMER)", ""],
      ["Customer Name", invoice.customerName],
      ["Tax ID / GSTIN", invoice.customerTaxId],
      ["Email Address", invoice.customerEmail],
      ["Contact Phone", invoice.customerPhone],
      ["Address", invoice.customerAddress],
      ["", ""],
      ["FINANCIAL CALCULATIONS", ""],
      ["Subtotal", formatValue(invoice.subtotal, invoice.currency)],
      ["Tax Rate", `${invoice.taxRate}%`],
      ["Tax Amount", formatValue(invoice.taxAmount, invoice.currency)],
      ["Discount", formatValue(invoice.discount, invoice.currency)],
      ["Grand Total", formatValue(invoice.total, invoice.currency)]
    ];

    const wsOverview = XLSX.utils.aoa_to_sheet(overviewData);
    XLSX.utils.book_append_sheet(wb, wsOverview, "Invoice Summary");

    // 2. Line Items Sheet Data
    const itemHeader = [["Item ID", "Description / Product Name", "Quantity", "Unit Price", "Tax Rate (%)", "Total Amount"]];
    const itemRows = invoice.lineItems.map(item => [
      item.id,
      item.description,
      item.quantity,
      item.unitPrice,
      item.taxRate,
      invoice.vendorName.includes("Pacific") ? item.total : item.total
    ]);
    const wsLineItems = XLSX.utils.aoa_to_sheet([...itemHeader, ...itemRows]);
    XLSX.utils.book_append_sheet(wb, wsLineItems, "Line Items");

    // 3. Layout Coordinates Sheet Data
    const layoutHeader = [["Box ID", "Type", "Bounding Tag Label", "X Coord (%)", "Y Coord (%)", "Width (%)", "Height (%)", "Inferred Content"]];
    const layoutRows = invoice.layoutBoxes.map(box => [
      box.id,
      box.type,
      box.label,
      box.x,
      box.y,
      box.width,
      box.height,
      box.content || "N/A"
    ]);
    const wsLayout = XLSX.utils.aoa_to_sheet([...layoutHeader, ...layoutRows]);
    XLSX.utils.book_append_sheet(wb, wsLayout, "Layout Mapping");

    // Write file
    const activeXLSX = (XLSX.write ? XLSX : (XLSX as any).default) || XLSX;
    const excelBuffer = activeXLSX.write(wb, { bookType: "xlsx", type: "array" });
    const blob = new Blob([excelBuffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const cleanFileName = (invoice.fileName || "extracted_invoice.png").replace(/\.[^/.]+$/, "");
    saveFile(blob, `${cleanFileName}_data.xlsx`);
    return true;
  } catch (error) {
    console.error("Error exporting to Excel:", error);
    return false;
  }
};

/**
 * EXPORT 3: Generate PDF Document
 */
export const generatePdfBlob = (invoice: InvoiceRecord): jsPDF => {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4"
  });

  // Theme Colors
  const primaryColor = [37, 99, 235]; // #2563eb Blue
  const secondaryColor = [30, 41, 59]; // #1e293b Slate
  const lightGrey = [248, 250, 252]; // #f8fafc Grey background
  const textGrey = [100, 116, 139]; // #64748b secondary text

  // Header Banner
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(0, 0, 210, 40, "F");

  // App Logo & Header Texts
  doc.setTextColor(255, 255, 255);
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(22);
  doc.text("SmartInvoice AI", 15, 18);
  doc.setFont("Helvetica", "normal");
  doc.setFontSize(10);
  doc.text("STRUCTURED DOCUMENT PARSING & LAYOUT IDP MIGRATION", 15, 25);
  doc.text(`Confidence Rating: ${invoice.confidenceScore}%`, 15, 32);

  // Invoice Code on top right
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(14);
  doc.text("EXTRACTION REPORT", 130, 18);
  doc.setFont("Helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`ID: ${invoice.id.toUpperCase()}`, 130, 25);
  doc.text(`Processed: ${invoice.uploadedAt}`, 130, 30);

  // Left Column - Vendor Details
  doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(11);
  doc.text("1. SENDER (VENDOR) INFORMATION", 15, 52);
  doc.line(15, 54, 100, 54);

  doc.setFontSize(9);
  doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
  doc.setFont("Helvetica", "bold");
  doc.text(invoice.vendorName, 15, 60);

  doc.setFont("Helvetica", "normal");
  doc.setTextColor(textGrey[0], textGrey[1], textGrey[2]);
  doc.text(`Tax ID: ${invoice.vendorTaxId}`, 15, 65);
  doc.text(`Email: ${invoice.vendorEmail}`, 15, 70);
  doc.text(`Phone: ${invoice.vendorPhone}`, 15, 75);
  
  // Wrap address text elegantly
  const vendorAddrLines = doc.splitTextToSize(invoice.vendorAddress, 80);
  doc.text("Address:", 15, 80);
  doc.text(vendorAddrLines, 15, 84);

  // Right Column - Customer & Invoice Meta Details
  doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(11);
  doc.text("2. RECEIVER CUSTOMER & METADATA", 115, 52);
  doc.line(115, 54, 195, 54);

  // Invoice Details card
  doc.setFillColor(lightGrey[0], lightGrey[1], lightGrey[2]);
  doc.rect(115, 58, 80, 24, "F");
  doc.setFontSize(9);
  doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
  doc.setFont("Helvetica", "bold");
  doc.text(`Invoice No: ${invoice.invoiceNumber}`, 118, 63);
  doc.setFont("Helvetica", "normal");
  doc.text(`Date of Issue: ${invoice.invoiceDate}`, 118, 68);
  doc.text(`Payment Due: ${invoice.dueDate}`, 118, 73);
  doc.text(`PO Reference: ${invoice.poNumber}`, 118, 78);

  // Customer bill instructions
  doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
  doc.setFont("Helvetica", "bold");
  doc.text("DELIVERY & BILLING TO:", 115, 88);
  doc.setFont("Helvetica", "normal");
  doc.setTextColor(textGrey[0], textGrey[1], textGrey[2]);
  doc.text(invoice.customerName, 115, 93);
  doc.text(`Tax ID: ${invoice.customerTaxId}`, 115, 98);
  const customerAddressLines = doc.splitTextToSize(invoice.customerAddress, 80);
  doc.text(customerAddressLines, 115, 103);

  // Table - Line Items Title
  doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(11);
  doc.text("3. EXTRACTED LINE ITEMS GRID", 15, 122);
  doc.line(15, 124, 195, 124);

  // Draw table header
  doc.setFillColor(30, 41, 59);
  doc.rect(15, 128, 180, 8, "F");
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.setFont("Helvetica", "bold");
  doc.text("Description / Extracted Content Details", 18, 133);
  doc.text("Qty", 125, 133);
  doc.text("Unit Price", 145, 133);
  doc.text("Tax", 170, 133);
  doc.text("Total", 183, 133);

  // Line Items List
  let currentY = 136;
  doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
  doc.setFont("Helvetica", "normal");

  invoice.lineItems.forEach((item, index) => {
    // Zebra row backgrounds
    if (index % 2 === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(15, currentY, 180, 8, "F");
    }
    
    doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    const maxDescWidth = 100;
    const descLines = doc.splitTextToSize(item.description, maxDescWidth);
    doc.text(descLines, 18, currentY + 5);

    doc.text(item.quantity.toString(), 125, currentY + 5);
    doc.text(formatValue(item.unitPrice, invoice.currency), 145, currentY + 5);
    doc.text(`${item.taxRate}%`, 170, currentY + 5);
    doc.text(formatValue(item.total, invoice.currency), 183, currentY + 5);

    // Calculate dynamic row height increment based on text wraps
    const rowHeight = Math.max(8, descLines.length * 4.5 + 2);
    currentY += rowHeight;
  });

  // Invoice calculations Summary
  currentY += 4;
  doc.setDrawColor(226, 232, 240);
  doc.line(15, currentY, 195, currentY);
  currentY += 6;

  doc.setFont("Helvetica", "bold");
  doc.text("LAYOUT ANALYSIS RESULTS:", 15, currentY);
  doc.setFont("Helvetica", "normal");
  doc.setTextColor(textGrey[0], textGrey[1], textGrey[2]);
  doc.text(`- Distinct Layout Regions Identified: ${invoice.layoutBoxes.length}`, 15, currentY + 5);
  doc.text(`- Core Signature Extracted: ${invoice.extractedImages.signature ? "Yes (Verified)" : "No"}`, 15, currentY + 10);
  doc.text(`- Company Icon/Logo Box: ${invoice.extractedImages.logo ? "Yes" : "No"}`, 15, currentY + 15);
  doc.text(`- Endorsement Stamp: ${invoice.extractedImages.stamp ? "Yes" : "No"}`, 15, currentY + 20);

  // Summary Table details on right side
  doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
  doc.setFont("Helvetica", "normal");
  doc.text("Subtotal:", 135, currentY);
  doc.text(formatValue(invoice.subtotal, invoice.currency), 175, currentY);

  doc.text(`Tax (${invoice.taxRate}%):`, 135, currentY + 5);
  doc.text(formatValue(invoice.taxAmount, invoice.currency), 175, currentY + 5);

  doc.text("Discount:", 135, currentY + 10);
  doc.text(formatValue(invoice.discount, invoice.currency), 175, currentY + 10);

  // Grand Total emphasis
  doc.setFillColor(37, 99, 235);
  doc.rect(130, currentY + 13, 65, 8, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("Helvetica", "bold");
  doc.text("Grand Total:", 135, currentY + 18.5);
  doc.text(formatValue(invoice.total, invoice.currency), 168, currentY + 18.5);

  // Footer terms
  doc.setTextColor(148, 163, 184); // #94a3b8 text
  doc.setFontSize(8);
  doc.setFont("Helvetica", "normal");
  doc.text("Disclaimer: This report showcases a computer vision OCR extraction and coordinate map representation from SmartInvoice AI.", 15, 280);
  doc.text("This PDF file was dynamically synthesized. No data was leaked. Secure local storage sandbox.", 15, 284);

  return doc;
};

/**
 * EXPORT 4: Export PDF directly for download
 */
export const exportToPdf = (invoice: InvoiceRecord) => {
  try {
    const doc = generatePdfBlob(invoice);
    const cleanFileName = (invoice.fileName || "extracted_invoice.png").replace(/\.[^/.]+$/, "");
    try {
      doc.save(`${cleanFileName}_report.pdf`);
    } catch (saveError) {
      console.warn("jsPDF save failed, falling back to blob saveFile", saveError);
      const pdfBlob = doc.output("blob");
      saveFile(pdfBlob, `${cleanFileName}_report.pdf`);
    }
    return true;
  } catch (error) {
    console.error("Error exporting to PDF:", error);
    return false;
  }
};

/**
 * EXPORT 5: Create a ZIP Archive combining all media, JSON, Excel, and PDF
 */
export const exportToZip = async (invoice: InvoiceRecord) => {
  try {
    const zip = new JSZip();
    const cleanFileName = (invoice.fileName || "extracted_invoice.png").replace(/\.[^/.]+$/, "");

    // 1. JSON
    const jsonString = JSON.stringify(invoice, null, 2);
    zip.file(`${cleanFileName}_data.json`, jsonString);

    // 2. Excel
    const wb = XLSX.utils.book_new();
    const overviewData = [
      ["SmartInvoice AI — Dynamic Invoice Layout Extraction Data"],
      [],
      ["Invoice Ref", invoice.invoiceNumber],
      ["Date", invoice.invoiceDate],
      ["Total", formatValue(invoice.total, invoice.currency)],
      ["Confidence score", `${invoice.confidenceScore}%`],
      ["Vendor Name", invoice.vendorName]
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(overviewData), "Summary");
    
    const itemsHeader = [["Description", "Quantity", "Unit Price", "Total"]];
    const itemsRows = invoice.lineItems.map(item => [item.description, item.quantity, item.unitPrice, item.total]);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([...itemsHeader, ...itemsRows]), "LineItems");

    const activeXLSX = (XLSX.write ? XLSX : (XLSX as any).default) || XLSX;
    const excelBuffer = activeXLSX.write(wb, { bookType: "xlsx", type: "array" });
    zip.file(`${cleanFileName}_data.xlsx`, excelBuffer);

    // 3. PDF Report
    const pdfDoc = generatePdfBlob(invoice);
    const pdfArrayBuffer = pdfDoc.output("arraybuffer");
    zip.file(`${cleanFileName}_report.pdf`, pdfArrayBuffer);

    // 4. Extracted Assets Index metadata text
    const assetsText = `Extracted Logo: ${invoice.extractedImages.logo || "None"}\nExtracted Signature: ${invoice.extractedImages.signature || "None"}\nExtracted Stamp: ${invoice.extractedImages.stamp || "None"}\n`;
    zip.file("extracted_visual_anchors.txt", assetsText);

    // Generate zip
    const zipBlob = await zip.generateAsync({ type: "blob" });
    saveFile(zipBlob, `${cleanFileName}_package.zip`);
    return true;
  } catch (error) {
    console.error("Error creating ZIP archive:", error);
    return false;
  }
};
