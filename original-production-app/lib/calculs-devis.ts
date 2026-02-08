/**
 * Pure calculation functions for devis (no API calls, no side effects).
 */
import type { DevisLigne, DevisLigneDimensions } from "@/types/devis";
import type { Finition } from "@/types/finitions";

// --- Surface & Perimeter ---

export function calculerSurfaceM2(largeur_mm: number, hauteur_mm: number): number {
  return (largeur_mm / 1000) * (hauteur_mm / 1000);
}

export function calculerPerimetreM(largeur_mm: number, hauteur_mm: number): number {
  return 2 * (largeur_mm / 1000 + hauteur_mm / 1000);
}

// --- Finition cost ---

export type FinitionAvecCout = {
  finition_id: string;
  nom: string;
  prix: number;
  mode_calcul: "m2" | "perimetre" | "unitaire";
  cout: number;
};

export function calculerCoutFinition(
  finition: Finition,
  prix: number,
  largeur_mm: number,
  hauteur_mm: number,
  quantity: number,
  rectoVerso: boolean
): number {
  let base: number;
  switch (finition.mode_calcul) {
    case "m2":
      base = calculerSurfaceM2(largeur_mm, hauteur_mm) * prix;
      break;
    case "perimetre":
      base = calculerPerimetreM(largeur_mm, hauteur_mm) * prix;
      break;
    case "unitaire":
      base = prix;
      break;
    default:
      base = 0;
  }
  // Recto/verso doubles the cost for lamination-type finitions
  const multiplier = rectoVerso ? 2 : 1;
  return base * quantity * multiplier;
}

// --- Line subtotal by mode ---

export function calculerSousTotalLigne(ligne: DevisLigne): number {
  switch (ligne.mode) {
    case "article":
      return ligne.quantity * ligne.unit_price;

    case "dimensions": {
      const surface = calculerSurfaceM2(ligne.largeur_mm, ligne.hauteur_mm);
      const baseCost = surface * ligne.prix_m2 * ligne.quantity;
      // Parse finitions JSON to get total finition cost
      let finitionsCost = 0;
      try {
        const finitions: FinitionAvecCout[] = JSON.parse(ligne.finitions_json || "[]");
        finitionsCost = finitions.reduce((sum, f) => sum + (f.cout || 0), 0);
      } catch {
        finitionsCost = 0;
      }
      return baseCost + finitionsCost;
    }

    case "forfait":
      return ligne.quantity * ligne.unit_price;

    default:
      return 0;
  }
}

// --- Line totals (with discount + TVA) ---

export function calculerTotauxLigne(
  subtotal: number,
  discount_type: "none" | "percent" | "fixed",
  discount_value: number,
  tva_rate: number
): { line_total_ht: number; line_total_tva: number; line_total_ttc: number } {
  let discount = 0;
  if (discount_type === "percent") discount = subtotal * (discount_value / 100);
  else if (discount_type === "fixed") discount = discount_value;

  const line_total_ht = Math.max(0, subtotal - discount);
  const line_total_tva = line_total_ht * (tva_rate / 100);
  const line_total_ttc = line_total_ht + line_total_tva;

  return { line_total_ht, line_total_tva, line_total_ttc };
}

// --- Devis totals (aggregate all lines + global discount) ---

export type TvaBreakdown = Record<number, number>;

export type DevisTotaux = {
  subtotal_ht: number;
  discount_amount: number;
  total_ht: number;
  tva_breakdown: TvaBreakdown;
  total_tva: number;
  total_ttc: number;
};

export function calculerTotauxDevis(
  lignes: DevisLigne[],
  globalDiscountType: "none" | "percent" | "fixed",
  globalDiscountValue: number
): DevisTotaux {
  let subtotal_ht = 0;
  const tvaBreakdown: TvaBreakdown = {};

  for (const ligne of lignes) {
    const ht = ligne.line_total_ht ?? 0;
    subtotal_ht += ht;
    const rate = ligne.tva_rate ?? 20;
    tvaBreakdown[rate] = (tvaBreakdown[rate] ?? 0) + (ligne.line_total_tva ?? 0);
  }

  let discount_amount = 0;
  if (globalDiscountType === "percent") discount_amount = subtotal_ht * (globalDiscountValue / 100);
  else if (globalDiscountType === "fixed") discount_amount = globalDiscountValue;

  const total_ht = Math.max(0, subtotal_ht - discount_amount);

  // Proportionally adjust TVA by the discount ratio
  const ratio = subtotal_ht > 0 ? total_ht / subtotal_ht : 1;
  let total_tva = 0;
  for (const rate of Object.keys(tvaBreakdown)) {
    tvaBreakdown[Number(rate)] = tvaBreakdown[Number(rate)] * ratio;
    total_tva += tvaBreakdown[Number(rate)];
  }

  const total_ttc = total_ht + total_tva;

  return { subtotal_ht, discount_amount, total_ht, tva_breakdown: tvaBreakdown, total_tva, total_ttc };
}

// --- Helper: recalculate a full dimensions line (used by components) ---

export function recalculerLigneDimensions(
  ligne: DevisLigneDimensions,
  finitions: Finition[],
  prixFinition: (f: Finition) => number
): DevisLigneDimensions {
  const surface = calculerSurfaceM2(ligne.largeur_mm, ligne.hauteur_mm);

  // Recalculate finition costs
  let parsedFinitions: FinitionAvecCout[] = [];
  try {
    parsedFinitions = JSON.parse(ligne.finitions_json || "[]");
  } catch {
    parsedFinitions = [];
  }

  const updatedFinitions = parsedFinitions.map((pf) => {
    const finition = finitions.find((f) => f.finition_id === pf.finition_id);
    if (!finition) return pf;
    const prix = prixFinition(finition);
    const cout = calculerCoutFinition(finition, prix, ligne.largeur_mm, ligne.hauteur_mm, ligne.quantity, ligne.recto_verso);
    return { ...pf, prix, cout };
  });

  const subtotal = calculerSousTotalLigne({
    ...ligne,
    surface_m2: surface,
    finitions_json: JSON.stringify(updatedFinitions),
  });

  const totaux = calculerTotauxLigne(subtotal, ligne.discount_type, ligne.discount_value, ligne.tva_rate);

  return {
    ...ligne,
    surface_m2: surface,
    finitions_json: JSON.stringify(updatedFinitions),
    ...totaux,
  };
}
