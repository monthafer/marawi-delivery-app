"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bike,
  LayoutDashboard,
  Lock,
  MapPin,
  PackageCheck,
  Presentation,
  RotateCcw,
  ShoppingBag,
  Store,
} from "lucide-react";
import { usePlatform, type AuthMode } from "@/context/PlatformContext";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/primitives";

const NAV_LINKS = [
  { href: "/", label: "Overview", icon: PackageCheck, role: "all" as const },
  {
    href: "/customer",
    label: "Customer Portal",
    icon: ShoppingBag,
    role: "customer" as const,
  },
  {
    href: "/merchant",
    label: "Merchant Portal",
    icon: Store,
    role: "merchant" as const,
  },
  { href: "/rider", label: "Rider Portal", icon: Bike, role: "rider" as const },
  {
    href: "/admin",
    label: "Admin Dashboard",
    icon: LayoutDashboard,
    role: "admin" as const,
  },
];

export function PortalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { resetDemoData, authMode, setAuthMode } = usePlatform();

  const visibleLinks = NAV_LINKS.filter(
    (item) =>
      authMode === "presenter" ||
      item.role === "all" ||
      item.role === authMode
  );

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
            — Pilot Demonstration Prototype (Simulated Data • ₱ PHP •
            Asia/Manila)
          </span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            {authMode === "presenter" ? (
              <Presentation className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Lock className="h-3.5 w-3.5 text-amber-400" />
            )}
            <span className="text-[11px] text-slate-400 hidden sm:inline">
              Access Mode:
            </span>
            <select
              aria-label="Role Access Mode"
              value={authMode}
              onChange={(e) => setAuthMode(e.target.value as AuthMode)}
              className="bg-slate-900 text-white border border-slate-700 rounded px-2 py-0.5 text-[11px] focus:outline-none focus:border-orange-500 cursor-pointer"
            >
              <option value="presenter">
                Presenter Mode (All Portals)
              </option>
              <option value="customer">Customer Only (Locked)</option>
              <option value="merchant">Merchant Only (Locked)</option>
              <option value="rider">Rider Only (Locked)</option>
              <option value="admin">Admin Only (Locked)</option>
            </select>
          </div>
          <button
            onClick={resetDemoData}
            className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors cursor-pointer"
            title="Restore original demonstration dataset"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset Demo Data</span>
          </button>
        </div>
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
                {authMode === "presenter"
                  ? "Presenter Mode • All Portals"
                  : `Role: ${authMode.toUpperCase()} Portal`}
              </div>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {visibleLinks.map((item) => {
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
          {visibleLinks.map((item) => {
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
                <span>
                  {item.label
                    .replace(" Portal", "")
                    .replace(" Dashboard", "")}
                </span>
              </Link>
            );
          })}
        </div>
      </header>

      <main className="flex-1">{children}</main>
    </div>
  );
}
