/**
 * Google Sheets data layer — replaces Prisma/SQLite for devis-related entities.
 *
 * Uses the "Devis Tracker", "Devis Lignes", "Entreprises", "Contacts",
 * "Matieres", "Articles", "Finitions" tabs in a single Google Spreadsheet.
 */
import { GoogleSpreadsheet, GoogleSpreadsheetWorksheet } from "google-spreadsheet";
import { JWT } from "google-auth-library";
import type { Entreprise, EntrepriseCreate } from "@/types/entreprises";
import type { Contact, ContactCreate } from "@/types/contacts";
import type { Matiere } from "@/types/matieres";
import type { Finition } from "@/types/finitions";
import type { Devis, DevisCreate, DevisLigne } from "@/types/devis";

// ──────────────────────────────── Auth ────────────────────────────────

function getAuth(): JWT {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const key = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!email || !key) throw new Error("Missing GOOGLE_SERVICE_ACCOUNT_EMAIL or GOOGLE_PRIVATE_KEY");
  return new JWT({ email, key, scopes: ["https://www.googleapis.com/auth/spreadsheets"] });
}

let _doc: GoogleSpreadsheet | null = null;

async function getDoc(): Promise<GoogleSpreadsheet> {
  if (_doc) return _doc;
  const sheetId = process.env.GOOGLE_SHEET_ID;
  if (!sheetId) throw new Error("Missing GOOGLE_SHEET_ID");
  const doc = new GoogleSpreadsheet(sheetId, getAuth());
  await doc.loadInfo();
  _doc = doc;
  return doc;
}

async function getSheet(title: string): Promise<GoogleSpreadsheetWorksheet> {
  const doc = await getDoc();
  const sheet = doc.sheetsByTitle[title];
  if (!sheet) throw new Error(`Sheet "${title}" not found. Run /api/gs/init first.`);
  return sheet;
}

// ──────────────────────────── Init / Setup ────────────────────────────

const SHEET_DEFINITIONS: Record<string, string[]> = {
  "Devis Tracker": [
    "reference", "contact_id", "entreprise_id", "categorie_client",
    "contact_nom", "contact_email",
    "statut", "date_creation", "date_validite",
    "total_ht", "total_tva", "total_ttc",
    "global_discount_type", "global_discount_value",
    "source", "contact_inconnu", "notes",
    "created_at", "updated_at",
  ],
  "Devis Lignes": [
    "devis_reference", "position", "mode", "designation", "description",
    "quantity", "tva_rate", "discount_type", "discount_value",
    "line_total_ht", "line_total_tva", "line_total_ttc",
    "article_id", "unit", "unit_price",
    "matiere_id", "largeur_mm", "hauteur_mm", "surface_m2", "prix_m2",
    "finitions_json", "recto_verso", "notes",
  ],
  Entreprises: [
    "entreprise_id", "raison_sociale", "adresse", "telephone",
    "categorie", "siret", "created_at",
  ],
  Contacts: [
    "contact_id", "entreprise_id", "nom", "prenom",
    "email", "telephone", "poste", "created_at",
  ],
  Matieres: [
    "matiere_id", "nom", "prix_m2_public", "prix_m2_agence",
    "categorie", "grammage", "is_active",
  ],
  Articles: [
    "article_id", "nom", "description",
    "prix_unitaire_public", "prix_unitaire_agence",
    "categorie", "is_active",
  ],
  Finitions: [
    "finition_id", "nom", "type", "categorie",
    "prix_public", "prix_agence", "mode_calcul", "is_active",
  ],
};

export async function initializeSheets(): Promise<string[]> {
  const doc = await getDoc();
  const created: string[] = [];

  for (const [title, headers] of Object.entries(SHEET_DEFINITIONS)) {
    if (!doc.sheetsByTitle[title]) {
      await doc.addSheet({ title, headerValues: headers });
      created.push(title);
    }
  }

  return created;
}

// ──────────────────────────── ID Generators ───────────────────────────

async function getNextId(sheet: GoogleSpreadsheetWorksheet, idColumn: string, prefix: string): Promise<string> {
  const rows = await sheet.getRows();
  let maxNum = 0;
  for (const row of rows) {
    const id = row.get(idColumn) as string;
    if (id?.startsWith(prefix + "-")) {
      const num = parseInt(id.replace(prefix + "-", ""), 10);
      if (!isNaN(num) && num > maxNum) maxNum = num;
    }
  }
  return `${prefix}-${String(maxNum + 1).padStart(3, "0")}`;
}

// ──────────────────────────── Entreprises ─────────────────────────────

export async function getAllEntreprises(): Promise<Entreprise[]> {
  const sheet = await getSheet("Entreprises");
  const rows = await sheet.getRows();
  return rows.map((r) => ({
    entreprise_id: r.get("entreprise_id"),
    raison_sociale: r.get("raison_sociale"),
    adresse: r.get("adresse") || "",
    telephone: r.get("telephone") || "",
    categorie: (r.get("categorie") as "Agence" | "Public") || "Public",
    siret: r.get("siret") || "",
    created_at: r.get("created_at") || "",
  }));
}

export async function getEntrepriseById(id: string): Promise<Entreprise | null> {
  const all = await getAllEntreprises();
  return all.find((e) => e.entreprise_id === id) ?? null;
}

export async function createEntreprise(data: EntrepriseCreate): Promise<Entreprise> {
  const sheet = await getSheet("Entreprises");
  const entreprise_id = await getNextId(sheet, "entreprise_id", "ENT");
  const now = new Date().toISOString();
  await sheet.addRow({
    entreprise_id,
    raison_sociale: data.raison_sociale,
    adresse: data.adresse,
    telephone: data.telephone,
    categorie: data.categorie,
    siret: data.siret,
    created_at: now,
  });
  return { ...data, entreprise_id, created_at: now };
}

// ──────────────────────────── Contacts ────────────────────────────────

export async function getAllContacts(): Promise<Contact[]> {
  const sheet = await getSheet("Contacts");
  const rows = await sheet.getRows();
  return rows.map((r) => ({
    contact_id: r.get("contact_id"),
    entreprise_id: r.get("entreprise_id") || "",
    nom: r.get("nom"),
    prenom: r.get("prenom") || "",
    email: r.get("email") || "",
    telephone: r.get("telephone") || "",
    poste: r.get("poste") || "",
    created_at: r.get("created_at") || "",
  }));
}

export async function getContactByEmail(email: string): Promise<Contact | null> {
  const all = await getAllContacts();
  return all.find((c) => c.email.toLowerCase() === email.toLowerCase()) ?? null;
}

export async function getContactById(id: string): Promise<Contact | null> {
  const all = await getAllContacts();
  return all.find((c) => c.contact_id === id) ?? null;
}

export async function createContact(data: ContactCreate): Promise<Contact> {
  const sheet = await getSheet("Contacts");
  const contact_id = await getNextId(sheet, "contact_id", "CON");
  const now = new Date().toISOString();
  await sheet.addRow({
    contact_id,
    entreprise_id: data.entreprise_id,
    nom: data.nom,
    prenom: data.prenom,
    email: data.email,
    telephone: data.telephone,
    poste: data.poste,
    created_at: now,
  });
  return { ...data, contact_id, created_at: now };
}

// ──────────────────────────── Matieres ────────────────────────────────

export async function getAllMatieres(): Promise<Matiere[]> {
  const sheet = await getSheet("Matieres");
  const rows = await sheet.getRows();
  return rows
    .map((r) => ({
      matiere_id: r.get("matiere_id"),
      nom: r.get("nom"),
      prix_m2_public: parseFloat(r.get("prix_m2_public")) || 0,
      prix_m2_agence: parseFloat(r.get("prix_m2_agence")) || 0,
      categorie: r.get("categorie") || "",
      grammage: r.get("grammage") || "",
      is_active: r.get("is_active") !== "false",
    }))
    .filter((m) => m.is_active);
}

// ──────────────────────────── Articles (GS) ──────────────────────────

export type ArticleGS = {
  article_id: string;
  nom: string;
  description: string;
  prix_unitaire_public: number;
  prix_unitaire_agence: number;
  categorie: string;
  is_active: boolean;
};

export async function getAllArticlesGS(): Promise<ArticleGS[]> {
  const sheet = await getSheet("Articles");
  const rows = await sheet.getRows();
  return rows
    .map((r) => ({
      article_id: r.get("article_id"),
      nom: r.get("nom"),
      description: r.get("description") || "",
      prix_unitaire_public: parseFloat(r.get("prix_unitaire_public")) || 0,
      prix_unitaire_agence: parseFloat(r.get("prix_unitaire_agence")) || 0,
      categorie: r.get("categorie") || "",
      is_active: r.get("is_active") !== "false",
    }))
    .filter((a) => a.is_active);
}

// ──────────────────────────── Finitions ───────────────────────────────

export async function getAllFinitions(): Promise<Finition[]> {
  const sheet = await getSheet("Finitions");
  const rows = await sheet.getRows();
  return rows
    .map((r) => ({
      finition_id: r.get("finition_id"),
      nom: r.get("nom"),
      type: r.get("type") || "",
      categorie: r.get("categorie") || "",
      prix_public: parseFloat(r.get("prix_public")) || 0,
      prix_agence: parseFloat(r.get("prix_agence")) || 0,
      mode_calcul: (r.get("mode_calcul") as "m2" | "perimetre" | "unitaire") || "m2",
      is_active: r.get("is_active") !== "false",
    }))
    .filter((f) => f.is_active);
}

// ──────────────────────────── Devis ───────────────────────────────────

export async function getNextDevisReference(): Promise<string> {
  const sheet = await getSheet("Devis Tracker");
  const rows = await sheet.getRows();
  const year = new Date().getFullYear();
  const prefix = `DEV-${year}-`;
  let maxNum = 0;
  for (const row of rows) {
    const ref = row.get("reference") as string;
    if (ref?.startsWith(prefix)) {
      const num = parseInt(ref.replace(prefix, ""), 10);
      if (!isNaN(num) && num > maxNum) maxNum = num;
    }
  }
  return `${prefix}${String(maxNum + 1).padStart(4, "0")}`;
}

function rowToDevis(r: ReturnType<GoogleSpreadsheetWorksheet["getRows"]> extends Promise<infer U> ? U extends (infer V)[] ? V : never : never): Devis {
  return {
    reference: r.get("reference"),
    contact_id: r.get("contact_id") || "",
    entreprise_id: r.get("entreprise_id") || "",
    categorie_client: (r.get("categorie_client") as "Agence" | "Public") || "Public",
    contact_nom: r.get("contact_nom") || "",
    contact_email: r.get("contact_email") || "",
    statut: (r.get("statut") as Devis["statut"]) || "brouillon",
    date_creation: r.get("date_creation") || "",
    date_validite: r.get("date_validite") || "",
    total_ht: parseFloat(r.get("total_ht")) || 0,
    total_tva: parseFloat(r.get("total_tva")) || 0,
    total_ttc: parseFloat(r.get("total_ttc")) || 0,
    global_discount_type: (r.get("global_discount_type") as Devis["global_discount_type"]) || "none",
    global_discount_value: parseFloat(r.get("global_discount_value")) || 0,
    source: (r.get("source") as Devis["source"]) || "manuel",
    contact_inconnu: r.get("contact_inconnu") === "true",
    notes: r.get("notes") || "",
    created_at: r.get("created_at") || "",
    updated_at: r.get("updated_at") || "",
  };
}

export async function getAllDevis(): Promise<Devis[]> {
  const sheet = await getSheet("Devis Tracker");
  const rows = await sheet.getRows();
  return rows.map(rowToDevis);
}

export async function getDevisById(reference: string): Promise<Devis | null> {
  const sheet = await getSheet("Devis Tracker");
  const rows = await sheet.getRows();
  const row = rows.find((r) => r.get("reference") === reference);
  return row ? rowToDevis(row) : null;
}

export async function createDevis(data: DevisCreate): Promise<Devis> {
  const sheet = await getSheet("Devis Tracker");
  const now = new Date().toISOString();
  await sheet.addRow({
    reference: data.reference,
    contact_id: data.contact_id,
    entreprise_id: data.entreprise_id,
    categorie_client: data.categorie_client,
    contact_nom: data.contact_nom || "",
    contact_email: data.contact_email || "",
    statut: data.statut,
    date_creation: data.date_creation,
    date_validite: data.date_validite,
    total_ht: String(data.total_ht),
    total_tva: String(data.total_tva),
    total_ttc: String(data.total_ttc),
    global_discount_type: data.global_discount_type,
    global_discount_value: String(data.global_discount_value),
    source: data.source,
    contact_inconnu: String(data.contact_inconnu),
    notes: data.notes,
    created_at: now,
    updated_at: now,
  });
  return { ...data, created_at: now, updated_at: now };
}

export async function updateDevis(reference: string, updates: Partial<DevisCreate>): Promise<Devis | null> {
  const sheet = await getSheet("Devis Tracker");
  const rows = await sheet.getRows();
  const row = rows.find((r) => r.get("reference") === reference);
  if (!row) return null;

  const now = new Date().toISOString();
  for (const [key, value] of Object.entries(updates)) {
    if (key !== "reference" && key !== "created_at") {
      row.set(key, typeof value === "boolean" ? String(value) : typeof value === "number" ? String(value) : (value ?? ""));
    }
  }
  row.set("updated_at", now);
  await row.save();

  return rowToDevis(row);
}

// ──────────────────────────── Devis Lignes ────────────────────────────

export async function getDevisLignes(reference: string): Promise<DevisLigne[]> {
  const sheet = await getSheet("Devis Lignes");
  const rows = await sheet.getRows();
  const filtered = rows.filter((r) => r.get("devis_reference") === reference);

  return filtered
    .map((r) => {
      const mode = r.get("mode") as "article" | "dimensions" | "forfait";
      const base = {
        position: parseInt(r.get("position")) || 0,
        designation: r.get("designation") || "",
        description: r.get("description") || "",
        quantity: parseFloat(r.get("quantity")) || 1,
        tva_rate: parseFloat(r.get("tva_rate")) || 20,
        discount_type: (r.get("discount_type") as "none" | "percent" | "fixed") || "none",
        discount_value: parseFloat(r.get("discount_value")) || 0,
        line_total_ht: parseFloat(r.get("line_total_ht")) || 0,
        line_total_tva: parseFloat(r.get("line_total_tva")) || 0,
        line_total_ttc: parseFloat(r.get("line_total_ttc")) || 0,
        notes: r.get("notes") || "",
      };

      if (mode === "article") {
        return {
          ...base,
          mode: "article" as const,
          article_id: r.get("article_id") || null,
          unit: r.get("unit") || "unite",
          unit_price: parseFloat(r.get("unit_price")) || 0,
        };
      } else if (mode === "dimensions") {
        return {
          ...base,
          mode: "dimensions" as const,
          matiere_id: r.get("matiere_id") || "",
          largeur_mm: parseFloat(r.get("largeur_mm")) || 0,
          hauteur_mm: parseFloat(r.get("hauteur_mm")) || 0,
          surface_m2: parseFloat(r.get("surface_m2")) || 0,
          prix_m2: parseFloat(r.get("prix_m2")) || 0,
          finitions_json: r.get("finitions_json") || "[]",
          recto_verso: r.get("recto_verso") === "true",
        };
      } else {
        return {
          ...base,
          mode: "forfait" as const,
          unit_price: parseFloat(r.get("unit_price")) || 0,
        };
      }
    })
    .sort((a, b) => a.position - b.position);
}

export async function saveDevisLignes(reference: string, lignes: DevisLigne[]): Promise<void> {
  const sheet = await getSheet("Devis Lignes");
  const rows = await sheet.getRows();

  // Delete existing lines for this reference
  const existing = rows.filter((r) => r.get("devis_reference") === reference);
  for (const row of existing.reverse()) {
    await row.delete();
  }

  // Add new lines
  for (let i = 0; i < lignes.length; i++) {
    const l = lignes[i];
    const rowData: Record<string, string> = {
      devis_reference: reference,
      position: String(i),
      mode: l.mode,
      designation: l.designation,
      description: l.description || "",
      quantity: String(l.quantity),
      tva_rate: String(l.tva_rate),
      discount_type: l.discount_type,
      discount_value: String(l.discount_value),
      line_total_ht: String(l.line_total_ht),
      line_total_tva: String(l.line_total_tva),
      line_total_ttc: String(l.line_total_ttc),
      notes: l.notes || "",
    };

    if (l.mode === "article") {
      rowData.article_id = l.article_id || "";
      rowData.unit = l.unit;
      rowData.unit_price = String(l.unit_price);
    } else if (l.mode === "dimensions") {
      rowData.matiere_id = l.matiere_id;
      rowData.largeur_mm = String(l.largeur_mm);
      rowData.hauteur_mm = String(l.hauteur_mm);
      rowData.surface_m2 = String(l.surface_m2);
      rowData.prix_m2 = String(l.prix_m2);
      rowData.finitions_json = l.finitions_json;
      rowData.recto_verso = String(l.recto_verso);
    } else if (l.mode === "forfait") {
      rowData.unit_price = String(l.unit_price);
    }

    await sheet.addRow(rowData);
  }
}
