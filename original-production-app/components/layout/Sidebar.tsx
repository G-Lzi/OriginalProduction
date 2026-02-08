"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  FileText,
  ShoppingCart,
  Package,
  Calendar,
  ClipboardCheck,
  Warehouse,
  Receipt,
  BarChart3,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

const navSections: { title: string; items: { id: string; href: string; label: string; icon: React.ReactNode; badge?: string }[] }[] = [
  {
    title: "Principal",
    items: [
      { id: "dashboard", href: "/dashboard", label: "Tableau de bord", icon: <LayoutDashboard className="h-4 w-4" /> },
      { id: "devis", href: "/devis", label: "Devis", icon: <FileText className="h-4 w-4" />, badge: "5" },
      { id: "commandes", href: "/commandes", label: "Commandes", icon: <ShoppingCart className="h-4 w-4" />, badge: "8" },
      { id: "articles", href: "/articles", label: "Articles", icon: <Package className="h-4 w-4" /> },
    ],
  },
  {
    title: "Production",
    items: [
      { id: "planning", href: "/planning", label: "Planning", icon: <Calendar className="h-4 w-4" /> },
      { id: "bat", href: "/bat", label: "BAT en attente", icon: <ClipboardCheck className="h-4 w-4" />, badge: "3" },
      { id: "stocks", href: "/stocks", label: "Stocks", icon: <Warehouse className="h-4 w-4" /> },
    ],
  },
  {
    title: "Finance",
    items: [
      { id: "factures", href: "/factures", label: "Factures", icon: <Receipt className="h-4 w-4" />, badge: "4" },
      { id: "statistiques", href: "/statistiques", label: "Statistiques", icon: <BarChart3 className="h-4 w-4" /> },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="flex w-[240px] shrink-0 flex-col border-r border-gray-200 bg-white">
      <nav className="flex flex-1 flex-col gap-1 p-3">
        {navSections.map((section) => (
          <div key={section.title} className="mb-4">
            <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-wider text-gray-400">
              {section.title}
            </p>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const isActive = pathname === item.href || (item.id === "devis" && pathname.startsWith("/devis"));
                return (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                        isActive
                          ? "bg-orange-50 text-orange-600"
                          : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                      )}
                    >
                      {item.icon}
                      <span className="flex-1">{item.label}</span>
                      {item.badge && (
                        <Badge variant={item.id === "bat" ? "warning" : "info"} className="text-[10px]">
                          {item.badge}
                        </Badge>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-gray-200 p-3">
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
          Outlook connecté
        </div>
      </div>
    </aside>
  );
}
