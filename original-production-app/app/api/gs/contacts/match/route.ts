import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { matchContactByEmail } from "@/lib/client-matching";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const email = req.nextUrl.searchParams.get("email") || "";
  if (!email.trim()) return NextResponse.json({ error: "email requis" }, { status: 400 });

  try {
    const result = await matchContactByEmail(email);
    if (!result) {
      return NextResponse.json({ found: false, contact: null, entreprise: null });
    }
    return NextResponse.json({
      found: true,
      contact: result.contact,
      entreprise: result.entreprise,
      categorieClient: result.categorieClient,
    });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
