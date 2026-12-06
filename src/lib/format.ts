export function formatPHP(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function formatManilaDateTime(isoString: string): string {
  try {
    return new Intl.DateTimeFormat("en-PH", {
      timeZone: "Asia/Manila",
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

export function formatManilaDate(isoString: string): string {
  try {
    return new Intl.DateTimeFormat("en-PH", {
      timeZone: "Asia/Manila",
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

export function formatServiceType(type: string): string {
  switch (type) {
    case "FOOD_DELIVERY":
      return "Food Delivery";
    case "PARCEL_DELIVERY":
      return "Parcel Delivery";
    case "PERSONAL_DELIVERY":
      return "Personal Delivery";
    default:
      return type;
  }
}

export function formatHandoffOption(option: string): string {
  switch (option) {
    case "DIRECT_HOME":
      return "Direct Home Delivery";
    case "MEET_AT_POINT":
      return "Meet at Designated Point";
    case "LOCAL_HUB":
      return "Agreed Local Hub";
    default:
      return option;
  }
}

export function formatAccessibility(acc: string): string {
  switch (acc) {
    case "VEHICLE_ACCESSIBLE":
      return "4-Wheel & Motorcycle Accessible";
    case "MOTORCYCLE_ONLY":
      return "Motorcycle Accessible Only";
    case "WALKING_SEGMENT_REQUIRED":
      return "Narrow Pathway (Walking Segment)";
    default:
      return acc;
  }
}
