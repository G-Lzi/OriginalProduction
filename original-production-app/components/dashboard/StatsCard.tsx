import { cn } from "@/lib/utils";

type StatsCardProps = {
  title: string;
  value: string;
  trendText?: string;
  trendUp?: boolean;
  icon: string;
  color?: "orange" | "green" | "blue" | "red";
};

const colorMap = {
  orange: "bg-orange-50 text-orange-600",
  green: "bg-green-50 text-green-600",
  blue: "bg-blue-50 text-blue-600",
  red: "bg-red-50 text-red-600",
};

export function StatsCard({ title, value, trendText, trendUp = true, icon, color = "orange" }: StatsCardProps) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition-shadow hover:border-gray-300">
      <div className="flex items-start justify-between">
        <div className={`flex h-10 w-10 items-center justify-center rounded-lg text-xl ${colorMap[color]}`}>
          {icon}
        </div>
        {trendText && (
          <span
            className={cn(
              "rounded-md px-2 py-0.5 text-[11px] font-medium",
              trendUp ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
            )}
          >
            {trendText}
          </span>
        )}
      </div>
      <p className="mt-3 font-mono text-2xl font-bold text-gray-900">{value}</p>
      <p className="mt-1 text-xs font-medium text-gray-500">{title}</p>
    </div>
  );
}
