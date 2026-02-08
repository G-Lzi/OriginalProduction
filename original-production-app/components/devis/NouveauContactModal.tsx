"use client";

import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { Entreprise } from "@/types/entreprises";
import type { ContactAvecEntreprise } from "@/types/contacts";

type NouveauContactModalProps = {
  open: boolean;
  onClose: () => void;
  onCreated: (contact: ContactAvecEntreprise) => void;
  initialEmail?: string;
};

export function NouveauContactModal({
  open,
  onClose,
  onCreated,
  initialEmail = "",
}: NouveauContactModalProps) {
  const [email, setEmail] = useState(initialEmail);
  const [prenom, setPrenom] = useState("");
  const [nom, setNom] = useState("");
  const [telephone, setTelephone] = useState("");
  const [poste, setPoste] = useState("");
  const [entrepriseId, setEntrepriseId] = useState("");
  const [entreprises, setEntreprises] = useState<Entreprise[]>([]);
  const [showNewEntreprise, setShowNewEntreprise] = useState(false);
  const [newEntreprise, setNewEntreprise] = useState({ raison_sociale: "", categorie: "Public" as "Agence" | "Public", adresse: "", telephone: "", siret: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setEmail(initialEmail);
      fetch("/api/gs/entreprises")
        .then((r) => r.json())
        .then((data) => setEntreprises(Array.isArray(data) ? data : []))
        .catch(() => setEntreprises([]));
    }
  }, [open, initialEmail]);

  async function handleSave() {
    if (!nom.trim()) {
      alert("Le nom est requis.");
      return;
    }
    setSaving(true);
    try {
      let finalEntrepriseId = entrepriseId;
      let finalEntreprise: Entreprise | null = null;

      // Create new entreprise if needed
      if (showNewEntreprise && newEntreprise.raison_sociale.trim()) {
        const res = await fetch("/api/gs/entreprises", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(newEntreprise),
        });
        if (res.ok) {
          finalEntreprise = await res.json();
          finalEntrepriseId = finalEntreprise!.entreprise_id;
        }
      } else if (entrepriseId) {
        finalEntreprise = entreprises.find((e) => e.entreprise_id === entrepriseId) ?? null;
      }

      // Create contact
      const res = await fetch("/api/gs/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entreprise_id: finalEntrepriseId,
          nom,
          prenom,
          email,
          telephone,
          poste,
        }),
      });
      if (!res.ok) throw new Error("Erreur lors de la création");

      const contact = await res.json();
      onCreated({
        ...contact,
        entreprise: finalEntreprise,
        categorieClient: finalEntreprise?.categorie ?? "Public",
      });
      handleReset();
    } catch {
      alert("Erreur lors de la création du contact.");
    } finally {
      setSaving(false);
    }
  }

  function handleReset() {
    setEmail("");
    setPrenom("");
    setNom("");
    setTelephone("");
    setPoste("");
    setEntrepriseId("");
    setShowNewEntreprise(false);
    setNewEntreprise({ raison_sociale: "", categorie: "Public", adresse: "", telephone: "", siret: "" });
    onClose();
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="mx-4 w-full max-w-lg rounded-xl border border-gray-200 bg-white p-6 shadow-xl">
        <h3 className="mb-4 text-lg font-bold">Nouveau contact</h3>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-500">Prénom</label>
              <Input value={prenom} onChange={(e) => setPrenom(e.target.value)} placeholder="Prénom" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-500">Nom *</label>
              <Input value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Nom" />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-500">Email</label>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@example.com" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-500">Téléphone</label>
              <Input value={telephone} onChange={(e) => setTelephone(e.target.value)} placeholder="Téléphone" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-500">Poste</label>
              <Input value={poste} onChange={(e) => setPoste(e.target.value)} placeholder="Poste" />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-500">Entreprise</label>
            <select
              value={entrepriseId}
              onChange={(e) => {
                setEntrepriseId(e.target.value);
                setShowNewEntreprise(false);
              }}
              className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm"
            >
              <option value="">-- Aucune --</option>
              {entreprises.map((e) => (
                <option key={e.entreprise_id} value={e.entreprise_id}>
                  {e.raison_sociale} ({e.categorie})
                </option>
              ))}
            </select>
            <button
              type="button"
              className="mt-1 text-xs text-blue-600 hover:underline"
              onClick={() => {
                setShowNewEntreprise(!showNewEntreprise);
                setEntrepriseId("");
              }}
            >
              {showNewEntreprise ? "Annuler" : "+ Nouvelle entreprise"}
            </button>
          </div>

          {showNewEntreprise && (
            <div className="space-y-2 rounded-lg border border-blue-200 bg-blue-50 p-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-500">Raison sociale *</label>
                <Input
                  value={newEntreprise.raison_sociale}
                  onChange={(e) => setNewEntreprise({ ...newEntreprise, raison_sociale: e.target.value })}
                  placeholder="Nom de l'entreprise"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-500">Catégorie</label>
                <select
                  value={newEntreprise.categorie}
                  onChange={(e) => setNewEntreprise({ ...newEntreprise, categorie: e.target.value as "Agence" | "Public" })}
                  className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm"
                >
                  <option value="Public">Public</option>
                  <option value="Agence">Agence</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-500">Adresse</label>
                <Input
                  value={newEntreprise.adresse}
                  onChange={(e) => setNewEntreprise({ ...newEntreprise, adresse: e.target.value })}
                  placeholder="Adresse"
                />
              </div>
            </div>
          )}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={handleReset}>
            Annuler
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Création..." : "Créer le contact"}
          </Button>
        </div>
      </div>
    </div>
  );
}
