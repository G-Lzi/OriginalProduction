import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { linkDevisToContact } from "@/lib/client-matching";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ ref: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  try {
    const { ref } = await params;
    const { contact_id } = await req.json();
    if (!contact_id) {
      return NextResponse.json({ error: "contact_id requis" }, { status: 400 });
    }

    const result = await linkDevisToContact(ref, contact_id);
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
