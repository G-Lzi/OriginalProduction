"use client";

import { formatAmount } from "@/lib/utils";
import { calculerSousTotalLigne, calculerTotauxLigne } from "@/lib/calculs-devis";
import type { DevisLigneForfait } from "@/types/devis";

const TVA_OPTIONS = [20, 10, 5.5, 0];

type LigneForfaitProps = {
  ligne: DevisLigneForfait;
  index: number;
  onChange: (index: number, data: DevisLigneForfait) => void;
  onRemove: (index: number) => void;
  canRemove: boolean;
};

export function LigneForfait({
  ligne,
  index,
  onChange,
  onRemove,
  canRemove,
}: LigneForfaitProps) {
  function update(field: string, value: unknown) {
    const next = { ...ligne, [field]: value };
    const subtotal = calculerSousTotalLigne(next);
    const totaux = calculerTotauxLigne(subtotal, next.discount_type, next.discount_value, next.tva_rate);
    onChange(index, { ...next, ...totaux });
  }

  return (
    <div className="rounded-lg border border-green-200 bg-green-50 p-3">
      {/* Header */}
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-green-600">Forfait</span>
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

      {/* Designation + Qty + Price */}
      <div className="mb-2 grid grid-cols-12 gap-2">
        <input
          className="col-span-6 rounded border border-green-300 px-2 py-1.5 text-sm"
          placeholder="Désignation"
          value={ligne.designation}
          onChange={(e) => update("designation", e.target.value)}
        />
        <input
          type="number"
          min={1}
          step={1}
          className="col-span-2 rounded border border-green-300 px-2 py-1.5 text-sm"
          placeholder="Qté"
          value={ligne.quantity}
          onChange={(e) => update("quantity", Number(e.target.value) || 1)}
        />
        <input
          type="number"
          min={0}
          step={0.01}
          className="col-span-2 rounded border border-green-300 px-2 py-1.5 text-sm"
          placeholder="Prix unitaire"
          value={ligne.unit_price}
          onChange={(e) => update("unit_price", Number(e.target.value) || 0)}
        />
        <span className="col-span-2 text-right font-mono text-sm font-semibold text-green-600">
          {formatAmount(ligne.line_total_ht)} HT
        </span>
      </div>

      {/* Discount + TVA + Notes */}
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
      </div>
    </div>
  );
}
