"use client";

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatAmount } from "@/lib/utils";
import { ContactSelector } from "@/components/devis/ContactSelector";
import { ContactInconnuBanner } from "@/components/devis/ContactInconnuBanner";
import { NouveauContactModal } from "@/components/devis/NouveauContactModal";
import { LigneDimensions } from "@/components/devis/LigneDimensions";
import { LigneForfait } from "@/components/devis/LigneForfait";
import { LigneArticle } from "@/components/devis/LigneArticle";
import {
  calculerTotauxDevis,
  calculerSousTotalLigne,
  calculerTotauxLigne,
  calculerCoutFinition,
  calculerSurfaceM2,
  type FinitionAvecCout,
} from "@/lib/calculs-devis";
import type { ContactAvecEntreprise } from "@/types/contacts";
import type { Matiere } from "@/types/matieres";
import type { Finition } from "@/types/finitions";
import type { ArticleGS } from "@/lib/google-sheets";
import type {
  DevisLigne,
  DevisLigneDimensions,
  DevisLigneArticle,
  DevisLigneForfait,
  DevisAvecLignes,
  DevisStatut,
} from "@/types/devis";

// ── Empty line factories ─────────────────────────────────────────────

function emptyDimensionsLine(position: number): DevisLigneDimensions {
  return {
    mode: "dimensions",
    position,
    designation: "",
    description: "",
    quantity: 1,
    tva_rate: 20,
    discount_type: "none",
    discount_value: 0,
    line_total_ht: 0,
    line_total_tva: 0,
    line_total_ttc: 0,
    notes: "",
    matiere_id: "",
    largeur_mm: 0,
    hauteur_mm: 0,
    surface_m2: 0,
    prix_m2: 0,
    finitions_json: "[]",
    recto_verso: false,
  };
}

function emptyArticleLine(position: number): DevisLigneArticle {
  return {
    mode: "article",
    position,
    designation: "",
    description: "",
    quantity: 1,
    tva_rate: 20,
    discount_type: "none",
    discount_value: 0,
    line_total_ht: 0,
    line_total_tva: 0,
    line_total_ttc: 0,
    notes: "",
    article_id: null,
    unit: "unite",
    unit_price: 0,
  };
}

function emptyForfaitLine(position: number): DevisLigneForfait {
  return {
    mode: "forfait",
    position,
    designation: "",
    description: "",
    quantity: 1,
    tva_rate: 20,
    discount_type: "none",
    discount_value: 0,
    line_total_ht: 0,
    line_total_tva: 0,
    line_total_ttc: 0,
    notes: "",
    unit_price: 0,
  };
}

// ── Props ────────────────────────────────────────────────────────────

type DevisFormV2Props = {
  devisReference: string | null; // null = new
  initialDevis: DevisAvecLignes | null;
};

// ── Component ────────────────────────────────────────────────────────

export function DevisFormV2({ devisReference, initialDevis }: DevisFormV2Props) {
  const router = useRouter();
  const isEdit = !!devisReference;

  // Reference data
  const [matieres, setMatieres] = useState<Matiere[]>([]);
  const [finitions, setFinitions] = useState<Finition[]>([]);
  const [articles, setArticles] = useState<ArticleGS[]>([]);

  // Contact
  const [selectedContact, setSelectedContact] = useState<ContactAvecEntreprise | null>(null);
  const [contactInconnu, setContactInconnu] = useState(false);
  const [contactInconnuEmail, setContactInconnuEmail] = useState("");
  const [showNewContactModal, setShowNewContactModal] = useState(false);

  // Lines
  const [lines, setLines] = useState<DevisLigne[]>([emptyDimensionsLine(0)]);

  // Global
  const [globalDiscountType, setGlobalDiscountType] = useState<"none" | "percent" | "fixed">("none");
  const [globalDiscountValue, setGlobalDiscountValue] = useState(0);
  const [status, setStatus] = useState<DevisStatut>("brouillon");
  const [notes, setNotes] = useState("");
  const [source, setSource] = useState<"manuel" | "email_ai">("manuel");
  const [saving, setSaving] = useState(false);
  const [linkingContact, setLinkingContact] = useState(false);
  const [categoryBanner, setCategoryBanner] = useState<string | null>(null);
  const prevCategorieRef = useRef<string | null>(null);

  // ── Load reference data ────────────────────────────────────────────

  useEffect(() => {
    Promise.all([
      fetch("/api/gs/matieres").then((r) => r.json()),
      fetch("/api/gs/finitions").then((r) => r.json()),
    ]).then(([m, f]) => {
      setMatieres(Array.isArray(m) ? m : []);
      setFinitions(Array.isArray(f) ? f : []);
    }).catch(() => {});

    fetch("/api/gs/articles")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setArticles(data);
      })
      .catch(() => {});
  }, []);

  // ── Load initial devis ─────────────────────────────────────────────

  useEffect(() => {
    if (!initialDevis) return;

    setStatus(initialDevis.statut);
    setGlobalDiscountType(initialDevis.global_discount_type);
    setGlobalDiscountValue(initialDevis.global_discount_value);
    setNotes(initialDevis.notes);
    setSource(initialDevis.source);
    setContactInconnu(initialDevis.contact_inconnu);

    if (initialDevis.lignes?.length) {
      setLines(initialDevis.lignes);
    }

    // Load contact if we have a contact_id
    if (initialDevis.contact_id) {
      fetch(`/api/gs/contacts/search?q=${encodeURIComponent(initialDevis.contact_id)}`)
        .then((r) => r.json())
        .then((data: ContactAvecEntreprise[]) => {
          const found = data.find((c) => c.contact_id === initialDevis.contact_id);
          if (found) setSelectedContact(found);
        })
        .catch(() => {});
    }
  }, [initialDevis]);

  // ── Derived category ───────────────────────────────────────────────

  const categorieClient = selectedContact?.categorieClient ?? "Public";

  // ── Recalculate all lines when category changes (Agence ↔ Public) ─

  const recalculateLines = useCallback(
    (cat: "Agence" | "Public") => {
      if (!matieres.length && !articles.length) return;

      setLines((prev) =>
        prev.map((line) => {
          if (line.mode === "dimensions" && line.matiere_id) {
            const matiere = matieres.find((m) => m.matiere_id === line.matiere_id);
            if (!matiere) return line;
            const prix_m2 = cat === "Agence" ? matiere.prix_m2_agence : matiere.prix_m2_public;

            // Recalculate finition costs with new category prices
            let parsedFinitions: FinitionAvecCout[] = [];
            try { parsedFinitions = JSON.parse(line.finitions_json || "[]"); } catch { parsedFinitions = []; }
            const updatedFinitions = parsedFinitions.map((pf) => {
              const fin = finitions.find((f) => f.finition_id === pf.finition_id);
              if (!fin) return pf;
              const finPrix = cat === "Agence" ? fin.prix_agence : fin.prix_public;
              const cout = calculerCoutFinition(fin, finPrix, line.largeur_mm, line.hauteur_mm, line.quantity, line.recto_verso);
              return { ...pf, prix: finPrix, cout };
            });

            const updated = { ...line, prix_m2, finitions_json: JSON.stringify(updatedFinitions) };
            const subtotal = calculerSousTotalLigne(updated);
            const totaux = calculerTotauxLigne(subtotal, updated.discount_type, updated.discount_value, updated.tva_rate);
            return { ...updated, ...totaux };
          }

          if (line.mode === "article" && line.article_id) {
            const article = articles.find((a) => a.article_id === line.article_id);
            if (!article) return line;
            const unit_price = cat === "Agence" ? article.prix_unitaire_agence : article.prix_unitaire_public;
            const updated = { ...line, unit_price };
            const subtotal = calculerSousTotalLigne(updated);
            const totaux = calculerTotauxLigne(subtotal, updated.discount_type, updated.discount_value, updated.tva_rate);
            return { ...updated, ...totaux };
          }

          // forfait lines: no change (manual price)
          return line;
        })
      );
    },
    [matieres, finitions, articles]
  );

  useEffect(() => {
    // Skip initial render — only trigger on actual category change
    if (prevCategorieRef.current === null) {
      prevCategorieRef.current = categorieClient;
      return;
    }
    if (prevCategorieRef.current === categorieClient) return;
    prevCategorieRef.current = categorieClient;

    recalculateLines(categorieClient);

    setCategoryBanner(`Prix mis à jour pour la catégorie ${categorieClient}`);
    const timer = setTimeout(() => setCategoryBanner(null), 4000);
    return () => clearTimeout(timer);
  }, [categorieClient, recalculateLines]);

  // ── Handle linking unknown contact to existing contact ────────────

  async function handleLinkContact(contact: ContactAvecEntreprise) {
    if (!devisReference) return;
    setLinkingContact(true);
    try {
      await fetch(`/api/gs/devis/${encodeURIComponent(devisReference)}/link`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contact_id: contact.contact_id }),
      });
      setSelectedContact(contact);
      setContactInconnu(false);
    } catch {
      alert("Erreur lors du lien avec le contact.");
    } finally {
      setLinkingContact(false);
    }
  }

  // ── Totals ─────────────────────────────────────────────────────────

  const validLines = lines.filter(
    (l) => l.designation.trim() || (l.mode === "dimensions" && l.matiere_id)
  );

  const totaux = useMemo(
    () => calculerTotauxDevis(validLines, globalDiscountType, globalDiscountValue),
    [validLines, globalDiscountType, globalDiscountValue]
  );

  // ── Line management ────────────────────────────────────────────────

  function addLine(mode: "dimensions" | "article" | "forfait") {
    const position = lines.length;
    switch (mode) {
      case "dimensions":
        setLines((prev) => [...prev, emptyDimensionsLine(position)]);
        break;
      case "article":
        setLines((prev) => [...prev, emptyArticleLine(position)]);
        break;
      case "forfait":
        setLines((prev) => [...prev, emptyForfaitLine(position)]);
        break;
    }
  }

  function updateLine(index: number, data: DevisLigne) {
    setLines((prev) => prev.map((l, i) => (i === index ? data : l)));
  }

  function removeLine(index: number) {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((_, i) => i !== index));
  }

  // ── Save ───────────────────────────────────────────────────────────

  async function handleSave() {
    if (!selectedContact && !contactInconnu) {
      alert("Veuillez sélectionner un contact ou marquer comme contact inconnu.");
      return;
    }
    if (validLines.length === 0) {
      alert("Ajoutez au moins une ligne.");
      return;
    }
    setSaving(true);
    try {
      const contactNom = selectedContact
        ? `${selectedContact.prenom} ${selectedContact.nom}`.trim()
        : "";
      const contactEmail = selectedContact?.email || "";

      const payload = {
        contact_id: selectedContact?.contact_id || "",
        entreprise_id: selectedContact?.entreprise?.entreprise_id || "",
        categorie_client: categorieClient,
        contact_nom: contactNom,
        contact_email: contactEmail,
        statut: status,
        global_discount_type: globalDiscountType,
        global_discount_value: globalDiscountValue,
        source,
        contact_inconnu: contactInconnu,
        notes,
        lignes: validLines,
      };

      if (isEdit && devisReference) {
        await fetch(`/api/gs/devis/${encodeURIComponent(devisReference)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        const res = await fetch("/api/gs/devis", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Erreur");
        }
      }
      router.push("/devis");
      router.refresh();
    } catch {
      alert("Erreur lors de l'enregistrement.");
    } finally {
      setSaving(false);
    }
  }

  // ── PDF export ─────────────────────────────────────────────────────

  async function handleExportPdf() {
    if (validLines.length === 0) {
      alert("Ajoutez au moins une ligne.");
      return;
    }
    const clientName = selectedContact
      ? `${selectedContact.prenom} ${selectedContact.nom}`
      : "Contact inconnu";

    const reference = devisReference || `DEV-${new Date().toISOString().slice(0, 10)}`;

    const items = validLines.map((l) => {
      let unit_price = 0;
      if (l.mode === "article" || l.mode === "forfait") unit_price = l.unit_price;
      else if (l.mode === "dimensions") unit_price = l.prix_m2;
      return {
        designation: l.designation,
        quantity: l.quantity,
        unit_price,
        line_total_ht: l.line_total_ht,
        notes: l.notes,
        tva_rate: l.tva_rate,
      };
    });

    const res = await fetch("/api/pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reference,
        client_name: clientName,
        client_email: selectedContact?.email || "",
        client_phone: selectedContact?.telephone || "",
        client_data: selectedContact?.entreprise
          ? { name: clientName, address_line1: selectedContact.entreprise.adresse }
          : undefined,
        items,
        total_amount: totaux.total_ht,
        totals: {
          total_ht: totaux.total_ht,
          total_tva: totaux.total_tva,
          total_ttc: totaux.total_ttc,
          tva_breakdown: totaux.tva_breakdown,
        },
        validity_date: new Date(Date.now() + 30 * 86400000).toLocaleDateString("fr-FR"),
        payment_terms: "30 jours net",
      }),
    });
    if (!res.ok) {
      alert("Erreur lors de la génération du PDF.");
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Devis_${reference}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ── Render ─────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-200 pb-4">
        <div className="flex items-center gap-4">
          <Link href="/devis">
            <Button variant="ghost">&larr; Retour</Button>
          </Link>
          <h1 className="text-xl font-bold">
            {isEdit ? `Modifier ${devisReference}` : "Nouveau devis"}
          </h1>
          {source === "email_ai" && (
            <Badge variant="info">AI</Badge>
          )}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExportPdf}>
            PDF
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Enregistrement..." : "Enregistrer"}
          </Button>
        </div>
      </div>

      {/* Category change banner */}
      {categoryBanner && (
        <div className="rounded-lg border border-blue-300 bg-blue-50 px-4 py-3 text-sm text-blue-800">
          {categoryBanner}
        </div>
      )}

      {/* Contact section */}
      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="mb-3 text-[11px] font-bold uppercase tracking-wider text-gray-500">
          Contact
        </h2>
        <ContactSelector
          selectedContact={selectedContact}
          onSelect={(c) => {
            setSelectedContact(c);
            if (c) {
              setContactInconnu(false);
              // If this is a contact_inconnu devis, link it
              if (contactInconnu && devisReference) {
                handleLinkContact(c);
              }
            }
          }}
          onCreateNew={() => setShowNewContactModal(true)}
          initialContactId={initialDevis?.contact_id}
        />
        {contactInconnu && (
          <div className="mt-3">
            <ContactInconnuBanner
              email={contactInconnuEmail || initialDevis?.notes || ""}
              onCreateContact={() => setShowNewContactModal(true)}
              onLink={() => {
                // Focus the contact selector — user picks from dropdown
                setContactInconnu(false);
                setSelectedContact(null);
              }}
            />
          </div>
        )}
        {linkingContact && (
          <p className="mt-2 text-xs text-gray-500">Liaison en cours...</p>
        )}
      </div>

      {/* Lines section */}
      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
            Lignes du devis
          </h2>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => addLine("dimensions")} className="border-blue-300 text-blue-600 hover:bg-blue-50">
              + Dimensions
            </Button>
            <Button variant="outline" size="sm" onClick={() => addLine("article")} className="border-orange-300 text-orange-600 hover:bg-orange-50">
              + Article
            </Button>
            <Button variant="outline" size="sm" onClick={() => addLine("forfait")} className="border-green-300 text-green-600 hover:bg-green-50">
              + Forfait
            </Button>
          </div>
        </div>

        <div className="space-y-3">
          {lines.map((line, i) => {
            switch (line.mode) {
              case "dimensions":
                return (
                  <LigneDimensions
                    key={i}
                    ligne={line}
                    index={i}
                    matieres={matieres}
                    finitions={finitions}
                    categorieClient={categorieClient}
                    onChange={(idx, data) => updateLine(idx, data)}
                    onRemove={removeLine}
                    canRemove={lines.length > 1}
                  />
                );
              case "article":
                return (
                  <LigneArticle
                    key={i}
                    ligne={line}
                    index={i}
                    articles={articles}
                    categorieClient={categorieClient}
                    onChange={(idx, data) => updateLine(idx, data)}
                    onRemove={removeLine}
                    canRemove={lines.length > 1}
                  />
                );
              case "forfait":
                return (
                  <LigneForfait
                    key={i}
                    ligne={line}
                    index={i}
                    onChange={(idx, data) => updateLine(idx, data)}
                    onRemove={removeLine}
                    canRemove={lines.length > 1}
                  />
                );
            }
          })}
        </div>
      </div>

      {/* Status + Totals */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Status */}
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="mb-3 text-[11px] font-bold uppercase tracking-wider text-gray-500">
            Statut
          </h2>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as DevisStatut)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2"
          >
            <option value="brouillon">Brouillon</option>
            <option value="envoye">Envoyé</option>
            <option value="valide">Validé</option>
            <option value="refuse">Refusé</option>
          </select>
          <div className="mt-3">
            <label className="mb-1 block text-xs font-medium text-gray-500">Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              placeholder="Notes internes..."
            />
          </div>
        </div>

        {/* Totals */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 lg:col-span-2">
          <h3 className="mb-4 text-[11px] font-bold uppercase tracking-wider text-gray-500">
            Récapitulatif
          </h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span>Sous-total HT</span>
              <span>{formatAmount(totaux.subtotal_ht)}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span>Remise globale:</span>
              <select
                value={globalDiscountType}
                onChange={(e) => setGlobalDiscountType(e.target.value as "none" | "percent" | "fixed")}
                className="h-8 w-12 rounded border border-gray-300 px-2 text-sm"
              >
                <option value="none">--</option>
                <option value="percent">%</option>
                <option value="fixed">EUR</option>
              </select>
              <input
                type="number"
                min={0}
                step={0.01}
                value={globalDiscountValue}
                onChange={(e) => setGlobalDiscountValue(Number(e.target.value) || 0)}
                className="h-8 w-20 rounded border border-gray-300 px-2 text-sm"
              />
              <span className="text-red-600">- {formatAmount(totaux.discount_amount)}</span>
            </div>
            <hr className="border-gray-200" />
            <div className="flex justify-between font-semibold">
              <span>Total HT</span>
              <span>{formatAmount(totaux.total_ht)}</span>
            </div>
            {Object.entries(totaux.tva_breakdown)
              .sort(([a], [b]) => Number(b) - Number(a))
              .map(([rate, amount]) => (
                <div key={rate} className="flex justify-between text-gray-600">
                  <span>TVA {rate}%</span>
                  <span>{formatAmount(amount)}</span>
                </div>
              ))}
            <hr className="border-gray-200" />
            <div className="flex justify-between text-lg font-bold">
              <span>TOTAL TTC</span>
              <span className="text-orange-600">{formatAmount(totaux.total_ttc)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Contact modal */}
      <NouveauContactModal
        open={showNewContactModal}
        onClose={() => setShowNewContactModal(false)}
        onCreated={(contact) => {
          setSelectedContact(contact);
          setContactInconnu(false);
          setShowNewContactModal(false);
        }}
        initialEmail={contactInconnuEmail}
      />
    </div>
  );
}
