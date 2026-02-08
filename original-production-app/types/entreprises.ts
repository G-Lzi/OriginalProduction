export type Entreprise = {
  entreprise_id: string; // ENT-001
  raison_sociale: string;
  adresse: string;
  telephone: string;
  categorie: "Agence" | "Public";
  siret: string;
  created_at: string;
};

export type EntrepriseCreate = Omit<Entreprise, "entreprise_id" | "created_at">;
