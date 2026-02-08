"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ClientSelector, type Client } from "@/components/devis/ClientSelector";
import { DevisLineRow, type LineData } from "@/components/devis/DevisLineRow";
import { DevisTotals } from "@/components/devis/DevisTotals";

type Article = { id: number; name: string; unitPrice: number; defaultTvaRate?: number | null; unit?: string | null };
type Order = {
  id: number;
  reference: string;
  clientId?: number | null;
  clientName: string;
  clientEmail?: string | null;
  clientPhone?: string | null;
  clientAddress?: string | null;
  devisStatus?: string | null;
  globalDiscountType?: string | null;
  globalDiscountValue?: number | null;
  devisLines?: (LineData & { id?: number })[];
};

const emptyLine: LineData = {
  article_id: null,
  designation: "",
  quantity: 1,
  unit: "unite",
  unit_price: 0,
  discount_type: "none",
  discount_value: 0,
  tva_rate: 20,
  line_total_ht: 0,
  line_total_tva: 0,
  line_total_ttc: 0,
};

export function DevisForm({
  orderId,
  initialOrder,
  articles,
}: {
  orderId: number | null;
  initialOrder: Order | null;
  articles: Article[];
}) {
  const router = useRouter();
  const isEdit = !!orderId;
  const [client, setClient] = useState<Client | null>(null);
  const [clientNameFallback, setClientNameFallback] = useState("");
  const [lines, setLines] = useState<LineData[]>([]);
  const [globalDiscountType, setGlobalDiscountType] = useState<"none" | "percent" | "fixed">("none");
  const [globalDiscountValue, setGlobalDiscountValue] = useState(0);
  const [status, setStatus] = useState("brouillon");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialOrder) {
      setClientNameFallback(initialOrder.clientName);
      setGlobalDiscountType((initialOrder.globalDiscountType as "none" | "percent" | "fixed") ?? "none");
      setGlobalDiscountValue(Number(initialOrder.globalDiscountValue) ?? 0);
      setStatus(initialOrder.devisStatus ?? "brouillon");
      if (initialOrder.devisLines?.length) {
        setLines(
          initialOrder.devisLines.map((l) => ({
            article_id: l.article_id ?? null,
            designation: l.designation,
            description: l.description,
            quantity: l.quantity,
            unit: l.unit ?? "unite",
            unit_price: l.unit_price,
            discount_type: (l.discount_type as "none" | "percent" | "fixed") ?? "none",
            discount_value: l.discount_value ?? 0,
            tva_rate: l.tva_rate ?? 20,
            line_total_ht: l.line_total_ht ?? 0,
            line_total_tva: l.line_total_tva ?? 0,
            line_total_ttc: l.line_total_ttc ?? 0,
            notes: l.notes,
          }))
        );
      } else setLines([{ ...emptyLine }]);
    } else {
      setLines([{ ...emptyLine }]);
    }
  }, [initialOrder]);

  const validLines = lines.filter((l) => l.designation.trim());
  const clientName = (client?.name ?? clientNameFallback.trim()) || "";

  function addLine() {
    setLines((prev) => [...prev, { ...emptyLine }]);
  }

  function updateLine(index: number, data: Partial<LineData>) {
    setLines((prev) => prev.map((l, i) => (i === index ? { ...l, ...data } : l)));
  }

  function removeLine(index: number) {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSave() {
    if (!clientName) {
      alert("Veuillez sélectionner ou saisir un client.");
      return;
    }
    if (validLines.length === 0) {
      alert("Ajoutez au moins un article avec une désignation.");
      return;
    }
    setSaving(true);
    try {
      const totals = computeTotals();
      const payload = {
        clientId: client?.id ?? null,
        clientName,
        clientEmail: client?.email ?? null,
        clientPhone: client?.phone ?? null,
        clientAddress: client?.addressLine1 ?? client?.address ?? null,
        description: validLines.map((l) => l.quantity + "x " + l.designation + (l.notes ? " (" + l.notes + ")" : "")).join("\n"),
        quantity: validLines[0].quantity,
        unitPrice: validLines[0].unit_price,
        totalAmount: totals.totalHt,
        totalHt: totals.totalHt,
        totalTva: totals.totalTva,
        totalTtc: totals.totalTtc,
        globalDiscountType,
        globalDiscountValue,
        devisStatus: status,
      };
      let id: number;
      if (isEdit && orderId) {
        const url = "/api/orders/" + orderId;
        await fetch(url, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        id = orderId;
      } else {
        const res = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Erreur");
        id = data.id;
      }
      const linesUrl = "/api/orders/" + id + "/lines";
      await fetch(linesUrl, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          validLines.map((l) => ({
            article_id: l.article_id,
            designation: l.designation,
            description: l.description,
            quantity: l.quantity,
            unit: l.unit,
            unit_price: l.unit_price,
            discount_type: l.discount_type,
            discount_value: l.discount_value,
            tva_rate: l.tva_rate,
            notes: l.notes,
          }))
        ),
      });
      router.push("/devis");
      router.refresh();
    } catch (e) {
      alert("Erreur lors de l'enregistrement.");
    } finally {
      setSaving(false);
    }
  }

  function computeTotals() {
    let subtotalHt = 0;
    let totalTva = 0;
    for (const l of validLines) {
      const ht = l.line_total_ht ?? 0;
      subtotalHt += ht;
      totalTva += l.line_total_tva ?? 0;
    }
    let discount = 0;
    if (globalDiscountType === "percent") discount = subtotalHt * (globalDiscountValue / 100);
    else if (globalDiscountType === "fixed") discount = globalDiscountValue;
    const totalHt = Math.max(0, subtotalHt - discount);
    const ratio = subtotalHt > 0 ? totalHt / subtotalHt : 1;
    const totalTvaAdj = totalTva * ratio;
    const totalTtc = totalHt + totalTvaAdj;
    return { totalHt, totalTva: totalTvaAdj, totalTtc };
  }

  async function handleExportPdf() {
    if (!clientName) {
      alert("Le nom du client est requis pour exporter.");
      return;
    }
    if (validLines.length === 0) {
      alert("Ajoutez au moins un article.");
      return;
    }
    const totals = computeTotals();
    const reference = initialOrder?.reference ?? "DEV-" + new Date().toISOString().slice(0, 10);
    const res = await fetch("/api/pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reference,
        client_name: clientName,
        client_email: client?.email ?? "",
        client_phone: client?.phone ?? "",
        client_data: client
          ? {
              name: client.name,
              email: client.email,
              phone: client.phone,
              address_line1: client.addressLine1 ?? client.address,
              postal_code: client.postalCode,
              city: client.city,
            }
          : undefined,
        items: validLines.map((l) => ({
          designation: l.designation,
          quantity: l.quantity,
          unit_price: l.unit_price,
          line_total_ht: l.line_total_ht,
          notes: l.notes,
          tva_rate: l.tva_rate,
        })),
        total_amount: totals.totalHt,
        totals: { total_ht: totals.totalHt, total_tva: totals.totalTva, total_ttc: totals.totalTtc },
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
    a.download = "Devis_" + reference + ".pdf";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-gray-200 pb-4">
        <div className="flex items-center gap-4">
          <Link href="/devis">
            <Button variant="ghost">← Retour</Button>
          </Link>
          <h1 className="text-xl font-bold">{isEdit ? "Modifier le devis" : "Nouveau devis"}</h1>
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

      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="mb-3 text-[11px] font-bold uppercase tracking-wider text-gray-500">Client</h2>
        <ClientSelector
          selectedClient={client}
          onSelect={setClient}
          initialClientId={initialOrder?.clientId ?? null}
          initialClientName={initialOrder?.clientName}
        />
        {!client && (
          <input
            type="text"
            placeholder="Ou saisir le nom du client"
            value={clientNameFallback}
            onChange={(e) => setClientNameFallback(e.target.value)}
            className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
        )}
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Articles</h2>
          <Button variant="outline" size="sm" onClick={addLine}>
            + Ajouter
          </Button>
        </div>
        <div className="space-y-3">
          {lines.map((line, i) => (
            <DevisLineRow
              key={i}
              articles={articles}
              line={line}
              index={i}
              onChange={updateLine}
              onRemove={removeLine}
              canRemove={lines.length > 1}
            />
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="mb-3 text-[11px] font-bold uppercase tracking-wider text-gray-500">Statut</h2>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2"
          >
            <option value="brouillon">Brouillon</option>
            <option value="envoye">Envoyé</option>
            <option value="valide">Validé</option>
            <option value="refuse">Refusé</option>
          </select>
        </div>
        <div className="lg:col-span-2">
          <DevisTotals
            lines={validLines}
            globalDiscountType={globalDiscountType}
            globalDiscountValue={globalDiscountValue}
            onDiscountChange={(type, value) => {
              setGlobalDiscountType(type);
              setGlobalDiscountValue(value);
            }}
          />
        </div>
      </div>
    </div>
  );
}
