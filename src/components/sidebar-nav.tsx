"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { href: string; label: string; icon: string };

export function SidebarNav({ items, horizontal = false }: { items: NavItem[]; horizontal?: boolean }) {
  const pathname = usePathname();
  return (
    <nav className={horizontal ? "flex gap-1 whitespace-nowrap" : "flex flex-col gap-1"}>
      {items.map((item) => {
        const active = item.href === "/dashboard" || item.href === "/admin" ? pathname === item.href : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 font-semibold transition-colors ${
              active ? "bg-gold text-navy shadow-lg shadow-gold/20" : "text-white/75 hover:bg-white/8 hover:text-white"
            }`}
          >
            <span aria-hidden className="w-6 text-center text-lg">{item.icon}</span>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
