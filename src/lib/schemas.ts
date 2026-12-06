import { z } from "zod";

export const locationProfileSchema = z.object({
  label: z.string().min(2, "Location name is required"),
  barangay: z.string().min(2, "Barangay or neighborhood is required"),
  latitude: z.number().min(7.9).max(8.1),
  longitude: z.number().min(124.2).max(124.4),
  nearestLandmark: z.string().min(3, "Nearest landmark is required"),
  writtenDirections: z.string().min(5, "Written directions help riders navigate"),
  houseDescription: z.string().min(3, "House or gate description is required"),
  vehicleAccessibility: z.enum([
    "VEHICLE_ACCESSIBLE",
    "MOTORCYCLE_ONLY",
    "WALKING_SEGMENT_REQUIRED",
  ]),
  walkingDistanceMeters: z.number().min(0).max(2000),
  handoffPreference: z.enum(["DIRECT_HOME", "MEET_AT_POINT", "LOCAL_HUB"]),
  zoneId: z.string().min(1, "Delivery zone is required"),
});

export const parcelOrderSchema = z.object({
  serviceType: z.enum(["PARCEL_DELIVERY", "PERSONAL_DELIVERY"]),
  pickupLabel: z.string().min(3, "Pickup location is required"),
  pickupBarangay: z.string().min(2, "Pickup barangay is required"),
  pickupLandmark: z.string().min(2, "Pickup landmark is required"),
  destinationLocationId: z.string().min(1, "Select a saved destination"),
  packageDescription: z.string().min(3, "Describe the package contents"),
  packageSize: z.enum(["SMALL", "MEDIUM", "LARGE"]),
  handoffOption: z.enum(["DIRECT_HOME", "MEET_AT_POINT", "LOCAL_HUB"]),
  paymentMethod: z.enum(["COD", "GCASH_SIMULATED", "CASH_AT_PICKUP"]),
  specialInstructions: z.string().optional(),
});

export const menuItemSchema = z.object({
  name: z.string().min(2, "Item name is required"),
  category: z.string().min(2, "Category is required"),
  description: z.string().min(4, "Short description is required"),
  price: z.number().min(1, "Price must be at least ₱1"),
  available: z.boolean(),
});

export const expenseSchema = z.object({
  category: z.enum([
    "FUEL",
    "VEHICLE_MAINTENANCE",
    "MARKETING",
    "OPERATIONAL",
    "OTHER",
  ]),
  amount: z.number().min(1, "Amount must be greater than 0"),
  description: z.string().min(3, "Description is required"),
});

export const deliveryZoneSchema = z.object({
  name: z.string().min(2, "Zone name is required"),
  coverage: z.string().min(4, "Coverage description is required"),
  baseFee: z.number().min(10),
  difficultyFee: z.number().min(0),
  defaultRiderCompensation: z.number().min(10),
  vehicleAccessibility: z.enum([
    "VEHICLE_ACCESSIBLE",
    "MOTORCYCLE_ONLY",
    "WALKING_SEGMENT_REQUIRED",
  ]),
  isActive: z.boolean(),
});
