import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import * as companySettings from "@/lib/company-settings";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  const settings = await companySettings.getAllCompanySettings();
  return NextResponse.json(settings);
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  const body = await request.json();
  const { key, value } = body;
  if (!key || typeof value !== "string")
    return NextResponse.json({ error: "Clé et valeur requis" }, { status: 400 });
  await companySettings.setCompanySetting(key, value);
  return NextResponse.json({ ok: true });
}
