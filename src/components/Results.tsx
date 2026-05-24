/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { InvoiceRecord, LayoutBox } from "../types";
import { 
  FileText, ArrowLeft, Download, Layers, Shield, FileSpreadsheet, 
  Archive, FileJson, CheckCircle2, Info, Hash, Award, RefreshCw 
} from "lucide-react";
import { exportToJSON, exportToExcel, exportToPdf, exportToZip } from "../utils/export";
import { formatUploadedAt } from "../utils/date";

interface ResultsProps {
  invoice: InvoiceRecord;
  onBack: () => void;
  onIncrementExport: () => void;
  onUpdateInvoice: (updated: InvoiceRecord) => void;
}

export default function Results({ invoice, onBack, onIncrementExport, onUpdateInvoice }: ResultsProps) {
  const [activeTab, setActiveTab] = useState<"fields" | "items" | "anchors" | "exports">("fields");
  const [showOverlay, setShowOverlay] = useState(true);
  const [hoveredBox, setHoveredBox] = useState<string | null>(null);

  const [editableInvoice, setEditableInvoice] = useState<InvoiceRecord>(invoice);

  useEffect(() => {
    setEditableInvoice(invoice);
  }, [invoice]);

  const updateInvoiceField = (field: keyof InvoiceRecord, value: any) => {
    const updated = { ...editableInvoice, [field]: value };
    
    // Recalculate totals
    if (field === "subtotal" || field === "taxRate" || field === "discount") {
      const sub = Number(updated.subtotal) || 0;
      const rate = Number(updated.taxRate) || 0;
      const disc = Number(updated.discount) || 0;
      updated.taxAmount = Math.round(sub * (rate / 100) * 100) / 100;
      updated.total = Math.round((sub + updated.taxAmount - disc) * 100) / 100;
    }
    
    setEditableInvoice(updated);
    onUpdateInvoice(updated);
  };

  const updateLineItem = (itemId: string, field: string, value: any) => {
    const updatedItems = editableInvoice.lineItems.map(item => {
      if (item.id === itemId) {
        const updatedItem = { ...item, [field]: value };
        if (field === "quantity" || field === "unitPrice") {
          const qty = Number(updatedItem.quantity) || 0;
          const price = Number(updatedItem.unitPrice) || 0;
          updatedItem.total = Number((qty * price).toFixed(2));
        }
        return updatedItem;
      }
      return item;
    });

    // Recompute subtotal, taxAmount, and total
    const subtotal = updatedItems.reduce((sum, item) => sum + item.total, 0);
    const taxRate = Number(editableInvoice.taxRate) || 0;
    const discount = Number(editableInvoice.discount) || 0;
    const taxAmount = Math.round(subtotal * (taxRate / 100) * 100) / 100;
    const total = Math.round((subtotal + taxAmount - discount) * 100) / 100;

    const updated = {
      ...editableInvoice,
      lineItems: updatedItems,
      subtotal,
      taxAmount,
      total
    };

    setEditableInvoice(updated);
    onUpdateInvoice(updated);
  };

  // Currency utility
  const formatCurrency = (val: any, currency: any) => {
    const symbol = currency === "USD" ? "$" : "₹";
    const num = typeof val === "number" ? val : parseFloat(val);
    if (isNaN(num)) return `${symbol}0.00`;
    return `${symbol}${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // Helper colors for layout elements
  const getBoxStyles = (type: string) => {
    switch (type) {
      case "logo":
        return "border-rose-500 bg-rose-500/10 text-rose-700 hover:bg-rose-500/20";
      case "signature":
        return "border-amber-500 bg-amber-500/10 text-amber-700 hover:bg-amber-500/20";
      case "stamp":
        return "border-violet-500 bg-violet-500/10 text-violet-700 hover:bg-violet-500/20";
      case "table":
        return "border-emerald-500 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20";
      default:
        return "border-blue-500 bg-blue-500/10 text-blue-700 hover:bg-blue-500/20";
    }
  };

  const getBadgeStyles = (type: string) => {
    switch (type) {
      case "logo":
        return "bg-rose-50 text-rose-700 border-rose-100";
      case "signature":
        return "bg-amber-50 text-amber-700 border-amber-100";
      case "stamp":
        return "bg-violet-50 text-violet-700 border-violet-100";
      case "table":
        return "bg-emerald-50 text-emerald-700 border-emerald-100";
      default:
        return "bg-blue-50 text-blue-700 border-blue-100";
    }
  };

  // Handle individual exports and aggregate statistic increment
  const triggerJSONExport = () => {
    const ok = exportToJSON(editableInvoice);
    if (ok) onIncrementExport();
  };

  const triggerExcelExport = () => {
    const ok = exportToExcel(editableInvoice);
    if (ok) onIncrementExport();
  };

  const triggerPDFExport = () => {
    const ok = exportToPdf(editableInvoice);
    if (ok) onIncrementExport();
  };

  const triggerZIPExport = () => {
    const ok = exportToZip(editableInvoice);
    if (ok) onIncrementExport();
  };

  return (
    <div className="flex-1 p-6 overflow-y-auto bg-slate-50/50 space-y-4">
      {/* HEADER ACTION RIBBON */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors bg-white px-3 py-1.5 rounded-lg border border-slate-200/80 shadow-3xs cursor-pointer"
        >
          <ArrowLeft size={13} />
          Back to Reports
        </button>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-100/60 px-2.5 py-1 rounded-lg">
            <CheckCircle2 size={13} className="text-emerald-600" />
            <span className="text-[11px] font-bold text-emerald-700 font-mono">PROCESSED OK</span>
          </div>
          <button
            onClick={triggerPDFExport}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-sm transition-all cursor-pointer"
          >
            <Download size={13} />
            Download PDF Report
          </button>
        </div>
      </div>

      {/* TWO COLUMN MASTER LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        
        {/* LEFT COLUMN: INTERACTIVE DOCUMENT MAP (60% Width) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-3xs overflow-hidden">
            
            {/* Header controls */}
            <div className="p-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2">
                <Layers size={14} className="text-blue-600" />
                <span className="font-semibold text-xs text-slate-700">
                  Interactive Document Analysis
                </span>
              </div>
              
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Overlay Coordinates</span>
                <button
                  onClick={() => setShowOverlay(!showOverlay)}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    showOverlay ? "bg-blue-600" : "bg-slate-200"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                      showOverlay ? "translate-x-4" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            </div>            {/* Original Preview Frame with Coordinates overlay */}
            <div className="p-6 bg-slate-150 flex items-center justify-center min-h-[500px]">
              {editableInvoice.fileUrl ? (
                /* 1. UPLOADED IMAGE DYNAMIC WRAPPER - Aspects are locked to avoid letterboxing misalignment */
                <div className="relative border border-slate-300 bg-white w-full max-w-lg shadow-lg rounded-sm overflow-hidden select-none">
                  <img
                    src={editableInvoice.fileUrl}
                    alt="Uploaded Invoice original preview"
                    className="w-full h-auto block pointer-events-none"
                    referrerPolicy="no-referrer"
                  />
                  
                  {/* Bounding Boxes Overlaid Exactly at Image Aspect Ratio */}
                  {showOverlay && editableInvoice.layoutBoxes.map((box) => (
                    <div
                      key={box.id}
                      onMouseEnter={() => setHoveredBox(box.id)}
                      onMouseLeave={() => setHoveredBox(null)}
                      style={{
                        left: `${box.x}%`,
                        top: `${box.y}%`,
                        width: `${box.width}%`,
                        height: `${box.height}%`
                      }}
                      className={`absolute border-2 rounded-sm transition-all duration-200 cursor-pointer flex items-start p-1 text-[8px] font-mono font-bold leading-none select-none overflow-hidden ${getBoxStyles(
                        box.type
                      )} ${
                        hoveredBox === box.id ? "scale-[1.01] ring-2 ring-blue-400 z-30" : "z-20"
                      }`}
                    >
                      <span className="bg-white/90 shadow-2xs border border-inherit px-1 py-[1.5px] rounded-xs inline-block text-[7px] select-none truncate">
                        {box.label}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                /* 2. DEMO CLANDESTINE SKELETON WRAPPER - Matches standard A4 Aspect ratio [1/1.41] */
                <div className="relative border border-slate-300 bg-white w-full max-w-lg aspect-[1/1.41] shadow-lg rounded-sm overflow-hidden select-none">
                  <div className="p-8 h-full bg-white text-[9px] text-slate-400 font-sans flex flex-col justify-between">
                    <div>
                      {/* Logo Area */}
                      <div className="flex justify-between items-start mb-8">
                        <div className="space-y-1">
                          <div className="text-xs font-extrabold text-slate-800 font-display">
                            {editableInvoice.extractedImages.logo || "LOGO AREA"}
                          </div>
                          <div>Address Segment Box</div>
                          <div>Tax License Code Registered</div>
                        </div>
                        <div className="text-right space-y-1">
                          <div className="text-sm font-extrabold text-slate-800">INVOICE</div>
                          <div>Ref Code: {editableInvoice.invoiceNumber}</div>
                          <div>Date: {editableInvoice.invoiceDate}</div>
                        </div>
                      </div>
 
                      {/* Info layout columns */}
                      <div className="grid grid-cols-2 gap-4 mb-8">
                        <div className="p-3 bg-slate-50/50 rounded space-y-1 border border-slate-100">
                          <div className="font-bold text-slate-700">VENDOR</div>
                          <div className="font-semibold text-slate-800">{editableInvoice.vendorName}</div>
                          <div>{editableInvoice.vendorAddress}</div>
                        </div>
                        <div className="p-3 bg-slate-50/50 rounded space-y-1 border border-slate-100">
                          <div className="font-bold text-slate-700">BILL TO</div>
                          <div className="font-semibold text-slate-800">{editableInvoice.customerName}</div>
                          <div>{editableInvoice.customerAddress}</div>
                        </div>
                      </div>
 
                      {/* Items rows */}
                      <div className="border border-slate-250 rounded overflow-hidden mb-6">
                        <div className="bg-slate-50 p-2 font-bold text-slate-700 grid grid-cols-12 border-b border-slate-200">
                          <div className="col-span-8">Description</div>
                          <div className="col-span-1 text-center font-bold">Qty</div>
                          <div className="col-span-1 text-right font-bold">Price</div>
                          <div className="col-span-2 text-right font-bold">Total</div>
                        </div>
                        <div className="divide-y divide-slate-100">
                          {editableInvoice.lineItems.map(item => (
                            <div key={item.id} className="p-2 grid grid-cols-12 text-slate-600">
                              <div className="col-span-8 font-medium truncate">{item.description}</div>
                              <div className="col-span-1 text-center font-mono">{item.quantity}</div>
                              <div className="col-span-1 text-right font-mono">{item.unitPrice}</div>
                              <div className="col-span-2 text-right font-mono">{item.total}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
 
                    {/* Bottom stamps block */}
                    <div className="flex justify-between items-end border-t border-slate-100 pt-4">
                      <div className="flex gap-4">
                        <div className="border border-violet-300 border-dashed rounded p-2 text-violet-500 font-bold uppercase tracking-wider text-center flex items-center justify-center min-w-[70px] min-h-[40px] rotate-[-5deg]">
                          {editableInvoice.extractedImages.stamp || "STAMP"}
                        </div>
                        <div className="font-mono text-[8px] text-slate-300">
                          AI layout analysis map anchors
                        </div>
                      </div>
                      <div className="text-right space-y-1.5">
                        <div className="text-xs font-bold text-slate-800">
                          Total Due: {formatCurrency(editableInvoice.total, editableInvoice.currency)}
                        </div>
                        <div className="border border-slate-200 p-2 rounded min-w-[100px] text-center italic text-slate-500 bg-slate-50/50">
                          {editableInvoice.extractedImages.signature || "Signature Autograph"}
                        </div>
                      </div>
                    </div>
 
                  </div>
 
                  {/* Bounding boxes overlays over standard template screen */}
                  {showOverlay && editableInvoice.layoutBoxes.map((box) => (
                    <div
                      key={box.id}
                      onMouseEnter={() => setHoveredBox(box.id)}
                      onMouseLeave={() => setHoveredBox(null)}
                      style={{
                        left: `${box.x}%`,
                        top: `${box.y}%`,
                        width: `${box.width}%`,
                        height: `${box.height}%`
                      }}
                      className={`absolute border-2 rounded-sm transition-all duration-200 cursor-pointer flex items-start p-1 text-[8px] font-mono font-bold leading-none select-none overflow-hidden ${getBoxStyles(
                        box.type
                      )} ${
                        hoveredBox === box.id ? "scale-[1.01] ring-2 ring-blue-400 z-30" : "z-20"
                      }`}
                    >
                      <span className="bg-white/90 shadow-2xs border border-inherit px-1 py-[1.5px] rounded-xs inline-block text-[7px] select-none truncate">
                        {box.label}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Bounding box guide legend */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-center gap-4 text-xs font-medium">
              <div className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-xs border-2 border-rose-500 bg-rose-500/10" /> Logo</div>
              <div className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-xs border-2 border-amber-500 bg-amber-500/10" /> Signature</div>
              <div className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-xs border-2 border-violet-500 bg-violet-500/10" /> Stamp</div>
              <div className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-xs border-2 border-emerald-500 bg-emerald-500/10" /> Table</div>
              <div className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-xs border-2 border-blue-500 bg-blue-500/10" /> Key Fields</div>
            </div>
          </div>

          {/* LINKED DATA SUMMARY SECTION */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-4">
            <h4 className="font-display font-semibold text-sm text-slate-800">Linked Data Summary</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-xs">
              
              <div className="p-3 bg-slate-50/60 rounded-xl space-y-1">
                <span className="text-slate-400 font-semibold font-mono text-[10px] uppercase">ID</span>
                <p className="font-bold text-slate-800 font-mono text-[10px] uppercase">{editableInvoice.id}</p>
              </div>

              <div className="p-3 bg-slate-50/60 rounded-xl space-y-1">
                <span className="text-slate-400 font-semibold font-mono text-[10px] uppercase">Total Value</span>
                <p className="font-bold text-blue-600 font-mono">{formatCurrency(editableInvoice.total, editableInvoice.currency)}</p>
              </div>

              <div className="p-3 bg-slate-50/60 rounded-xl space-y-1">
                <span className="text-slate-400 font-semibold font-mono text-[10px] uppercase">Vendor</span>
                <p className="font-bold text-slate-800 truncate" title={editableInvoice.vendorName}>{editableInvoice.vendorName}</p>
              </div>

              <div className="p-3 bg-slate-50/60 rounded-xl space-y-1">
                <span className="text-slate-400 font-semibold font-mono text-[10px] uppercase">Line Items</span>
                <p className="font-bold text-slate-800">{editableInvoice.lineItems.length} Products Inferred</p>
              </div>

              <div className="p-3 bg-slate-50/60 rounded-xl space-y-1">
                <span className="text-slate-400 font-semibold font-mono text-[10px] uppercase">Visual Artifacts</span>
                <p className="font-bold text-emerald-600">
                  {Object.values(editableInvoice.extractedImages).filter(Boolean).length} Extracted
                </p>
              </div>

              <div className="p-3 bg-slate-50/60 rounded-xl space-y-1">
                <span className="text-slate-400 font-semibold font-mono text-[10px] uppercase">Processed At</span>
                <p className="font-bold text-slate-800 font-mono text-[10px]">{formatUploadedAt(editableInvoice.uploadedAt)}</p>
              </div>

            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: DETAILED EXTRACTED STRUCTURED DATA (40% Width) */}
        <div className="lg:col-span-5 space-y-4">
          
          {/* ACCURACY BADGE OVERVIEW */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-500 rounded-xl p-4 text-white shadow-2xs space-y-2 relative overflow-hidden">
            <div className="absolute right-0 bottom-0 top-0 w-24 bg-white/5 skew-x-12" />
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-bold tracking-wider text-blue-100">Overall Accuracy Rating</span>
              <Award size={16} className="text-blue-200" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-mono font-bold leading-none">{editableInvoice.confidenceScore}%</span>
              <span className="text-[10px] text-blue-100">OCR Ingress confidence margin</span>
            </div>
            <div className="w-full bg-blue-700/50 h-1 rounded-full overflow-hidden">
              <div className="bg-white h-full" style={{ width: `${editableInvoice.confidenceScore}%` }} />
            </div>
          </div>

          {/* INTERACTIVE NAVIGATION TAB-BAR */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-3xs overflow-hidden flex flex-col">
            <div className="border-b border-slate-105 flex items-center bg-slate-50/20">
              <button
                onClick={() => setActiveTab("fields")}
                className={`flex-1 py-2 text-xs font-bold transition-all border-b-2 text-center cursor-pointer ${
                  activeTab === "fields" ? "text-blue-600 border-blue-600 bg-white font-semibold" : "text-slate-500 border-transparent hover:text-slate-800"
                }`}
              >
                Structured Fields
              </button>
              <button
                onClick={() => setActiveTab("items")}
                className={`flex-1 py-2 text-xs font-bold transition-all border-b-2 text-center cursor-pointer ${
                  activeTab === "items" ? "text-blue-600 border-blue-600 bg-white font-semibold" : "text-slate-500 border-transparent hover:text-slate-800"
                }`}
              >
                Line Items
              </button>
              <button
                onClick={() => setActiveTab("anchors")}
                className={`flex-1 py-2 text-xs font-bold transition-all border-b-2 text-center cursor-pointer ${
                  activeTab === "anchors" ? "text-blue-600 border-blue-600 bg-white font-semibold" : "text-slate-500 border-transparent hover:text-slate-800"
                }`}
              >
                Cropped Visuals
              </button>
              <button
                onClick={() => setActiveTab("exports")}
                className={`flex-1 py-2 text-xs font-bold transition-all border-b-2 text-center cursor-pointer ${
                  activeTab === "exports" ? "text-blue-600 border-blue-600 bg-white font-semibold" : "text-slate-500 border-transparent hover:text-slate-800"
                }`}
              >
                Exports
              </button>
            </div>

            {/* TAB WINDOW CONTENT */}
            <div className="p-4">
              
              {/* TAB 1: KEY FIELDS */}
              {activeTab === "fields" && (
                <div className="space-y-5">
                  {/* INVOICE NUMS */}
                  <div className="space-y-2.5">
                    <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                      <Hash size={10} /> Invoice Identifiers
                    </h5>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <span className="text-[10px] text-slate-400 font-semibold block mb-0.5">Invoice Number</span>
                        <input
                          type="text"
                          value={editableInvoice.invoiceNumber}
                          onChange={(e) => updateInvoiceField("invoiceNumber", e.target.value)}
                          className="w-full text-xs font-semibold text-slate-850 bg-slate-50 border border-slate-200/80 rounded px-2 py-1.5 focus:bg-white focus:border-blue-500 transition-all font-mono"
                        />
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 font-semibold block mb-0.5">PO Reference</span>
                        <input
                          type="text"
                          value={editableInvoice.poNumber}
                          onChange={(e) => updateInvoiceField("poNumber", e.target.value)}
                          className="w-full text-xs font-semibold text-slate-850 bg-slate-50 border border-slate-200/80 rounded px-2 py-1.5 focus:bg-white focus:border-blue-500 transition-all font-mono"
                        />
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 font-semibold block mb-0.5">Document Date</span>
                        <input
                          type="text"
                          value={editableInvoice.invoiceDate}
                          onChange={(e) => updateInvoiceField("invoiceDate", e.target.value)}
                          className="w-full text-xs font-semibold text-slate-850 bg-slate-50 border border-slate-200/80 rounded px-2 py-1.5 focus:bg-white focus:border-blue-500 transition-all"
                        />
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 font-semibold block mb-0.5">Due Expiry</span>
                        <input
                          type="text"
                          value={editableInvoice.dueDate}
                          onChange={(e) => updateInvoiceField("dueDate", e.target.value)}
                          className="w-full text-xs font-semibold text-slate-850 bg-slate-50 border border-slate-200/80 rounded px-2 py-1.5 focus:bg-white focus:border-blue-500 transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  {/* SENDER INFO */}
                  <div className="space-y-2.5 pt-3 border-t border-slate-100">
                    <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Sender Info (Vendor)</h5>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div className="md:col-span-2">
                        <span className="text-[10px] text-slate-400 font-semibold block mb-0.5">Vendor Corporate Name</span>
                        <input
                          type="text"
                          value={editableInvoice.vendorName}
                          onChange={(e) => updateInvoiceField("vendorName", e.target.value)}
                          className="w-full text-xs font-bold text-slate-850 bg-slate-50 border border-slate-200/80 rounded px-2 py-1.5 focus:bg-white focus:border-blue-500 transition-all"
                        />
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 font-semibold block mb-0.5">Tax Registration License ID</span>
                        <input
                          type="text"
                          value={editableInvoice.vendorTaxId}
                          onChange={(e) => updateInvoiceField("vendorTaxId", e.target.value)}
                          className="w-full text-xs font-semibold text-slate-855 bg-slate-50 border border-slate-200/80 rounded px-2 py-1.5 focus:bg-white focus:border-blue-500 transition-all font-mono"
                        />
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 font-semibold block mb-0.5">Email Address</span>
                        <input
                          type="email"
                          value={editableInvoice.vendorEmail}
                          onChange={(e) => updateInvoiceField("vendorEmail", e.target.value)}
                          className="w-full text-xs font-semibold text-slate-855 bg-slate-50 border border-slate-200/80 rounded px-2 py-1.5 focus:bg-white focus:border-blue-500 transition-all"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <span className="text-[10px] text-slate-400 font-semibold block mb-0.5">Contact Address</span>
                        <textarea
                          rows={2}
                          value={editableInvoice.vendorAddress}
                          onChange={(e) => updateInvoiceField("vendorAddress", e.target.value)}
                          className="w-full text-xs text-slate-650 bg-slate-50 border border-slate-200/80 rounded px-2 py-1.5 focus:bg-white focus:border-blue-500 transition-all leading-normal resize-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* CUSTOMER INFO */}
                  <div className="space-y-2.5 pt-3 border-t border-slate-100">
                    <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Bill-to Customer Info</h5>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div className="md:col-span-2">
                        <span className="text-[10px] text-slate-400 font-semibold block mb-0.5">Customer Registered Entity</span>
                        <input
                          type="text"
                          value={editableInvoice.customerName}
                          onChange={(e) => updateInvoiceField("customerName", e.target.value)}
                          className="w-full text-xs font-bold text-slate-850 bg-slate-50 border border-slate-200/80 rounded px-2 py-1.5 focus:bg-white focus:border-blue-500 transition-all"
                        />
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 font-semibold block mb-0.5">GST / Tax ID code</span>
                        <input
                          type="text"
                          value={editableInvoice.customerTaxId || ""}
                          onChange={(e) => updateInvoiceField("customerTaxId", e.target.value)}
                          className="w-full text-xs font-semibold text-slate-855 bg-slate-50 border border-slate-200/80 rounded px-2 py-1.5 focus:bg-white focus:border-blue-500 transition-all font-mono"
                        />
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 font-semibold block mb-0.5">Customer Email</span>
                        <input
                          type="email"
                          value={editableInvoice.customerEmail || ""}
                          onChange={(e) => updateInvoiceField("customerEmail", e.target.value)}
                          className="w-full text-xs font-semibold text-slate-855 bg-slate-50 border border-slate-200/80 rounded px-2 py-1.5 focus:bg-white focus:border-blue-500 transition-all"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <span className="text-[10px] text-slate-400 font-semibold block mb-0.5">Customer Address</span>
                        <textarea
                          rows={2}
                          value={editableInvoice.customerAddress}
                          onChange={(e) => updateInvoiceField("customerAddress", e.target.value)}
                          className="w-full text-xs text-slate-650 bg-slate-50 border border-slate-200/80 rounded px-2 py-1.5 focus:bg-white focus:border-blue-500 transition-all leading-normal resize-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* FINANCIAL TOTALS OVERVIEW */}
                  <div className="space-y-3 pt-3 border-t border-slate-100 bg-slate-55/40 p-3.5 rounded-xl border border-slate-100">
                    <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Financial Extracted Totals</h5>
                    <div className="space-y-2.5 text-xs">
                      
                      <div className="flex justify-between items-center text-slate-500">
                        <span>Extracted Subtotal:</span>
                        <div className="flex items-center gap-1 bg-white border border-slate-200 rounded px-2 py-1 font-mono text-xs w-32 focus-within:border-blue-500">
                          <span className="text-slate-400">{editableInvoice.currency === "USD" ? "$" : "₹"}</span>
                          <input
                            type="number"
                            value={editableInvoice.subtotal}
                            onChange={(e) => updateInvoiceField("subtotal", Number(e.target.value))}
                            className="w-full text-right bg-transparent p-0 border-0 focus:ring-0 focus:outline-hidden text-xs font-semibold"
                          />
                        </div>
                      </div>

                      <div className="flex justify-between items-center text-slate-500">
                        <span>Extracted Tax Rate (%):</span>
                        <div className="flex items-center gap-1 bg-white border border-slate-200 rounded px-2 py-1 font-mono text-xs w-32 focus-within:border-blue-500">
                          <input
                            type="number"
                            value={editableInvoice.taxRate}
                            onChange={(e) => updateInvoiceField("taxRate", Number(e.target.value))}
                            className="w-full text-right bg-transparent p-0 border-0 focus:ring-0 focus:outline-hidden text-xs font-semibold"
                          />
                          <span className="text-slate-400">%</span>
                        </div>
                      </div>

                      <div className="flex justify-between items-center text-slate-500">
                        <span>Extracted Discounts:</span>
                        <div className="flex items-center gap-1 bg-white border border-slate-200 rounded px-2 py-1 font-mono text-xs w-32 focus-within:border-blue-500">
                          <span className="text-slate-400">{editableInvoice.currency === "USD" ? "$" : "₹"}</span>
                          <input
                            type="number"
                            value={editableInvoice.discount}
                            onChange={(e) => updateInvoiceField("discount", Number(e.target.value))}
                            className="w-full text-right bg-transparent p-0 border-0 focus:ring-0 focus:outline-hidden text-xs font-semibold"
                          />
                        </div>
                      </div>

                      <div className="h-px bg-slate-200/80 my-1" />
                      <div className="flex justify-between items-center text-slate-800 text-sm font-bold pt-1">
                        <span>Inferred Grand Total:</span>
                        <span className="text-blue-600 font-mono text-base">{formatCurrency(editableInvoice.total, editableInvoice.currency)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: LINE ITEMS GRID TABLE */}
              {activeTab === "items" && (
                <div className="space-y-4">
                  <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Extracting Tabular Row items</h5>
                  <div className="overflow-x-auto border border-slate-100 rounded-xl">
                    <table className="w-full text-left text-xs text-slate-600 min-w-[320px]">
                      <thead className="bg-slate-50 font-bold border-b border-slate-100 text-[10px] text-slate-400 uppercase">
                        <tr>
                          <th className="p-3">Product Description</th>
                          <th className="p-3 text-center w-16">Qty</th>
                          <th className="p-3 text-right w-24">Price</th>
                          <th className="p-3 text-right w-24">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-105/80">
                        {editableInvoice.lineItems.map((item) => (
                          <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="p-2">
                              <input
                                type="text"
                                value={item.description}
                                onChange={(e) => updateLineItem(item.id, "description", e.target.value)}
                                className="w-full text-xs font-semibold text-slate-800 bg-transparent hover:bg-slate-100/50 focus:bg-white focus:ring-1 focus:ring-blue-500 focus:outline-hidden rounded p-1 transition-all"
                              />
                            </td>
                            <td className="p-2 text-center font-mono">
                              <input
                                type="number"
                                value={item.quantity}
                                onChange={(e) => updateLineItem(item.id, "quantity", Number(e.target.value))}
                                className="w-12 text-center text-xs font-semibold text-slate-800 bg-transparent hover:bg-slate-100/50 focus:bg-white focus:ring-1 focus:ring-blue-500 focus:outline-hidden rounded p-1 font-mono transition-all"
                              />
                            </td>
                            <td className="p-2 text-right font-mono">
                              <div className="flex items-center justify-end gap-0.5 bg-transparent hover:bg-slate-100/50 focus-within:bg-white focus-within:ring-1 focus-within:ring-blue-500 rounded p-1 transition-all">
                                <span className="text-[10px] text-slate-400">{editableInvoice.currency === "USD" ? "$" : "₹"}</span>
                                <input
                                  type="number"
                                  value={item.unitPrice}
                                  onChange={(e) => updateLineItem(item.id, "unitPrice", Number(e.target.value))}
                                  className="w-16 text-right text-xs font-semibold text-slate-800 bg-transparent border-0 p-0 focus:ring-0 focus:outline-hidden font-mono"
                                />
                              </div>
                            </td>
                            <td className="p-3 text-right font-mono font-semibold text-slate-850">
                              {formatCurrency(item.total, editableInvoice.currency)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100 text-[11px] text-blue-700 flex gap-1.5 leading-normal">
                    <Info size={14} className="shrink-0 text-blue-500 mt-0.5" />
                    <span>Table geometric indices are preserved and verified through standard algebraic matching algorithms. You can correct quantities or descriptions manually.</span>
                  </div>
                </div>
              )}

              {/* TAB 3: EXTRACTED IMAGES WINDOW */}
              {activeTab === "anchors" && (
                <div className="space-y-5">
                  <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Extracted Image Elements</h5>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                    
                    {/* LOGO */}
                    <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 flex flex-col justify-between min-h-[140px] shadow-xs relative">
                      <span className="absolute top-2 left-2 px-1 text-[8px] font-bold uppercase text-rose-600 bg-rose-50 border border-rose-100 rounded">
                        Logo Tag
                      </span>
                      <div className="w-full flex-1 flex items-center justify-center p-4">
                        {editableInvoice.extractedImages.logo ? (
                          <div className="font-display font-bold text-slate-800 text-sm py-2 px-3 bg-white border border-slate-200/80 rounded-lg shadow-2xs">
                            {editableInvoice.extractedImages.logo}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">None Extracted</span>
                        )}
                      </div>
                      <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider select-none">Company Icon</div>
                    </div>

                    {/* SIGNATURE */}
                    <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 flex flex-col justify-between min-h-[140px] shadow-xs relative">
                      <span className="absolute top-2 left-2 px-1 text-[8px] font-bold uppercase text-amber-600 bg-amber-50 border border-amber-100 rounded">
                        Signature Box
                      </span>
                      <div className="w-full flex-1 flex items-center justify-center p-4">
                        {editableInvoice.extractedImages.signature ? (
                          <div className="font-mono text-xs italic font-semibold text-amber-800 py-1.5 px-3 bg-white border border-slate-200/80 rounded shadow-2xs transform rotate-[-2deg]">
                            {editableInvoice.extractedImages.signature}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">None Extracted</span>
                        )}
                      </div>
                      <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider select-none">Authorized sign</div>
                    </div>

                    {/* STAMP */}
                    <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 flex flex-col justify-between min-h-[140px] shadow-xs relative">
                      <span className="absolute top-2 left-2 px-1 text-[8px] font-bold uppercase text-violet-600 bg-violet-50 border border-violet-100 rounded">
                        Stamp Badge
                      </span>
                      <div className="w-full flex-1 flex items-center justify-center p-4">
                        {editableInvoice.extractedImages.stamp ? (
                          <div className="font-sans font-black text-[10px] tracking-widest text-violet-700 bg-white border-2 border-dashed border-violet-400 rounded py-2 px-3 transform rotate-[5deg] uppercase">
                            {editableInvoice.extractedImages.stamp}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 font-semibold italic text-slate-350">None Extracted</span>
                        )}
                      </div>
                      <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider select-none">Endorsement stamp</div>
                    </div>

                  </div>

                  <div className="p-4 bg-amber-50/55 rounded-xl border border-amber-100 text-[11px] text-amber-800 flex gap-2">
                    <Shield className="text-amber-500 shrink-0 mt-0.5" size={14} />
                    <span className="leading-relaxed">
                      AI pipelines apply automatic bounding boundaries to crop and isolate visual anchors for quick downstream integrations.
                    </span>
                  </div>
                </div>
              )}

              {/* TAB 4: MULTI-FORMAT EXPORTS DOCK */}
              {activeTab === "exports" && (
                <div className="space-y-4">
                  <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Export Formats & Downstream integration</h5>
                  
                  <div className="grid grid-cols-2 gap-4">
                    
                    {/* JSON DOWNLOAD */}
                    <button
                      onClick={triggerJSONExport}
                      className="flex flex-col items-center justify-center p-4 border border-slate-200 hover:border-blue-400 rounded-2xl bg-white hover:bg-slate-50/50 hover:shadow-xs text-center transition-all group shrink-0 cursor-pointer text-slate-650"
                    >
                      <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                        <FileJson size={20} />
                      </div>
                      <span className="text-xs font-bold text-slate-800 mt-3 group-hover:text-blue-600">Export JSON</span>
                      <span className="text-[9px] text-slate-400 mt-1">invoice_data.json</span>
                    </button>

                    {/* EXCEL DOWNLOAD */}
                    <button
                      onClick={triggerExcelExport}
                      className="flex flex-col items-center justify-center p-4 border border-slate-200 hover:border-emerald-500 rounded-2xl bg-white hover:bg-slate-50/50 hover:shadow-xs text-center transition-all group shrink-0 cursor-pointer text-slate-650"
                    >
                      <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                        <FileSpreadsheet size={20} />
                      </div>
                      <span className="text-xs font-bold text-slate-800 mt-3 group-hover:text-emerald-600">Export Excel</span>
                      <span className="text-[9px] text-slate-400 mt-1">invoice_data.xlsx</span>
                    </button>

                    {/* PDF REPORT */}
                    <button
                      onClick={triggerPDFExport}
                      className="flex flex-col items-center justify-center p-4 border border-slate-200 hover:border-blue-500 rounded-2xl bg-white hover:bg-slate-50/50 hover:shadow-xs text-center transition-all group shrink-0 cursor-pointer text-slate-650"
                    >
                      <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                        <FileText size={20} />
                      </div>
                      <span className="text-xs font-bold text-slate-800 mt-3 group-hover:text-blue-600">Export PDF</span>
                      <span className="text-[9px] text-slate-400 mt-1">invoice_report.pdf</span>
                    </button>

                    {/* ZIP ARCHIVE */}
                    <button
                      onClick={triggerZIPExport}
                      className="flex flex-col items-center justify-center p-4 border border-slate-200 hover:border-violet-400 rounded-2xl bg-white hover:bg-slate-50/50 hover:shadow-xs text-center transition-all group shrink-0 cursor-pointer text-slate-650"
                    >
                      <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                        <Archive size={20} />
                      </div>
                      <span className="text-xs font-bold text-slate-800 mt-3 group-hover:text-violet-600">Download ZIP</span>
                      <span className="text-[9px] text-slate-400 mt-1">archive_package.zip</span>
                    </button>

                  </div>
                </div>
              )}

            </div>
          </div>

        </div>

      </div>

      {/* EXPORT CARD (Full-Width at the bottom, exactly mirroring the user's colorful layout) */}
      <div className="bg-white rounded-xl border border-slate-200/85 p-5 shadow-3xs space-y-4">
        <div>
          <h4 className="font-sans font-semibold text-sm text-slate-800">Export</h4>
          <p className="text-[11px] text-slate-400 mt-0.5 font-medium">Download structured outputs in your preferred format</p>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          
          {/* JSON DOWNLOAD */}
          <button
            onClick={triggerJSONExport}
            id="export-json-button"
            className="flex flex-col justify-between p-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-left cursor-pointer transition-all duration-200 shadow-xs hover:shadow-md group min-h-[92px] relative overflow-hidden"
          >
            <div className="absolute right-0 bottom-0 top-0 w-12 bg-white/5 skew-x-12 pointer-events-none" />
            <div className="flex justify-between items-start w-full pointer-events-none">
              <FileJson size={18} className="text-blue-100" />
              <Download size={13} className="text-blue-200 opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all" />
            </div>
            <div className="mt-3 pointer-events-none">
              <p className="font-bold text-xs uppercase tracking-wider text-white select-none">JSON</p>
              <p className="text-[10px] text-blue-200 font-mono mt-0.5 select-none">.json</p>
            </div>
          </button>

          {/* EXCEL DOWNLOAD */}
          <button
            onClick={triggerExcelExport}
            id="export-excel-button"
            className="flex flex-col justify-between p-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-left cursor-pointer transition-all duration-200 shadow-xs hover:shadow-md group min-h-[92px] relative overflow-hidden"
          >
            <div className="absolute right-0 bottom-0 top-0 w-12 bg-white/5 skew-x-12 pointer-events-none" />
            <div className="flex justify-between items-start w-full pointer-events-none">
              <FileSpreadsheet size={18} className="text-emerald-100" />
              <Download size={13} className="text-emerald-200 opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all" />
            </div>
            <div className="mt-3 pointer-events-none">
              <p className="font-bold text-xs uppercase tracking-wider text-white select-none">Excel</p>
              <p className="text-[10px] text-emerald-200 font-mono mt-0.5 select-none">.xlsx</p>
            </div>
          </button>

          {/* PDF REPORT */}
          <button
            onClick={triggerPDFExport}
            id="export-pdf-button"
            className="flex flex-col justify-between p-4 bg-[#e11d48] hover:bg-[#be123c] text-white rounded-xl text-left cursor-pointer transition-all duration-200 shadow-xs hover:shadow-md group min-h-[92px] relative overflow-hidden"
          >
            <div className="absolute right-0 bottom-0 top-0 w-12 bg-white/5 skew-x-12 pointer-events-none" />
            <div className="flex justify-between items-start w-full pointer-events-none">
              <FileText size={18} className="text-rose-100" />
              <Download size={13} className="text-rose-200 opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all" />
            </div>
            <div className="mt-3 pointer-events-none">
              <p className="font-bold text-xs uppercase tracking-wider text-white select-none">PDF Report</p>
              <p className="text-[10px] text-rose-200 font-mono mt-0.5 select-none">.pdf</p>
            </div>
          </button>

          {/* FULL ZIP */}
          <button
            onClick={triggerZIPExport}
            id="export-zip-button"
            className="flex flex-col justify-between p-4 bg-[#7c3aed] hover:bg-[#6d28d9] text-white rounded-xl text-left cursor-pointer transition-all duration-200 shadow-xs hover:shadow-md group min-h-[92px] relative overflow-hidden"
          >
            <div className="absolute right-0 bottom-0 top-0 w-12 bg-white/5 skew-x-12 pointer-events-none" />
            <div className="flex justify-between items-start w-full pointer-events-none">
              <Archive size={18} className="text-violet-100" />
              <Download size={13} className="text-violet-200 opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all" />
            </div>
            <div className="mt-3 pointer-events-none">
              <p className="font-bold text-xs uppercase tracking-wider text-white select-none">Full ZIP</p>
              <p className="text-[10px] text-violet-200 font-mono mt-0.5 select-none">.zip</p>
            </div>
          </button>

        </div>
      </div>

    </div>
  );
}
