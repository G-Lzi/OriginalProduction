import { notFound } from "next/navigation";
import { getOrderById } from "@/lib/orders";
import { getAllArticles } from "@/lib/articles";
import { DevisForm } from "@/components/devis/DevisForm";

export default async function EditDevisPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (Number.isNaN(id)) notFound();
  const [order, articles] = await Promise.all([getOrderById(id), getAllArticles()]);
  if (!order) notFound();
  const initialOrder = {
    id: order.id,
    reference: order.reference,
    clientId: order.clientId,
    clientName: order.clientName,
    clientEmail: order.clientEmail,
    clientPhone: order.clientPhone,
    clientAddress: order.clientAddress,
    devisStatus: order.devisStatus,
    globalDiscountType: order.globalDiscountType,
    globalDiscountValue: order.globalDiscountValue,
    devisLines: order.devisLines?.map((l) => ({
      id: l.id,
      article_id: l.articleId,
      designation: l.designation,
      description: l.description ?? undefined,
      quantity: l.quantity,
      unit: l.unit,
      unit_price: l.unitPrice,
      discount_type: l.discountType as "none" | "percent" | "fixed",
      discount_value: l.discountValue,
      tva_rate: l.tvaRate,
      line_total_ht: l.lineTotalHt,
      line_total_tva: l.lineTotalTva,
      line_total_ttc: l.lineTotalTtc,
      notes: l.notes ?? undefined,
    })),
  };
  return <DevisForm orderId={id} initialOrder={initialOrder} articles={articles} />;
}
