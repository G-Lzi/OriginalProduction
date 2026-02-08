import { NextRequest, NextResponse } from "next/server";
import { matchContactByEmail } from "@/lib/client-matching";
import {
  createDevis,
  getNextDevisReference,
  saveDevisLignes,
  getAllMatieres,
  updateDevis,
} from "@/lib/google-sheets";
import {
  calculerSousTotalLigne,
  calculerTotauxLigne,
  calculerTotauxDevis,
  calculerSurfaceM2,
} from "@/lib/calculs-devis";
import type { DevisLigne, DevisPrefillRequest } from "@/types/devis";

export async function POST(req: NextRequest) {
  // Auth via Bearer token (for N8N)
  const authHeader = req.headers.get("authorization");
  const expectedKey = process.env.N8N_API_KEY;
  if (!expectedKey || authHeader !== `Bearer ${expectedKey}`) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const body: DevisPrefillRequest = await req.json();
    if (!body.client_email) {
      return NextResponse.json({ error: "client_email requis" }, { status: 400 });
    }

    // Match contact
    const match = await matchContactByEmail(body.client_email);
    const contact_inconnu = !match;
    const categorieClient = match?.categorieClient || "Public";

    // Load matieres for dimension line price lookups
    const matieres = await getAllMatieres();

    const reference = await getNextDevisReference();
    const now = new Date();
    const validite = new Date(now.getTime() + 30 * 86400000);

    // Convert pre-fill lines to DevisLigne format with calculated totals
    const lignes: DevisLigne[] = (body.lignes || []).map((l, i) => {
      const mode = l.mode || "forfait";
      const base = {
        position: i,
        designation: l.designation || "",
        description: l.description || "",
        quantity: l.quantity || 1,
        tva_rate: 20,
        discount_type: "none" as const,
        discount_value: 0,
        line_total_ht: 0,
        line_total_tva: 0,
        line_total_ttc: 0,
        notes: "",
      };

      let ligne: DevisLigne;

      if (mode === "dimensions") {
        const largeur_mm = l.largeur_mm || 0;
        const hauteur_mm = l.hauteur_mm || 0;
        const surface_m2 = calculerSurfaceM2(largeur_mm, hauteur_mm);
        // Look up matiere price based on category
        const matiere = matieres.find((m) => m.matiere_id === l.matiere_id);
        const prix_m2 = matiere
          ? (categorieClient === "Agence" ? matiere.prix_m2_agence : matiere.prix_m2_public)
          : 0;

        ligne = {
          ...base,
          mode: "dimensions" as const,
          matiere_id: l.matiere_id || "",
          largeur_mm,
          hauteur_mm,
          surface_m2,
          prix_m2,
          finitions_json: "[]",
          recto_verso: false,
        };
      } else if (mode === "article") {
        ligne = {
          ...base,
          mode: "article" as const,
          article_id: null,
          unit: "unite",
          unit_price: l.unit_price || 0,
        };
      } else {
        ligne = {
          ...base,
          mode: "forfait" as const,
          unit_price: l.unit_price || 0,
        };
      }

      // Calculate line totals
      const subtotal = calculerSousTotalLigne(ligne);
      const totaux = calculerTotauxLigne(subtotal, ligne.discount_type, ligne.discount_value, ligne.tva_rate);
      return { ...ligne, ...totaux };
    });

    // Calculate devis-level totals
    const devisTotaux = calculerTotauxDevis(lignes, "none", 0);

    const contactNom = match ? `${match.contact.prenom} ${match.contact.nom}`.trim() : "";
    const contactEmail = match ? match.contact.email : body.client_email;

    const devis = await createDevis({
      reference,
      contact_id: match?.contact.contact_id || "",
      entreprise_id: match?.entreprise?.entreprise_id || "",
      categorie_client: categorieClient,
      contact_nom: contactNom,
      contact_email: contactEmail,
      statut: "brouillon",
      date_creation: now.toISOString().slice(0, 10),
      date_validite: validite.toISOString().slice(0, 10),
      total_ht: devisTotaux.total_ht,
      total_tva: devisTotaux.total_tva,
      total_ttc: devisTotaux.total_ttc,
      global_discount_type: "none",
      global_discount_value: 0,
      source: "email_ai",
      contact_inconnu,
      notes: body.notes || "",
    });

    if (lignes.length > 0) {
      await saveDevisLignes(reference, lignes);
    }

    // Update devis totals (createDevis already has them, but ensure consistency)
    if (devisTotaux.total_ht > 0) {
      await updateDevis(reference, {
        total_ht: devisTotaux.total_ht,
        total_tva: devisTotaux.total_tva,
        total_ttc: devisTotaux.total_ttc,
      });
    }

    return NextResponse.json({
      reference: devis.reference,
      contact_inconnu,
      message: contact_inconnu
        ? `Devis ${reference} créé — contact inconnu (${body.client_email})`
        : `Devis ${reference} créé pour ${match!.contact.prenom} ${match!.contact.nom}`,
    }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
