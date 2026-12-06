"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bike,
  CheckCircle2,
  Compass,
  LayoutDashboard,
  MapPin,
  Package,
  ShieldCheck,
  ShoppingBag,
  Store,
  Utensils,
} from "lucide-react";
import { usePlatform } from "@/context/PlatformContext";
import { computeFinancialSummary } from "@/lib/finance";
import { formatPHP } from "@/lib/format";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/primitives";
import { MarawiMap, type MapMarkerItem } from "@/components/map/MarawiMap";
import { DEMO_LOCAL_HUBS } from "@/data/demo-data";

export default function PlatformOverviewPage() {
  const { state } = usePlatform();
  const finance = computeFinancialSummary(
    state.orders,
    state.transactions,
    state.expenses,
    state.merchantSettlements,
    state.riderLedgers
  );

  const activeDeliveries = state.orders.filter((o) =>
    ["PENDING", "CONFIRMED", "ASSIGNED", "ACCEPTED", "PICKUP", "IN_TRANSIT"].includes(
      o.status
    )
  ).length;
  const completedCount = state.orders.filter(
    (o) => o.status === "DELIVERED"
  ).length;

  const mapMarkers: MapMarkerItem[] = [
    ...DEMO_LOCAL_HUBS.map((h) => ({
      id: h.id,
      lat: h.lat,
      lng: h.lng,
      label: h.name.replace(" (Sample)", ""),
      sublabel: `${h.barangay} — ${h.landmark}`,
      type: "hub" as const,
    })),
    ...state.merchants.map((m) => ({
      id: m.id,
      lat: m.latitude,
      lng: m.longitude,
      label: m.name,
      sublabel: `${m.barangay} — ${m.landmark}`,
      type: "merchant" as const,
    })),
  ];

  const portals = [
    {
      title: "Customer Portal",
      href: "/customer",
      icon: ShoppingBag,
      accent: "bg-orange-600",
      description:
        "Order food from RANAOWINGS & local merchants, book hub-to-home parcel deliveries, and manage landmark-based Marawi location profiles.",
      cta: "Open Customer App",
    },
    {
      title: "Merchant Portal",
      href: "/merchant",
      icon: Store,
      accent: "bg-emerald-600",
      description:
        "Receive incoming food orders, set preparation times, manage editable demo menus (RANAOWINGS), and track net earnings & settlements.",
      cta: "Open Merchant Console",
    },
    {
      title: "Rider Portal (Mobile-First)",
      href: "/rider",
      icon: Bike,
      accent: "bg-sky-600",
      description:
        "Toggle online status, accept dispatches, read landmark & walking-segment instructions, update delivery status, and track COD cash ledger.",
      cta: "Open Rider App",
    },
    {
      title: "Administration Dashboard",
      href: "/admin",
      icon: LayoutDashboard,
      accent: "bg-slate-900",
      description:
        "Monitor operations, dispatch riders by vehicle & zone compatibility, edit zone pricing, and review separated revenue, expenses & profit.",
      cta: "Open Admin Operations",
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Hero Banner */}
      <section className="rounded-xl bg-slate-900 text-white p-6 sm:p-8 border border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-orange-600/20 text-orange-300 border-orange-500/30">
                Pilot Demonstration Prototype
              </Badge>
              <Badge className="bg-slate-800 text-slate-300 border-slate-700">
                Marawi City, Philippines
              </Badge>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Marawi Logistics — Hyperlocal Delivery &amp; Logistics Network
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              &ldquo;We connect local businesses, customers, and delivery
              personnel through a localized delivery network designed for
              Marawi.&rdquo; Built specifically for landmark-based navigation,
              narrow soil pathways, walking segments, and flexible handoff
              points.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <Link href="/admin">
                <Button variant="primary" size="lg">
                  <LayoutDashboard className="h-4 w-4" />
                  Launch Admin Dashboard
                </Button>
              </Link>
              <Link href="/customer">
                <Button
                  variant="outline"
                  size="lg"
                  className="border-slate-700 bg-slate-800 text-white hover:bg-slate-700"
                >
                  <ShoppingBag className="h-4 w-4" />
                  Try Customer Ordering
                </Button>
              </Link>
            </div>
          </div>

          {/* Live Shared State Snapshot */}
          <div className="grid grid-cols-2 gap-3 sm:min-w-[320px]">
            <div className="rounded-lg bg-slate-800/80 border border-slate-700 p-3.5">
              <div className="text-xs text-slate-400">Total Orders</div>
              <div className="text-xl font-bold text-white mt-0.5">
                {state.orders.length}
              </div>
              <div className="text-[11px] text-orange-400 mt-1">
                {activeDeliveries} active in pipeline
              </div>
            </div>
            <div className="rounded-lg bg-slate-800/80 border border-slate-700 p-3.5">
              <div className="text-xs text-slate-400">Completed</div>
              <div className="text-xl font-bold text-emerald-400 mt-0.5">
                {completedCount}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Food, Parcel &amp; Personal
              </div>
            </div>
            <div className="rounded-lg bg-slate-800/80 border border-slate-700 p-3.5">
              <div className="text-xs text-slate-400">Gross Value (GTV)</div>
              <div className="text-lg font-bold text-white mt-0.5">
                {formatPHP(finance.grossTransactionValue)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Simulated total
              </div>
            </div>
            <div className="rounded-lg bg-slate-800/80 border border-slate-700 p-3.5">
              <div className="text-xs text-slate-400">Company Revenue</div>
              <div className="text-lg font-bold text-orange-400 mt-0.5">
                {formatPHP(finance.totalCompanyRevenue)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Fees + Commissions
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Interconnected Portals */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Four Interconnected Operational Portals
            </h2>
            <p className="text-xs text-slate-500">
              All portals share one centralized state — actions in one portal
              immediately update the others.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {portals.map((p) => {
            const Icon = p.icon;
            return (
              <Card key={p.href} className="flex flex-col justify-between">
                <CardHeader>
                  <div
                    className={`h-9 w-9 rounded-md ${p.accent} text-white flex items-center justify-center mb-2`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <CardTitle>{p.title}</CardTitle>
                  <CardDescription className="text-xs leading-relaxed pt-1">
                    {p.description}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Link href={p.href}>
                    <Button variant="outline" className="w-full justify-between">
                      <span>{p.cta}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Core Services & Marawi Map */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-orange-600" />
              Core Services &amp; Marawi Localization
            </CardTitle>
            <CardDescription>
              Designed for Marawi&apos;s real geography and future MSU campus
              expansion.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-start gap-3 p-3 rounded-md bg-slate-50 border border-slate-200">
              <Utensils className="h-4 w-4 text-orange-600 mt-0.5 shrink-0" />
              <div>
                <div className="text-sm font-medium text-slate-900">
                  A. Food Delivery
                </div>
                <p className="text-xs text-slate-600">
                  Order from local restaurants like RANAOWINGS with transparent
                  commission and delivery fee splits.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 rounded-md bg-slate-50 border border-slate-200">
              <Package className="h-4 w-4 text-sky-600 mt-0.5 shrink-0" />
              <div>
                <div className="text-sm font-medium text-slate-900">
                  B. Hub-to-Home Parcel Delivery
                </div>
                <p className="text-xs text-slate-600">
                  Last-mile delivery from courier collection hubs (e.g., Saduc,
                  City Proper) to interior residences.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 rounded-md bg-slate-50 border border-slate-200">
              <MapPin className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
              <div>
                <div className="text-sm font-medium text-slate-900">
                  C. Personal &amp; Institutional Delivery
                </div>
                <p className="text-xs text-slate-600">
                  Point-to-point document and package delivery, structured for
                  future Mindanao State University (MSU) Main Campus services.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 rounded-md bg-amber-50 border border-amber-200">
              <ShieldCheck className="h-4 w-4 text-amber-700 mt-0.5 shrink-0" />
              <div>
                <div className="text-sm font-medium text-amber-950">
                  3 Flexible Handoff Options
                </div>
                <p className="text-xs text-amber-900">
                  Customers choose: (1) Direct home delivery (with walking
                  segment if needed), (2) Meet at designated landmark, or (3)
                  Agreed local hub pickup.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>
              Marawi City Pilot Coverage Map (Sample Coordinates)
            </CardTitle>
            <CardDescription>
              Blue pins show sample dispatch/collection hubs; green pins show
              sample participating merchants. Coordinates are for demonstration
              only.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <MarawiMap
              center={[8.001, 124.279]}
              zoom={13}
              markers={mapMarkers}
              heightClass="h-80"
            />
          </CardContent>
        </Card>
      </section>

      {/* End-to-End Walkthrough */}
      <Card>
        <CardHeader>
          <CardTitle>Stakeholder End-to-End Walkthrough</CardTitle>
          <CardDescription>
            Demonstrate the complete lifecycle across all four portals in under
            2 minutes:
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {[
              "1. Open Customer Portal → Add RANAOWINGS items → Checkout with a saved Marawi landmark location.",
              "2. Switch to Merchant Portal (RANAOWINGS) → Accept the new order & set prep time.",
              "3. Switch to Admin Dashboard → Dispatch → Assign Hassan (Motorcycle) based on zone & pathway compatibility.",
              "4. Switch to Rider Portal → Accept → Pickup → In Transit → Delivered → Inspect updated Admin Finance & Cash Ledger.",
            ].map((step) => (
              <div
                key={step}
                className="flex items-start gap-2 p-3 rounded-md bg-slate-50 border border-slate-200"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span className="text-slate-700 leading-relaxed">{step}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
