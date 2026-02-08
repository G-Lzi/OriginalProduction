import { getAllArticles } from "@/lib/articles";
import { DevisForm } from "@/components/devis/DevisForm";

export default async function NouveauDevisPage() {
  const articles = await getAllArticles();
  return <DevisForm orderId={null} initialOrder={null} articles={articles} />;
}
