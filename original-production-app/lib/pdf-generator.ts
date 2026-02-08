/**
 * PDF Generator for Devis/Quotes - mirrors Python pdf_generator.py
 * Uses pdf-lib for server-side generation
 */
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const COMPANY_NAME = "ORIGINAL PRODUCTION";
const COMPANY_ADDRESS = "Saint-Marcel-lès-Valence";

const ORANGE = rgb(0.957, 0.475, 0.125); // #F47920
const DARK = rgb(0.102, 0.102, 0.102);  // #1A1A1A
const TEXT_GRAY = rgb(0.286, 0.314, 0.341); // #495057
const BORDER = rgb(0.871, 0.886, 0.902); // #DEE2E6

function formatAmount(amount: number): string {
  return `${amount.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} EUR`;
}

export type DevisPdfItem = {
  designation?: string;
  article_name?: string;
  quantity: number;
  unit_price: number;
  line_total_ht?: number;
  line_total?: number;
  notes?: string;
  tva_rate?: number;
};

export type DevisPdfTotals = {
  total_ht?: number;
  total_tva?: number;
  total_ttc?: number;
  tva_breakdown?: Record<number, number>;
};

export type DevisPdfParams = {
  reference: string;
  client_name: string;
  client_email?: string;
  client_phone?: string;
  client_data?: {
    name?: string;
    email?: string;
    phone?: string;
    address_line1?: string;
    address?: string;
    postal_code?: string;
    city?: string;
  };
  items: DevisPdfItem[];
  total_amount: number;
  totals?: DevisPdfTotals;
  validity_date?: string;
  cgv_text?: string;
  payment_terms?: string;
  date?: Date;
};

export async function generateDevisPdf(params: DevisPdfParams): Promise<Uint8Array> {
  const {
    reference,
    client_name,
    client_email = "",
    client_phone = "",
    client_data,
    items,
    total_amount,
    totals,
    validity_date,
    cgv_text,
    payment_terms,
    date = new Date(),
  } = params;

  const name = client_data?.name ?? client_name;
  const email = client_data?.email ?? client_email;
  const phone = client_data?.phone ?? client_phone;

  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const page = doc.addPage([595.28, 841.89]); // A4
  const { width, height } = page.getSize();
  const margin = 56; // ~20mm
  let y = height - margin;

  const drawText = (
    text: string,
    x: number,
    y: number,
    size: number,
    color = DARK,
    f = font
  ) => {
    page.drawText(text, { x, y, size, font: f, color });
  };

  // Header
  drawText(COMPANY_NAME, margin, y, 24, ORANGE, fontBold);
  y -= 14;
  drawText(COMPANY_ADDRESS, margin, y, 10, TEXT_GRAY);
  y -= 28;

  // Quote info box
  const refText = validity_date
    ? `DEVIS N° ${reference}\nValable jusqu'au ${validity_date}`
    : `DEVIS N° ${reference}`;
  const dateStr = date.toLocaleDateString("fr-FR");
  drawText(refText, margin, y, 14, DARK, fontBold);
  page.drawText(`Date: ${dateStr}`, { x: width - margin - 80, y, size: 10, font, color: TEXT_GRAY });
  y -= 36;

  // Client
  drawText("CLIENT", margin, y, 11, DARK, fontBold);
  y -= 14;
  drawText(name, margin, y, 10, DARK, fontBold);
  y -= 12;
  const contactParts = [email, phone].filter(Boolean);
  if (contactParts.length) {
    drawText(contactParts.join(" | "), margin, y, 9, TEXT_GRAY);
    y -= 12;
  }
  const addressParts: string[] = [];
  if (client_data?.address_line1 || client_data?.address)
    addressParts.push(client_data.address_line1 || client_data.address || "");
  if (client_data?.postal_code || client_data?.city)
    addressParts.push([client_data.postal_code, client_data.city].filter(Boolean).join(" "));
  if (addressParts.filter(Boolean).length) {
    drawText(addressParts.join(", "), margin, y, 9, TEXT_GRAY);
    y -= 14;
  } else y -= 8;

  // Articles table header
  drawText("ARTICLES", margin, y, 11, DARK, fontBold);
  y -= 18;
  const colW = [280, 50, 70, 80]; // Article, Qte, P.U., Total HT
  const headers = ["Article", "Qte", "P.U. HT", "Total HT"];
  headers.forEach((h, i) => {
    page.drawText(h, { x: margin + (i === 0 ? 0 : colW.slice(0, i).reduce((a, b) => a + b, 0)), y: y - 2, size: 9, font, color: TEXT_GRAY });
  });
  y -= 22;

  // Table rows
  for (const item of items) {
    const designation = item.designation || item.article_name || "";
    const lineTotal = item.line_total_ht ?? item.line_total ?? item.quantity * item.unit_price;
    const qtyStr = Number.isInteger(item.quantity) ? String(item.quantity) : item.quantity.toFixed(2);
    drawText(designation.slice(0, 50), margin, y, 10);
    page.drawText(qtyStr, { x: margin + colW[0], y, size: 10, font });
    page.drawText(formatAmount(item.unit_price), { x: margin + colW[0] + colW[1], y, size: 10, font });
    page.drawText(formatAmount(lineTotal), { x: margin + colW[0] + colW[1] + colW[2], y, size: 10, font: fontBold, color: DARK });
    y -= 18;
    if (item.notes) {
      drawText(item.notes.slice(0, 60), margin + 8, y, 8, TEXT_GRAY);
      y -= 12;
    }
  }
  y -= 12;

  // Totals
  const totalHt = totals?.total_ht ?? total_amount;
  const totalTva = totals?.total_tva ?? 0;
  const totalTtc = totals?.total_ttc ?? totalHt + totalTva;
  const rightCol = margin + colW[0] + colW[1];
  drawText("Total HT:", rightCol, y, 10);
  page.drawText(formatAmount(totalHt), { x: width - margin - 90, y, size: 10, font });
  y -= 14;
  if (totals?.tva_breakdown) {
    for (const [rate, amount] of Object.entries(totals.tva_breakdown).sort(
      (a, b) => Number(b[0]) - Number(a[0])
    )) {
      if (Number(amount) > 0) {
        drawText(`TVA ${rate}%:`, rightCol, y, 10);
        page.drawText(formatAmount(Number(amount)), { x: width - margin - 90, y, size: 10, font });
        y -= 14;
      }
    }
  }
  drawText("TOTAL TTC:", rightCol, y, 12, DARK, fontBold);
  page.drawText(formatAmount(totalTtc), { x: width - margin - 90, y, size: 12, font: fontBold, color: ORANGE });
  y -= 24;

  if (payment_terms) {
    drawText(`Conditions de paiement: ${payment_terms}`, margin, y, 9, TEXT_GRAY);
    y -= 20;
  }
  if (cgv_text) {
    drawText("CONDITIONS GÉNÉRALES", margin, y, 11, DARK, fontBold);
    y -= 14;
    const lines = cgv_text.split("\n");
    for (const line of lines.slice(0, 15)) {
      drawText(line.slice(0, 90), margin, y, 8, TEXT_GRAY);
      y -= 10;
    }
    y -= 10;
  }
  drawText(
    `Devis généré le ${date.toLocaleString("fr-FR")} - Original Production`,
    margin,
    40,
    8,
    TEXT_GRAY
  );

  return doc.save();
}

export function getDefaultFilename(reference: string): string {
  const safe = reference.replace(/\//g, "-").replace(/\\/g, "-");
  return `Devis_${safe}.pdf`;
}
