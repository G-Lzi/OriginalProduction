import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import * as articles from "@/lib/articles";
import * as clients from "@/lib/clients";
import * as orders from "@/lib/orders";

const SAMPLE_ARTICLES = [
  { name: "Flyer A5", description: "Flyer A5 recto-verso, impression quadri", unitPrice: 0.15, category: "Flyers" },
  { name: "Flyer A4", description: "Flyer A4 recto-verso, impression quadri", unitPrice: 0.25, category: "Flyers" },
  { name: "Affiche A3", description: "Affiche A3, impression quadri sur papier couche 170g", unitPrice: 1.5, category: "Affiches" },
  { name: "Affiche A2", description: "Affiche A2, impression quadri sur papier couche 170g", unitPrice: 2.8, category: "Affiches" },
  { name: "Carte de visite", description: "Carte de visite 85x55mm, recto-verso, 350g", unitPrice: 0.12, category: "Cartes" },
  { name: "Brochure 8 pages A5", description: "Brochure 8 pages A5, piquage metal, couverture 250g", unitPrice: 1.8, category: "Brochures" },
];

const SAMPLE_CLIENTS = [
  { name: "Laboratoire Aguettant", email: "achats@aguettant.com", phone: "04 72 72 72 72", address: "Lyon" },
  { name: "Groupe Citadelle", email: "communication@citadelle.fr", phone: "04 75 75 75 75", address: "Valence" },
  { name: "Mairie de Tain-l'Hermitage", email: "mairie@ville-tain-hermitage.fr", phone: "04 75 08 08 08", address: "Tain-l'Hermitage" },
];

export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  const existingArticles = await prisma.article.count();
  if (existingArticles === 0) {
    for (const a of SAMPLE_ARTICLES) {
      const exists = await prisma.article.findFirst({ where: { name: a.name } });
      if (!exists) await articles.createArticle(a);
    }
  }
  for (const c of SAMPLE_CLIENTS) {
    const exists = await clients.getClientByName(c.name);
    if (!exists) await clients.createClient(c);
  }
  const existingOrders = await prisma.order.count();
  if (existingOrders === 0) {
    const id1 = await orders.createOrder({
      clientName: "Laboratoire Aguettant",
      clientEmail: "achats@aguettant.com",
      description: "500x Notices techniques 8 pages",
      quantity: 500,
      unitPrice: 7.68,
      totalAmount: 3840,
      devisStatus: "valide",
    });
    await prisma.order.update({
      where: { id: id1 },
      data: { productionStatus: "en_cours" },
    });
    await orders.createOrder({
      clientName: "Groupe Citadelle",
      clientEmail: "communication@citadelle.fr",
      description: "200x Flyers A5 recto-verso",
      quantity: 200,
      unitPrice: 6.25,
      totalAmount: 1250,
      devisStatus: "envoye",
    });
  }
  await prisma.companySetting.upsert({ where: { key: "default_tva_rate" }, create: { key: "default_tva_rate", value: "20.0" }, update: {} });
  await prisma.companySetting.upsert({ where: { key: "default_validity_days" }, create: { key: "default_validity_days", value: "30" }, update: {} });
  await prisma.companySetting.upsert({ where: { key: "payment_terms" }, create: { key: "payment_terms", value: "30 jours net" }, update: {} });
  return NextResponse.json({ ok: true, message: "Données d'exemple chargées." });
}
