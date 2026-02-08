/**
 * Client matching service — isolated from data source.
 * Currently calls Google Sheets, can be swapped later.
 */
import type { ContactAvecEntreprise, ContactMatchResult } from "@/types/contacts";
import { getAllContacts, getContactByEmail, getAllEntreprises, getContactById, updateDevis } from "./google-sheets";

export async function matchContactByEmail(email: string): Promise<ContactMatchResult> {
  const contact = await getContactByEmail(email);
  if (!contact) return null;

  const entreprises = await getAllEntreprises();
  const entreprise = entreprises.find((e) => e.entreprise_id === contact.entreprise_id) ?? null;
  const categorieClient = entreprise?.categorie ?? "Public";

  return { contact, entreprise, categorieClient };
}

export async function searchContacts(query: string, limit = 15): Promise<ContactAvecEntreprise[]> {
  const [contacts, entreprises] = await Promise.all([getAllContacts(), getAllEntreprises()]);

  const q = query.toLowerCase();
  const filtered = contacts.filter((c) => {
    const entreprise = entreprises.find((e) => e.entreprise_id === c.entreprise_id);
    return (
      c.nom.toLowerCase().includes(q) ||
      c.prenom.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      (entreprise?.raison_sociale?.toLowerCase().includes(q) ?? false)
    );
  });

  return filtered.slice(0, limit).map((c) => {
    const entreprise = entreprises.find((e) => e.entreprise_id === c.entreprise_id) ?? null;
    return {
      ...c,
      entreprise,
      categorieClient: entreprise?.categorie ?? "Public",
    };
  });
}

export async function getContactAvecEntreprise(contactId: string): Promise<ContactAvecEntreprise | null> {
  const contacts = await getAllContacts();
  const contact = contacts.find((c) => c.contact_id === contactId);
  if (!contact) return null;

  const entreprises = await getAllEntreprises();
  const entreprise = entreprises.find((e) => e.entreprise_id === contact.entreprise_id) ?? null;

  return {
    ...contact,
    entreprise,
    categorieClient: entreprise?.categorie ?? "Public",
  };
}

export async function linkDevisToContact(reference: string, contactId: string): Promise<{ categorieClient: "Agence" | "Public"; contactNom: string; contactEmail: string }> {
  const contact = await getContactById(contactId);
  if (!contact) throw new Error("Contact introuvable");

  const entreprises = await getAllEntreprises();
  const entreprise = entreprises.find((e) => e.entreprise_id === contact.entreprise_id) ?? null;
  const categorieClient = entreprise?.categorie ?? "Public";
  const contactNom = `${contact.prenom} ${contact.nom}`.trim();
  const contactEmail = contact.email;

  await updateDevis(reference, {
    contact_id: contact.contact_id,
    entreprise_id: contact.entreprise_id,
    categorie_client: categorieClient,
    contact_nom: contactNom,
    contact_email: contactEmail,
    contact_inconnu: false,
  });

  return { categorieClient, contactNom, contactEmail };
}
