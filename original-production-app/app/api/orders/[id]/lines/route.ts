import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import * as devisLines from "@/lib/devis-lines";

const lineSchema = {
  designation: (v: unknown) => typeof v === "string" && v.trim().length > 0,
  quantity: (v: unknown) => typeof v === "number" && v >= 0,
  unitPrice: (v: unknown) => typeof v === "number" && v >= 0,
  unit: (v: unknown) => typeof v === "string",
  discountType: (v: unknown) => ["none", "percent", "fixed"].includes(String(v)),
  discountValue: (v: unknown) => typeof v === "number",
  tvaRate: (v: unknown) => typeof v === "number",
  articleId: (v: unknown) => v === null || typeof v === "number",
  notes: (v: unknown) => true,
  description: (v: unknown) => true,
};

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  const { id: idParam } = await params;
  const orderId = Number(idParam);
  if (Number.isNaN(orderId)) return NextResponse.json({ error: "ID invalide" }, { status: 400 });
  const body = await request.json();
  const lines = Array.isArray(body) ? body : body.lines;
  if (!Array.isArray(lines))
    return NextResponse.json({ error: "Tableau de lignes requis" }, { status: 400 });
  const normalized = lines
    .map((l: Record<string, unknown>) => {
      const articleId = l.article_id ?? l.articleId;
      const discountType = ["none", "percent", "fixed"].includes(String(l.discount_type ?? l.discountType))
        ? (l.discount_type ?? l.discountType)
        : "none";
      return {
        articleId: articleId != null ? Number(articleId) : null,
        designation: String(l.designation ?? "").trim(),
        description: l.description ? String(l.description) : undefined,
        quantity: Number(l.quantity) || 0,
        unit: (typeof l.unit === "string" ? l.unit : "unite") || "unite",
        unitPrice: Number(l.unit_price ?? l.unitPrice) || 0,
        discountType: discountType as "none" | "percent" | "fixed",
        discountValue: Number(l.discount_value ?? l.discountValue) || 0,
        tvaRate: Number(l.tva_rate ?? l.tvaRate) || 20,
        notes: l.notes ? String(l.notes) : undefined,
      };
    })
    .filter((l) => l.designation.length > 0);
  await devisLines.saveDevisLines(orderId, normalized);
  return NextResponse.json({ ok: true });
}
