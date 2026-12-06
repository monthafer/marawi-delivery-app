"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { usePlatform } from "@/context/PlatformContext";
import { computeFinancialSummary } from "@/lib/finance";
import { formatManilaDateTime, formatPHP } from "@/lib/format";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/primitives";

const STATUS_COLORS: Record<string, string> = {
  DELIVERED: "#16a34a",
  IN_TRANSIT: "#ea580c",
  ASSIGNED: "#0284c7",
  CONFIRMED: "#0ea5e9",
  PENDING: "#eab308",
  CANCELLED: "#dc2626",
  FAILED: "#991b1b",
  ACCEPTED: "#f97316",
  PICKUP: "#fb923c",
};

export function AdminOverviewTab() {
  const { state } = usePlatform();
  const finance = computeFinancialSummary(
    state.orders,
    state.transactions,
    state.expenses,
    state.merchantSettlements,
    state.riderLedgers
  );

  const totalOrders = state.orders.length;
  const activeDeliveries = state.orders.filter((o) =>
    ["PENDING", "CONFIRMED", "ASSIGNED", "ACCEPTED", "PICKUP", "IN_TRANSIT"].includes(
      o.status
    )
  ).length;
  const completedDeliveries = state.orders.filter(
    (o) => o.status === "DELIVERED"
  ).length;
  const cancelledDeliveries = state.orders.filter(
    (o) => o.status === "CANCELLED" || o.status === "FAILED"
  ).length;

  // Orders per day chart (grouped by Manila date)
  const dailyMap = new Map<
    string,
    { date: string; orders: number; revenue: number; gtv: number }
  >();
  for (const o of state.orders) {
    const dayKey = new Intl.DateTimeFormat("en-PH", {
      timeZone: "Asia/Manila",
      month: "short",
      day: "numeric",
    }).format(new Date(o.createdAt));
    const cur = dailyMap.get(dayKey) ?? {
      date: dayKey,
      orders: 0,
      revenue: 0,
      gtv: 0,
    };
    cur.orders += 1;
    if (o.status !== "CANCELLED" && o.status !== "FAILED") {
      cur.gtv += o.customerTotal;
    }
    if (o.status === "DELIVERED") {
      cur.revenue += o.deliveryFee + o.platformCommission + o.serviceCharge;
    }
    dailyMap.set(dayKey, cur);
  }
  const dailyChartData = Array.from(dailyMap.values()).reverse();

  // Status distribution
  const statusCounts = new Map<string, number>();
  for (const o of state.orders) {
    statusCounts.set(o.status, (statusCounts.get(o.status) ?? 0) + 1);
  }
  const statusData = Array.from(statusCounts.entries()).map(([name, value]) => ({
    name,
    value,
    color: STATUS_COLORS[name] ?? "#64748b",
  }));

  // Top Merchants
  const merchantStats = state.merchants.map((m) => {
    const mOrders = state.orders.filter(
      (o) => o.merchantId === m.id && o.status !== "CANCELLED"
    );
    const gross = mOrders.reduce((s, o) => s + o.foodSubtotal, 0);
    return { ...m, orderCount: mOrders.length, gross };
  });

  // Rider Performance
  const riderStats = state.riders.map((r) => {
    const rOrders = state.orders.filter(
      (o) => o.riderId === r.id && o.status === "DELIVERED"
    );
    const earned = rOrders.reduce((s, o) => s + o.riderCompensation, 0);
    return { ...r, sessionDelivered: rOrders.length, earned };
  });

  const kpis = [
    {
      label: "Total Orders",
      value: String(totalOrders),
      sub: `${activeDeliveries} active • ${completedDeliveries} done • ${cancelledDeliveries} cancelled`,
    },
    {
      label: "Gross Transaction Value",
      value: formatPHP(finance.grossTransactionValue),
      sub: "Total customer spend (excl. cancelled)",
    },
    {
      label: "Company Revenue",
      value: formatPHP(finance.totalCompanyRevenue),
      sub: "Delivery fees + Commissions + Service fees",
    },
    {
      label: "Rider Compensation",
      value: formatPHP(finance.directCostRiderCompensation),
      sub: "Direct delivery payout cost",
    },
    {
      label: "Merchant Payable Balance",
      value: formatPHP(finance.liabilities.merchantPayableBalance),
      sub: "Unsettled merchant net earnings",
    },
    {
      label: "Operating Expenses",
      value: formatPHP(finance.operatingExpenses),
      sub: `Net Operating Profit: ${formatPHP(finance.netOperatingProfit)}`,
    },
  ];

  return (
    <div className="space-y-5">
      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {kpis.map((k) => (
          <Card key={k.label}>
            <CardContent className="p-4 sm:p-5">
              <div className="text-xs font-medium text-slate-500">
                {k.label}
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {k.value}
              </div>
              <div className="text-xs text-slate-500 mt-1">{k.sub}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Daily Company Revenue vs. Gross Value (₱)</CardTitle>
            <CardDescription>
              Separated company revenue vs. gross order value by day
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar
                    dataKey="gtv"
                    name="Gross Value (₱)"
                    fill="#0f172a"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="revenue"
                    name="Company Revenue (₱)"
                    fill="#ea580c"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Order Volume &amp; Status Distribution</CardTitle>
            <CardDescription>
              Current breakdown across all delivery statuses
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={72}
                    label={({ name, value }) => `${name} (${value})`}
                  >
                    {statusData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Operational Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card>
          <CardHeader>
            <CardTitle>Top Merchants</CardTitle>
            <CardDescription>Food sales &amp; commission volume</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {merchantStats.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between border-b border-slate-100 pb-2 last:border-0"
              >
                <div>
                  <div className="text-sm font-medium text-slate-900">
                    {m.name}
                  </div>
                  <div className="text-xs text-slate-500">
                    {m.orderCount} orders • {(m.commissionRate * 100).toFixed(0)}%
                    comm.
                  </div>
                </div>
                <div className="text-sm font-semibold text-slate-900">
                  {formatPHP(m.gross)}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Rider Performance</CardTitle>
            <CardDescription>Fleet availability &amp; deliveries</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {riderStats.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between border-b border-slate-100 pb-2 last:border-0"
              >
                <div>
                  <div className="text-sm font-medium text-slate-900">
                    {r.name}
                  </div>
                  <div className="text-xs text-slate-500">
                    {r.vehicleType} ({r.plateNumber}) • {r.sessionDelivered}{" "}
                    delivered
                  </div>
                </div>
                <Badge variant={r.isOnline ? "success" : "neutral"}>
                  {r.isOnline ? "Online" : "Offline"}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Transactions</CardTitle>
            <CardDescription>Latest financial ledger entries</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {state.transactions.slice(0, 5).map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between text-xs border-b border-slate-100 pb-2 last:border-0"
              >
                <div className="pr-2">
                  <div className="font-medium text-slate-800">
                    {tx.description}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {formatManilaDateTime(tx.createdAt)}
                  </div>
                </div>
                <span
                  className={
                    tx.direction === "INFLOW"
                      ? "font-semibold text-emerald-700 whitespace-nowrap"
                      : "font-semibold text-red-600 whitespace-nowrap"
                  }
                >
                  {tx.direction === "INFLOW" ? "+" : "-"}
                  {formatPHP(tx.amount)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
