"use client";

import React, { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Bike,
  Car,
  CheckCircle2,
  Footprints,
  MapPin,
  Navigation,
  Phone,
  Power,
  Wallet,
} from "lucide-react";
import { usePlatform } from "@/context/PlatformContext";
import { computeRiderCashBalance } from "@/lib/finance";
import {
  formatAccessibility,
  formatHandoffOption,
  formatManilaDateTime,
  formatPHP,
  formatServiceType,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/types/domain";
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
import { StatusBadge } from "@/components/shared/StatusBadge";
import { RoleAccessGuard } from "@/components/shared/RoleAccessGuard";
import { MarawiMap } from "@/components/map/MarawiMap";

type RiderTab = "dashboard" | "requests" | "active" | "ledger" | "profile";

export default function RiderPortalPage() {
  const {
    state,
    activeRiderId,
    setActiveRiderId,
    updateRider,
    assignRider,
    updateOrderStatus,
    recordRiderRemittance,
  } = usePlatform();

  const [tab, setTab] = useState<RiderTab>("dashboard");
  const [remitAmount, setRemitAmount] = useState("");
  const [contactToast, setContactToast] = useState<string | null>(null);

  const rider =
    state.riders.find((r) => r.id === activeRiderId) ?? state.riders[0];
  const cash = rider
    ? computeRiderCashBalance(rider.id, state.riderLedgers)
    : null;

  const assignedOrders = state.orders.filter(
    (o) =>
      o.riderId === rider?.id &&
      ["ASSIGNED", "ACCEPTED", "PICKUP", "IN_TRANSIT"].includes(o.status)
  );
  const availableRequests = state.orders.filter(
    (o) => (o.status === "CONFIRMED" || o.status === "PENDING") && !o.riderId
  );
  const completedOrders = state.orders.filter(
    (o) => o.riderId === rider?.id && o.status === "DELIVERED"
  );

  const activeOrder = assignedOrders[0];
  const activeCustomer = activeOrder
    ? state.customers.find((c) => c.id === activeOrder.customerId)
    : undefined;

  const avgCompPerDelivery =
    completedOrders.length > 0 && cash
      ? cash.earnings / completedOrders.length
      : 0;
  const totalDistanceKm = completedOrders.reduce(
    (sum, o) => sum + o.delivery.estimatedDistanceKm,
    0
  );

  const dailyEarningsData = (() => {
    const map = new Map<
      string,
      { date: string; earnings: number; cod: number; deliveries: number }
    >();
    for (const o of completedOrders) {
      const dateKey = new Intl.DateTimeFormat("en-PH", {
        timeZone: "Asia/Manila",
        month: "short",
        day: "numeric",
      }).format(new Date(o.updatedAt));
      const cur = map.get(dateKey) ?? {
        date: dateKey,
        earnings: 0,
        cod: 0,
        deliveries: 0,
      };
      cur.earnings += o.riderCompensation;
      if (o.paymentMethod === "COD" || o.paymentMethod === "CASH_AT_PICKUP") {
        cur.cod += o.customerTotal;
      }
      cur.deliveries += 1;
      map.set(dateKey, cur);
    }
    return Array.from(map.values()).reverse();
  })();

  const serviceBreakdown = (() => {
    const food = completedOrders.filter(
      (o) => o.serviceType === "FOOD_DELIVERY"
    );
    const parcel = completedOrders.filter(
      (o) => o.serviceType === "PARCEL_DELIVERY"
    );
    const personal = completedOrders.filter(
      (o) => o.serviceType === "PERSONAL_DELIVERY"
    );
    return [
      {
        type: "Food Delivery",
        count: food.length,
        earnings: food.reduce((s, o) => s + o.riderCompensation, 0),
      },
      {
        type: "Parcel Delivery",
        count: parcel.length,
        earnings: parcel.reduce((s, o) => s + o.riderCompensation, 0),
      },
      {
        type: "Personal Delivery",
        count: personal.length,
        earnings: personal.reduce((s, o) => s + o.riderCompensation, 0),
      },
    ];
  })();

  const getNextStatusAction = (
    status: OrderStatus
  ): { next: OrderStatus; label: string } | null => {
    switch (status) {
      case "ASSIGNED":
        return { next: "ACCEPTED", label: "Accept Delivery Assignment" };
      case "ACCEPTED":
        return { next: "PICKUP", label: "Arrived / Picked Up Item" };
      case "PICKUP":
        return { next: "IN_TRANSIT", label: "Start Transit to Destination" };
      case "IN_TRANSIT":
        return { next: "DELIVERED", label: "Complete Delivery" };
      default:
        return null;
    }
  };

  const TABS: { id: RiderTab; label: string }[] = [
    { id: "dashboard", label: "Dashboard" },
    { id: "requests", label: `Requests (${availableRequests.length})` },
    { id: "active", label: `Active (${assignedOrders.length})` },
    { id: "ledger", label: "Earnings & Cash" },
    { id: "profile", label: "Profile" },
  ];

  if (!rider || !cash) return null;

  return (
    <RoleAccessGuard requiredRole="rider">
      <div className="max-w-3xl mx-auto px-4 py-5 space-y-4">
      {/* Mobile-First Rider Top Bar */}
      <Card className="bg-slate-900 text-white border-slate-800">
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-full bg-orange-600 flex items-center justify-center">
                {rider.vehicleType === "MOTORCYCLE" ? (
                  <Bike className="h-5 w-5" />
                ) : (
                  <Car className="h-5 w-5" />
                )}
              </div>
              <div>
                <div className="text-sm font-bold">{rider.name}</div>
                <div className="text-[11px] text-slate-300">
                  {rider.vehicleType} • Plate {rider.plateNumber}
                </div>
              </div>
            </div>

            <Button
              size="sm"
              variant={rider.isOnline ? "success" : "outline"}
              onClick={() =>
                updateRider({ ...rider, isOnline: !rider.isOnline })
              }
            >
              <Power className="h-3.5 w-3.5" />
              {rider.isOnline ? "Online" : "Offline"}
            </Button>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
            <span className="text-[11px] text-slate-400">
              Switch Demo Rider:
            </span>
            <Select
              value={activeRiderId}
              onChange={(e) => setActiveRiderId(e.target.value)}
              className="w-52 h-8 text-xs bg-slate-800 border-slate-700 text-white"
            >
              {state.riders.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.vehicleType})
                </option>
              ))}
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Mobile Tab Strip */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1 border-b border-slate-200">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "px-3 py-2 text-xs font-medium whitespace-nowrap rounded-t-md border-b-2 cursor-pointer",
              tab === t.id
                ? "border-orange-600 text-orange-600 bg-white"
                : "border-transparent text-slate-600 hover:bg-slate-100"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 1. DASHBOARD */}
      {tab === "dashboard" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Card>
              <CardContent className="p-4">
                <div className="text-xs text-slate-500">Assigned Active</div>
                <div className="text-2xl font-bold text-orange-600 mt-1">
                  {assignedOrders.length}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-xs text-slate-500">Available Requests</div>
                <div className="text-2xl font-bold text-slate-900 mt-1">
                  {availableRequests.length}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-xs text-slate-500">Completed</div>
                <div className="text-2xl font-bold text-emerald-700 mt-1">
                  {completedOrders.length}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-xs text-slate-500">Total Earnings</div>
                <div className="text-2xl font-bold text-slate-900 mt-1">
                  {formatPHP(cash.earnings)}
                </div>
              </CardContent>
            </Card>
          </div>

          {activeOrder && (
            <Card className="border-orange-300 bg-orange-50/40">
              <CardHeader>
                <CardTitle>Current Active Assignment</CardTitle>
                <CardDescription>
                  {activeOrder.orderNumber} →{" "}
                  {activeOrder.delivery.destinationBarangay}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full" onClick={() => setTab("active")}>
                  <Navigation className="h-4 w-4" />
                  Open Active Delivery Instructions
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* 2. AVAILABLE REQUESTS */}
      {tab === "requests" && (
        <div className="space-y-3">
          {availableRequests.length === 0 && (
            <Card>
              <CardContent className="py-8 text-center text-xs text-slate-500">
                No unassigned delivery requests right now.
              </CardContent>
            </Card>
          )}
          {availableRequests.map((o) => (
            <Card key={o.id}>
              <CardContent className="p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900">
                      {o.orderNumber}
                    </span>
                    <Badge variant="orange">
                      {formatServiceType(o.serviceType)}
                    </Badge>
                  </div>
                  <span className="font-bold text-emerald-700 text-sm">
                    Comp: {formatPHP(o.riderCompensation)}
                  </span>
                </div>
                <div>
                  <strong>Pickup:</strong> {o.delivery.pickupLabel} (
                  {o.delivery.pickupBarangay})
                </div>
                <div>
                  <strong>Destination:</strong>{" "}
                  {o.delivery.destinationBarangay} —{" "}
                  {o.delivery.destinationLandmark}
                </div>
                <div className="text-slate-500">
                  Est. Distance: {o.delivery.estimatedDistanceKm} km •{" "}
                  {formatAccessibility(o.delivery.vehicleAccessibility)}
                </div>
                <div className="flex gap-2 pt-1">
                  <Button
                    className="flex-1"
                    onClick={() => {
                      assignRider(o.id, rider.id, rider.name);
                      updateOrderStatus(
                        o.id,
                        "ACCEPTED",
                        rider.name,
                        `${rider.name} accepted delivery request`
                      );
                      setTab("active");
                    }}
                  >
                    Accept Assignment
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* 3. ACTIVE DELIVERY WITH MARAWI LANDMARK PANEL */}
      {tab === "active" && (
        <div className="space-y-4">
          {assignedOrders.length === 0 && (
            <Card>
              <CardContent className="py-8 text-center text-xs text-slate-500">
                You have no active deliveries. Check Requests or wait for Admin
                Dispatch.
              </CardContent>
            </Card>
          )}

          {assignedOrders.map((order) => {
            const cust = state.customers.find((c) => c.id === order.customerId);
            const nextStep = getNextStatusAction(order.status);
            return (
              <Card key={order.id}>
                <CardHeader className="border-b border-slate-100 pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle>{order.orderNumber}</CardTitle>
                    <StatusBadge status={order.status} />
                  </div>
                  <CardDescription>
                    {formatServiceType(order.serviceType)} •{" "}
                    {formatHandoffOption(order.delivery.handoffOption)}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-4 space-y-4 text-xs">
                  {/* Customer & Contact */}
                  <div className="p-3 rounded-md bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-slate-900">
                        {cust?.name ?? activeCustomer?.name}
                      </div>
                      <div className="text-slate-600">{cust?.phone}</div>
                      <div className="text-slate-500">
                        Payment: {order.paymentMethod} (
                        <strong>{formatPHP(order.customerTotal)}</strong>)
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setContactToast(
                          `Simulated call/SMS initiated to ${cust?.name} (${cust?.phone})`
                        );
                        setTimeout(() => setContactToast(null), 3000);
                      }}
                    >
                      <Phone className="h-3.5 w-3.5" />
                      Contact
                    </Button>
                  </div>

                  {contactToast && (
                    <div className="p-2 rounded bg-sky-50 border border-sky-200 text-sky-800 text-xs">
                      {contactToast}
                    </div>
                  )}

                  {/* Pickup */}
                  <div className="p-3 rounded-md border border-slate-200 space-y-1">
                    <div className="font-semibold text-slate-900">
                      1. Pickup Point
                    </div>
                    <div>{order.delivery.pickupLabel}</div>
                    <div className="text-slate-500">
                      {order.delivery.pickupBarangay} —{" "}
                      {order.delivery.pickupLandmark}
                    </div>
                  </div>

                  {/* Mobile-Friendly Marawi Landmark Instruction Panel */}
                  <div className="p-3.5 rounded-lg bg-orange-50 border-2 border-orange-300 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-orange-950 flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-orange-600" />
                        2. Rider Landmark Instructions
                      </span>
                      <Badge variant="orange">
                        {formatAccessibility(
                          order.delivery.vehicleAccessibility
                        )}
                      </Badge>
                    </div>
                    <div>
                      <strong>Barangay:</strong>{" "}
                      {order.delivery.destinationBarangay}
                    </div>
                    <div>
                      <strong>Nearest Landmark:</strong>{" "}
                      {order.delivery.destinationLandmark}
                    </div>
                    <div>
                      <strong>Directions:</strong>{" "}
                      {order.delivery.destinationDirections}
                    </div>
                    <div>
                      <strong>House / Gate:</strong>{" "}
                      {order.delivery.destinationHouseDesc}
                    </div>
                    {order.delivery.walkingDistanceMeters > 0 && (
                      <div className="p-2 rounded bg-amber-100 text-amber-950 font-semibold flex items-center gap-1.5">
                        <Footprints className="h-4 w-4 shrink-0" />
                        Walking Segment Required:{" "}
                        {order.delivery.walkingDistanceMeters} meters from
                        nearest vehicle point.
                      </div>
                    )}
                  </div>

                  {/* Route Map */}
                  <MarawiMap
                    center={[
                      order.delivery.destinationLat,
                      order.delivery.destinationLng,
                    ]}
                    zoom={14}
                    markers={[
                      {
                        id: "pickup",
                        lat: order.delivery.pickupLat,
                        lng: order.delivery.pickupLng,
                        label: "Pickup",
                        sublabel: order.delivery.pickupLabel,
                        type: "pickup",
                      },
                      {
                        id: "dest",
                        lat: order.delivery.destinationLat,
                        lng: order.delivery.destinationLng,
                        label: "Destination",
                        sublabel: order.delivery.destinationLandmark,
                        type: "destination",
                      },
                    ]}
                    heightClass="h-52"
                  />

                  {/* Status Progression Buttons */}
                  <div className="flex flex-wrap gap-2 pt-1">
                    {nextStep && (
                      <Button
                        size="lg"
                        className="flex-1"
                        onClick={() =>
                          updateOrderStatus(
                            order.id,
                            nextStep.next,
                            rider.name,
                            `${rider.name}: ${nextStep.label}`
                          )
                        }
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {nextStep.label}
                      </Button>
                    )}
                    <Button
                      size="lg"
                      variant="danger"
                      onClick={() =>
                        updateOrderStatus(
                          order.id,
                          "FAILED",
                          rider.name,
                          "Marked failed by rider (unreachable / customer unavailable)"
                        )
                      }
                    >
                      Mark Failed
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* 4. EARNINGS & CASH LEDGER */}
      {tab === "ledger" && (
        <div className="space-y-4">
          {/* Performance & Earnings Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Card>
              <CardContent className="p-3.5">
                <div className="text-xs text-slate-500">Total Earnings</div>
                <div className="text-lg font-bold text-emerald-700">
                  {formatPHP(cash.earnings)}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-3.5">
                <div className="text-xs text-slate-500">Avg / Delivery</div>
                <div className="text-lg font-bold text-slate-900">
                  {formatPHP(avgCompPerDelivery)}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-3.5">
                <div className="text-xs text-slate-500">Completed Trips</div>
                <div className="text-lg font-bold text-slate-900">
                  {completedOrders.length}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-3.5">
                <div className="text-xs text-slate-500">Est. Distance</div>
                <div className="text-lg font-bold text-orange-600">
                  {totalDistanceKm.toFixed(1)} km
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Daily Earnings vs COD Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Daily Compensation vs. COD Collected (₱)</CardTitle>
              <CardDescription>
                Visualizes your earned rider pay alongside cash handled per day
              </CardDescription>
            </CardHeader>
            <CardContent>
              {dailyEarningsData.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  Complete a delivery to see earnings charts.
                </div>
              ) : (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dailyEarningsData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar
                        dataKey="earnings"
                        name="Rider Earnings (₱)"
                        fill="#16a34a"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="cod"
                        name="COD Handled (₱)"
                        fill="#0f172a"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Earnings by Service Type */}
          <Card>
            <CardHeader>
              <CardTitle>Earnings by Service Type</CardTitle>
            </CardHeader>
            <CardContent>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3">Service</th>
                    <th className="py-2 pr-3">Deliveries</th>
                    <th className="py-2 text-right">Compensation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {serviceBreakdown.map((row) => (
                    <tr key={row.type}>
                      <td className="py-2 pr-3 font-medium text-slate-900">
                        {row.type}
                      </td>
                      <td className="py-2 pr-3">{row.count}</td>
                      <td className="py-2 text-right font-semibold text-emerald-700">
                        {formatPHP(row.earnings)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          {/* Cash Accountability */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Card>
              <CardContent className="p-3.5">
                <div className="text-xs text-slate-500">Starting Fund</div>
                <div className="text-lg font-bold">
                  {formatPHP(cash.startingBalance)}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-3.5">
                <div className="text-xs text-slate-500">COD Collected</div>
                <div className="text-lg font-bold text-amber-700">
                  {formatPHP(cash.codCollections)}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-3.5">
                <div className="text-xs text-slate-500">Cash Remitted</div>
                <div className="text-lg font-bold text-emerald-700">
                  {formatPHP(cash.cashRemitted)}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-3.5">
                <div className="text-xs text-slate-500">
                  Outstanding Balance
                </div>
                <div className="text-lg font-bold text-orange-600">
                  {formatPHP(cash.outstandingCashToRemit)}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wallet className="h-4 w-4 text-orange-600" />
                Record Cash Remittance
              </CardTitle>
            </CardHeader>
            <CardContent className="flex gap-2">
              <Input
                type="number"
                min={1}
                placeholder="Amount in ₱"
                value={remitAmount}
                onChange={(e) => setRemitAmount(e.target.value)}
              />
              <Button
                onClick={() => {
                  const amt = Number(remitAmount);
                  if (amt > 0) {
                    recordRiderRemittance(
                      rider.id,
                      amt,
                      `Rider remittance by ${rider.name}`
                    );
                    setRemitAmount("");
                  }
                }}
              >
                Remit Cash
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Cash &amp; Earnings Ledger</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {state.riderLedgers
                .filter((l) => l.riderId === rider.id)
                .map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between border-b border-slate-100 pb-2"
                  >
                    <div>
                      <div className="font-medium text-slate-900">
                        {entry.note}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {entry.type} • {formatManilaDateTime(entry.createdAt)}
                      </div>
                    </div>
                    <span className="font-semibold text-slate-900">
                      {formatPHP(entry.amount)}
                    </span>
                  </div>
                ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* 5. PROFILE */}
      {tab === "profile" && (
        <Card>
          <CardHeader>
            <CardTitle>Rider Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div>
              <Label>Name</Label>
              <Input
                value={rider.name}
                onChange={(e) =>
                  updateRider({ ...rider, name: e.target.value })
                }
              />
            </div>
            <div>
              <Label>Contact Number</Label>
              <Input
                value={rider.phone}
                onChange={(e) =>
                  updateRider({ ...rider, phone: e.target.value })
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Vehicle Type</Label>
                <Input value={rider.vehicleType} disabled />
              </div>
              <div>
                <Label>Plate Number</Label>
                <Input
                  value={rider.plateNumber}
                  onChange={(e) =>
                    updateRider({ ...rider, plateNumber: e.target.value })
                  }
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      </div>
    </RoleAccessGuard>
  );
}
