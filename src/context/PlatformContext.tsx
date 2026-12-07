"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { createInitialDemoState } from "@/data/demo-data";
import {
  calculateDeliveryPricing,
  calculateOrderFinancials,
} from "@/lib/finance";
import { platformRepository } from "@/lib/repository";
import type {
  CartItem,
  Customer,
  DeliveryLocation,
  DeliveryZone,
  Expense,
  FinancialSettings,
  HandoffOption,
  MenuItem,
  Merchant,
  MerchantSettlement,
  Order,
  OrderStatus,
  PackageSize,
  PaymentMethod,
  PlatformState,
  PortalRole,
  Rider,
  RiderLedger,
  ServiceType,
  Transaction,
} from "@/types/domain";

interface PlaceFoodOrderInput {
  customerId: string;
  merchantId: string;
  locationId: string;
  handoffOption: HandoffOption;
  paymentMethod: PaymentMethod;
  specialInstructions?: string;
}

interface PlaceParcelOrderInput {
  customerId: string;
  serviceType: "PARCEL_DELIVERY" | "PERSONAL_DELIVERY";
  pickupLabel: string;
  pickupBarangay: string;
  pickupLandmark: string;
  pickupLat?: number;
  pickupLng?: number;
  destinationLocationId: string;
  packageDescription: string;
  packageSize: PackageSize;
  handoffOption: HandoffOption;
  paymentMethod: PaymentMethod;
  specialInstructions?: string;
}

export type AuthMode = PortalRole | "presenter";

interface PlatformContextValue {
  state: PlatformState;
  isHydrated: boolean;
  authMode: AuthMode;
  setAuthMode: (mode: AuthMode) => void;
  activeCustomerId: string;
  setActiveCustomerId: (id: string) => void;
  activeMerchantId: string;
  setActiveMerchantId: (id: string) => void;
  activeRiderId: string;
  setActiveRiderId: (id: string) => void;
  cart: CartItem[];
  addToCart: (item: MenuItem) => void;
  updateCartQuantity: (menuItemId: string, quantity: number) => void;
  clearCart: () => void;
  placeFoodOrder: (input: PlaceFoodOrderInput) => Order | null;
  placeParcelOrder: (input: PlaceParcelOrderInput) => Order | null;
  updateOrderStatus: (
    orderId: string,
    nextStatus: OrderStatus,
    actor: string,
    note?: string
  ) => void;
  setOrderPrepTime: (orderId: string, minutes: number) => void;
  assignRider: (orderId: string, riderId: string, actor: string) => void;
  saveLocation: (loc: Omit<DeliveryLocation, "id"> & { id?: string }) => DeliveryLocation;
  deleteLocation: (id: string) => void;
  updateCustomerProfile: (customer: Customer) => void;
  addMenuItem: (item: Omit<MenuItem, "id">) => void;
  updateMenuItem: (item: MenuItem) => void;
  deleteMenuItem: (id: string) => void;
  addMerchant: (merchant: Omit<Merchant, "id">) => void;
  updateMerchant: (merchant: Merchant) => void;
  addRider: (rider: Omit<Rider, "id">) => void;
  updateRider: (rider: Rider) => void;
  recordRiderRemittance: (riderId: string, amount: number, note: string) => void;
  updateZone: (zone: DeliveryZone) => void;
  addExpense: (expense: Omit<Expense, "id" | "createdAt">) => void;
  createMerchantSettlement: (merchantId: string) => void;
  updateFinancialSettings: (settings: FinancialSettings) => void;
  resetDemoData: () => void;
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export function PlatformProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PlatformState>(() => createInitialDemoState());
  const [isHydrated, setIsHydrated] = useState(false);
  const [authMode, setAuthModeState] = useState<AuthMode>("presenter");

  const [activeCustomerId, setActiveCustomerId] = useState("cust-1");
  const [activeMerchantId, setActiveMerchantId] = useState("merch-1");
  const [activeRiderId, setActiveRiderId] = useState("rider-1");
  const [cart, setCart] = useState<CartItem[]>([]);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const loaded = platformRepository.loadState();
      setState(loaded);
      try {
        const savedRole = window.localStorage.getItem("marawi_auth_mode_v1") as AuthMode | null;
        if (savedRole && ["presenter", "customer", "merchant", "rider", "admin"].includes(savedRole)) {
          setAuthModeState(savedRole);
        }
      } catch {
        // Ignore storage errors
      }
      setIsHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const setAuthMode = useCallback((mode: AuthMode) => {
    setAuthModeState(mode);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("marawi_auth_mode_v1", mode);
      } catch {
        // Ignore storage errors
      }
    }
  }, []);

  const persist = useCallback((updater: (prev: PlatformState) => PlatformState) => {
    setState((prev) => {
      const next = updater(prev);
      platformRepository.saveState(next);
      return next;
    });
  }, []);

  const addToCart = useCallback((menuItem: MenuItem) => {
    setCart((prev) => {
      // If switching restaurant, start fresh cart for that merchant
      const differentMerchant =
        prev.length > 0 && prev[0].menuItem.merchantId !== menuItem.merchantId;
      const base = differentMerchant ? [] : prev;
      const existing = base.find((c) => c.menuItem.id === menuItem.id);
      if (existing) {
        return base.map((c) =>
          c.menuItem.id === menuItem.id
            ? { ...c, quantity: c.quantity + 1 }
            : c
        );
      }
      return [...base, { menuItem, quantity: 1 }];
    });
  }, []);

  const updateCartQuantity = useCallback((menuItemId: string, quantity: number) => {
    setCart((prev) => {
      if (quantity <= 0) {
        return prev.filter((c) => c.menuItem.id !== menuItemId);
      }
      return prev.map((c) =>
        c.menuItem.id === menuItemId ? { ...c, quantity } : c
      );
    });
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const placeFoodOrder = useCallback(
    (input: PlaceFoodOrderInput): Order | null => {
      if (cart.length === 0) return null;
      const merchant = state.merchants.find((m) => m.id === input.merchantId);
      const location = state.locations.find((l) => l.id === input.locationId);
      const customer = state.customers.find((c) => c.id === input.customerId);
      const zone = state.zones.find((z) => z.id === location?.zoneId) ?? state.zones[0];
      if (!merchant || !location || !customer || !zone) return null;

      const items = cart.map((c) => ({
        menuItemId: c.menuItem.id,
        name: c.menuItem.name,
        quantity: c.quantity,
        unitPrice: c.menuItem.price,
        subtotal: c.menuItem.price * c.quantity,
      }));
      const foodSubtotal = items.reduce((s, i) => s + i.subtotal, 0);
      const pricing = calculateDeliveryPricing(
        zone,
        "FOOD_DELIVERY",
        input.handoffOption,
        "SMALL"
      );
      const financials = calculateOrderFinancials({
        serviceType: "FOOD_DELIVERY",
        foodSubtotal,
        deliveryFee: pricing.totalDeliveryFee,
        serviceCharge: state.financialSettings.defaultServiceCharge,
        commissionRate: merchant.commissionRate,
        riderCompensation: pricing.suggestedRiderCompensation,
      });

      const nowIso = new Date().toISOString();
      const orderId = makeId("ord");
      const orderNumber = `ML-${2610 + state.orders.length + 1}`;

      const newOrder: Order = {
        id: orderId,
        orderNumber,
        serviceType: "FOOD_DELIVERY",
        customerId: customer.id,
        merchantId: merchant.id,
        items,
        delivery: {
          id: makeId("del"),
          orderId,
          pickupLabel: merchant.name,
          pickupBarangay: merchant.barangay,
          pickupLandmark: merchant.landmark,
          pickupLat: merchant.latitude,
          pickupLng: merchant.longitude,
          destinationLocationId: location.id,
          destinationLabel: location.label,
          destinationBarangay: location.barangay,
          destinationLandmark: location.nearestLandmark,
          destinationDirections: location.writtenDirections,
          destinationHouseDesc: location.houseDescription,
          destinationLat: location.latitude,
          destinationLng: location.longitude,
          vehicleAccessibility: location.vehicleAccessibility,
          walkingDistanceMeters: location.walkingDistanceMeters,
          handoffOption: input.handoffOption,
          zoneId: zone.id,
          estimatedDistanceKm: 2.4,
          specialInstructions: input.specialInstructions,
        },
        status: "PENDING",
        paymentMethod: input.paymentMethod,
        ...financials,
        createdAt: nowIso,
        updatedAt: nowIso,
        timeline: [
          {
            status: "PENDING",
            timestamp: nowIso,
            note: `Order placed via ${input.paymentMethod === "GCASH_SIMULATED" ? "GCash (Simulated)" : "Cash on Delivery"}`,
            actor: customer.name,
          },
        ],
      };

      persist((prev) => ({
        ...prev,
        orders: [newOrder, ...prev.orders],
      }));
      clearCart();
      return newOrder;
    },
    [cart, clearCart, persist, state.customers, state.financialSettings.defaultServiceCharge, state.locations, state.merchants, state.orders.length, state.zones]
  );

  const placeParcelOrder = useCallback(
    (input: PlaceParcelOrderInput): Order | null => {
      const location = state.locations.find(
        (l) => l.id === input.destinationLocationId
      );
      const customer = state.customers.find((c) => c.id === input.customerId);
      const zone = state.zones.find((z) => z.id === location?.zoneId) ?? state.zones[0];
      if (!location || !customer || !zone) return null;

      const pricing = calculateDeliveryPricing(
        zone,
        input.serviceType as ServiceType,
        input.handoffOption,
        input.packageSize
      );
      const financials = calculateOrderFinancials({
        serviceType: input.serviceType,
        foodSubtotal: 0,
        deliveryFee: pricing.totalDeliveryFee,
        serviceCharge: state.financialSettings.defaultServiceCharge,
        commissionRate: 0,
        riderCompensation: pricing.suggestedRiderCompensation,
      });

      const nowIso = new Date().toISOString();
      const orderId = makeId("ord");
      const orderNumber = `ML-${2610 + state.orders.length + 1}`;

      const newOrder: Order = {
        id: orderId,
        orderNumber,
        serviceType: input.serviceType,
        customerId: customer.id,
        items: [],
        delivery: {
          id: makeId("del"),
          orderId,
          pickupLabel: input.pickupLabel,
          pickupBarangay: input.pickupBarangay,
          pickupLandmark: input.pickupLandmark,
          pickupLat: input.pickupLat ?? 8.0005,
          pickupLng: input.pickupLng ?? 124.2845,
          destinationLocationId: location.id,
          destinationLabel: location.label,
          destinationBarangay: location.barangay,
          destinationLandmark: location.nearestLandmark,
          destinationDirections: location.writtenDirections,
          destinationHouseDesc: location.houseDescription,
          destinationLat: location.latitude,
          destinationLng: location.longitude,
          vehicleAccessibility: location.vehicleAccessibility,
          walkingDistanceMeters: location.walkingDistanceMeters,
          handoffOption: input.handoffOption,
          zoneId: zone.id,
          estimatedDistanceKm: 2.9,
          packageDescription: input.packageDescription,
          packageSize: input.packageSize,
          specialInstructions: input.specialInstructions,
        },
        status: "CONFIRMED",
        paymentMethod: input.paymentMethod,
        ...financials,
        createdAt: nowIso,
        updatedAt: nowIso,
        timeline: [
          {
            status: "PENDING",
            timestamp: nowIso,
            note: "Delivery request submitted by customer",
            actor: customer.name,
          },
          {
            status: "CONFIRMED",
            timestamp: nowIso,
            note: "Ready for dispatch assignment",
            actor: "System",
          },
        ],
      };

      persist((prev) => ({
        ...prev,
        orders: [newOrder, ...prev.orders],
      }));
      return newOrder;
    },
    [persist, state.customers, state.financialSettings.defaultServiceCharge, state.locations, state.orders.length, state.zones]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, nextStatus: OrderStatus, actor: string, note?: string) => {
      persist((prev) => {
        const order = prev.orders.find((o) => o.id === orderId);
        if (!order || order.status === nextStatus) return prev;

        const nowIso = new Date().toISOString();
        const updatedOrder: Order = {
          ...order,
          status: nextStatus,
          updatedAt: nowIso,
          timeline: [
            ...order.timeline,
            {
              status: nextStatus,
              timestamp: nowIso,
              note: note ?? `Status updated to ${nextStatus}`,
              actor,
            },
          ],
        };

        let nextTransactions = prev.transactions;
        let nextLedgers = prev.riderLedgers;
        let nextRiders = prev.riders;

        // Prevent duplicate financial entries by checking existing transactions for this order
        if (nextStatus === "DELIVERED") {
          const alreadyRecorded = prev.transactions.some(
            (t) => t.orderId === orderId && t.category === "CUSTOMER_PAYMENT"
          );

          if (!alreadyRecorded) {
            const newTxs: Transaction[] = [
              {
                id: makeId("tx"),
                orderId,
                category: "CUSTOMER_PAYMENT",
                direction: "INFLOW",
                amount: order.customerTotal,
                description: `Order ${order.orderNumber} payment (${order.paymentMethod})`,
                createdAt: nowIso,
              },
              {
                id: makeId("tx"),
                orderId,
                category: "DELIVERY_FEE_REVENUE",
                direction: "INFLOW",
                amount: order.deliveryFee,
                description: `Delivery fee revenue for ${order.orderNumber}`,
                createdAt: nowIso,
              },
            ];

            if (order.platformCommission > 0) {
              newTxs.push({
                id: makeId("tx"),
                orderId,
                category: "PLATFORM_COMMISSION",
                direction: "INFLOW",
                amount: order.platformCommission,
                description: `Merchant commission for ${order.orderNumber}`,
                createdAt: nowIso,
              });
            }

            if (order.riderCompensation > 0) {
              newTxs.push({
                id: makeId("tx"),
                orderId,
                category: "RIDER_COMPENSATION",
                direction: "OUTFLOW",
                amount: order.riderCompensation,
                description: `Rider compensation for ${order.orderNumber}`,
                createdAt: nowIso,
              });
            }

            nextTransactions = [...newTxs, ...prev.transactions];
          }

          if (order.riderId) {
            const ledgerRecorded = prev.riderLedgers.some(
              (l) => l.orderId === orderId && l.type === "RIDER_EARNING"
            );
            if (!ledgerRecorded) {
              const newEntries: RiderLedger[] = [
                {
                  id: makeId("rl"),
                  riderId: order.riderId,
                  orderId,
                  type: "RIDER_EARNING",
                  amount: order.riderCompensation,
                  note: `Delivery compensation for ${order.orderNumber}`,
                  createdAt: nowIso,
                },
              ];
              if (
                order.paymentMethod === "COD" ||
                order.paymentMethod === "CASH_AT_PICKUP"
              ) {
                newEntries.push({
                  id: makeId("rl"),
                  riderId: order.riderId,
                  orderId,
                  type: "COD_COLLECTION",
                  amount: order.customerTotal,
                  note: `Cash collected for ${order.orderNumber}`,
                  createdAt: nowIso,
                });
              }
              nextLedgers = [...newEntries, ...prev.riderLedgers];
              nextRiders = prev.riders.map((r) =>
                r.id === order.riderId
                  ? { ...r, completedDeliveries: r.completedDeliveries + 1 }
                  : r
              );
            }
          }
        }

        return {
          ...prev,
          orders: prev.orders.map((o) => (o.id === orderId ? updatedOrder : o)),
          transactions: nextTransactions,
          riderLedgers: nextLedgers,
          riders: nextRiders,
        };
      });
    },
    [persist]
  );

  const setOrderPrepTime = useCallback(
    (orderId: string, minutes: number) => {
      persist((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === orderId ? { ...o, prepTimeMinutes: minutes } : o
        ),
      }));
    },
    [persist]
  );

  const assignRider = useCallback(
    (orderId: string, riderId: string, actor: string) => {
      persist((prev) => {
        const order = prev.orders.find((o) => o.id === orderId);
        const rider = prev.riders.find((r) => r.id === riderId);
        if (!order || !rider) return prev;

        const nowIso = new Date().toISOString();
        const nextStatus: OrderStatus =
          order.status === "PENDING" || order.status === "CONFIRMED"
            ? "ASSIGNED"
            : order.status;

        const updated: Order = {
          ...order,
          riderId,
          status: nextStatus,
          updatedAt: nowIso,
          timeline: [
            ...order.timeline,
            {
              status: nextStatus,
              timestamp: nowIso,
              note: `Assigned to ${rider.name} (${rider.vehicleType})`,
              actor,
            },
          ],
        };

        return {
          ...prev,
          orders: prev.orders.map((o) => (o.id === orderId ? updated : o)),
        };
      });
    },
    [persist]
  );

  const saveLocation = useCallback(
    (loc: Omit<DeliveryLocation, "id"> & { id?: string }): DeliveryLocation => {
      const saved: DeliveryLocation = {
        ...loc,
        id: loc.id ?? makeId("loc"),
      };
      persist((prev) => {
        const exists = prev.locations.some((l) => l.id === saved.id);
        return {
          ...prev,
          locations: exists
            ? prev.locations.map((l) => (l.id === saved.id ? saved : l))
            : [saved, ...prev.locations],
        };
      });
      return saved;
    },
    [persist]
  );

  const updateCustomerProfile = useCallback(
    (customer: Customer) => {
      persist((prev) => ({
        ...prev,
        customers: prev.customers.map((c) =>
          c.id === customer.id ? customer : c
        ),
      }));
    },
    [persist]
  );

  const addMenuItem = useCallback(
    (item: Omit<MenuItem, "id">) => {
      persist((prev) => ({
        ...prev,
        menuItems: [{ ...item, id: makeId("menu") }, ...prev.menuItems],
      }));
    },
    [persist]
  );

  const updateMenuItem = useCallback(
    (item: MenuItem) => {
      persist((prev) => ({
        ...prev,
        menuItems: prev.menuItems.map((m) => (m.id === item.id ? item : m)),
      }));
    },
    [persist]
  );

  const deleteLocation = useCallback(
    (id: string) => {
      persist((prev) => ({
        ...prev,
        locations: prev.locations.filter((l) => l.id !== id),
      }));
    },
    [persist]
  );

  const deleteMenuItem = useCallback(
    (id: string) => {
      persist((prev) => ({
        ...prev,
        menuItems: prev.menuItems.filter((m) => m.id !== id),
      }));
    },
    [persist]
  );

  const addMerchant = useCallback(
    (merchant: Omit<Merchant, "id">) => {
      persist((prev) => ({
        ...prev,
        merchants: [...prev.merchants, { ...merchant, id: makeId("merch") }],
      }));
    },
    [persist]
  );

  const updateMerchant = useCallback(
    (merchant: Merchant) => {
      persist((prev) => ({
        ...prev,
        merchants: prev.merchants.map((m) =>
          m.id === merchant.id ? merchant : m
        ),
      }));
    },
    [persist]
  );

  const addRider = useCallback(
    (rider: Omit<Rider, "id">) => {
      persist((prev) => ({
        ...prev,
        riders: [...prev.riders, { ...rider, id: makeId("rider") }],
      }));
    },
    [persist]
  );

  const updateRider = useCallback(
    (rider: Rider) => {
      persist((prev) => ({
        ...prev,
        riders: prev.riders.map((r) => (r.id === rider.id ? rider : r)),
      }));
    },
    [persist]
  );

  const recordRiderRemittance = useCallback(
    (riderId: string, amount: number, note: string) => {
      if (amount <= 0) return;
      persist((prev) => ({
        ...prev,
        riderLedgers: [
          {
            id: makeId("rl"),
            riderId,
            type: "CASH_REMITTANCE",
            amount,
            note,
            createdAt: new Date().toISOString(),
          },
          ...prev.riderLedgers,
        ],
      }));
    },
    [persist]
  );

  const updateZone = useCallback(
    (zone: DeliveryZone) => {
      persist((prev) => ({
        ...prev,
        zones: prev.zones.map((z) => (z.id === zone.id ? zone : z)),
      }));
    },
    [persist]
  );

  const addExpense = useCallback(
    (expense: Omit<Expense, "id" | "createdAt">) => {
      persist((prev) => ({
        ...prev,
        expenses: [
          {
            ...expense,
            id: makeId("exp"),
            createdAt: new Date().toISOString(),
          },
          ...prev.expenses,
        ],
      }));
    },
    [persist]
  );

  const createMerchantSettlement = useCallback(
    (merchantId: string) => {
      persist((prev) => {
        const alreadySettledOrderIds = new Set(
          prev.merchantSettlements.flatMap((s) => s.orderIds)
        );
        const unsettledOrders = prev.orders.filter(
          (o) =>
            o.merchantId === merchantId &&
            o.status === "DELIVERED" &&
            !alreadySettledOrderIds.has(o.id)
        );
        if (unsettledOrders.length === 0) return prev;

        const grossSales = unsettledOrders.reduce(
          (s, o) => s + o.foodSubtotal,
          0
        );
        const platformCommission = unsettledOrders.reduce(
          (s, o) => s + o.platformCommission,
          0
        );
        const netPayable = unsettledOrders.reduce(
          (s, o) => s + o.merchantPayable,
          0
        );
        const nowIso = new Date().toISOString();

        const settlement: MerchantSettlement = {
          id: makeId("settle"),
          merchantId,
          orderIds: unsettledOrders.map((o) => o.id),
          grossSales,
          platformCommission,
          netPayable,
          status: "COMPLETED",
          createdAt: nowIso,
          settledAt: nowIso,
        };

        return {
          ...prev,
          merchantSettlements: [settlement, ...prev.merchantSettlements],
        };
      });
    },
    [persist]
  );

  const updateFinancialSettings = useCallback(
    (financialSettings: FinancialSettings) => {
      persist((prev) => ({ ...prev, financialSettings }));
    },
    [persist]
  );

  const resetDemoData = useCallback(() => {
    const fresh = platformRepository.resetDemoData();
    setState(fresh);
    setCart([]);
  }, []);

  return (
    <PlatformContext.Provider
      value={{
        state,
        isHydrated,
        authMode,
        setAuthMode,
        activeCustomerId,
        setActiveCustomerId,
        activeMerchantId,
        setActiveMerchantId,
        activeRiderId,
        setActiveRiderId,
        cart,
        addToCart,
        updateCartQuantity,
        clearCart,
        placeFoodOrder,
        placeParcelOrder,
        updateOrderStatus,
        setOrderPrepTime,
        assignRider,
        saveLocation,
        deleteLocation,
        updateCustomerProfile,
        addMenuItem,
        updateMenuItem,
        deleteMenuItem,
        addMerchant,
        updateMerchant,
        addRider,
        updateRider,
        recordRiderRemittance,
        updateZone,
        addExpense,
        createMerchantSettlement,
        updateFinancialSettings,
        resetDemoData,
      }}
    >
      {children}
    </PlatformContext.Provider>
  );
}

export function usePlatform() {
  const ctx = useContext(PlatformContext);
  if (!ctx) {
    throw new Error("usePlatform must be used within a PlatformProvider");
  }
  return ctx;
}
