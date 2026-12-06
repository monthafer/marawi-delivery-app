"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bike,
  LayoutDashboard,
  MapPin,
  PackageCheck,
  RotateCcw,
  ShoppingBag,
  Store,
} from "lucide-react";
import { usePlatform } from "@/context/PlatformContext";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/primitives";

const NAV_LINKS = [
  { href: "/", label: "Overview", icon: PackageCheck },
  { href: "/customer", label: "Customer Portal", icon: ShoppingBag },
  { href: "/merchant", label: "Merchant Portal", icon: Store },
  { href: "/rider", label: "Rider Portal", icon: Bike },
  { href: "/admin", label: "Admin Dashboard", icon: LayoutDashboard },
];

export function PortalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { resetDemoData } = usePlatform();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Prototype Notice Bar */}
      <div className="bg-slate-950 text-slate-300 text-xs px-4 py-1.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapPin className="h-3.5 w-3.5 text-orange-500 shrink-0" />
          <span>
            <strong className="text-white font-medium">
              Marawi Logistics
            </strong>{" "}
            — Pilot Demonstration Prototype (Simulated Data • Currency: ₱ PHP •
            Asia/Manila)
          </span>
        </div>
        <button
          onClick={() => {
            resetDemoData();
          }}
          className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors cursor-pointer"
          title="Restore original demonstration dataset"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Reset Demo Data</span>
        </button>
      </div>

      {/* Primary Deep Navy Header */}
      <header className="sticky top-0 z-40 bg-slate-900 text-white border-b border-slate-800 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="h-8 w-8 rounded-md bg-orange-600 flex items-center justify-center font-bold text-white text-sm">
              ML
            </div>
            <div className="leading-tight">
              <div className="text-sm font-semibold tracking-tight text-white">
                Marawi Logistics
              </div>
              <div className="text-[10px] text-slate-400">
                Hyperlocal Delivery Network
              </div>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors",
                    active
                      ? "bg-orange-600 text-white"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 md:hidden">
            <Button
              size="sm"
              variant="outline"
              className="border-slate-700 bg-slate-800 text-white hover:bg-slate-700 text-xs"
              onClick={resetDemoData}
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </Button>
          </div>
        </div>

        {/* Mobile Nav Strip */}
        <div className="md:hidden border-t border-slate-800 px-2 py-1.5 flex items-center gap-1 overflow-x-auto">
          {NAV_LINKS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors",
                  active
                    ? "bg-orange-600 text-white"
                    : "text-slate-300 hover:bg-slate-800"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label.replace(" Portal", "").replace(" Dashboard", "")}</span>
              </Link>
            );
          })}
        </div>
      </header>

      <main className="flex-1">{children}</main>
    </div>
  );
}
