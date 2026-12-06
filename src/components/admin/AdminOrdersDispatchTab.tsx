"use client";

import React, { useMemo, useState } from "react";
import { Bike, Car, Search, Sparkles, X } from "lucide-react";
import { usePlatform } from "@/context/PlatformContext";
import { recommendRidersForOrder } from "@/lib/dispatch";
import {
  formatAccessibility,
  formatManilaDateTime,
  formatPHP,
  formatServiceType,
} from "@/lib/format";
import type { Order, OrderStatus } from "@/types/domain";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from "@/components/ui/primitives";
import { StatusBadge } from "@/components/shared/StatusBadge";

const ALL_STATUSES: OrderStatus[] = [
  "PENDING",
  "CONFIRMED",
  "ASSIGNED",
  "ACCEPTED",
  "PICKUP",
  "IN_TRANSIT",
  "DELIVERED",
  "CANCELLED",
  "FAILED",
];

export function AdminOrdersTab() {
  const { state, assignRider, updateOrderStatus } = usePlatform();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.orders.filter((o) => {
      if (statusFilter !== "ALL" && o.status !== statusFilter) return false;
      if (typeFilter !== "ALL" && o.serviceType !== typeFilter) return false;
      if (!q) return true;
      const customer = state.customers.find((c) => c.id === o.customerId);
      const merchant = state.merchants.find((m) => m.id === o.merchantId);
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        (customer?.name.toLowerCase().includes(q) ?? false) ||
        (merchant?.name.toLowerCase().includes(q) ?? false) ||
        o.delivery.destinationBarangay.toLowerCase().includes(q)
      );
    });
  }, [search, statusFilter, state.customers, state.merchants, state.orders, typeFilter]);

  const selectedOrder: Order | undefined = state.orders.find(
    (o) => o.id === selectedOrderId
  );

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle>All Orders &amp; Deliveries</CardTitle>
            <CardDescription>
              Search, filter, assign riders, and inspect financial &amp;
              landmark details
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-56">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search order, customer, barangay..."
                className="pl-8"
              />
            </div>
            <Select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-40"
            >
              <option value="ALL">All Types</option>
              <option value="FOOD_DELIVERY">Food Delivery</option>
              <option value="PARCEL_DELIVERY">Parcel Delivery</option>
              <option value="PERSONAL_DELIVERY">Personal Delivery</option>
            </Select>
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-40"
            >
              <option value="ALL">All Statuses</option>
              {ALL_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-3 font-medium">Order ID</th>
                  <th className="py-2.5 pr-3 font-medium">Customer</th>
                  <th className="py-2.5 pr-3 font-medium">Type</th>
                  <th className="py-2.5 pr-3 font-medium">Pickup</th>
                  <th className="py-2.5 pr-3 font-medium">Destination</th>
                  <th className="py-2.5 pr-3 font-medium">Fee / Total</th>
                  <th className="py-2.5 pr-3 font-medium">Rider</th>
                  <th className="py-2.5 pr-3 font-medium">Status</th>
                  <th className="py-2.5 pr-3 font-medium">Created</th>
                  <th className="py-2.5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((o) => {
                  const cust = state.customers.find((c) => c.id === o.customerId);
                  const rider = state.riders.find((r) => r.id === o.riderId);
                  return (
                    <tr key={o.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-3 font-semibold text-slate-900">
                        {o.orderNumber}
                      </td>
                      <td className="py-2.5 pr-3">{cust?.name ?? "—"}</td>
                      <td className="py-2.5 pr-3">
                        <Badge variant="neutral">
                          {formatServiceType(o.serviceType)}
                        </Badge>
                      </td>
                      <td className="py-2.5 pr-3 max-w-[160px] truncate">
                        {o.delivery.pickupLabel}
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="font-medium text-slate-800">
                          {o.delivery.destinationBarangay}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[160px]">
                          {o.delivery.destinationLandmark}
                        </div>
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="font-medium">
                          {formatPHP(o.deliveryFee)}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Total {formatPHP(o.customerTotal)}
                        </div>
                      </td>
                      <td className="py-2.5 pr-3">
                        {rider ? (
                          <span className="font-medium text-slate-800">
                            {rider.name}
                          </span>
                        ) : (
                          <span className="text-amber-700 font-medium">
                            Unassigned
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3">
                        <StatusBadge status={o.status} />
                      </td>
                      <td className="py-2.5 pr-3 text-slate-500 whitespace-nowrap">
                        {formatManilaDateTime(o.createdAt)}
                      </td>
                      <td className="py-2.5 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedOrderId(o.id)}
                        >
                          Manage
                        </Button>
                      </td>
                    </tr>
                  );
                })}
                {filteredOrders.length === 0 && (
                  <tr>
                    <td
                      colSpan={10}
                      className="py-8 text-center text-slate-500"
                    >
                      No orders match your filter criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <CardHeader className="flex flex-row items-start justify-between border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <CardTitle>Order {selectedOrder.orderNumber}</CardTitle>
                  <StatusBadge status={selectedOrder.status} />
                </div>
                <CardDescription className="mt-1">
                  {formatServiceType(selectedOrder.serviceType)} •{" "}
                  {formatManilaDateTime(selectedOrder.createdAt)}
                </CardDescription>
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setSelectedOrderId(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-4 pt-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-md bg-slate-50 border border-slate-200 space-y-1">
                  <div className="font-semibold text-slate-900">
                    Pickup Details
                  </div>
                  <div>{selectedOrder.delivery.pickupLabel}</div>
                  <div className="text-slate-500">
                    {selectedOrder.delivery.pickupBarangay} —{" "}
                    {selectedOrder.delivery.pickupLandmark}
                  </div>
                </div>
                <div className="p-3 rounded-md bg-orange-50/60 border border-orange-200 space-y-1">
                  <div className="font-semibold text-slate-900">
                    Destination &amp; Marawi Directions
                  </div>
                  <div>
                    {selectedOrder.delivery.destinationLabel} (
                    {selectedOrder.delivery.destinationBarangay})
                  </div>
                  <div className="text-slate-700">
                    <strong>Landmark:</strong>{" "}
                    {selectedOrder.delivery.destinationLandmark}
                  </div>
                  <div className="text-slate-700">
                    <strong>Directions:</strong>{" "}
                    {selectedOrder.delivery.destinationDirections}
                  </div>
                  <div className="text-slate-600">
                    <strong>Access:</strong>{" "}
                    {formatAccessibility(
                      selectedOrder.delivery.vehicleAccessibility
                    )}{" "}
                    {selectedOrder.delivery.walkingDistanceMeters > 0
                      ? `(${selectedOrder.delivery.walkingDistanceMeters}m walking)`
                      : ""}
                  </div>
                </div>
              </div>

              {/* Financial Breakdown */}
              <div className="p-3 rounded-md border border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <div className="text-slate-500">Customer Total</div>
                  <div className="font-bold text-slate-900 text-sm">
                    {formatPHP(selectedOrder.customerTotal)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Delivery Fee</div>
                  <div className="font-semibold text-slate-900 text-sm">
                    {formatPHP(selectedOrder.deliveryFee)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Platform Commission</div>
                  <div className="font-semibold text-emerald-700 text-sm">
                    {formatPHP(selectedOrder.platformCommission)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Rider Compensation</div>
                  <div className="font-semibold text-sky-700 text-sm">
                    {formatPHP(selectedOrder.riderCompensation)}
                  </div>
                </div>
              </div>

              {/* Assign / Reassign Rider */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="font-medium text-slate-700 mb-1">
                    Assign / Reassign Rider
                  </div>
                  <Select
                    value={selectedOrder.riderId ?? ""}
                    onChange={(e) => {
                      if (e.target.value) {
                        assignRider(
                          selectedOrder.id,
                          e.target.value,
                          "Operations Admin"
                        );
                      }
                    }}
                  >
                    <option value="">-- Select Rider --</option>
                    {state.riders
                      .filter((r) => r.isActive)
                      .map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name} ({r.vehicleType}) —{" "}
                          {r.isOnline ? "Online" : "Offline"}
                        </option>
                      ))}
                  </Select>
                </div>

                <div>
                  <div className="font-medium text-slate-700 mb-1">
                    Override Order Status
                  </div>
                  <Select
                    value={selectedOrder.status}
                    onChange={(e) =>
                      updateOrderStatus(
                        selectedOrder.id,
                        e.target.value as OrderStatus,
                        "Operations Admin",
                        `Admin updated status to ${e.target.value}`
                      )
                    }
                  >
                    {ALL_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              {/* Timeline */}
              <div>
                <div className="font-semibold text-slate-900 mb-2">
                  Order Timeline
                </div>
                <div className="space-y-2 border-l-2 border-slate-200 pl-3">
                  {selectedOrder.timeline.map((ev, idx) => (
                    <div key={idx} className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-800">
                          {ev.status}
                        </span>
                        <span className="text-slate-400">•</span>
                        <span className="text-slate-500">
                          {formatManilaDateTime(ev.timestamp)}
                        </span>
                      </div>
                      <div className="text-slate-600">
                        {ev.note} ({ev.actor})
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

export function AdminDispatchTab() {
  const { state, assignRider } = usePlatform();

  const pendingAssignments = state.orders.filter(
    (o) =>
      (o.status === "PENDING" || o.status === "CONFIRMED") && !o.riderId
  );

  const activeDispatches = state.orders.filter((o) =>
    ["ASSIGNED", "ACCEPTED", "PICKUP", "IN_TRANSIT"].includes(o.status)
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Pending Queue */}
      <div className="lg:col-span-7 space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>
              Pending Dispatch Queue ({pendingAssignments.length})
            </CardTitle>
            <CardDescription>
              Recommendations match vehicle compatibility (narrow pathways vs.
              large parcels), availability, and zone coverage.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {pendingAssignments.length === 0 && (
              <div className="py-8 text-center text-xs text-slate-500">
                All confirmed orders currently have an assigned rider.
              </div>
            )}
            {pendingAssignments.map((order) => {
              const recs = recommendRidersForOrder(
                order,
                state.riders,
                state.zones,
                state.orders
              );
              const zone = state.zones.find(
                (z) => z.id === order.delivery.zoneId
              );
              return (
                <div
                  key={order.id}
                  className="p-4 rounded-lg border border-slate-200 bg-slate-50/70 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-slate-900">
                          {order.orderNumber}
                        </span>
                        <Badge variant="orange">
                          {formatServiceType(order.serviceType)}
                        </Badge>
                        <StatusBadge status={order.status} />
                      </div>
                      <div className="text-xs text-slate-600 mt-1">
                        <strong>From:</strong> {order.delivery.pickupLabel} →{" "}
                        <strong>To:</strong> {order.delivery.destinationBarangay}{" "}
                        ({zone?.code})
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        <strong>Access:</strong>{" "}
                        {formatAccessibility(
                          order.delivery.vehicleAccessibility
                        )}
                        {order.delivery.walkingDistanceMeters > 0 &&
                          ` • ${order.delivery.walkingDistanceMeters}m walking segment`}
                      </div>
                    </div>
                    <div className="text-right text-xs">
                      <div className="font-semibold text-slate-900">
                        Comp: {formatPHP(order.riderCompensation)}
                      </div>
                      <div className="text-slate-500">
                        Fee: {formatPHP(order.deliveryFee)}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                      <Sparkles className="h-3 w-3 text-orange-600" />
                      Recommended Riders
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {recs.map((rec, idx) => (
                        <div
                          key={rec.rider.id}
                          className="p-2.5 rounded-md bg-white border border-slate-200 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                              {rec.rider.vehicleType === "MOTORCYCLE" ? (
                                <Bike className="h-3.5 w-3.5 text-orange-600 shrink-0" />
                              ) : (
                                <Car className="h-3.5 w-3.5 text-sky-600 shrink-0" />
                              )}
                              <span className="truncate">{rec.rider.name}</span>
                              {idx === 0 && rec.isCompatible && (
                                <Badge variant="success">Best Match</Badge>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate mt-0.5">
                              {rec.reasons.slice(0, 2).join(" • ")}
                            </div>
                          </div>
                          <Button
                            size="sm"
                            variant={rec.isCompatible ? "primary" : "outline"}
                            onClick={() =>
                              assignRider(
                                order.id,
                                rec.rider.id,
                                "Dispatch Admin"
                              )
                            }
                          >
                            Assign
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Fleet & Active Dispatches */}
      <div className="lg:col-span-5 space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Fleet Status</CardTitle>
            <CardDescription>
              Registered riders &amp; current workload
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {state.riders.map((r) => {
              const activeCount = state.orders.filter(
                (o) =>
                  o.riderId === r.id &&
                  ["ASSIGNED", "ACCEPTED", "PICKUP", "IN_TRANSIT"].includes(
                    o.status
                  )
              ).length;
              return (
                <div
                  key={r.id}
                  className="p-3 rounded-md border border-slate-200 flex items-center justify-between"
                >
                  <div className="flex items-center gap-2.5">
                    {r.vehicleType === "MOTORCYCLE" ? (
                      <Bike className="h-4 w-4 text-orange-600" />
                    ) : (
                      <Car className="h-4 w-4 text-sky-600" />
                    )}
                    <div>
                      <div className="text-sm font-medium text-slate-900">
                        {r.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {r.vehicleType} • {r.plateNumber} • {activeCount} active
                      </div>
                    </div>
                  </div>
                  <Badge variant={r.isOnline ? "success" : "neutral"}>
                    {r.isOnline ? "Online" : "Offline"}
                  </Badge>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              Active Dispatches ({activeDispatches.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {activeDispatches.map((o) => {
              const rider = state.riders.find((r) => r.id === o.riderId);
              return (
                <div
                  key={o.id}
                  className="p-2.5 rounded-md bg-slate-50 border border-slate-200 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-semibold text-slate-900">
                      {o.orderNumber} → {o.delivery.destinationBarangay}
                    </div>
                    <div className="text-slate-500">
                      Rider: {rider?.name ?? "Unassigned"}
                    </div>
                  </div>
                  <StatusBadge status={o.status} />
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
