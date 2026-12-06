"use client";

import dynamic from "next/dynamic";
import type { MapMarkerItem } from "./MarawiMapClient";

const MarawiMapClient = dynamic(() => import("./MarawiMapClient"), {
  ssr: false,
  loading: () => (
    <div className="h-72 w-full rounded-lg border border-slate-200 bg-slate-100 flex items-center justify-center text-xs text-slate-500">
      Loading Marawi City interactive map...
    </div>
  ),
});

export type { MapMarkerItem };
export { MarawiMapClient as MarawiMap };
