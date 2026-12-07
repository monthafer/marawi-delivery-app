"use client";

import React, { useState } from "react";
import { Footprints, MapPin, Plus, Trash2 } from "lucide-react";
import { usePlatform } from "@/context/PlatformContext";
import {
  formatAccessibility,
  formatHandoffOption,
} from "@/lib/format";
import type {
  DeliveryLocation,
  HandoffOption,
  VehicleAccessibility,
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
import { MarawiMap } from "@/components/map/MarawiMap";

export function CustomerLocationTab() {
  const { state, activeCustomerId, saveLocation, deleteLocation } = usePlatform();
  const myLocations = state.locations.filter(
    (l) => l.customerId === activeCustomerId
  );

  const [editingId, setEditingId] = useState<string | null>(null);
  const [label, setLabel] = useState("");
  const [barangay, setBarangay] = useState("Basak Malutlut");
  const [lat, setLat] = useState(8.0025);
  const [lng, setLng] = useState(124.2815);
  const [nearestLandmark, setNearestLandmark] = useState("");
  const [writtenDirections, setWrittenDirections] = useState("");
  const [houseDescription, setHouseDescription] = useState("");
  const [vehicleAccessibility, setVehicleAccessibility] =
    useState<VehicleAccessibility>("MOTORCYCLE_ONLY");
  const [walkingDistanceMeters, setWalkingDistanceMeters] = useState("50");
  const [handoffPreference, setHandoffPreference] =
    useState<HandoffOption>("DIRECT_HOME");
  const [zoneId, setZoneId] = useState(state.zones[0]?.id ?? "zone-a");
  const [entrancePhotoUrl, setEntrancePhotoUrl] = useState("");
  const [savedToast, setSavedToast] = useState(false);

  const startEdit = (loc: DeliveryLocation) => {
    setEditingId(loc.id);
    setLabel(loc.label);
    setBarangay(loc.barangay);
    setLat(loc.latitude);
    setLng(loc.longitude);
    setNearestLandmark(loc.nearestLandmark);
    setWrittenDirections(loc.writtenDirections);
    setHouseDescription(loc.houseDescription);
    setVehicleAccessibility(loc.vehicleAccessibility);
    setWalkingDistanceMeters(String(loc.walkingDistanceMeters));
    setHandoffPreference(loc.handoffPreference);
    setZoneId(loc.zoneId);
    setEntrancePhotoUrl(loc.entrancePhotoUrl ?? "");
  };

  const resetForm = () => {
    setEditingId(null);
    setLabel("");
    setBarangay("Basak Malutlut");
    setLat(8.0025);
    setLng(124.2815);
    setNearestLandmark("");
    setWrittenDirections("");
    setHouseDescription("");
    setVehicleAccessibility("MOTORCYCLE_ONLY");
    setWalkingDistanceMeters("50");
    setHandoffPreference("DIRECT_HOME");
    setZoneId(state.zones[0]?.id ?? "zone-a");
    setEntrancePhotoUrl("");
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim() || !nearestLandmark.trim()) return;
    saveLocation({
      id: editingId ?? undefined,
      customerId: activeCustomerId,
      label: label.trim(),
      barangay: barangay.trim(),
      latitude: lat,
      longitude: lng,
      nearestLandmark: nearestLandmark.trim(),
      writtenDirections: writtenDirections.trim(),
      houseDescription: houseDescription.trim(),
      vehicleAccessibility,
      walkingDistanceMeters: Number(walkingDistanceMeters) || 0,
      handoffPreference,
      entrancePhotoUrl: entrancePhotoUrl.trim() || undefined,
      zoneId,
      isSampleCoordinate: true,
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
    resetForm();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Saved Locations List */}
      <div className="lg:col-span-5 space-y-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Saved Marawi Locations</CardTitle>
              <CardDescription>
                Landmark-based profiles for narrow pathways &amp; informal
                addresses
              </CardDescription>
            </div>
            <Button size="sm" variant="outline" onClick={resetForm}>
              <Plus className="h-3.5 w-3.5" />
              New
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {myLocations.map((loc) => {
              const zone = state.zones.find((z) => z.id === loc.zoneId);
              return (
                <div
                  key={loc.id}
                  className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 space-y-1.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-orange-600 shrink-0" />
                      <span>{loc.label}</span>
                    </div>
                    <Badge variant="neutral">{zone?.code ?? "Zone"}</Badge>
                  </div>
                  <div className="text-slate-600">
                    <strong>Barangay:</strong> {loc.barangay} •{" "}
                    <span className="text-slate-400">
                      Sample GPS: {loc.latitude.toFixed(4)},{" "}
                      {loc.longitude.toFixed(4)}
                    </span>
                  </div>
                  <div className="text-slate-700">
                    <strong>Landmark:</strong> {loc.nearestLandmark}
                  </div>
                  <div className="text-slate-600">
                    <strong>Directions:</strong> {loc.writtenDirections}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <Badge variant="orange">
                      {formatAccessibility(loc.vehicleAccessibility)}
                    </Badge>
                    {loc.walkingDistanceMeters > 0 && (
                      <Badge variant="warning">
                        <Footprints className="h-3 w-3 mr-1" />
                        {loc.walkingDistanceMeters}m walk
                      </Badge>
                    )}
                    <Badge variant="info">
                      {formatHandoffOption(loc.handoffPreference)}
                    </Badge>
                  </div>
                  <div className="pt-1 flex justify-end gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-600"
                      onClick={() => deleteLocation(loc.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => startEdit(loc)}
                    >
                      Edit Profile
                    </Button>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Interactive Map + Location Profile Form */}
      <div className="lg:col-span-7 space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>
              {editingId ? "Edit Location Profile" : "Add New Marawi Location"}
            </CardTitle>
            <CardDescription>
              Click anywhere on the Marawi map or drag the pin to set sample
              coordinates. Do not use real private residence data.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <MarawiMap
              center={[lat, lng]}
              zoom={14}
              interactivePin={{ lat, lng }}
              onPinChange={(newLat, newLng) => {
                setLat(newLat);
                setLng(newLng);
              }}
              heightClass="h-64"
            />

            <form onSubmit={handleSave} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label>Location Name</Label>
                  <Input
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="e.g. Auntie's House (Sample)"
                    required
                  />
                </div>
                <div>
                  <Label>Barangay / Neighborhood</Label>
                  <Input
                    value={barangay}
                    onChange={(e) => setBarangay(e.target.value)}
                    placeholder="e.g. Basak Malutlut"
                    required
                  />
                </div>
                <div>
                  <Label>Sample Latitude</Label>
                  <Input
                    type="number"
                    step="0.00001"
                    value={lat}
                    onChange={(e) => setLat(Number(e.target.value))}
                  />
                </div>
                <div>
                  <Label>Sample Longitude</Label>
                  <Input
                    type="number"
                    step="0.00001"
                    value={lng}
                    onChange={(e) => setLng(Number(e.target.value))}
                  />
                </div>
              </div>

              <div>
                <Label>Nearest Landmark</Label>
                <Input
                  value={nearestLandmark}
                  onChange={(e) => setNearestLandmark(e.target.value)}
                  placeholder="e.g. 150m past Masjid, beside blue water station"
                  required
                />
              </div>

              <div>
                <Label>Written Directions for Rider</Label>
                <Textarea
                  value={writtenDirections}
                  onChange={(e) => setWrittenDirections(e.target.value)}
                  placeholder="Turn right at the corner store, enter narrow soil pathway..."
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label>House / Gate Description</Label>
                  <Input
                    value={houseDescription}
                    onChange={(e) => setHouseDescription(e.target.value)}
                    placeholder="e.g. Cream concrete house, green gate"
                    required
                  />
                </div>
                <div>
                  <Label>Delivery Zone</Label>
                  <Select
                    value={zoneId}
                    onChange={(e) => setZoneId(e.target.value)}
                  >
                    {state.zones
                      .filter((z) => z.isActive)
                      .map((z) => (
                        <option key={z.id} value={z.id}>
                          {z.name}
                        </option>
                      ))}
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <Label>Vehicle Accessibility</Label>
                  <Select
                    value={vehicleAccessibility}
                    onChange={(e) =>
                      setVehicleAccessibility(
                        e.target.value as VehicleAccessibility
                      )
                    }
                  >
                    <option value="VEHICLE_ACCESSIBLE">
                      4-Wheel &amp; Motorcycle
                    </option>
                    <option value="MOTORCYCLE_ONLY">Motorcycle Only</option>
                    <option value="WALKING_SEGMENT_REQUIRED">
                      Walking Segment Required
                    </option>
                  </Select>
                </div>
                <div>
                  <Label>Walking Distance (meters)</Label>
                  <Input
                    type="number"
                    min={0}
                    max={2000}
                    value={walkingDistanceMeters}
                    onChange={(e) => setWalkingDistanceMeters(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Preferred Handoff</Label>
                  <Select
                    value={handoffPreference}
                    onChange={(e) =>
                      setHandoffPreference(e.target.value as HandoffOption)
                    }
                  >
                    <option value="DIRECT_HOME">Direct Home Delivery</option>
                    <option value="MEET_AT_POINT">
                      Meet at Designated Point
                    </option>
                    <option value="LOCAL_HUB">Agreed Local Hub</option>
                  </Select>
                </div>
              </div>

              <div>
                <Label>Optional Entrance Photo URL (Demo)</Label>
                <Input
                  value={entrancePhotoUrl}
                  onChange={(e) => setEntrancePhotoUrl(e.target.value)}
                  placeholder="https://... (optional)"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                {savedToast ? (
                  <span className="text-xs font-medium text-emerald-700">
                    Location profile saved!
                  </span>
                ) : (
                  <span className="text-[11px] text-slate-400">
                    Saved locations immediately appear in Checkout &amp; Parcel
                    Delivery.
                  </span>
                )}
                <Button type="submit">
                  {editingId ? "Update Location" : "Save Location Profile"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
