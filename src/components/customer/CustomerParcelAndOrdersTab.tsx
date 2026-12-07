"use client";

import React, { useState } from "react";
import { CheckCircle2, Clock, MapPin, Package, Truck } from "lucide-react";
import { usePlatform } from "@/context/PlatformContext";
import { DEMO_LOCAL_HUBS } from "@/data/demo-data";
import { calculateDeliveryPricing } from "@/lib/finance";
import {
  formatHandoffOption,
  formatManilaDateTime,
  formatPHP,
  formatServiceType,
} from "@/lib/format";
import type {
  HandoffOption,
  PackageSize,
  PaymentMethod,
} from "@/types/domain";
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

export function CustomerParcelTab({
  onOrderCreated,
  onRequireLocation,
}: {
  onOrderCreated: () => void;
  onRequireLocation: () => void;
}) {
  const { state, activeCustomerId, placeParcelOrder } = usePlatform();
  const myLocations = state.locations.filter(
    (l) => l.customerId === activeCustomerId
  );

  const [serviceType, setServiceType] = useState<
    "PARCEL_DELIVERY" | "PERSONAL_DELIVERY"
  >("PARCEL_DELIVERY");
  const [selectedHubId, setSelectedHubId] = useState(DEMO_LOCAL_HUBS[0].id);
  const [customPickupLabel, setCustomPickupLabel] = useState("");
  const [customPickupBarangay, setCustomPickupBarangay] = useState("");
  const [customPickupLandmark, setCustomPickupLandmark] = useState("");
  const [destinationLocationId, setDestinationLocationId] = useState(
    myLocations[0]?.id ?? state.locations[0]?.id ?? ""
  );
  const [packageDescription, setPackageDescription] = useState("");
  const [packageSize, setPackageSize] = useState<PackageSize>("SMALL");
  const [handoffOption, setHandoffOption] =
    useState<HandoffOption>("DIRECT_HOME");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("COD");
  const [specialInstructions, setSpecialInstructions] = useState("");

  const destLocation =
    state.locations.find((l) => l.id === destinationLocationId) ??
    myLocations[0];
  const zone =
    state.zones.find((z) => z.id === destLocation?.zoneId) ?? state.zones[0];

  const pricing = zone
    ? calculateDeliveryPricing(zone, serviceType, handoffOption, packageSize)
    : null;
  const serviceCharge = state.financialSettings.defaultServiceCharge;
  const estimatedTotal = (pricing?.totalDeliveryFee ?? 60) + serviceCharge;

  if (myLocations.length === 0) {
    return (
      <Card className="max-w-xl mx-auto border-amber-300">
        <CardContent className="p-6 text-center space-y-3">
          <MapPin className="h-10 w-10 text-orange-600 mx-auto" />
          <h3 className="text-base font-bold text-slate-900">
            Save a Delivery Location First
          </h3>
          <p className="text-xs text-slate-600">
            Before requesting a parcel or personal delivery, you must save at
            least one Marawi landmark location profile so riders know where to
            deliver.
          </p>
          <Button onClick={onRequireLocation}>
            <MapPin className="h-4 w-4" />
            Go to Saved Locations
          </Button>
        </CardContent>
      </Card>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!destLocation || !packageDescription.trim()) return;

    const hub = DEMO_LOCAL_HUBS.find((h) => h.id === selectedHubId);
    const pickupLabel =
      serviceType === "PARCEL_DELIVERY"
        ? hub?.name ?? "Courier Hub"
        : customPickupLabel || "Personal Pickup Point";
    const pickupBarangay =
      serviceType === "PARCEL_DELIVERY"
        ? hub?.barangay ?? "City Proper"
        : customPickupBarangay || "City Proper";
    const pickupLandmark =
      serviceType === "PARCEL_DELIVERY"
        ? hub?.landmark ?? "Hub Entrance"
        : customPickupLandmark || "Main Road";

    placeParcelOrder({
      customerId: activeCustomerId,
      serviceType,
      pickupLabel,
      pickupBarangay,
      pickupLandmark,
      pickupLat: hub?.lat,
      pickupLng: hub?.lng,
      destinationLocationId: destLocation.id,
      packageDescription: packageDescription.trim(),
      packageSize,
      handoffOption,
      paymentMethod,
      specialInstructions: specialInstructions.trim() || undefined,
    });
    setPackageDescription("");
    setSpecialInstructions("");
    onOrderCreated();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <Card className="lg:col-span-8">
        <CardHeader>
          <CardTitle>Parcel &amp; Personal Delivery Request</CardTitle>
          <CardDescription>
            Book courier hub-to-home parcel pickups or personal point-to-point
            deliveries across Marawi.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Service Type</Label>
                <Select
                  value={serviceType}
                  onChange={(e) =>
                    setServiceType(
                      e.target.value as "PARCEL_DELIVERY" | "PERSONAL_DELIVERY"
                    )
                  }
                >
                  <option value="PARCEL_DELIVERY">
                    Parcel Delivery (Courier Hub → Home)
                  </option>
                  <option value="PERSONAL_DELIVERY">
                    Personal Delivery (Peer-to-Peer / Documents)
                  </option>
                </Select>
              </div>
              <div>
                <Label>Destination (Saved Location)</Label>
                <Select
                  value={destinationLocationId}
                  onChange={(e) => setDestinationLocationId(e.target.value)}
                >
                  {myLocations.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.label} ({l.barangay})
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            {serviceType === "PARCEL_DELIVERY" ? (
              <div>
                <Label>Courier Collection Hub (Sample Hubs)</Label>
                <Select
                  value={selectedHubId}
                  onChange={(e) => setSelectedHubId(e.target.value)}
                >
                  {DEMO_LOCAL_HUBS.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} — {h.landmark}
                    </option>
                  ))}
                </Select>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <Label>Pickup Location Name</Label>
                  <Input
                    value={customPickupLabel}
                    onChange={(e) => setCustomPickupLabel(e.target.value)}
                    placeholder="e.g. MSU Registrar"
                    required
                  />
                </div>
                <div>
                  <Label>Pickup Barangay</Label>
                  <Input
                    value={customPickupBarangay}
                    onChange={(e) => setCustomPickupBarangay(e.target.value)}
                    placeholder="e.g. MSU Campus"
                    required
                  />
                </div>
                <div>
                  <Label>Pickup Landmark</Label>
                  <Input
                    value={customPickupLandmark}
                    onChange={(e) => setCustomPickupLandmark(e.target.value)}
                    placeholder="e.g. Main Gate"
                    required
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <Label>Package Description</Label>
                <Input
                  value={packageDescription}
                  onChange={(e) => setPackageDescription(e.target.value)}
                  placeholder="e.g. Shopee box, documents, clothes..."
                  required
                />
              </div>
              <div>
                <Label>Package Size</Label>
                <Select
                  value={packageSize}
                  onChange={(e) =>
                    setPackageSize(e.target.value as PackageSize)
                  }
                >
                  <option value="SMALL">Small (Pouch / Envelope)</option>
                  <option value="MEDIUM">Medium (Box +₱15)</option>
                  <option value="LARGE">Large (Bulk +₱35)</option>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Delivery Handoff Option</Label>
                <Select
                  value={handoffOption}
                  onChange={(e) =>
                    setHandoffOption(e.target.value as HandoffOption)
                  }
                >
                  <option value="DIRECT_HOME">
                    Direct Home Delivery (includes walking segment if any)
                  </option>
                  <option value="MEET_AT_POINT">
                    Meet at Designated Point (waives difficulty fee)
                  </option>
                  <option value="LOCAL_HUB">
                    Agreed Local Hub (-₱10 discount)
                  </option>
                </Select>
              </div>
              <div>
                <Label>Payment Method</Label>
                <Select
                  value={paymentMethod}
                  onChange={(e) =>
                    setPaymentMethod(e.target.value as PaymentMethod)
                  }
                >
                  <option value="COD">Cash on Delivery (COD)</option>
                  <option value="GCASH_SIMULATED">GCash (Simulated)</option>
                  <option value="CASH_AT_PICKUP">Cash at Pickup</option>
                </Select>
              </div>
            </div>

            <div>
              <Label>Special Instructions (Optional)</Label>
              <Textarea
                value={specialInstructions}
                onChange={(e) => setSpecialInstructions(e.target.value)}
                placeholder="Fragile item, call before entering pathway, etc."
              />
            </div>

            <Button type="submit" size="lg" className="w-full sm:w-auto">
              <Package className="h-4 w-4" />
              Submit Delivery Request ({formatPHP(estimatedTotal)})
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Live Fee Breakdown */}
      <Card className="lg:col-span-4 h-fit">
        <CardHeader>
          <CardTitle>Estimated Fee Breakdown</CardTitle>
          <CardDescription>
            Transparent pricing for {zone?.code ?? "Zone"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5 text-xs">
          {pricing && (
            <>
              <div className="flex justify-between">
                <span className="text-slate-600">Zone Base Fee</span>
                <span className="font-medium">
                  {formatPHP(pricing.baseFee)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">
                  Pathway / Difficulty Fee
                </span>
                <span className="font-medium">
                  {formatPHP(pricing.difficultyFee)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Package Size Surcharge</span>
                <span className="font-medium">
                  {formatPHP(pricing.sizeSurcharge)}
                </span>
              </div>
              {pricing.handoffDiscount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Local Hub Discount</span>
                  <span>-{formatPHP(pricing.handoffDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-600">Platform Service Charge</span>
                <span className="font-medium">{formatPHP(serviceCharge)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
                <span>Estimated Total</span>
                <span className="text-orange-600">
                  {formatPHP(estimatedTotal)}
                </span>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function CustomerMyDeliveriesTab() {
  const { state, activeCustomerId } = usePlatform();
  const myOrders = state.orders.filter(
    (o) => o.customerId === activeCustomerId
  );

  return (
    <div className="space-y-4">
      {myOrders.length === 0 && (
        <Card>
          <CardContent className="py-10 text-center text-sm text-slate-500">
            You have no orders yet. Try placing a food or parcel order!
          </CardContent>
        </Card>
      )}
      {myOrders.map((o) => {
        const rider = state.riders.find((r) => r.id === o.riderId);
        return (
          <Card key={o.id}>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <CardTitle>{o.orderNumber}</CardTitle>
                  <Badge variant="neutral">
                    {formatServiceType(o.serviceType)}
                  </Badge>
                  <StatusBadge status={o.status} />
                </div>
                <CardDescription className="mt-1">
                  Placed {formatManilaDateTime(o.createdAt)} •{" "}
                  {formatHandoffOption(o.delivery.handoffOption)}
                </CardDescription>
              </div>
              <div className="text-right">
                <div className="text-sm font-bold text-slate-900">
                  {formatPHP(o.customerTotal)}
                </div>
                <div className="text-xs text-slate-500">
                  Delivery Fee: {formatPHP(o.deliveryFee)}
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-4 grid grid-cols-1 md:grid-cols-12 gap-4 text-xs">
              <div className="md:col-span-6 space-y-2">
                <div className="font-semibold text-slate-800">
                  Route &amp; Items
                </div>
                <div className="text-slate-600">
                  <strong>Pickup:</strong> {o.delivery.pickupLabel} (
                  {o.delivery.pickupBarangay})
                </div>
                <div className="text-slate-600">
                  <strong>Destination:</strong> {o.delivery.destinationLabel} —{" "}
                  {o.delivery.destinationLandmark}
                </div>
                {o.items.length > 0 ? (
                  <ul className="list-disc pl-4 text-slate-700 space-y-0.5">
                    {o.items.map((item, idx) => (
                      <li key={idx}>
                        {item.quantity}x {item.name} (
                        {formatPHP(item.subtotal)})
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="text-slate-700">
                    <strong>Package:</strong> {o.delivery.packageDescription} (
                    {o.delivery.packageSize})
                  </div>
                )}
                <div className="flex items-center gap-2 pt-1">
                  <Truck className="h-3.5 w-3.5 text-orange-600" />
                  <span>
                    <strong>Assigned Rider:</strong>{" "}
                    {rider
                      ? `${rider.name} (${rider.vehicleType} • ${rider.phone})`
                      : "Awaiting rider assignment"}
                  </span>
                </div>
              </div>

              <div className="md:col-span-6">
                <div className="font-semibold text-slate-800 mb-2">
                  Tracking Timeline
                </div>
                <div className="space-y-2 border-l-2 border-slate-200 pl-3">
                  {o.timeline.map((ev, i) => (
                    <div key={i} className="flex items-start gap-2">
                      {ev.status === "DELIVERED" ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 mt-0.5 shrink-0" />
                      ) : (
                        <Clock className="h-3.5 w-3.5 text-orange-600 mt-0.5 shrink-0" />
                      )}
                      <div>
                        <div className="font-medium text-slate-800">
                          {ev.status} —{" "}
                          <span className="text-slate-500 font-normal">
                            {formatManilaDateTime(ev.timestamp)}
                          </span>
                        </div>
                        <div className="text-slate-600">{ev.note}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
