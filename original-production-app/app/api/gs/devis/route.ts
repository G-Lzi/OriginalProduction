import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  getAllDevis,
  createDevis,
  getNextDevisReference,
  saveDevisLignes,
} from "@/lib/google-sheets";
import { calculerTotauxDevis } from "@/lib/calculs-devis";
import type { DevisLigne } from "@/types/devis";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  try {
    const devis = await getAllDevis();
    return NextResponse.json(devis);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  try {
    const body = await req.json();
    const reference = await getNextDevisReference();
    const lignes: DevisLigne[] = body.lignes || [];
    const globalDiscountType = body.global_discount_type || "none";
    const globalDiscountValue = body.global_discount_value || 0;

    const totaux = calculerTotauxDevis(lignes, globalDiscountType, globalDiscountValue);

    const now = new Date();
    const validite = new Date(now.getTime() + 30 * 86400000);

    const devis = await createDevis({
      reference,
      contact_id: body.contact_id || "",
      entreprise_id: body.entreprise_id || "",
      categorie_client: body.categorie_client || "Public",
      contact_nom: body.contact_nom || "",
      contact_email: body.contact_email || "",
      statut: body.statut || "brouillon",
      date_creation: now.toISOString().slice(0, 10),
      date_validite: validite.toISOString().slice(0, 10),
      total_ht: totaux.total_ht,
      total_tva: totaux.total_tva,
      total_ttc: totaux.total_ttc,
      global_discount_type: globalDiscountType,
      global_discount_value: globalDiscountValue,
      source: body.source || "manuel",
      contact_inconnu: body.contact_inconnu || false,
      notes: body.notes || "",
    });

    if (lignes.length > 0) {
      await saveDevisLignes(reference, lignes);
    }

    return NextResponse.json({ reference: devis.reference, devis }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
