/**
 * Devis lines CRUD and totals - mirrors Python database.py
 */
import { prisma } from "./db";

export async function getDevisLines(orderId: number) {
  return prisma.devisLine.findMany({
    where: { orderId },
    orderBy: { position: "asc" },
    include: {
      article: { select: { name: true, reference: true } },
    },
  });
}

export type DevisLineInput = {
  orderId?: number;
  position?: number;
  articleId?: number | null;
  designation: string;
  description?: string;
  quantity: number;
  unit?: string;
  unitPrice: number;
  discountType?: string;
  discountValue?: number;
  tvaRate?: number;
  notes?: string;
};

function computeLineTotals(
  quantity: number,
  unitPrice: number,
  discountType: string,
  discountValue: number,
  tvaRate: number
) {
  const subtotal = quantity * unitPrice;
  let discount = 0;
  if (discountType === "percent") discount = subtotal * (discountValue / 100);
  else if (discountType === "fixed") discount = discountValue;
  const lineTotalHt = Math.max(0, subtotal - discount);
  const lineTotalTva = lineTotalHt * (tvaRate / 100);
  const lineTotalTtc = lineTotalHt + lineTotalTva;
  return { lineTotalHt, lineTotalTva, lineTotalTtc };
}

export async function createDevisLine(data: DevisLineInput): Promise<number> {
  const discountType = data.discountType ?? "none";
  const discountValue = data.discountValue ?? 0;
  const tvaRate = data.tvaRate ?? 20;
  const { lineTotalHt, lineTotalTva, lineTotalTtc } = computeLineTotals(
    data.quantity,
    data.unitPrice,
    discountType,
    discountValue,
    tvaRate
  );
  const line = await prisma.devisLine.create({
    data: {
      orderId: data.orderId!,
      position: data.position ?? 0,
      articleId: data.articleId ?? null,
      designation: data.designation,
      description: data.description ?? null,
      quantity: data.quantity,
      unit: data.unit ?? "unite",
      unitPrice: data.unitPrice,
      discountType,
      discountValue,
      tvaRate,
      lineTotalHt,
      lineTotalTva,
      lineTotalTtc,
      notes: data.notes ?? null,
    },
  });
  return line.id;
}

export async function updateDevisLine(
  lineId: number,
  data: Partial<DevisLineInput>
): Promise<boolean> {
  const current = await prisma.devisLine.findUnique({ where: { id: lineId } });
  if (!current) return false;

  const quantity = data.quantity ?? current.quantity;
  const unitPrice = data.unitPrice ?? current.unitPrice;
  const discountType = data.discountType ?? current.discountType;
  const discountValue = data.discountValue ?? current.discountValue;
  const tvaRate = data.tvaRate ?? current.tvaRate;
  const { lineTotalHt, lineTotalTva, lineTotalTtc } = computeLineTotals(
    quantity,
    unitPrice,
    discountType,
    discountValue,
    tvaRate
  );

  await prisma.devisLine.update({
    where: { id: lineId },
    data: {
      ...data,
      quantity,
      unitPrice,
      discountType,
      discountValue,
      tvaRate,
      lineTotalHt,
      lineTotalTva,
      lineTotalTtc,
    },
  });
  return true;
}

export async function deleteDevisLine(lineId: number): Promise<boolean> {
  await prisma.devisLine.delete({ where: { id: lineId } });
  return true;
}

export async function deleteDevisLinesForOrder(orderId: number): Promise<number> {
  const result = await prisma.devisLine.deleteMany({ where: { orderId } });
  return result.count;
}

export async function saveDevisLines(
  orderId: number,
  lines: (Omit<DevisLineInput, "orderId"> & { orderId?: number })[]
): Promise<boolean> {
  await prisma.devisLine.deleteMany({ where: { orderId } });
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const discountType = line.discountType ?? "none";
    const discountValue = line.discountValue ?? 0;
    const tvaRate = line.tvaRate ?? 20;
    const { lineTotalHt, lineTotalTva, lineTotalTtc } = computeLineTotals(
      line.quantity,
      line.unitPrice,
      discountType,
      discountValue,
      tvaRate
    );
    await prisma.devisLine.create({
      data: {
        orderId,
        position: i,
        articleId: line.articleId ?? null,
        designation: line.designation,
        description: line.description ?? null,
        quantity: line.quantity,
        unit: line.unit ?? "unite",
        unitPrice: line.unitPrice,
        discountType,
        discountValue,
        tvaRate,
        lineTotalHt,
        lineTotalTva,
        lineTotalTtc,
        notes: line.notes ?? null,
      },
    });
  }
  return true;
}

export async function calculateOrderTotals(orderId: number) {
  const lines = await getDevisLines(orderId);
  let subtotalHt = 0;
  const tvaBreakdown: Record<number, number> = {};
  for (const line of lines) {
    subtotalHt += line.lineTotalHt;
    const rate = line.tvaRate;
    tvaBreakdown[rate] = (tvaBreakdown[rate] ?? 0) + line.lineTotalTva;
  }
  const totalTva = Object.values(tvaBreakdown).reduce((a, b) => a + b, 0);
  const totalTtc = subtotalHt + totalTva;
  return { subtotal_ht: subtotalHt, tva_breakdown: tvaBreakdown, total_tva: totalTva, total_ttc: totalTtc };
}
