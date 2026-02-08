// --- Line item types (discriminated union on `mode`) ---

export type DevisLigneBase = {
  position: number;
  designation: string;
  description: string;
  quantity: number;
  tva_rate: number;
  discount_type: "none" | "percent" | "fixed";
  discount_value: number;
  line_total_ht: number;
  line_total_tva: number;
  line_total_ttc: number;
  notes: string;
};

export type DevisLigneArticle = DevisLigneBase & {
  mode: "article";
  article_id: string | null;
  unit: string;
  unit_price: number;
};

export type DevisLigneDimensions = DevisLigneBase & {
  mode: "dimensions";
  matiere_id: string;
  largeur_mm: number;
  hauteur_mm: number;
  surface_m2: number;
  prix_m2: number;
  finitions_json: string; // JSON array of { finition_id, nom, prix, mode_calcul, cout }
  recto_verso: boolean;
};

export type DevisLigneForfait = DevisLigneBase & {
  mode: "forfait";
  unit_price: number;
};

export type DevisLigne = DevisLigneArticle | DevisLigneDimensions | DevisLigneForfait;

// --- Devis (quote) ---

export type DevisStatut = "brouillon" | "envoye" | "valide" | "refuse";
export type DevisSource = "manuel" | "email_ai";

export type Devis = {
  reference: string; // DEV-YYYY-XXXX
  contact_id: string;
  entreprise_id: string;
  categorie_client: "Agence" | "Public";
  contact_nom: string;
  contact_email: string;
  statut: DevisStatut;
  date_creation: string;
  date_validite: string;
  total_ht: number;
  total_tva: number;
  total_ttc: number;
  global_discount_type: "none" | "percent" | "fixed";
  global_discount_value: number;
  source: DevisSource;
  contact_inconnu: boolean;
  notes: string;
  created_at: string;
  updated_at: string;
};

export type DevisCreate = Omit<Devis, "created_at" | "updated_at">;

export type DevisAvecLignes = Devis & {
  lignes: DevisLigne[];
};

// --- Pre-fill (N8N integration) ---

export type DevisPrefillRequest = {
  client_email: string;
  lignes: Array<{
    designation: string;
    description?: string;
    quantity?: number;
    mode?: "article" | "dimensions" | "forfait";
    largeur_mm?: number;
    hauteur_mm?: number;
    matiere_id?: string;
    unit_price?: number;
  }>;
  notes?: string;
};

export type DevisPrefillResponse = {
  reference: string;
  contact_inconnu: boolean;
  message: string;
};
