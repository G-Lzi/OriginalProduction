"use client";

import { useMemo } from "react";
import { formatAmount } from "@/lib/utils";

export type LineData = {
  line_total_ht?: number;
  line_total_tva?: number;
  tva_rate?: number;
};

type DevisTotalsProps = {
  lines: LineData[];
  globalDiscountType: "none" | "percent" | "fixed";
  globalDiscountValue: number;
  onDiscountChange: (type: "none" | "percent" | "fixed", value: number) => void;
};

export function DevisTotals({
  lines,
  globalDiscountType,
  globalDiscountValue,
  onDiscountChange,
}: DevisTotalsProps) {
  const { subtotalHt, tvaBreakdown, totalHt, totalTva, totalTtc, discountAmount } = useMemo(() => {
    let subtotalHt = 0;
    const tvaBreakdown: Record<number, number> = {};
    for (const line of lines) {
      const ht = line.line_total_ht ?? 0;
      subtotalHt += ht;
      const rate = line.tva_rate ?? 20;
      tvaBreakdown[rate] = (tvaBreakdown[rate] ?? 0) + (line.line_total_tva ?? 0);
    }
    let discountAmount = 0;
    if (globalDiscountType === "percent") discountAmount = subtotalHt * (globalDiscountValue / 100);
    else if (globalDiscountType === "fixed") discountAmount = globalDiscountValue;
    const totalHt = Math.max(0, subtotalHt - discountAmount);
    const ratio = subtotalHt > 0 ? totalHt / subtotalHt : 1;
    let totalTva = 0;
    for (const rate of Object.keys(tvaBreakdown)) {
      const amt = tvaBreakdown[Number(rate)] * ratio;
      totalTva += amt;
    }
    const totalTtc = totalHt + totalTva;
    return { subtotalHt, tvaBreakdown, totalHt, totalTva, totalTtc, discountAmount };
  }, [lines, globalDiscountType, globalDiscountValue]);

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <h3 className="mb-4 text-[11px] font-bold uppercase tracking-wider text-gray-500">
        Récapitulatif
      </h3>
      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span>Sous-total HT</span>
          <span>{formatAmount(subtotalHt)}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span>Remise globale:</span>
          <select
            value={globalDiscountType}
            onChange={(e) => onDiscountChange(e.target.value as "none" | "percent" | "fixed", globalDiscountValue)}
            className="h-8 w-12 rounded border border-gray-300 px-2 text-sm"
          >
            <option value="none">--</option>
            <option value="percent">%</option>
            <option value="fixed">€</option>
          </select>
          <input
            type="number"
            min={0}
            step={0.01}
            value={globalDiscountValue}
            onChange={(e) => onDiscountChange(globalDiscountType, Number(e.target.value) || 0)}
            className="h-8 w-20 rounded border border-gray-300 px-2 text-sm"
          />
          <span className="text-red-600">- {formatAmount(discountAmount)}</span>
        </div>
        <hr className="border-gray-200" />
        <div className="flex justify-between font-semibold">
          <span>Total HT</span>
          <span>{formatAmount(totalHt)}</span>
        </div>
        <div className="flex justify-between text-gray-600">
          <span>TVA</span>
          <span>{formatAmount(totalTva)}</span>
        </div>
        <hr className="border-gray-200" />
        <div className="flex justify-between text-lg font-bold">
          <span>TOTAL TTC</span>
          <span className="text-orange-600">{formatAmount(totalTtc)}</span>
        </div>
      </div>
    </div>
  );
}
