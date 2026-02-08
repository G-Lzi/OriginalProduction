/**
 * Seed the database with articles, clients, and company settings.
 * Run with: npx prisma db seed
 */
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const ARTICLES = [
  { name: "Flyer A5", description: "Flyer A5 recto-verso, impression quadri", unitPrice: 0.15, category: "Flyers" },
  { name: "Flyer A4", description: "Flyer A4 recto-verso, impression quadri", unitPrice: 0.25, category: "Flyers" },
  { name: "Affiche A3", description: "Affiche A3, impression quadri sur papier couche 170g", unitPrice: 1.5, category: "Affiches" },
  { name: "Affiche A2", description: "Affiche A2, impression quadri sur papier couche 170g", unitPrice: 2.8, category: "Affiches" },
  { name: "Affiche A1", description: "Affiche A1, impression quadri sur papier couche 170g", unitPrice: 5.5, category: "Affiches" },
  { name: "Carte de visite", description: "Carte de visite 85x55mm, recto-verso, 350g", unitPrice: 0.12, category: "Cartes" },
  { name: "Carte de visite premium", description: "Carte de visite 85x55mm, recto-verso, 400g pelliculage mat", unitPrice: 0.25, category: "Cartes" },
  { name: "Dépliant 2 volets A5", description: "Dépliant 2 volets format A5 fermé, quadri R/V", unitPrice: 0.35, category: "Dépliants" },
  { name: "Dépliant 3 volets A4", description: "Dépliant 3 volets format A4 fermé, quadri R/V", unitPrice: 0.55, category: "Dépliants" },
  { name: "Brochure 8 pages A5", description: "Brochure 8 pages A5, piquage métal, couverture 250g", unitPrice: 1.8, category: "Brochures" },
  { name: "Brochure 16 pages A5", description: "Brochure 16 pages A5, piquage métal, couverture 250g", unitPrice: 2.9, category: "Brochures" },
  { name: "Catalogue 32 pages A4", description: "Catalogue 32 pages A4, dos carré collé, couverture 300g", unitPrice: 8.5, category: "Catalogues" },
  { name: "Autocollant vinyle", description: "Autocollant vinyle adhésif permanent, découpe forme", unitPrice: 3.2, category: "Adhésifs" },
  { name: "Bâche PVC", description: "Bâche PVC 500g/m² avec œillets, impression grand format", unitPrice: 25, category: "Grand format" },
  { name: "Roll-up 85x200", description: "Roll-up standard 85x200cm avec housse", unitPrice: 89, category: "PLV" },
  { name: "Kakemono 60x160", description: "Kakemono suspendu 60x160cm", unitPrice: 45, category: "PLV" },
];

const CLIENTS = [
  { name: "Laboratoire Aguettant", email: "achats@aguettant.com", phone: "04 72 72 72 72", address: "Lyon" },
  { name: "Groupe Citadelle", email: "communication@citadelle.fr", phone: "04 75 75 75 75", address: "Valence" },
  { name: "Mairie de Tain-l'Hermitage", email: "mairie@ville-tain-hermitage.fr", phone: "04 75 08 08 08", address: "Tain-l'Hermitage" },
  { name: "Crouzet Automatismes", email: "print@crouzet.com", phone: "04 75 75 00 00", address: "Valence" },
  { name: "Valrhona SA", email: "marketing@valrhona.com", phone: "04 75 07 07 07", address: "Tain-l'Hermitage" },
];

async function main() {
  const count = await prisma.article.count();
  let ref = count + 1;
  for (const a of ARTICLES) {
    const existing = await prisma.article.findFirst({ where: { name: a.name } });
    if (!existing) {
      await prisma.article.create({
        data: {
          reference: "ART-" + String(ref++).padStart(4, "0"),
          name: a.name,
          description: a.description,
          unitPrice: a.unitPrice,
          category: a.category,
        },
      });
    }
  }
  for (const c of CLIENTS) {
    const existing = await prisma.client.findFirst({ where: { name: c.name } });
    if (!existing) {
      await prisma.client.create({
        data: { name: c.name, email: c.email, phone: c.phone, address: c.address },
      });
    }
  }
  await prisma.companySetting.upsert({ where: { key: "default_tva_rate" }, create: { key: "default_tva_rate", value: "20.0" }, update: {} });
  await prisma.companySetting.upsert({ where: { key: "default_validity_days" }, create: { key: "default_validity_days", value: "30" }, update: {} });
  await prisma.companySetting.upsert({ where: { key: "payment_terms" }, create: { key: "payment_terms", value: "30 jours net" }, update: {} });
  await prisma.companySetting.upsert({
    where: { key: "default_cgv" },
    create: {
      key: "default_cgv",
      value: "Conditions générales de vente:\n- Devis valable pour la durée indiquée\n- Acompte de 30% à la commande\n- Solde à la livraison\n- Délai de paiement: 30 jours net\n- Pénalités de retard: 3x taux légal",
    },
    update: {},
  });
  console.log("Seed done: articles, clients and company settings.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
