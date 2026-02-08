import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import * as articles from "@/lib/articles";
import { z } from "zod";

const createSchema = z.object({
  reference: z.string().optional(),
  name: z.string().min(1),
  description: z.string().optional(),
  unitPrice: z.number().optional(),
  category: z.string().optional(),
  isActive: z.number().optional(),
  defaultTvaRate: z.number().optional(),
  unit: z.string().optional(),
});

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  const { searchParams } = new URL(request.url);
  const activeOnly = searchParams.get("activeOnly") !== "false";
  const list = await articles.getAllArticles(activeOnly);
  return NextResponse.json(list);
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  const body = await request.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json({ error: "Données invalides", details: parsed.error.flatten() }, { status: 400 });
  const id = await articles.createArticle(parsed.data);
  return NextResponse.json({ id });
}
