import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  getDevisById,
  updateDevis,
  getDevisLignes,
  saveDevisLignes,
} from "@/lib/google-sheets";
import { calculerTotauxDevis } from "@/lib/calculs-devis";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ ref: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  try {
    const { ref } = await params;
    const devis = await getDevisById(ref);
    if (!devis) return NextResponse.json({ error: "Devis non trouvé" }, { status: 404 });

    const lignes = await getDevisLignes(ref);
    return NextResponse.json({ ...devis, lignes });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ ref: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  try {
    const { ref } = await params;
    const body = await req.json();

    // If lignes are provided, recalculate totals
    if (body.lignes) {
      const globalDiscountType = body.global_discount_type || "none";
      const globalDiscountValue = body.global_discount_value || 0;
      const totaux = calculerTotauxDevis(body.lignes, globalDiscountType, globalDiscountValue);

      body.total_ht = totaux.total_ht;
      body.total_tva = totaux.total_tva;
      body.total_ttc = totaux.total_ttc;

      await saveDevisLignes(ref, body.lignes);
    }

    const { lignes: _, ...updates } = body;
    const devis = await updateDevis(ref, updates);
    if (!devis) return NextResponse.json({ error: "Devis non trouvé" }, { status: 404 });

    return NextResponse.json(devis);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
