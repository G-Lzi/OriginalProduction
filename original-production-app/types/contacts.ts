import type { Entreprise } from "./entreprises";

export type Contact = {
  contact_id: string; // CON-001
  entreprise_id: string;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  poste: string;
  created_at: string;
};

export type ContactCreate = Omit<Contact, "contact_id" | "created_at">;

export type ContactAvecEntreprise = Contact & {
  entreprise: Entreprise | null;
  categorieClient: "Agence" | "Public";
};

export type ContactMatchResult = {
  contact: Contact;
  entreprise: Entreprise | null;
  categorieClient: "Agence" | "Public";
} | null;
