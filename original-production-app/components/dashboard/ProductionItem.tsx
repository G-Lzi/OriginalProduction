import { Badge } from "@/components/ui/badge";

type Order = {
  id: number;
  reference: string;
  clientName: string;
  description?: string | null;
  productionStatus?: string | null;
};

const statusMap: Record<string, { label: string; className: string }> = {
  planifie: { label: "URGENT - À lancer", className: "text-red-600 font-bold" },
  en_cours: { label: "EN PRODUCTION", className: "text-amber-600 font-bold" },
  termine: { label: "PRÊT - À livrer", className: "text-green-600 font-bold" },
};

export function ProductionItem({ order }: { order: Order }) {
  const status = order.productionStatus ?? "planifie";
  const def = statusMap[status] ?? statusMap.en_cours;
  const refDisplay = order.reference.replace("DEV", "CMD");
  const desc = order.description?.slice(0, 60);
  return (
    <div className="rounded-lg border border-gray-200 bg-gray-50 p-3.5">
      <div className="flex items-center justify-between">
        <span className="font-mono text-sm font-bold text-orange-600">{refDisplay}</span>
        <span className="text-[10px] text-gray-500">⏱ En cours</span>
      </div>
      <p className="mt-1 font-semibold text-gray-900">{order.clientName}</p>
      <p className="mt-0.5 text-xs text-gray-600">{desc}{desc && desc.length >= 60 ? "..." : ""}</p>
      <p className={`mt-2 text-[10px] uppercase ${def.className}`}>{def.label}</p>
    </div>
  );
}
