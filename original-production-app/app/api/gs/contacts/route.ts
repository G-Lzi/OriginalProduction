import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getAllContacts, createContact } from "@/lib/google-sheets";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  try {
    const contacts = await getAllContacts();
    return NextResponse.json(contacts);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  try {
    const body = await req.json();
    if (!body.nom) {
      return NextResponse.json({ error: "nom requis" }, { status: 400 });
    }
    const contact = await createContact({
      entreprise_id: body.entreprise_id || "",
      nom: body.nom,
      prenom: body.prenom || "",
      email: body.email || "",
      telephone: body.telephone || "",
      poste: body.poste || "",
    });
    return NextResponse.json(contact, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
