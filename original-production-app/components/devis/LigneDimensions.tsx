"use client";

import { useCallback } from "react";
import { formatAmount } from "@/lib/utils";
import {
  calculerSurfaceM2,
  calculerSousTotalLigne,
  calculerTotauxLigne,
  calculerCoutFinition,
  type FinitionAvecCout,
} from "@/lib/calculs-devis";
import type { DevisLigneDimensions } from "@/types/devis";
import type { Matiere } from "@/types/matieres";
import type { Finition } from "@/types/finitions";

const TVA_OPTIONS = [20, 10, 5.5, 0];

type LigneDimensionsProps = {
  ligne: DevisLigneDimensions;
  index: number;
  matieres: Matiere[];
  finitions: Finition[];
  categorieClient: "Agence" | "Public";
  onChange: (index: number, data: DevisLigneDimensions) => void;
  onRemove: (index: number) => void;
  canRemove: boolean;
};

export function LigneDimensions({
  ligne,
  index,
  matieres,
  finitions,
  categorieClient,
  onChange,
  onRemove,
  canRemove,
}: LigneDimensionsProps) {
  const getPrix = useCallback(
    (m: Matiere) => (categorieClient === "Agence" ? m.prix_m2_agence : m.prix_m2_public),
    [categorieClient]
  );
  const getFinitionPrix = useCallback(
    (f: Finition) => (categorieClient === "Agence" ? f.prix_agence : f.prix_public),
    [categorieClient]
  );

  function recalculate(updated: DevisLigneDimensions): DevisLigneDimensions {
    const surface = calculerSurfaceM2(updated.largeur_mm, updated.hauteur_mm);
    updated = { ...updated, surface_m2: surface };

    // Recalculate finition costs
    let parsedFinitions: FinitionAvecCout[] = [];
    try {
      parsedFinitions = JSON.parse(updated.finitions_json || "[]");
    } catch {
      parsedFinitions = [];
    }
    const recalcFinitions = parsedFinitions.map((pf) => {
      const fin = finitions.find((f) => f.finition_id === pf.finition_id);
      if (!fin) return pf;
      const prix = getFinitionPrix(fin);
      const cout = calculerCoutFinition(fin, prix, updated.largeur_mm, updated.hauteur_mm, updated.quantity, updated.recto_verso);
      return { ...pf, prix, cout };
    });
    updated = { ...updated, finitions_json: JSON.stringify(recalcFinitions) };

    const subtotal = calculerSousTotalLigne(updated);
    const totaux = calculerTotauxLigne(subtotal, updated.discount_type, updated.discount_value, updated.tva_rate);
    return { ...updated, ...totaux };
  }

  function update(field: string, value: unknown) {
    let next = { ...ligne, [field]: value };

    // When matiere changes, update prix_m2
    if (field === "matiere_id") {
      const mat = matieres.find((m) => m.matiere_id === value);
      if (mat) {
        next.prix_m2 = getPrix(mat);
        next.designation = mat.nom;
      }
    }

    onChange(index, recalculate(next));
  }

  function toggleFinition(finition: Finition) {
    let parsedFinitions: FinitionAvecCout[] = [];
    try {
      parsedFinitions = JSON.parse(ligne.finitions_json || "[]");
    } catch {
      parsedFinitions = [];
    }

    const existing = parsedFinitions.findIndex((f) => f.finition_id === finition.finition_id);
    if (existing >= 0) {
      parsedFinitions.splice(existing, 1);
    } else {
      const prix = getFinitionPrix(finition);
      const cout = calculerCoutFinition(finition, prix, ligne.largeur_mm, ligne.hauteur_mm, ligne.quantity, ligne.recto_verso);
      parsedFinitions.push({
        finition_id: finition.finition_id,
        nom: finition.nom,
        prix,
        mode_calcul: finition.mode_calcul,
        cout,
      });
    }

    const next = { ...ligne, finitions_json: JSON.stringify(parsedFinitions) };
    onChange(index, recalculate(next));
  }

  let selectedFinitions: FinitionAvecCout[] = [];
  try {
    selectedFinitions = JSON.parse(ligne.finitions_json || "[]");
  } catch {
    selectedFinitions = [];
  }

  const surface = calculerSurfaceM2(ligne.largeur_mm, ligne.hauteur_mm);

  return (
    <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
      {/* Header row */}
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Dimensions + Matière</span>
        {canRemove && (
          <button
            type="button"
            className="rounded bg-red-50 px-2 py-0.5 text-sm text-red-600 hover:bg-red-100"
            onClick={() => onRemove(index)}
          >
            Supprimer
          </button>
        )}
      </div>

      {/* Matière selector */}
      <div className="mb-2">
        <select
          value={ligne.matiere_id}
          onChange={(e) => update("matiere_id", e.target.value)}
          className="h-9 w-full rounded border border-blue-300 bg-white px-2 text-sm"
        >
          <option value="">-- Choisir une matière --</option>
          {matieres.map((m) => (
            <option key={m.matiere_id} value={m.matiere_id}>
              {m.nom} — {formatAmount(getPrix(m))}/m2
            </option>
          ))}
        </select>
      </div>

      {/* Dimensions + Quantity */}
      <div className="mb-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div>
          <label className="mb-0.5 block text-xs text-gray-500">Largeur (mm)</label>
          <input
            type="number"
            min={0}
            value={ligne.largeur_mm || ""}
            onChange={(e) => update("largeur_mm", Number(e.target.value) || 0)}
            className="h-9 w-full rounded border border-blue-300 px-2 text-sm"
            placeholder="1500"
          />
        </div>
        <div>
          <label className="mb-0.5 block text-xs text-gray-500">Hauteur (mm)</label>
          <input
            type="number"
            min={0}
            value={ligne.hauteur_mm || ""}
            onChange={(e) => update("hauteur_mm", Number(e.target.value) || 0)}
            className="h-9 w-full rounded border border-blue-300 px-2 text-sm"
            placeholder="2000"
          />
        </div>
        <div>
          <label className="mb-0.5 block text-xs text-gray-500">Quantité</label>
          <input
            type="number"
            min={1}
            value={ligne.quantity}
            onChange={(e) => update("quantity", Number(e.target.value) || 1)}
            className="h-9 w-full rounded border border-blue-300 px-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-0.5 block text-xs text-gray-500">Surface</label>
          <div className="flex h-9 items-center rounded border border-gray-200 bg-gray-100 px-2 text-sm text-gray-600">
            {surface.toFixed(2)} m2
          </div>
        </div>
      </div>

      {/* Finitions */}
      {finitions.length > 0 && (
        <div className="mb-2">
          <label className="mb-1 block text-xs text-gray-500">Finitions</label>
          <div className="flex flex-wrap gap-1.5">
            {finitions.map((f) => {
              const isActive = selectedFinitions.some((sf) => sf.finition_id === f.finition_id);
              const prix = getFinitionPrix(f);
              const activeFin = selectedFinitions.find((sf) => sf.finition_id === f.finition_id);
              return (
                <button
                  key={f.finition_id}
                  type="button"
                  onClick={() => toggleFinition(f)}
                  className={`rounded-md border px-2 py-1 text-xs transition-colors ${
                    isActive
                      ? "border-blue-500 bg-blue-500 text-white"
                      : "border-gray-300 bg-white text-gray-700 hover:border-blue-400"
                  }`}
                >
                  {f.nom} ({formatAmount(prix)}/{f.mode_calcul === "m2" ? "m2" : f.mode_calcul === "perimetre" ? "ml" : "u"})
                  {isActive && activeFin && (
                    <span className="ml-1 font-semibold">= {formatAmount(activeFin.cout)}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Recto/Verso */}
      <div className="mb-2">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={ligne.recto_verso}
            onChange={(e) => update("recto_verso", e.target.checked)}
            className="rounded border-gray-300"
          />
          Recto/Verso (double le coût de lamination)
        </label>
      </div>

      {/* Discount + TVA + Total */}
      <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600">
        <span>Remise:</span>
        <select
          value={ligne.discount_type}
          onChange={(e) => update("discount_type", e.target.value)}
          className="rounded border border-gray-300 px-1 py-0.5"
        >
          <option value="none">--</option>
          <option value="percent">%</option>
          <option value="fixed">EUR</option>
        </select>
        <input
          type="number"
          min={0}
          step={0.01}
          className="w-16 rounded border border-gray-300 px-1 py-0.5"
          value={ligne.discount_value}
          onChange={(e) => update("discount_value", Number(e.target.value) || 0)}
        />
        <span>TVA:</span>
        <select
          value={ligne.tva_rate}
          onChange={(e) => update("tva_rate", Number(e.target.value))}
          className="rounded border border-gray-300 px-1 py-0.5"
        >
          {TVA_OPTIONS.map((r) => (
            <option key={r} value={r}>{r}%</option>
          ))}
        </select>
        <input
          className="min-w-[100px] flex-1 rounded border border-gray-300 px-2 py-0.5"
          placeholder="Notes"
          value={ligne.notes ?? ""}
          onChange={(e) => update("notes", e.target.value)}
        />
        <span className="ml-auto font-mono text-sm font-semibold text-blue-600">
          {formatAmount(ligne.line_total_ht)} HT
        </span>
      </div>
    </div>
  );
}
