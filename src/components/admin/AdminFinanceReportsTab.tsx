"use client";

import React, { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { usePlatform } from "@/context/PlatformContext";
import { computeFinancialSummary } from "@/lib/finance";
import { formatManilaDateTime, formatPHP } from "@/lib/format";
import type { ExpenseCategory } from "@/types/domain";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
} from "@/components/ui/primitives";

export function AdminFinanceTab() {
  const { state, addExpense } = usePlatform();
  const finance = computeFinancialSummary(
    state.orders,
    state.transactions,
    state.expenses,
    state.merchantSettlements,
    state.riderLedgers
  );

  const [category, setCategory] = useState<ExpenseCategory>("FUEL");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!num || num <= 0 || !description.trim()) return;
    addExpense({
      category,
      amount: num,
      description: description.trim(),
      recordedBy: "Operations Admin",
    });
    setAmount("");
    setDescription("");
  };

  return (
    <div className="space-y-5">
      {/* Separated P&L Statement */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Company Revenue Breakdown</CardTitle>
            <CardDescription>
              Separated from Gross Transaction Value (
              {formatPHP(finance.grossTransactionValue)})
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-600">Delivery Fees</span>
              <span className="font-semibold">
                {formatPHP(finance.deliveryFeeRevenue)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Platform Commissions</span>
              <span className="font-semibold">
                {formatPHP(finance.platformCommissionRevenue)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Service Charges</span>
              <span className="font-semibold">
                {formatPHP(finance.serviceChargeRevenue)}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-sm text-emerald-700">
              <span>Total Company Revenue</span>
              <span>{formatPHP(finance.totalCompanyRevenue)}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Costs &amp; Operating Profit</CardTitle>
            <CardDescription>
              Direct rider payouts &amp; operating expenses deducted separately
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-600">
                Direct Cost: Rider Compensation
              </span>
              <span className="font-semibold text-red-600">
                -{formatPHP(finance.directCostRiderCompensation)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Gross Profit Before OpEx</span>
              <span className="font-semibold">
                {formatPHP(finance.grossProfitBeforeOpex)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Operating Expenses</span>
              <span className="font-semibold text-red-600">
                -{formatPHP(finance.operatingExpenses)}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-sm text-slate-900">
              <span>Net Operating Profit</span>
              <span
                className={
                  finance.netOperatingProfit >= 0
                    ? "text-emerald-700"
                    : "text-red-600"
                }
              >
                {formatPHP(finance.netOperatingProfit)}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Platform Liabilities</CardTitle>
            <CardDescription>
              Payables &amp; COD cash accountability
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-600">Merchant Settlements Due</span>
              <span className="font-semibold text-orange-600">
                {formatPHP(finance.liabilities.merchantPayableBalance)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Rider Earnings Recorded</span>
              <span className="font-semibold">
                {formatPHP(finance.liabilities.riderUnpaidEarnings)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">
                Outstanding COD Collections
              </span>
              <span className="font-semibold text-amber-700">
                {formatPHP(finance.liabilities.outstandingCodCollections)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Refund Obligations</span>
              <span className="font-semibold">
                {formatPHP(finance.liabilities.refundObligations)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Record Expense + Expense Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Record Operating Expense</CardTitle>
            <CardDescription>
              Track fuel, maintenance, marketing, and hub operations
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddExpense} className="space-y-3">
              <div>
                <Label>Expense Category</Label>
                <Select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as ExpenseCategory)
                  }
                >
                  <option value="FUEL">Fuel</option>
                  <option value="VEHICLE_MAINTENANCE">
                    Vehicle Maintenance
                  </option>
                  <option value="MARKETING">Marketing</option>
                  <option value="OPERATIONAL">Operational Expenses</option>
                  <option value="OTHER">Other Expenses</option>
                </Select>
              </div>
              <div>
                <Label>Amount (₱)</Label>
                <Input
                  type="number"
                  min={1}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="150"
                  required
                />
              </div>
              <div>
                <Label>Description</Label>
                <Input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Hub dispatch supplies"
                  required
                />
              </div>
              <Button type="submit" className="w-full">
                <Plus className="h-3.5 w-3.5" />
                Add Expense
              </Button>
            </form>

            <div className="mt-4 pt-3 border-t border-slate-200 space-y-2">
              <div className="text-xs font-semibold text-slate-700">
                Recorded Expenses ({state.expenses.length})
              </div>
              {state.expenses.map((exp) => (
                <div
                  key={exp.id}
                  className="flex items-center justify-between text-xs py-1"
                >
                  <div>
                    <div className="font-medium text-slate-800">
                      {exp.description}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {exp.category} • {formatManilaDateTime(exp.createdAt)}
                    </div>
                  </div>
                  <span className="font-semibold text-red-600">
                    -{formatPHP(exp.amount)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Transaction Ledger */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Transaction Ledger</CardTitle>
            <CardDescription>
              Every entry references its associated order (duplicate-protected)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto max-h-[380px]">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3">Category</th>
                    <th className="py-2 pr-3">Description</th>
                    <th className="py-2 pr-3">Date (Manila)</th>
                    <th className="py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.transactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-2 pr-3">
                        <Badge variant="neutral">{tx.category}</Badge>
                      </td>
                      <td className="py-2 pr-3 text-slate-800">
                        {tx.description}
                      </td>
                      <td className="py-2 pr-3 text-slate-500 whitespace-nowrap">
                        {formatManilaDateTime(tx.createdAt)}
                      </td>
                      <td
                        className={`py-2 text-right font-semibold whitespace-nowrap ${
                          tx.direction === "INFLOW"
                            ? "text-emerald-700"
                            : "text-red-600"
                        }`}
                      >
                        {tx.direction === "INFLOW" ? "+" : "-"}
                        {formatPHP(tx.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function AdminReportsTab() {
  const { state } = usePlatform();
  const [period, setPeriod] = useState<"DAILY" | "WEEKLY" | "MONTHLY">(
    "WEEKLY"
  );
  const [dateFrom, setDateFrom] = useState("2026-12-01");
  const [dateTo, setDateTo] = useState("2026-12-08");

  const filteredOrders = useMemo(() => {
    const fromMs = dateFrom ? new Date(dateFrom).getTime() : 0;
    const toMs = dateTo
      ? new Date(dateTo + "T23:59:59+08:00").getTime()
      : Infinity;
    return state.orders.filter((o) => {
      const t = new Date(o.createdAt).getTime();
      return t >= fromMs && t <= toMs;
    });
  }, [dateFrom, dateTo, state.orders]);

  const delivered = filteredOrders.filter((o) => o.status === "DELIVERED");
  const terminal = filteredOrders.filter((o) =>
    ["DELIVERED", "CANCELLED", "FAILED"].includes(o.status)
  );
  const successRate =
    terminal.length > 0
      ? Math.round((delivered.length / terminal.length) * 100)
      : 100;

  // Repeat customers
  const customerOrderCounts = new Map<string, number>();
  for (const o of filteredOrders) {
    customerOrderCounts.set(
      o.customerId,
      (customerOrderCounts.get(o.customerId) ?? 0) + 1
    );
  }
  const repeatCustomers = Array.from(customerOrderCounts.values()).filter(
    (c) => c > 1
  ).length;
  const retentionRate =
    customerOrderCounts.size > 0
      ? Math.round((repeatCustomers / customerOrderCounts.size) * 100)
      : 0;

  // Service mix chart
  const serviceMix = [
    {
      name: "Food Delivery",
      orders: filteredOrders.filter((o) => o.serviceType === "FOOD_DELIVERY")
        .length,
      revenue: delivered
        .filter((o) => o.serviceType === "FOOD_DELIVERY")
        .reduce(
          (s, o) => s + o.deliveryFee + o.platformCommission + o.serviceCharge,
          0
        ),
    },
    {
      name: "Parcel Delivery",
      orders: filteredOrders.filter((o) => o.serviceType === "PARCEL_DELIVERY")
        .length,
      revenue: delivered
        .filter((o) => o.serviceType === "PARCEL_DELIVERY")
        .reduce((s, o) => s + o.deliveryFee + o.serviceCharge, 0),
    },
    {
      name: "Personal Delivery",
      orders: filteredOrders.filter(
        (o) => o.serviceType === "PERSONAL_DELIVERY"
      ).length,
      revenue: delivered
        .filter((o) => o.serviceType === "PERSONAL_DELIVERY")
        .reduce((s, o) => s + o.deliveryFee + o.serviceCharge, 0),
    },
  ];

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle>Operations Reports &amp; Analytics</CardTitle>
            <CardDescription>
              Filter by reporting cadence and date range
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={period}
              onChange={(e) =>
                setPeriod(e.target.value as "DAILY" | "WEEKLY" | "MONTHLY")
              }
              className="w-32"
            >
              <option value="DAILY">Daily</option>
              <option value="WEEKLY">Weekly</option>
              <option value="MONTHLY">Monthly</option>
            </Select>
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-36"
            />
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-36"
            />
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-3 rounded-md bg-slate-50 border border-slate-200">
            <div className="text-xs text-slate-500">
              Order Volume ({period})
            </div>
            <div className="text-xl font-bold text-slate-900 mt-1">
              {filteredOrders.length}
            </div>
          </div>
          <div className="p-3 rounded-md bg-slate-50 border border-slate-200">
            <div className="text-xs text-slate-500">Delivery Success Rate</div>
            <div className="text-xl font-bold text-emerald-700 mt-1">
              {successRate}%
            </div>
          </div>
          <div className="p-3 rounded-md bg-slate-50 border border-slate-200">
            <div className="text-xs text-slate-500">Avg. Delivery Time</div>
            <div className="text-xl font-bold text-slate-900 mt-1">
              34 mins
            </div>
            <div className="text-[11px] text-slate-400">Pilot estimate</div>
          </div>
          <div className="p-3 rounded-md bg-slate-50 border border-slate-200">
            <div className="text-xs text-slate-500">Customer Retention</div>
            <div className="text-xl font-bold text-orange-600 mt-1">
              {retentionRate}%
            </div>
            <div className="text-[11px] text-slate-400">
              {repeatCustomers} repeat customers
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Revenue Breakdown by Service Line</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={serviceMix}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar
                  dataKey="revenue"
                  name="Company Revenue (₱)"
                  fill="#ea580c"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="orders"
                  name="Orders Count"
                  fill="#0f172a"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
