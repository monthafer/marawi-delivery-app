"use client";

import React, { useState } from "react";
import { Bike, Car, Plus, Store } from "lucide-react";
import { usePlatform } from "@/context/PlatformContext";
import { computeRiderCashBalance } from "@/lib/finance";
import { formatAccessibility, formatPHP } from "@/lib/format";
import type { DeliveryZone, VehicleAccessibility, VehicleType } from "@/types/domain";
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

export function AdminMerchantsTab() {
  const {
    state,
    addMerchant,
    updateMerchant,
    createMerchantSettlement,
  } = usePlatform();

  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Restaurant");
  const [barangay, setBarangay] = useState("City Proper");
  const [landmark, setLandmark] = useState("");
  const [phone, setPhone] = useState("0918-000-0000");
  const [commissionPct, setCommissionPct] = useState("10");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addMerchant({
      name: name.trim(),
      category,
      barangay,
      landmark: landmark || "Sample Marawi Landmark",
      phone,
      commissionRate: Math.max(0, Math.min(0.5, Number(commissionPct) / 100)),
      isActive: true,
      isFeatured: false,
      prepTimeMinutes: 20,
      latitude: 8.001,
      longitude: 124.284,
    });
    setName("");
    setLandmark("");
    setShowAdd(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Merchant Partners &amp; Commission Rules
          </h3>
          <p className="text-xs text-slate-500">
            Configure commission rates, toggle merchant status, and settle
            payable balances.
          </p>
        </div>
        <Button size="sm" onClick={() => setShowAdd(!showAdd)}>
          <Plus className="h-3.5 w-3.5" />
          Register Merchant
        </Button>
      </div>

      {showAdd && (
        <Card>
          <CardHeader>
            <CardTitle>Register New Merchant</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleCreate}
              className="grid grid-cols-1 sm:grid-cols-3 gap-3"
            >
              <div>
                <Label>Merchant Name</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Marawi Halal Grill"
                  required
                />
              </div>
              <div>
                <Label>Category</Label>
                <Input
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                />
              </div>
              <div>
                <Label>Barangay</Label>
                <Input
                  value={barangay}
                  onChange={(e) => setBarangay(e.target.value)}
                />
              </div>
              <div>
                <Label>Landmark (Sample)</Label>
                <Input
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="Near City Proper"
                />
              </div>
              <div>
                <Label>Contact Number</Label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
              <div>
                <Label>Commission (%)</Label>
                <Input
                  type="number"
                  min={0}
                  max={50}
                  value={commissionPct}
                  onChange={(e) => setCommissionPct(e.target.value)}
                />
              </div>
              <div className="sm:col-span-3 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowAdd(false)}
                >
                  Cancel
                </Button>
                <Button type="submit">Save Merchant</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {state.merchants.map((m) => {
          const delivered = state.orders.filter(
            (o) => o.merchantId === m.id && o.status === "DELIVERED"
          );
          const settledIds = new Set(
            state.merchantSettlements.flatMap((s) => s.orderIds)
          );
          const unsettled = delivered.filter((o) => !settledIds.has(o.id));
          const pendingPayable = unsettled.reduce(
            (s, o) => s + o.merchantPayable,
            0
          );

          return (
            <Card key={m.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Store className="h-4 w-4 text-orange-600" />
                    <CardTitle>{m.name}</CardTitle>
                  </div>
                  <Badge variant={m.isActive ? "success" : "danger"}>
                    {m.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <CardDescription>
                  {m.category} • {m.barangay}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2 p-2.5 rounded-md bg-slate-50 border border-slate-200">
                  <div>
                    <div className="text-slate-500">Delivered Orders</div>
                    <div className="font-semibold text-slate-900">
                      {delivered.length}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Pending Settlement</div>
                    <div className="font-semibold text-orange-600">
                      {formatPHP(pendingPayable)}
                    </div>
                  </div>
                </div>

                <div>
                  <Label>Commission Rate (%)</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min={0}
                      max={40}
                      value={Math.round(m.commissionRate * 100)}
                      onChange={(e) =>
                        updateMerchant({
                          ...m,
                          commissionRate: Math.max(
                            0,
                            Math.min(0.4, Number(e.target.value) / 100)
                          ),
                        })
                      }
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        updateMerchant({ ...m, isActive: !m.isActive })
                      }
                    >
                      {m.isActive ? "Deactivate" : "Activate"}
                    </Button>
                  </div>
                </div>

                <Button
                  size="sm"
                  variant="secondary"
                  className="w-full"
                  disabled={pendingPayable <= 0}
                  onClick={() => createMerchantSettlement(m.id)}
                >
                  Settle {formatPHP(pendingPayable)}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function AdminRidersTab() {
  const { state, addRider, updateRider, recordRiderRemittance } =
    usePlatform();
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("0919-000-0000");
  const [vehicleType, setVehicleType] = useState<VehicleType>("MOTORCYCLE");
  const [plateNumber, setPlateNumber] = useState("");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addRider({
      name: name.trim(),
      phone,
      vehicleType,
      plateNumber: plateNumber || "TEMP-001",
      isOnline: true,
      isActive: true,
      assignedZones: ["zone-a", "zone-b"],
      baseCompensationRate: 45,
      rating: 5.0,
      completedDeliveries: 0,
    });
    setName("");
    setPlateNumber("");
    setShowAdd(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Rider Fleet &amp; Cash Balance Management
          </h3>
          <p className="text-xs text-slate-500">
            Manage motorcycle and car riders, compensation rates, and COD cash
            remittances.
          </p>
        </div>
        <Button size="sm" onClick={() => setShowAdd(!showAdd)}>
          <Plus className="h-3.5 w-3.5" />
          Register Rider
        </Button>
      </div>

      {showAdd && (
        <Card>
          <CardHeader>
            <CardTitle>Register New Rider</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleAdd}
              className="grid grid-cols-1 sm:grid-cols-4 gap-3"
            >
              <div>
                <Label>Full Name</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Rider Name"
                  required
                />
              </div>
              <div>
                <Label>Phone</Label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
              <div>
                <Label>Vehicle Type</Label>
                <Select
                  value={vehicleType}
                  onChange={(e) =>
                    setVehicleType(e.target.value as VehicleType)
                  }
                >
                  <option value="MOTORCYCLE">Motorcycle</option>
                  <option value="CAR">Car</option>
                </Select>
              </div>
              <div>
                <Label>Plate Number</Label>
                <Input
                  value={plateNumber}
                  onChange={(e) => setPlateNumber(e.target.value)}
                  placeholder="MC-0000"
                />
              </div>
              <div className="sm:col-span-4 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowAdd(false)}
                >
                  Cancel
                </Button>
                <Button type="submit">Add Rider</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {state.riders.map((r) => {
          const cash = computeRiderCashBalance(r.id, state.riderLedgers);
          return (
            <Card key={r.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    {r.vehicleType === "MOTORCYCLE" ? (
                      <Bike className="h-4 w-4 text-orange-600" />
                    ) : (
                      <Car className="h-4 w-4 text-sky-600" />
                    )}
                    <div>
                      <CardTitle>{r.name}</CardTitle>
                      <CardDescription>
                        {r.vehicleType} • Plate {r.plateNumber} • {r.phone}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge variant={r.isOnline ? "success" : "neutral"}>
                      {r.isOnline ? "Online" : "Offline"}
                    </Badge>
                    <Badge variant={r.isActive ? "info" : "danger"}>
                      {r.isActive ? "Active" : "Suspended"}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="grid grid-cols-3 gap-2 p-2.5 rounded-md bg-slate-50 border border-slate-200">
                  <div>
                    <div className="text-slate-500">Deliveries</div>
                    <div className="font-semibold text-slate-900">
                      {r.completedDeliveries}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Total Earned</div>
                    <div className="font-semibold text-emerald-700">
                      {formatPHP(cash.earnings)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Cash on Hand</div>
                    <div className="font-semibold text-orange-600">
                      {formatPHP(cash.outstandingCashToRemit)}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div className="w-36">
                    <Label>Base Comp (₱)</Label>
                    <Input
                      type="number"
                      min={20}
                      value={r.baseCompensationRate}
                      onChange={(e) =>
                        updateRider({
                          ...r,
                          baseCompensationRate: Math.max(
                            20,
                            Number(e.target.value)
                          ),
                        })
                      }
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        updateRider({ ...r, isActive: !r.isActive })
                      }
                    >
                      {r.isActive ? "Deactivate" : "Activate"}
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={cash.outstandingCashToRemit <= 0}
                      onClick={() =>
                        recordRiderRemittance(
                          r.id,
                          cash.outstandingCashToRemit,
                          "Full COD cash remitted to admin hub"
                        )
                      }
                    >
                      Mark Cash Remitted
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function AdminZonesTab() {
  const { state, updateZone, updateFinancialSettings } = usePlatform();

  const handleField = (
    zone: DeliveryZone,
    field: keyof DeliveryZone,
    value: string | number | boolean
  ) => {
    updateZone({ ...zone, [field]: value });
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle>
            Global Financial Rules (Configurable Sample Values)
          </CardTitle>
          <CardDescription>
            Adjust platform-wide defaults used for new food, parcel, and
            personal deliveries.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <Label>Default Merchant Commission (%)</Label>
            <Input
              type="number"
              min={0}
              max={40}
              value={Math.round(
                state.financialSettings.defaultCommissionRate * 100
              )}
              onChange={(e) =>
                updateFinancialSettings({
                  ...state.financialSettings,
                  defaultCommissionRate: Number(e.target.value) / 100,
                })
              }
            />
          </div>
          <div>
            <Label>Platform Service Charge (₱)</Label>
            <Input
              type="number"
              min={0}
              value={state.financialSettings.defaultServiceCharge}
              onChange={(e) =>
                updateFinancialSettings({
                  ...state.financialSettings,
                  defaultServiceCharge: Number(e.target.value),
                })
              }
            />
          </div>
          <div>
            <Label>Baseline Rider Compensation (₱)</Label>
            <Input
              type="number"
              min={20}
              value={state.financialSettings.defaultRiderCompensation}
              onChange={(e) =>
                updateFinancialSettings({
                  ...state.financialSettings,
                  defaultRiderCompensation: Number(e.target.value),
                })
              }
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            Marawi Delivery Zones &amp; Difficulty Pricing (Editable)
          </CardTitle>
          <CardDescription>
            Sample fees account for distance, vehicle accessibility, and narrow
            pathway walking segments.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {state.zones.map((z) => (
            <div
              key={z.id}
              className="p-4 rounded-lg border border-slate-200 bg-slate-50/70 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    {z.name}
                  </div>
                  <div className="text-xs text-slate-500">{z.coverage}</div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={z.isActive ? "success" : "neutral"}>
                    {z.isActive ? "Active" : "Inactive"}
                  </Badge>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleField(z, "isActive", !z.isActive)}
                  >
                    {z.isActive ? "Disable" : "Enable"}
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <Label>Base Fee (₱)</Label>
                  <Input
                    type="number"
                    min={10}
                    value={z.baseFee}
                    onChange={(e) =>
                      handleField(z, "baseFee", Number(e.target.value))
                    }
                  />
                </div>
                <div>
                  <Label>Difficulty / Walking Fee (₱)</Label>
                  <Input
                    type="number"
                    min={0}
                    value={z.difficultyFee}
                    onChange={(e) =>
                      handleField(z, "difficultyFee", Number(e.target.value))
                    }
                  />
                </div>
                <div>
                  <Label>Default Rider Comp (₱)</Label>
                  <Input
                    type="number"
                    min={10}
                    value={z.defaultRiderCompensation}
                    onChange={(e) =>
                      handleField(
                        z,
                        "defaultRiderCompensation",
                        Number(e.target.value)
                      )
                    }
                  />
                </div>
                <div>
                  <Label>Vehicle Accessibility</Label>
                  <Select
                    value={z.vehicleAccessibility}
                    onChange={(e) =>
                      handleField(
                        z,
                        "vehicleAccessibility",
                        e.target.value as VehicleAccessibility
                      )
                    }
                  >
                    <option value="VEHICLE_ACCESSIBLE">
                      {formatAccessibility("VEHICLE_ACCESSIBLE")}
                    </option>
                    <option value="MOTORCYCLE_ONLY">
                      {formatAccessibility("MOTORCYCLE_ONLY")}
                    </option>
                    <option value="WALKING_SEGMENT_REQUIRED">
                      {formatAccessibility("WALKING_SEGMENT_REQUIRED")}
                    </option>
                  </Select>
                </div>
              </div>
              <div className="text-xs text-slate-600">
                Sample Direct-Home Total:{" "}
                <strong>{formatPHP(z.baseFee + z.difficultyFee)}</strong> •
                Meet-at-Point Total: <strong>{formatPHP(z.baseFee)}</strong>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
