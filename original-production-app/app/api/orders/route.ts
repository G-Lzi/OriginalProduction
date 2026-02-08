import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import * as orders from "@/lib/orders";
import { z } from "zod";

const createSchema = z.object({
  clientId: z.number().nullable().optional(),
  clientName: z.string().min(1),
  clientEmail: z.string().nullable().optional(),
  clientPhone: z.string().nullable().optional(),
  clientAddress: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  quantity: z.number().optional(),
  unitPrice: z.number().optional(),
  totalAmount: z.number().optional(),
  totalHt: z.number().optional(),
  totalTva: z.number().optional(),
  totalTtc: z.number().optional(),
  notes: z.string().nullable().optional(),
  devisStatus: z.enum(["brouillon", "envoye", "valide", "refuse"]).optional(),
  validityDays: z.number().optional(),
  cgvText: z.string().nullable().optional(),
  paymentTerms: z.string().nullable().optional(),
  globalDiscountType: z.string().optional(),
  globalDiscountValue: z.number().optional(),
  duplicatedFromId: z.number().nullable().optional(),
  templateId: z.number().nullable().optional(),
});

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  const list = await orders.getAllOrders();
  return NextResponse.json(list);
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  const body = await request.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json({ error: "Données invalides", details: parsed.error.flatten() }, { status: 400 });
  const id = await orders.createOrder(parsed.data as Parameters<typeof orders.createOrder>[0]);
  return NextResponse.json({ id });
}
