import type { DeliveryZone, Order, Rider } from "@/types/domain";

export interface RiderRecommendation {
  rider: Rider;
  score: number;
  reasons: string[];
  activeOrderCount: number;
  isCompatible: boolean;
}

export function recommendRidersForOrder(
  order: Order,
  riders: Rider[],
  zones: DeliveryZone[],
  allOrders: Order[]
): RiderRecommendation[] {
  const zone = zones.find((z) => z.id === order.delivery.zoneId);
  const accessibility = order.delivery.vehicleAccessibility;
  const isLargeParcel =
    order.serviceType !== "FOOD_DELIVERY" &&
    order.delivery.packageSize === "LARGE";

  return riders
    .filter((r) => r.isActive)
    .map((rider) => {
      let score = 0;
      const reasons: string[] = [];

      const activeOrderCount = allOrders.filter(
        (o) =>
          o.riderId === rider.id &&
          ["ASSIGNED", "ACCEPTED", "PICKUP", "IN_TRANSIT"].includes(o.status)
      ).length;

      if (rider.isOnline) {
        score += 40;
        reasons.push("Online & available");
      } else {
        reasons.push("Currently offline");
      }

      // Vehicle compatibility
      let isCompatible = true;
      if (
        (accessibility === "MOTORCYCLE_ONLY" ||
          accessibility === "WALKING_SEGMENT_REQUIRED") &&
        rider.vehicleType === "CAR"
      ) {
        isCompatible = false;
        score -= 30;
        reasons.push("Narrow pathway requires motorcycle + walking");
      } else if (isLargeParcel && rider.vehicleType === "CAR") {
        score += 25;
        reasons.push("Car ideal for large parcel");
      } else if (
        (accessibility === "MOTORCYCLE_ONLY" ||
          accessibility === "WALKING_SEGMENT_REQUIRED") &&
        rider.vehicleType === "MOTORCYCLE"
      ) {
        score += 25;
        reasons.push("Motorcycle suited for narrow pathways");
      } else {
        score += 15;
        reasons.push(`${rider.vehicleType === "MOTORCYCLE" ? "Motorcycle" : "Car"} compatible`);
      }

      // Zone coverage
      if (zone && rider.assignedZones.includes(zone.id)) {
        score += 25;
        reasons.push(`Covers ${zone.code}`);
      } else {
        reasons.push("Outside primary zone");
      }

      // Current workload
      if (activeOrderCount === 0) {
        score += 15;
        reasons.push("No active deliveries");
      } else {
        score -= activeOrderCount * 10;
        reasons.push(`${activeOrderCount} active delivery`);
      }

      return {
        rider,
        score,
        reasons,
        activeOrderCount,
        isCompatible,
      };
    })
    .sort((a, b) => b.score - a.score);
}
