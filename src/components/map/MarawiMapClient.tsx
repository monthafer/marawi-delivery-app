"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";

export interface MapMarkerItem {
  id: string;
  lat: number;
  lng: number;
  label: string;
  sublabel?: string;
  type: "pickup" | "destination" | "hub" | "merchant";
}

interface MarawiMapClientProps {
  center?: [number, number];
  zoom?: number;
  markers?: MapMarkerItem[];
  interactivePin?: { lat: number; lng: number } | null;
  onPinChange?: (lat: number, lng: number) => void;
  heightClass?: string;
}

function createPinIcon(color: string, labelText: string) {
  return L.divIcon({
    className: "custom-marawi-pin",
    html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
      <div style="background:${color};color:#fff;font-size:10px;font-weight:700;padding:2px 6px;border-radius:4px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.28);border:1.5px solid #fff;">${labelText}</div>
      <div style="width:10px;height:10px;background:${color};border:2px solid #fff;border-radius:9999px;margin-top:2px;box-shadow:0 1px 4px rgba(0,0,0,0.35);"></div>
    </div>`,
    iconSize: [20, 32],
    iconAnchor: [0, 0],
  });
}

const PIN_COLORS: Record<MapMarkerItem["type"], string> = {
  pickup: "#0f172a",
  destination: "#ea580c",
  hub: "#0284c7",
  merchant: "#16a34a",
};

export default function MarawiMapClient({
  center = [8.0005, 124.2833],
  zoom = 14,
  markers = [],
  interactivePin = null,
  onPinChange,
  heightClass = "h-72",
}: MarawiMapClientProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const draggableMarkerRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom,
      scrollWheelZoom: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    if (onPinChange) {
      map.on("click", (e: L.LeafletMouseEvent) => {
        onPinChange(
          Number(e.latlng.lat.toFixed(5)),
          Number(e.latlng.lng.toFixed(5))
        );
      });
    }

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      draggableMarkerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update static markers
  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    for (const m of markers) {
      const icon = createPinIcon(PIN_COLORS[m.type], m.label);
      const marker = L.marker([m.lat, m.lng], { icon });
      if (m.sublabel) {
        marker.bindPopup(
          `<div style="font-size:12px;"><strong>${m.label}</strong><br/><span>${m.sublabel}</span><br/><em style="color:#64748b;">Sample coordinate (${m.lat.toFixed(4)}, ${m.lng.toFixed(4)})</em></div>`
        );
      }
      marker.addTo(group);
    }

    // If both pickup & destination exist, draw a clean dashed route line
    const pickup = markers.find((m) => m.type === "pickup");
    const dest = markers.find((m) => m.type === "destination");
    if (pickup && dest) {
      L.polyline(
        [
          [pickup.lat, pickup.lng],
          [dest.lat, dest.lng],
        ],
        {
          color: "#ea580c",
          weight: 3,
          dashArray: "6, 6",
        }
      ).addTo(group);
    }
  }, [markers]);

  // Update interactive pin
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!interactivePin) {
      if (draggableMarkerRef.current) {
        draggableMarkerRef.current.remove();
        draggableMarkerRef.current = null;
      }
      return;
    }

    if (!draggableMarkerRef.current) {
      const marker = L.marker([interactivePin.lat, interactivePin.lng], {
        draggable: Boolean(onPinChange),
        icon: createPinIcon("#ea580c", "Selected Pin (Sample)"),
      }).addTo(map);

      if (onPinChange) {
        marker.on("dragend", () => {
          const pos = marker.getLatLng();
          onPinChange(Number(pos.lat.toFixed(5)), Number(pos.lng.toFixed(5)));
        });
      }
      draggableMarkerRef.current = marker;
    } else {
      draggableMarkerRef.current.setLatLng([
        interactivePin.lat,
        interactivePin.lng,
      ]);
    }
  }, [interactivePin, onPinChange]);

  return (
    <div className="relative rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
      <div ref={containerRef} className={`w-full ${heightClass} z-0`} />
      <div className="bg-slate-900/90 text-slate-200 text-[11px] px-3 py-1 flex items-center justify-between">
        <span>OpenStreetMap • Marawi City Demonstration Map</span>
        {onPinChange && (
          <span className="text-orange-400 font-medium">
            Click map or drag pin to adjust sample coordinates
          </span>
        )}
      </div>
    </div>
  );
}
