import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getAllFinitions } from "@/lib/google-sheets";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  try {
    const finitions = await getAllFinitions();
    return NextResponse.json(finitions);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
