"use client";

import { formatAmount } from "@/lib/utils";
import { calculerSousTotalLigne, calculerTotauxLigne } from "@/lib/calculs-devis";
import type { DevisLigneArticle } from "@/types/devis";
import type { ArticleGS } from "@/lib/google-sheets";

const UNITS = ["unite", "m2", "ml", "heure", "forfait", "kg"];
const TVA_OPTIONS = [20, 10, 5.5, 0];

type LigneArticleProps = {
  ligne: DevisLigneArticle;
  index: number;
  articles: ArticleGS[];
  categorieClient: "Agence" | "Public";
  onChange: (index: number, data: DevisLigneArticle) => void;
  onRemove: (index: number) => void;
  canRemove: boolean;
};

export function LigneArticle({
  ligne,
  index,
  articles,
  categorieClient,
  onChange,
  onRemove,
  canRemove,
}: LigneArticleProps) {
  function recalc(next: DevisLigneArticle): DevisLigneArticle {
    const subtotal = calculerSousTotalLigne(next);
    const totaux = calculerTotauxLigne(subtotal, next.discount_type, next.discount_value, next.tva_rate);
    return { ...next, ...totaux };
  }

  function update(field: string, value: unknown) {
    onChange(index, recalc({ ...ligne, [field]: value }));
  }

  function onArticleSelect(articleId: string) {
    const article = articleId ? articles.find((a) => a.article_id === articleId) : null;
    if (article) {
      const prix = categorieClient === "Agence" ? article.prix_unitaire_agence : article.prix_unitaire_public;
      onChange(
        index,
        recalc({
          ...ligne,
          article_id: article.article_id,
          designation: article.nom,
          unit_price: prix,
        })
      );
    }
  }

  return (
    <div className="rounded-lg border border-orange-200 bg-orange-50 p-3">
      {/* Header */}
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-orange-600">Article</span>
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

      <div className="grid grid-cols-12 gap-2">
        {/* Article dropdown */}
        <select
          className="col-span-3 rounded border border-orange-300 bg-white px-2 py-1.5 text-sm"
          value={ligne.article_id ?? ""}
          onChange={(e) => onArticleSelect(e.target.value)}
        >
          <option value="">-- Article --</option>
          {articles.map((a) => (
            <option key={a.article_id} value={a.article_id}>{a.nom}</option>
          ))}
        </select>
        {/* Designation */}
        <input
          className="col-span-3 rounded border border-orange-300 px-2 py-1.5 text-sm"
          placeholder="Désignation"
          value={ligne.designation}
          onChange={(e) => update("designation", e.target.value)}
        />
        {/* Quantity */}
        <input
          type="number"
          min={0.01}
          step={0.01}
          className="col-span-1 rounded border border-orange-300 px-2 py-1.5 text-sm"
          value={ligne.quantity}
          onChange={(e) => update("quantity", Number(e.target.value) || 0)}
        />
        {/* Unit */}
        <select
          className="col-span-1 rounded border border-orange-300 bg-white px-2 py-1.5 text-sm"
          value={ligne.unit}
          onChange={(e) => update("unit", e.target.value)}
        >
          {UNITS.map((u) => (
            <option key={u} value={u}>{u}</option>
          ))}
        </select>
        {/* Unit price */}
        <input
          type="number"
          min={0}
          step={0.01}
          className="col-span-2 rounded border border-orange-300 px-2 py-1.5 text-sm"
          value={ligne.unit_price}
          onChange={(e) => update("unit_price", Number(e.target.value) || 0)}
        />
        {/* Total */}
        <span className="col-span-2 text-right font-mono text-sm font-semibold text-orange-600">
          {formatAmount(ligne.line_total_ht)} HT
        </span>
      </div>

      {/* Discount + TVA + Notes */}
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-600">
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
      </div>
    </div>
  );
}
