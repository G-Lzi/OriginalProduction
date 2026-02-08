import Link from "next/link";
import { getStats, getRecentDevis, getProductionItems, getRecentActivity } from "@/lib/orders";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { DevisRow } from "@/components/dashboard/DevisRow";
import { ProductionItem } from "@/components/dashboard/ProductionItem";
import { ActivityFeed } from "@/components/dashboard/ActivityFeed";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const MONTHS = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];

export default async function DashboardPage() {
  const [stats, recentDevis, productionItems, activities] = await Promise.all([
    getStats(),
    getRecentDevis(10),
    getProductionItems(3),
    getRecentActivity(5),
  ]);

  const today = new Date();
  const dateStr = today.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const currentMonth = MONTHS[today.getMonth()];
  const ca = stats.monthly_revenue;
  const caText = ca >= 1000 ? `${(ca / 1000).toFixed(1)}k€` : `${ca.toFixed(0)}€`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tableau de bord</h1>
          <p className="text-sm text-gray-500">{dateStr} • Saint-Marcel-lès-Valence</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary">📥 Export comptable</Button>
          <Link href="/devis/nouveau">
            <Button>➕ Nouveau devis</Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Devis en attente"
          value={String(stats.devis_pending)}
          trendText="+3 aujourd'hui"
          trendUp
          icon="📄"
          color="orange"
        />
        <StatsCard
          title="Commandes actives"
          value={String(stats.active_orders)}
          trendText="Délai 48-72h"
          trendUp
          icon="🛒"
          color="green"
        />
        <StatsCard
          title={`CA ${currentMonth}`}
          value={caText}
          trendText="Ce mois"
          trendUp
          icon="💰"
          color="blue"
        />
        <StatsCard
          title="Factures en retard"
          value={String(stats.overdue_invoices)}
          trendText="À relancer"
          trendUp={false}
          icon="⏰"
          color="red"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              📄 Devis à traiter
              <span className="rounded-full bg-orange-500 px-2 py-0.5 text-xs font-bold text-white">
                {recentDevis.length}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentDevis.length === 0 ? (
              <p className="py-4 italic text-gray-500">Aucun devis en cours</p>
            ) : (
              <div className="divide-y divide-gray-100">
                {recentDevis.slice(0, 5).map((order) => (
                  <DevisRow key={order.id} order={order} />
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>📅 Planning production</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {productionItems.length === 0 ? (
                <p className="italic text-gray-500">Aucune commande en production</p>
              ) : (
                productionItems.map((order) => <ProductionItem key={order.id} order={order} />)
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>📊 Activité récente</CardTitle>
            </CardHeader>
            <CardContent>
              {activities.length === 0 ? (
                <p className="italic text-gray-500">Aucune activité récente</p>
              ) : (
                <ActivityFeed activities={activities} />
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
