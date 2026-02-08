import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { initializeSheets } from "@/lib/google-sheets";

export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  try {
    const created = await initializeSheets();
    return NextResponse.json({
      message: created.length ? `Tabs créés: ${created.join(", ")}` : "Tous les tabs existent déjà.",
      created,
    });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
