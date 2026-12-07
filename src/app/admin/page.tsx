"use client";

import React, { useState } from "react";
import {
  BarChart3,
  Bike,
  ClipboardList,
  DollarSign,
  LayoutDashboard,
  Map,
  Send,
  Store,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { RoleAccessGuard } from "@/components/shared/RoleAccessGuard";
import { AdminOverviewTab } from "@/components/admin/AdminOverviewTab";
import {
  AdminDispatchTab,
  AdminOrdersTab,
} from "@/components/admin/AdminOrdersDispatchTab";
import {
  AdminMerchantsTab,
  AdminRidersTab,
  AdminZonesTab,
} from "@/components/admin/AdminPartnersZonesTab";
import {
  AdminFinanceTab,
  AdminReportsTab,
} from "@/components/admin/AdminFinanceReportsTab";

type AdminTab =
  | "overview"
  | "orders"
  | "dispatch"
  | "merchants"
  | "riders"
  | "zones"
  | "finance"
  | "reports";

const ADMIN_TABS: {
  id: AdminTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "orders", label: "Orders", icon: ClipboardList },
  { id: "dispatch", label: "Dispatch", icon: Send },
  { id: "merchants", label: "Merchants", icon: Store },
  { id: "riders", label: "Riders", icon: Bike },
  { id: "zones", label: "Zones & Pricing", icon: Map },
  { id: "finance", label: "Financials", icon: DollarSign },
  { id: "reports", label: "Reports", icon: BarChart3 },
];

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");

  return (
    <RoleAccessGuard requiredRole="admin">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Operations &amp; Business Administration
          </h1>
          <p className="text-xs text-slate-500">
            Centralized dispatch, zone pricing, partner settlements, and
            financial accounting.
          </p>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200">
        {ADMIN_TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-2 rounded-t-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer border-b-2",
                active
                  ? "border-orange-600 text-orange-600 bg-white"
                  : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === "overview" && <AdminOverviewTab />}
      {activeTab === "orders" && <AdminOrdersTab />}
      {activeTab === "dispatch" && <AdminDispatchTab />}
      {activeTab === "merchants" && <AdminMerchantsTab />}
      {activeTab === "riders" && <AdminRidersTab />}
      {activeTab === "zones" && <AdminZonesTab />}
      {activeTab === "finance" && <AdminFinanceTab />}
      {activeTab === "reports" && <AdminReportsTab />}
      </div>
    </RoleAccessGuard>
  );
}
