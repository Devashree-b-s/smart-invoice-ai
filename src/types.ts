/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate: number; // e.g. 18 for 18%
  total: number;
}

export interface LayoutBox {
  id: string;
  type: "text" | "table" | "logo" | "signature" | "stamp";
  label: string;
  x: number; // percentage coordinate (0-100)
  y: number; // percentage coordinate (0-100)
  width: number; // percentage (0-100)
  height: number; // percentage (0-100)
  content?: string;
}

export interface ExtractedImages {
  logo?: string; // base64 or URL
  signature?: string; // base64 or URL
  stamp?: string; // base64 or URL
}

export interface InvoiceRecord {
  id: string;
  fileName: string;
  fileSize: string;
  fileType: string;
  fileUrl: string; // Data URL or template image
  vendorName: string;
  vendorAddress: string;
  vendorEmail: string;
  vendorPhone: string;
  vendorTaxId: string;
  customerName: string;
  customerAddress: string;
  customerEmail: string;
  customerPhone: string;
  customerTaxId: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  poNumber: string;
  lineItems: LineItem[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  discount: number;
  total: number;
  currency: string;
  confidenceScore: number;
  status: "Completed" | "Processing" | "Failed";
  uploadedAt: string;
  extractedImages: ExtractedImages;
  layoutBoxes: LayoutBox[];
}
