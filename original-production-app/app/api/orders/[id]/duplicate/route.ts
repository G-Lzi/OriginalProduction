import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import * as orders from "@/lib/orders";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  const { id: idParam } = await params;
  const id = Number(idParam);
  if (Number.isNaN(id)) return NextResponse.json({ error: "ID invalide" }, { status: 400 });
  const newId = await orders.duplicateOrder(id);
  if (newId === null) return NextResponse.json({ error: "Devis introuvable" }, { status: 404 });
  return NextResponse.json({ id: newId });
}
