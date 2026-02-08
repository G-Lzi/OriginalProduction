import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Button } from "@/components/ui/button";

export async function Header() {
  const session = await getServerSession(authOptions);
  const name = session?.user?.name ?? "Utilisateur";
  const role = (session?.user as { role?: string })?.role ?? "Patron";
  const initials = name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-gray-200 bg-white px-5">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-br from-orange-500 to-orange-600 text-xs font-bold text-white">
            O
          </div>
          <span className="text-[15px] font-bold text-gray-900">
            <span className="text-orange-500">Original</span> Production
          </span>
        </div>
      </div>
      <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5">
        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-orange-400 text-xs font-bold text-white">
          {initials}
        </div>
        <div className="text-left">
          <p className="text-[13px] font-medium text-gray-900">{name}</p>
          <p className="text-[11px] text-gray-500">{role}</p>
        </div>
      </div>
    </header>
  );
}
