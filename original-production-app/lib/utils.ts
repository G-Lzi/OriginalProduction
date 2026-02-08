import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format amount with French number formatting (space as thousands separator, comma as decimal) */
export function formatAmount(amount: number): string {
  return `${amount.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
}

/** Format amount without decimals for display */
export function formatAmountShort(amount: number): string {
  return `${amount.toLocaleString("fr-FR", { maximumFractionDigits: 0 })} €`;
}
