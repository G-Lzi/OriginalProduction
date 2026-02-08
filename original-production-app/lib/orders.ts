/**
 * Order / Devis business logic - mirrors Python database.py
 */
import { prisma } from "./db";

const DEVIS_STATUSES = ["brouillon", "envoye", "valide", "refuse"] as const;

export function generateReference(prefix = "DEV"): string {
  const year = new Date().getFullYear();
  return `${prefix}-${year}-0001`; // Will be made unique in createOrder
}

export async function getNextReference(prefix = "DEV"): Promise<string> {
  const year = new Date().getFullYear();
  const pattern = `${prefix}-${year}-%`;
  const count = await prisma.order.count({
    where: { reference: { startsWith: `${prefix}-${year}-` } },
  });
  return `${prefix}-${year}-${String(count + 1).padStart(4, "0")}`;
}

export async function getAllOrders() {
  return prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    include: { devisLines: { orderBy: { position: "asc" } } },
  });
}

export async function getOrdersByStatus(devisStatus: string) {
  return prisma.order.findMany({
    where: { devisStatus },
    orderBy: { createdAt: "desc" },
  });
}

export async function getOrderById(id: number) {
  return prisma.order.findUnique({
    where: { id },
    include: { devisLines: { orderBy: { position: "asc" }, include: { article: true } } },
  });
}

export async function getOrderByReference(reference: string) {
  return prisma.order.findUnique({
    where: { reference },
    include: { devisLines: { orderBy: { position: "asc" } } },
  });
}

type OrderCreateInput = {
  reference?: string;
  clientId?: number | null;
  clientName: string;
  clientEmail?: string | null;
  clientPhone?: string | null;
  clientAddress?: string | null;
  description?: string | null;
  quantity?: number;
  unitPrice?: number;
  totalAmount?: number;
  totalHt?: number;
  totalTva?: number;
  totalTtc?: number;
  notes?: string | null;
  devisStatus?: string;
  validityDate?: Date | null;
  validityDays?: number;
  cgvText?: string | null;
  paymentTerms?: string | null;
  globalDiscountType?: string;
  globalDiscountValue?: number;
  duplicatedFromId?: number | null;
  templateId?: number | null;
};

export async function createOrder(data: OrderCreateInput) {
  const reference = data.reference || (await getNextReference("DEV"));
  const now = new Date();
  const order = await prisma.order.create({
    data: {
      reference,
      clientId: data.clientId ?? null,
      clientName: data.clientName,
      clientEmail: data.clientEmail ?? null,
      clientPhone: data.clientPhone ?? null,
      clientAddress: data.clientAddress ?? null,
      description: data.description ?? null,
      quantity: data.quantity ?? 1,
      unitPrice: data.unitPrice ?? 0,
      totalAmount: data.totalAmount ?? 0,
      totalHt: data.totalHt ?? 0,
      totalTva: data.totalTva ?? 0,
      totalTtc: data.totalTtc ?? 0,
      notes: data.notes ?? null,
      devisStatus: data.devisStatus ?? "brouillon",
      devisCreatedAt: now,
      validityDays: data.validityDays ?? 30,
      validityDate: data.validityDate ?? null,
      cgvText: data.cgvText ?? null,
      paymentTerms: data.paymentTerms ?? null,
      globalDiscountType: data.globalDiscountType ?? "none",
      globalDiscountValue: data.globalDiscountValue ?? 0,
      duplicatedFromId: data.duplicatedFromId ?? null,
      templateId: data.templateId ?? null,
    },
  });
  return order.id;
}

export async function updateOrder(
  orderId: number,
  data: Partial<OrderCreateInput> & { devisStatus?: string }
) {
  await prisma.order.update({
    where: { id: orderId },
    data: {
      ...data,
      clientId: data.clientId ?? undefined,
      clientName: data.clientName ?? undefined,
      clientEmail: data.clientEmail ?? undefined,
      clientPhone: data.clientPhone ?? undefined,
      clientAddress: data.clientAddress ?? undefined,
      description: data.description ?? undefined,
      notes: data.notes ?? undefined,
      validityDate: data.validityDate ?? undefined,
      cgvText: data.cgvText ?? undefined,
      paymentTerms: data.paymentTerms ?? undefined,
      globalDiscountType: data.globalDiscountType ?? undefined,
      globalDiscountValue: data.globalDiscountValue ?? undefined,
    },
  });
  return true;
}

export async function deleteOrder(orderId: number) {
  await prisma.order.delete({ where: { id: orderId } });
  return true;
}

export async function getStats() {
  const [devisPending, activeOrders, monthlyRevenue, overdueInvoices] = await Promise.all([
    prisma.order.count({
      where: { devisStatus: { in: ["brouillon", "envoye"] } },
    }),
    prisma.order.count({
      where: { devisStatus: "valide", blStatus: { not: "livre" } },
    }),
    (async () => {
      const start = new Date();
      start.setMonth(start.getMonth());
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      const end = new Date(start);
      end.setMonth(end.getMonth() + 1);
      const agg = await prisma.order.aggregate({
        where: {
          factureCreatedAt: { gte: start, lt: end },
        },
        _sum: { totalAmount: true },
      });
      return Number(agg._sum.totalAmount ?? 0);
    })(),
    prisma.order.count({
      where: { factureStatus: "en_retard" },
    }),
  ]);

  return {
    devis_pending: devisPending,
    active_orders: activeOrders,
    monthly_revenue: monthlyRevenue,
    overdue_invoices: overdueInvoices,
  };
}

export async function getRecentDevis(limit = 5) {
  return prisma.order.findMany({
    where: { devisStatus: { in: ["brouillon", "envoye", "valide"] } },
    orderBy: { devisCreatedAt: "desc" },
    take: limit,
  });
}

export async function getProductionItems(limit = 5) {
  return prisma.order.findMany({
    where: { productionStatus: { in: ["planifie", "en_cours"] } },
    orderBy: { productionStartedAt: "desc" },
    take: limit,
  });
}

export async function getOverdueInvoices() {
  return prisma.order.findMany({
    where: { factureStatus: "en_retard" },
    orderBy: { factureDueDate: "asc" },
  });
}

export async function getRecentActivity(limit = 10) {
  const orders = await prisma.order.findMany({
    where: { devisCreatedAt: { not: null } },
    orderBy: { updatedAt: "desc" },
    take: limit,
    select: {
      id: true,
      reference: true,
      clientName: true,
      devisStatus: true,
      devisCreatedAt: true,
      updatedAt: true,
      totalTtc: true,
      totalHt: true,
      totalAmount: true,
    },
  });

  const statusText: Record<string, { icon: string; text: (o: { reference: string; clientName: string; totalTtc?: number | null; totalHt?: number | null; totalAmount?: number | null }) => string }> = {
    valide: { icon: "✅", text: (o) => `Devis ${o.reference} validé - ${o.clientName}` },
    envoye: { icon: "📤", text: (o) => `Devis ${o.reference} envoyé à ${o.clientName}` },
    refuse: { icon: "❌", text: (o) => `Devis ${o.reference} refusé par ${o.clientName}` },
    brouillon: {
      icon: "📄",
      text: (o) => {
        const amount = o.totalTtc ?? o.totalHt ?? o.totalAmount ?? 0;
        return amount > 0
          ? `Nouveau devis ${o.reference} - ${o.clientName} (${amount.toLocaleString("fr-FR", { maximumFractionDigits: 0 })} €)`
          : `Nouveau devis ${o.reference} - ${o.clientName}`;
      },
    },
  };

  return orders.map((order) => {
    const status = order.devisStatus ?? "brouillon";
    const def = statusText[status] ?? statusText.brouillon;
    const timestamp = order.updatedAt ?? order.devisCreatedAt;
    let timeText = "";
    if (timestamp) {
      const diff = Date.now() - timestamp.getTime();
      if (diff > 86400000) timeText = `Il y a ${Math.floor(diff / 86400000)}j`;
      else if (diff > 3600000) timeText = `Il y a ${Math.floor(diff / 3600000)}h`;
      else if (diff > 60000) timeText = `Il y a ${Math.floor(diff / 60000)} min`;
      else timeText = "À l'instant";
    }
    return {
      icon: def.icon,
      text: def.text(order),
      time: timeText,
      order_id: order.id,
    };
  });
}

export async function duplicateOrder(orderId: number): Promise<number | null> {
  const original = await getOrderById(orderId);
  if (!original) return null;

  const validityDays = original.validityDays ?? 30;
  const validityDate = new Date();
  validityDate.setDate(validityDate.getDate() + validityDays);

  const newOrderId = await createOrder({
    clientName: original.clientName,
    clientEmail: original.clientEmail,
    clientPhone: original.clientPhone,
    clientAddress: original.clientAddress,
    clientId: original.clientId,
    description: original.description,
    quantity: original.quantity,
    unitPrice: original.unitPrice,
    totalAmount: original.totalAmount ?? 0,
    totalHt: original.totalHt ?? 0,
    totalTva: original.totalTva ?? 0,
    totalTtc: original.totalTtc ?? 0,
    devisStatus: "brouillon",
    validityDays,
    validityDate,
    cgvText: original.cgvText,
    paymentTerms: original.paymentTerms,
    globalDiscountType: original.globalDiscountType ?? "none",
    globalDiscountValue: original.globalDiscountValue ?? 0,
    duplicatedFromId: orderId,
    notes: original.notes,
  });

  const lines = original.devisLines;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    await prisma.devisLine.create({
      data: {
        orderId: newOrderId,
        position: i,
        articleId: line.articleId,
        designation: line.designation,
        description: line.description ?? undefined,
        quantity: line.quantity,
        unit: line.unit,
        unitPrice: line.unitPrice,
        discountType: line.discountType,
        discountValue: line.discountValue,
        tvaRate: line.tvaRate,
        lineTotalHt: line.lineTotalHt,
        lineTotalTva: line.lineTotalTva,
        lineTotalTtc: line.lineTotalTtc,
        notes: line.notes ?? undefined,
      },
    });
  }

  return newOrderId;
}
