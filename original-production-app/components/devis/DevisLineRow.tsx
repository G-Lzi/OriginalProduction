"use client";

import { formatAmount } from "@/lib/utils";

export type LineData = {
  article_id?: number | null;
  designation: string;
  description?: string;
  quantity: number;
  unit: string;
  unit_price: number;
  discount_type: "none" | "percent" | "fixed";
  discount_value: number;
  tva_rate: number;
  line_total_ht: number;
  line_total_tva: number;
  line_total_ttc: number;
  notes?: string;
};

type Article = { id: number; name: string; unitPrice: number; defaultTvaRate?: number | null; unit?: string | null };

type DevisLineRowProps = {
  articles: Article[];
  line: LineData;
  index: number;
  onChange: (index: number, data: Partial<LineData>) => void;
  onRemove: (index: number) => void;
  canRemove: boolean;
};

const UNITS = ["unite", "m2", "ml", "heure", "forfait", "kg"];
const TVA_OPTIONS = [20, 10, 5.5, 0];

export function DevisLineRow({
  articles,
  line,
  index,
  onChange,
  onRemove,
  canRemove,
}: DevisLineRowProps) {
  const subtotal = line.quantity * line.unit_price;
  const discount =
    line.discount_type === "percent"
      ? subtotal * (line.discount_value / 100)
      : line.discount_type === "fixed"
        ? line.discount_value
        : 0;
  const lineTotalHt = Math.max(0, subtotal - discount);
  const lineTotalTva = lineTotalHt * (line.tva_rate / 100);
  const lineTotalTtc = lineTotalHt + lineTotalTva;

  function update(field: keyof LineData, value: unknown) {
    const next = { ...line, [field]: value };
    if (field === "quantity" || field === "unit_price" || field === "discount_type" || field === "discount_value" || field === "tva_rate") {
      const sub = Number(next.quantity) * Number(next.unit_price);
      const disc =
        next.discount_type === "percent"
          ? sub * (Number(next.discount_value) / 100)
          : next.discount_type === "fixed"
            ? Number(next.discount_value)
            : 0;
      next.line_total_ht = Math.max(0, sub - disc);
      next.line_total_tva = next.line_total_ht * (Number(next.tva_rate) / 100);
      next.line_total_ttc = next.line_total_ht + next.line_total_tva;
    }
    onChange(index, next);
  }

  function onArticleSelect(articleId: string) {
    const id = articleId ? Number(articleId) : null;
    const article = id ? articles.find((a) => a.id === id) : null;
    if (article) {
      onChange(index, {
        article_id: article.id,
        designation: article.name,
        quantity: line.quantity,
        unit_price: article.unitPrice,
        unit: article.unit ?? "unite",
        tva_rate: article.defaultTvaRate ?? 20,
      });
    }
  }

  return (
    <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
      <div className="grid grid-cols-12 gap-2">
        <select
          className="col-span-3 rounded border border-gray-300 bg-white px-2 py-1.5 text-sm"
          value={line.article_id ?? ""}
          onChange={(e) => onArticleSelect(e.target.value)}
        >
          <option value="">-- Article --</option>
          {articles.map((a) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>
        <input
          className="col-span-3 rounded border border-gray-300 px-2 py-1.5 text-sm"
          placeholder="Désignation"
          value={line.designation}
          onChange={(e) => update("designation", e.target.value)}
        />
        <input
          type="number"
          min={0.01}
          step={0.01}
          className="col-span-1 rounded border border-gray-300 px-2 py-1.5 text-sm"
          value={line.quantity}
          onChange={(e) => update("quantity", Number(e.target.value) || 0)}
        />
        <select
          className="col-span-1 rounded border border-gray-300 bg-white px-2 py-1.5 text-sm"
          value={line.unit}
          onChange={(e) => update("unit", e.target.value)}
        >
          {UNITS.map((u) => (
            <option key={u} value={u}>{u}</option>
          ))}
        </select>
        <input
          type="number"
          min={0}
          step={0.01}
          className="col-span-1 rounded border border-gray-300 px-2 py-1.5 text-sm"
          value={line.unit_price}
          onChange={(e) => update("unit_price", Number(e.target.value) || 0)}
        />
        <span className="col-span-2 text-right font-mono text-sm font-semibold text-orange-600">
          {formatAmount(lineTotalHt)} HT
        </span>
        {canRemove && (
          <button
            type="button"
            className="col-span-1 rounded bg-red-50 text-red-600 hover:bg-red-100"
            onClick={() => onRemove(index)}
          >
            ✕
          </button>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-600">
        <span>Remise:</span>
        <select
          value={line.discount_type}
          onChange={(e) => update("discount_type", e.target.value)}
          className="rounded border border-gray-300 px-1 py-0.5"
        >
          <option value="none">--</option>
          <option value="percent">%</option>
          <option value="fixed">€</option>
        </select>
        <input
          type="number"
          min={0}
          step={0.01}
          className="w-16 rounded border border-gray-300 px-1 py-0.5"
          value={line.discount_value}
          onChange={(e) => update("discount_value", Number(e.target.value) || 0)}
        />
        <span>TVA:</span>
        <select
          value={line.tva_rate}
          onChange={(e) => update("tva_rate", Number(e.target.value))}
          className="rounded border border-gray-300 px-1 py-0.5"
        >
          {TVA_OPTIONS.map((r) => (
            <option key={r} value={r}>{r}%</option>
          ))}
        </select>
        <input
          className="min-w-[120px] flex-1 rounded border border-gray-300 px-2 py-0.5"
          placeholder="Notes"
          value={line.notes ?? ""}
          onChange={(e) => update("notes", e.target.value)}
        />
      </div>
    </div>
  );
}
