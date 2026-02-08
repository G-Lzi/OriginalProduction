import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getAllEntreprises, createEntreprise } from "@/lib/google-sheets";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  try {
    const entreprises = await getAllEntreprises();
    return NextResponse.json(entreprises);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  try {
    const body = await req.json();
    if (!body.raison_sociale) {
      return NextResponse.json({ error: "raison_sociale requis" }, { status: 400 });
    }
    const entreprise = await createEntreprise({
      raison_sociale: body.raison_sociale,
      adresse: body.adresse || "",
      telephone: body.telephone || "",
      categorie: body.categorie || "Public",
      siret: body.siret || "",
    });
    return NextResponse.json(entreprise, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
