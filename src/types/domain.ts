export type PortalRole = "customer" | "merchant" | "rider" | "admin";

export type ServiceType =
  | "FOOD_DELIVERY"
  | "PARCEL_DELIVERY"
  | "PERSONAL_DELIVERY";

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "ASSIGNED"
  | "ACCEPTED"
  | "PICKUP"
  | "IN_TRANSIT"
  | "DELIVERED"
  | "CANCELLED"
  | "FAILED";

export type PaymentMethod = "COD" | "GCASH_SIMULATED" | "CASH_AT_PICKUP";

export type VehicleType = "MOTORCYCLE" | "CAR";

export type VehicleAccessibility =
  | "VEHICLE_ACCESSIBLE"
  | "MOTORCYCLE_ONLY"
  | "WALKING_SEGMENT_REQUIRED";

export type HandoffOption =
  | "DIRECT_HOME"
  | "MEET_AT_POINT"
  | "LOCAL_HUB";

export type PackageSize = "SMALL" | "MEDIUM" | "LARGE";

export interface User {
  id: string;
  name: string;
  role: PortalRole;
  phone: string;
  email?: string;
}

export interface DeliveryLocation {
  id: string;
  customerId: string;
  label: string;
  barangay: string;
  latitude: number;
  longitude: number;
  nearestLandmark: string;
  writtenDirections: string;
  houseDescription: string;
  vehicleAccessibility: VehicleAccessibility;
  walkingDistanceMeters: number;
  handoffPreference: HandoffOption;
  entrancePhotoUrl?: string;
  zoneId: string;
  isSampleCoordinate: boolean;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  defaultLocationId: string;
  joinedAt: string;
}

export interface MenuItem {
  id: string;
  merchantId: string;
  name: string;
  category: string;
  description: string;
  price: number;
  available: boolean;
  imageUrl?: string;
  isDemoData: boolean;
}

export interface Merchant {
  id: string;
  name: string;
  category: string;
  barangay: string;
  landmark: string;
  phone: string;
  commissionRate: number; // e.g. 0.10 for 10%
  isActive: boolean;
  isFeatured: boolean;
  prepTimeMinutes: number;
  latitude: number;
  longitude: number;
}

export interface Rider {
  id: string;
  name: string;
  phone: string;
  vehicleType: VehicleType;
  plateNumber: string;
  isOnline: boolean;
  isActive: boolean;
  assignedZones: string[];
  baseCompensationRate: number; // default flat or percentage override
  rating: number;
  completedDeliveries: number;
}

export interface DeliveryZone {
  id: string;
  code: string; // e.g., "ZONE_A"
  name: string;
  coverage: string;
  baseFee: number;
  difficultyFee: number;
  vehicleAccessibility: VehicleAccessibility;
  defaultRiderCompensation: number;
  isActive: boolean;
}

export interface OrderItem {
  menuItemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface Delivery {
  id: string;
  orderId: string;
  pickupLabel: string;
  pickupBarangay: string;
  pickupLandmark: string;
  pickupLat: number;
  pickupLng: number;
  destinationLocationId?: string;
  destinationLabel: string;
  destinationBarangay: string;
  destinationLandmark: string;
  destinationDirections: string;
  destinationHouseDesc: string;
  destinationLat: number;
  destinationLng: number;
  vehicleAccessibility: VehicleAccessibility;
  walkingDistanceMeters: number;
  handoffOption: HandoffOption;
  zoneId: string;
  estimatedDistanceKm: number;
  packageDescription?: string;
  packageSize?: PackageSize;
  specialInstructions?: string;
}

export interface OrderTimelineEvent {
  status: OrderStatus;
  timestamp: string;
  note: string;
  actor: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  serviceType: ServiceType;
  customerId: string;
  merchantId?: string;
  riderId?: string;
  items: OrderItem[];
  delivery: Delivery;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  foodSubtotal: number;
  deliveryFee: number;
  serviceCharge: number;
  customerTotal: number;
  platformCommission: number;
  merchantPayable: number;
  riderCompensation: number;
  deliveryContribution: number;
  prepTimeMinutes?: number;
  createdAt: string;
  updatedAt: string;
  timeline: OrderTimelineEvent[];
}

export type TransactionCategory =
  | "CUSTOMER_PAYMENT"
  | "DELIVERY_FEE_REVENUE"
  | "PLATFORM_COMMISSION"
  | "SERVICE_CHARGE_REVENUE"
  | "RIDER_COMPENSATION"
  | "MERCHANT_PAYABLE"
  | "COD_COLLECTION"
  | "COD_REMITTANCE"
  | "MERCHANT_SETTLEMENT"
  | "REFUND";

export interface Transaction {
  id: string;
  orderId: string;
  category: TransactionCategory;
  direction: "INFLOW" | "OUTFLOW" | "LIABILITY";
  amount: number;
  description: string;
  createdAt: string;
}

export type RiderLedgerEntryType =
  | "STARTING_BALANCE"
  | "COD_COLLECTION"
  | "RIDER_EARNING"
  | "CASH_REMITTANCE"
  | "REFUND";

export interface RiderLedger {
  id: string;
  riderId: string;
  orderId?: string;
  type: RiderLedgerEntryType;
  amount: number;
  note: string;
  createdAt: string;
}

export interface MerchantSettlement {
  id: string;
  merchantId: string;
  orderIds: string[];
  grossSales: number;
  platformCommission: number;
  netPayable: number;
  status: "PENDING" | "COMPLETED";
  createdAt: string;
  settledAt?: string;
}

export type ExpenseCategory =
  | "FUEL"
  | "VEHICLE_MAINTENANCE"
  | "MARKETING"
  | "OPERATIONAL"
  | "OTHER";

export interface Expense {
  id: string;
  category: ExpenseCategory;
  amount: number;
  description: string;
  recordedBy: string;
  createdAt: string;
}

export interface FinancialSettings {
  defaultCommissionRate: number;
  defaultServiceCharge: number;
  defaultRiderCompensation: number;
  parcelBaseSurcharge: number;
}

export interface CartItem {
  menuItem: MenuItem;
  quantity: number;
}

export interface PlatformState {
  customers: Customer[];
  locations: DeliveryLocation[];
  merchants: Merchant[];
  menuItems: MenuItem[];
  riders: Rider[];
  zones: DeliveryZone[];
  orders: Order[];
  transactions: Transaction[];
  riderLedgers: RiderLedger[];
  merchantSettlements: MerchantSettlement[];
  expenses: Expense[];
  financialSettings: FinancialSettings;
}
