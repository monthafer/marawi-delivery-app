"use client";

import React, { useState } from "react";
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
import {
  Check,
  ChefHat,
  DollarSign,
  LayoutDashboard,
  Pencil,
  Plus,
  Store,
  Trash2,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { usePlatform } from "@/context/PlatformContext";
import { formatManilaDateTime, formatPHP } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { MenuItem } from "@/types/domain";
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
  Textarea,
} from "@/components/ui/primitives";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { RoleAccessGuard } from "@/components/shared/RoleAccessGuard";

type MerchantTab = "dashboard" | "orders" | "menu" | "settlements";

export default function MerchantPortalPage() {
  const {
    state,
    activeMerchantId,
    setActiveMerchantId,
    updateOrderStatus,
    setOrderPrepTime,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
  } = usePlatform();

  const [tab, setTab] = useState<MerchantTab>("dashboard");
  const merchant =
    state.merchants.find((m) => m.id === activeMerchantId) ??
    state.merchants[0];

  const myOrders = state.orders.filter((o) => o.merchantId === merchant?.id);
  const myMenu = state.menuItems.filter((m) => m.merchantId === merchant?.id);

  const pendingOrders = myOrders.filter((o) =>
    ["PENDING", "CONFIRMED", "ASSIGNED", "ACCEPTED", "PICKUP"].includes(o.status)
  );
  const completedOrders = myOrders.filter((o) => o.status === "DELIVERED");
  const grossSales = completedOrders.reduce((s, o) => s + o.foodSubtotal, 0);
  const totalCommission = completedOrders.reduce(
    (s, o) => s + o.platformCommission,
    0
  );
  const netEarnings = completedOrders.reduce(
    (s, o) => s + o.merchantPayable,
    0
  );
  const avgOrderValue =
    completedOrders.length > 0 ? grossSales / completedOrders.length : 0;

  const mySettlements = state.merchantSettlements.filter(
    (s) => s.merchantId === merchant?.id
  );
  const settledTotal = mySettlements
    .filter((s) => s.status === "COMPLETED")
    .reduce((sum, s) => sum + s.netPayable, 0);
  const pendingSettlement = Math.max(0, netEarnings - settledTotal);

  // Statistical charts data
  const dailySalesData = (() => {
    const map = new Map<
      string,
      { date: string; gross: number; net: number; commission: number; orders: number }
    >();
    for (const o of completedOrders) {
      const dateKey = new Intl.DateTimeFormat("en-PH", {
        timeZone: "Asia/Manila",
        month: "short",
        day: "numeric",
      }).format(new Date(o.createdAt));
      const cur = map.get(dateKey) ?? {
        date: dateKey,
        gross: 0,
        net: 0,
        commission: 0,
        orders: 0,
      };
      cur.gross += o.foodSubtotal;
      cur.net += o.merchantPayable;
      cur.commission += o.platformCommission;
      cur.orders += 1;
      map.set(dateKey, cur);
    }
    return Array.from(map.values()).reverse();
  })();

  const topItemsData = (() => {
    const itemMap = new Map<
      string,
      { name: string; qty: number; revenue: number }
    >();
    for (const o of myOrders) {
      if (o.status === "CANCELLED" || o.status === "FAILED") continue;
      for (const item of o.items) {
        const cur = itemMap.get(item.name) ?? {
          name: item.name,
          qty: 0,
          revenue: 0,
        };
        cur.qty += item.quantity;
        cur.revenue += item.subtotal;
        itemMap.set(item.name, cur);
      }
    }
    return Array.from(itemMap.values()).sort((a, b) => b.revenue - a.revenue);
  })();

  const paymentBreakdown = (() => {
    const cod = completedOrders.filter((o) => o.paymentMethod === "COD").length;
    const gcash = completedOrders.filter(
      (o) => o.paymentMethod === "GCASH_SIMULATED"
    ).length;
    return [
      { name: "Cash on Delivery", value: cod, color: "#0f172a" },
      { name: "GCash (Simulated)", value: gcash, color: "#ea580c" },
    ].filter((x) => x.value > 0);
  })();

  // Menu form state
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [itemName, setItemName] = useState("");
  const [itemCategory, setItemCategory] = useState("Wing Combos");
  const [itemDesc, setItemDesc] = useState("");
  const [itemPrice, setItemPrice] = useState("");
  const [itemImage, setItemImage] = useState("");
  const [itemAvailable, setItemAvailable] = useState(true);

  const startEditItem = (item: MenuItem) => {
    setEditingItem(item);
    setItemName(item.name);
    setItemCategory(item.category);
    setItemDesc(item.description);
    setItemPrice(String(item.price));
    setItemImage(item.imageUrl ?? "");
    setItemAvailable(item.available);
  };

  const resetMenuForm = () => {
    setEditingItem(null);
    setItemName("");
    setItemCategory("Wing Combos");
    setItemDesc("");
    setItemPrice("");
    setItemImage("");
    setItemAvailable(true);
  };

  const handleSaveMenu = (e: React.FormEvent) => {
    e.preventDefault();
    if (!merchant || !itemName.trim() || !itemPrice) return;
    if (editingItem) {
      updateMenuItem({
        ...editingItem,
        name: itemName.trim(),
        category: itemCategory.trim(),
        description: itemDesc.trim(),
        price: Number(itemPrice),
        imageUrl: itemImage.trim() || undefined,
        available: itemAvailable,
      });
    } else {
      addMenuItem({
        merchantId: merchant.id,
        name: itemName.trim(),
        category: itemCategory.trim(),
        description: itemDesc.trim(),
        price: Number(itemPrice),
        imageUrl: itemImage.trim() || undefined,
        available: itemAvailable,
        isDemoData: true,
      });
    }
    resetMenuForm();
  };

  const TABS: {
    id: MerchantTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    {
      id: "orders",
      label: `Order Management (${pendingOrders.length})`,
      icon: ChefHat,
    },
    { id: "menu", label: "Menu Management", icon: UtensilsCrossed },
    { id: "settlements", label: "Sales & Settlements", icon: DollarSign },
  ];

  return (
    <RoleAccessGuard requiredRole="merchant">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Header & Merchant Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">
              Merchant Portal — {merchant?.name}
            </h1>
            <Badge variant="orange">Editable Demo Data</Badge>
          </div>
          <p className="text-xs text-slate-500">
            {merchant?.category} • {merchant?.barangay} • Commission:{" "}
            {((merchant?.commissionRate ?? 0.1) * 100).toFixed(0)}%
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Label className="mb-0 whitespace-nowrap">Active Merchant:</Label>
          <Select
            value={activeMerchantId}
            onChange={(e) => setActiveMerchantId(e.target.value)}
            className="w-52"
          >
            {state.merchants.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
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

      {/* 1. DASHBOARD */}
      {tab === "dashboard" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="text-xs text-slate-500">Gross Sales</div>
                <div className="text-xl font-bold text-slate-900 mt-1">
                  {formatPHP(grossSales)}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-xs text-slate-500">Total Orders</div>
                <div className="text-xl font-bold text-slate-900 mt-1">
                  {myOrders.length}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-xs text-slate-500">Active / Pending</div>
                <div className="text-xl font-bold text-orange-600 mt-1">
                  {pendingOrders.length}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-xs text-slate-500">Completed Orders</div>
                <div className="text-xl font-bold text-emerald-700 mt-1">
                  {completedOrders.length}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-xs text-slate-500">Avg. Order Value</div>
                <div className="text-xl font-bold text-slate-900 mt-1">
                  {formatPHP(avgOrderValue)}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Incoming &amp; Active Orders</CardTitle>
                <CardDescription>
                  Accept incoming food orders so Admin Dispatch can assign a
                  rider
                </CardDescription>
              </div>
              <Button size="sm" onClick={() => setTab("orders")}>
                Manage All Orders
              </Button>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {pendingOrders.length === 0 && (
                <div className="py-6 text-center text-xs text-slate-500">
                  No pending orders right now.
                </div>
              )}
              {pendingOrders.map((o) => (
                <div
                  key={o.id}
                  className="p-3 rounded-md bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-slate-900">
                      {o.orderNumber} — {formatPHP(o.foodSubtotal)}
                    </div>
                    <div className="text-slate-600">
                      {o.items
                        .map((i) => `${i.quantity}x ${i.name}`)
                        .join(", ")}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={o.status} />
                    {o.status === "PENDING" && (
                      <Button
                        size="sm"
                        variant="success"
                        onClick={() =>
                          updateOrderStatus(
                            o.id,
                            "CONFIRMED",
                            merchant?.name ?? "Merchant",
                            `Accepted by ${merchant?.name} (${o.prepTimeMinutes ?? 20}m prep)`
                          )
                        }
                      >
                        Accept
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* 2. ORDER MANAGEMENT */}
      {tab === "orders" && (
        <div className="space-y-4">
          {myOrders.map((o) => {
            const cust = state.customers.find((c) => c.id === o.customerId);
            const rider = state.riders.find((r) => r.id === o.riderId);
            return (
              <Card key={o.id}>
                <CardContent className="p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {o.orderNumber}
                      </span>
                      <StatusBadge status={o.status} />
                      <span className="text-slate-500">
                        {formatManilaDateTime(o.createdAt)}
                      </span>
                    </div>
                    <div className="text-slate-700">
                      <strong>Customer:</strong> {cust?.name} •{" "}
                      <strong>Destination:</strong>{" "}
                      {o.delivery.destinationBarangay}
                    </div>
                    <div className="text-slate-700">
                      <strong>Items:</strong>{" "}
                      {o.items
                        .map((i) => `${i.quantity}x ${i.name}`)
                        .join(", ")}
                    </div>
                    <div className="text-slate-600">
                      <strong>Assigned Rider:</strong>{" "}
                      {rider
                        ? `${rider.name} (${rider.vehicleType})`
                        : "Awaiting rider assignment"}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1.5">
                      <Label className="mb-0">Prep (mins):</Label>
                      <Input
                        type="number"
                        min={5}
                        max={90}
                        className="w-16 h-8 text-xs"
                        value={o.prepTimeMinutes ?? merchant?.prepTimeMinutes ?? 20}
                        onChange={(e) =>
                          setOrderPrepTime(o.id, Number(e.target.value))
                        }
                      />
                    </div>

                    {o.status === "PENDING" && (
                      <>
                        <Button
                          size="sm"
                          variant="success"
                          onClick={() =>
                            updateOrderStatus(
                              o.id,
                              "CONFIRMED",
                              merchant?.name ?? "Merchant",
                              `Order accepted (${o.prepTimeMinutes ?? 20} mins prep)`
                            )
                          }
                        >
                          <Check className="h-3.5 w-3.5" />
                          Accept Order
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() =>
                            updateOrderStatus(
                              o.id,
                              "CANCELLED",
                              merchant?.name ?? "Merchant",
                              "Rejected by merchant"
                            )
                          }
                        >
                          <X className="h-3.5 w-3.5" />
                          Reject
                        </Button>
                      </>
                    )}

                    {(o.status === "CONFIRMED" ||
                      o.status === "ASSIGNED" ||
                      o.status === "ACCEPTED") && (
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() =>
                          updateOrderStatus(
                            o.id,
                            "PICKUP",
                            merchant?.name ?? "Merchant",
                            "Food prepared and ready for rider pickup"
                          )
                        }
                      >
                        <Store className="h-3.5 w-3.5" />
                        Mark Ready for Pickup
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* 3. MENU MANAGEMENT */}
      {tab === "menu" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-5 h-fit">
            <CardHeader>
              <CardTitle>
                {editingItem ? "Edit Menu Item" : "Add Menu Product"}
              </CardTitle>
              <CardDescription>
                All sample menu items are editable demonstration data.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveMenu} className="space-y-3">
                <div>
                  <Label>Product Name</Label>
                  <Input
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    placeholder="e.g. 6-Pc Honey Glaze Wings"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Category</Label>
                    <Input
                      value={itemCategory}
                      onChange={(e) => setItemCategory(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <Label>Price (₱)</Label>
                    <Input
                      type="number"
                      min={1}
                      value={itemPrice}
                      onChange={(e) => setItemPrice(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea
                    value={itemDesc}
                    onChange={(e) => setItemDesc(e.target.value)}
                    placeholder="Product description..."
                  />
                </div>
                <div>
                  <Label>Product Image URL (Optional Demo)</Label>
                  <Input
                    value={itemImage}
                    onChange={(e) => setItemImage(e.target.value)}
                    placeholder="https://..."
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    id="avail"
                    type="checkbox"
                    checked={itemAvailable}
                    onChange={(e) => setItemAvailable(e.target.checked)}
                  />
                  <Label htmlFor="avail" className="mb-0">
                    Available for ordering
                  </Label>
                </div>
                <div className="flex gap-2 pt-1">
                  {editingItem && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={resetMenuForm}
                    >
                      Cancel
                    </Button>
                  )}
                  <Button type="submit" className="flex-1">
                    <Plus className="h-3.5 w-3.5" />
                    {editingItem ? "Update Product" : "Add Product"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <div className="lg:col-span-7 space-y-3">
            {myMenu.map((item) => (
              <Card key={item.id}>
                <CardContent className="p-4 flex items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900">
                        {item.name}
                      </span>
                      <Badge variant="neutral">{item.category}</Badge>
                      <Badge variant={item.available ? "success" : "danger"}>
                        {item.available ? "Available" : "Sold Out"}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500">{item.description}</p>
                    <div className="text-sm font-bold text-orange-600">
                      {formatPHP(item.price)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        updateMenuItem({
                          ...item,
                          available: !item.available,
                        })
                      }
                    >
                      Toggle
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => startEditItem(item)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-600"
                      onClick={() => deleteMenuItem(item.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* 4. SALES & SETTLEMENTS */}
      {tab === "settlements" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="text-xs text-slate-500">Gross Food Sales</div>
                <div className="text-xl font-bold text-slate-900 mt-1">
                  {formatPHP(grossSales)}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-xs text-slate-500">
                  Platform Commission
                </div>
                <div className="text-xl font-bold text-red-600 mt-1">
                  -{formatPHP(totalCommission)}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-xs text-slate-500">
                  Net Merchant Earnings
                </div>
                <div className="text-xl font-bold text-emerald-700 mt-1">
                  {formatPHP(netEarnings)}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-xs text-slate-500">Pending Settlement</div>
                <div className="text-xl font-bold text-orange-600 mt-1">
                  {formatPHP(pendingSettlement)}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card className="lg:col-span-8">
              <CardHeader>
                <CardTitle>
                  Daily Gross Sales vs. Net Merchant Earnings (₱)
                </CardTitle>
                <CardDescription>
                  Delivered food revenue, platform commission, and net payout
                  by day
                </CardDescription>
              </CardHeader>
              <CardContent>
                {dailySalesData.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-500">
                    No completed orders yet to chart.
                  </div>
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dailySalesData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar
                          dataKey="gross"
                          name="Gross Sales (₱)"
                          fill="#0f172a"
                          radius={[4, 4, 0, 0]}
                        />
                        <Bar
                          dataKey="net"
                          name="Net Earnings (₱)"
                          fill="#16a34a"
                          radius={[4, 4, 0, 0]}
                        />
                        <Bar
                          dataKey="commission"
                          name="Commission (₱)"
                          fill="#ea580c"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="lg:col-span-4">
              <CardHeader>
                <CardTitle>Payment Method Mix</CardTitle>
                <CardDescription>
                  Completed orders by payment channel
                </CardDescription>
              </CardHeader>
              <CardContent>
                {paymentBreakdown.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-500">
                    No completed orders yet.
                  </div>
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={paymentBreakdown}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={70}
                          label={({ name, value }) => `${name} (${value})`}
                        >
                          {paymentBreakdown.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Top Selling Menu Items Table */}
          <Card>
            <CardHeader>
              <CardTitle>Top Selling Menu Items</CardTitle>
              <CardDescription>
                Ranked by gross item revenue (active &amp; completed orders)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3">Menu Item</th>
                      <th className="py-2 pr-3">Units Sold</th>
                      <th className="py-2 text-right">Gross Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {topItemsData.map((row) => (
                      <tr key={row.name}>
                        <td className="py-2 pr-3 font-medium text-slate-900">
                          {row.name}
                        </td>
                        <td className="py-2 pr-3">{row.qty}</td>
                        <td className="py-2 text-right font-semibold text-slate-900">
                          {formatPHP(row.revenue)}
                        </td>
                      </tr>
                    ))}
                    {topItemsData.length === 0 && (
                      <tr>
                        <td
                          colSpan={3}
                          className="py-4 text-center text-slate-500"
                        >
                          No item sales recorded yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Delivered Order Earnings History</CardTitle>
              <CardDescription>
                Food Subtotal - Platform Commission = Merchant Payable
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3">Order</th>
                      <th className="py-2 pr-3">Date</th>
                      <th className="py-2 pr-3">Gross Sale</th>
                      <th className="py-2 pr-3">Commission</th>
                      <th className="py-2 text-right">Net Payable</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {completedOrders.map((o) => (
                      <tr key={o.id}>
                        <td className="py-2 pr-3 font-semibold">
                          {o.orderNumber}
                        </td>
                        <td className="py-2 pr-3 text-slate-500">
                          {formatManilaDateTime(o.createdAt)}
                        </td>
                        <td className="py-2 pr-3">
                          {formatPHP(o.foodSubtotal)}
                        </td>
                        <td className="py-2 pr-3 text-red-600">
                          -{formatPHP(o.platformCommission)}
                        </td>
                        <td className="py-2 text-right font-semibold text-emerald-700">
                          {formatPHP(o.merchantPayable)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
      </div>
    </RoleAccessGuard>
  );
}
