"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Home,
  MapPin,
  Minus,
  Package,
  Plus,
  ShoppingBag,
  ShoppingCart,
  Store,
  Truck,
  User,
  Utensils,
} from "lucide-react";
import { usePlatform } from "@/context/PlatformContext";
import { calculateDeliveryPricing } from "@/lib/finance";
import { formatPHP } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { HandoffOption, PaymentMethod } from "@/types/domain";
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
import { CustomerLocationTab } from "@/components/customer/CustomerLocationTab";
import {
  CustomerMyDeliveriesTab,
  CustomerParcelTab,
} from "@/components/customer/CustomerParcelAndOrdersTab";

type CustomerTab =
  | "home"
  | "marketplace"
  | "checkout"
  | "parcel"
  | "deliveries"
  | "locations"
  | "profile";

export default function CustomerPortalPage() {
  const {
    state,
    activeCustomerId,
    setActiveCustomerId,
    cart,
    addToCart,
    updateCartQuantity,
    placeFoodOrder,
    updateCustomerProfile,
  } = usePlatform();

  const [tab, setTab] = useState<CustomerTab>("home");
  const [selectedMerchantId, setSelectedMerchantId] = useState<string>(
    state.merchants[0]?.id ?? "merch-1"
  );
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [checkoutLocationId, setCheckoutLocationId] = useState<string>("");
  const [handoffOption, setHandoffOption] =
    useState<HandoffOption>("DIRECT_HOME");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("COD");
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [confirmedOrderNumber, setConfirmedOrderNumber] = useState<
    string | null
  >(null);

  const activeCustomer =
    state.customers.find((c) => c.id === activeCustomerId) ??
    state.customers[0];
  const myLocations = state.locations.filter(
    (l) => l.customerId === activeCustomerId
  );
  const myOrders = state.orders.filter(
    (o) => o.customerId === activeCustomerId
  );

  // Profile edit state
  const [profileName, setProfileName] = useState(activeCustomer?.name ?? "");
  const [profilePhone, setProfilePhone] = useState(activeCustomer?.phone ?? "");
  const [profileEmail, setProfileEmail] = useState(activeCustomer?.email ?? "");
  const [profileSaved, setProfileSaved] = useState(false);

  const selectedMerchant =
    state.merchants.find((m) => m.id === selectedMerchantId) ??
    state.merchants[0];
  const merchantMenu = state.menuItems.filter(
    (m) => m.merchantId === selectedMerchant?.id
  );
  const categories = useMemo(
    () => ["ALL", ...Array.from(new Set(merchantMenu.map((m) => m.category)))],
    [merchantMenu]
  );
  const filteredMenu = merchantMenu.filter(
    (m) => categoryFilter === "ALL" || m.category === categoryFilter
  );

  const cartCount = cart.reduce((s, c) => s + c.quantity, 0);
  const cartSubtotal = cart.reduce(
    (s, c) => s + c.menuItem.price * c.quantity,
    0
  );
  const cartMerchantId = cart[0]?.menuItem.merchantId ?? selectedMerchant?.id;

  const effectiveLocationId =
    checkoutLocationId && myLocations.some((l) => l.id === checkoutLocationId)
      ? checkoutLocationId
      : myLocations[0]?.id ?? "";
  const selectedLocation = myLocations.find(
    (l) => l.id === effectiveLocationId
  );
  const selectedZone =
    state.zones.find((z) => z.id === selectedLocation?.zoneId) ??
    state.zones[0];
  const deliveryPricing = selectedZone
    ? calculateDeliveryPricing(selectedZone, "FOOD_DELIVERY", handoffOption)
    : null;
  const serviceCharge = state.financialSettings.defaultServiceCharge;
  const checkoutTotal =
    cartSubtotal + (deliveryPricing?.totalDeliveryFee ?? 0) + serviceCharge;

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cartMerchantId || !effectiveLocationId || cart.length === 0) return;
    const order = placeFoodOrder({
      customerId: activeCustomerId,
      merchantId: cartMerchantId,
      locationId: effectiveLocationId,
      handoffOption,
      paymentMethod,
      specialInstructions: specialInstructions.trim() || undefined,
    });
    if (order) {
      setConfirmedOrderNumber(order.orderNumber);
      setSpecialInstructions("");
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCustomer) return;
    updateCustomerProfile({
      ...activeCustomer,
      name: profileName,
      phone: profilePhone,
      email: profileEmail,
    });
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2000);
  };

  const TABS: {
    id: CustomerTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "home", label: "Home", icon: Home },
    { id: "marketplace", label: "Food Marketplace", icon: Utensils },
    {
      id: "checkout",
      label: `Checkout${cartCount > 0 ? ` (${cartCount})` : ""}`,
      icon: ShoppingCart,
    },
    { id: "parcel", label: "Parcel Delivery", icon: Package },
    { id: "deliveries", label: "My Deliveries", icon: Truck },
    { id: "locations", label: "Saved Locations", icon: MapPin },
    { id: "profile", label: "Profile", icon: User },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Top Customer Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Customer Portal</h1>
          <p className="text-xs text-slate-500">
            Order food, request parcel pickups, and manage landmark-based Marawi
            delivery locations.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Label className="mb-0 whitespace-nowrap">Demo Customer:</Label>
          <Select
            value={activeCustomerId}
            onChange={(e) => {
              const nextId = e.target.value;
              setActiveCustomerId(nextId);
              const nextCust = state.customers.find((c) => c.id === nextId);
              if (nextCust) {
                setProfileName(nextCust.name);
                setProfilePhone(nextCust.phone);
                setProfileEmail(nextCust.email);
              }
            }}
            className="w-48"
          >
            {state.customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => {
                setConfirmedOrderNumber(null);
                setTab(t.id);
              }}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-2 rounded-t-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer border-b-2",
                active
                  ? "border-orange-600 text-orange-600 bg-white"
                  : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. HOME */}
      {tab === "home" && (
        <div className="space-y-5">
          <div className="rounded-xl bg-slate-900 text-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1.5">
              <Badge className="bg-orange-600 text-white border-0">
                Marawi Pilot Promo (Demo)
              </Badge>
              <h2 className="text-lg sm:text-xl font-bold">
                Welcome back, {activeCustomer?.name}
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
                Save ₱10 when you choose an Agreed Local Hub handoff, or enjoy
                doorstep delivery even on narrow residential pathways.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => setTab("marketplace")}>
                <Utensils className="h-4 w-4" />
                Order Food
              </Button>
              <Button
                variant="outline"
                className="border-slate-700 bg-slate-800 text-white hover:bg-slate-700"
                onClick={() => setTab("parcel")}
              >
                <Package className="h-4 w-4" />
                Send Parcel
              </Button>
            </div>
          </div>

          {/* Available Services */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card
              className="cursor-pointer hover:border-orange-400 transition-colors"
              onClick={() => setTab("marketplace")}
            >
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Utensils className="h-4 w-4 text-orange-600" />
                  Food Delivery
                </CardTitle>
                <CardDescription>
                  Order from RANAOWINGS, Lakeview Marawi Kitchen, and MSU
                  Campus Brew.
                </CardDescription>
              </CardHeader>
            </Card>
            <Card
              className="cursor-pointer hover:border-orange-400 transition-colors"
              onClick={() => setTab("parcel")}
            >
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-sky-600" />
                  Parcel Delivery
                </CardTitle>
                <CardDescription>
                  Hub-to-home last-mile delivery from Saduc &amp; City Proper
                  courier hubs.
                </CardDescription>
              </CardHeader>
            </Card>
            <Card
              className="cursor-pointer hover:border-orange-400 transition-colors"
              onClick={() => setTab("locations")}
            >
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-emerald-600" />
                  Landmark Locations
                </CardTitle>
                <CardDescription>
                  Pin your neighborhood on the Marawi map with walking-segment
                  directions.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>

          {/* Featured Restaurants & Popular Items */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle>Featured Restaurants</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {state.merchants
                  .filter((m) => m.isActive)
                  .map((m) => (
                    <div
                      key={m.id}
                      className="p-3 rounded-md border border-slate-200 flex items-center justify-between"
                    >
                      <div>
                        <div className="text-sm font-semibold text-slate-900">
                          {m.name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {m.category} • {m.barangay}
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelectedMerchantId(m.id);
                          setCategoryFilter("ALL");
                          setTab("marketplace");
                        }}
                      >
                        Browse
                      </Button>
                    </div>
                  ))}
              </CardContent>
            </Card>

            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle>Popular Food Items (Demo Menu)</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {state.menuItems
                  .filter((item) => item.available)
                  .slice(0, 4)
                  .map((item) => (
                    <div
                      key={item.id}
                      className="p-3 rounded-md border border-slate-200 flex flex-col justify-between gap-2"
                    >
                      <div>
                        <div className="text-sm font-semibold text-slate-900">
                          {item.name}
                        </div>
                        <div className="text-xs text-slate-500 line-clamp-2 mt-0.5">
                          {item.description}
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-sm font-bold text-orange-600">
                          {formatPHP(item.price)}
                        </span>
                        <Button
                          size="sm"
                          onClick={() => {
                            addToCart(item);
                            setSelectedMerchantId(item.merchantId);
                          }}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add
                        </Button>
                      </div>
                    </div>
                  ))}
              </CardContent>
            </Card>
          </div>

          {/* Recent Orders */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Recent Orders</CardTitle>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setTab("deliveries")}
              >
                View All
              </Button>
            </CardHeader>
            <CardContent className="space-y-2">
              {myOrders.slice(0, 3).map((o) => (
                <div
                  key={o.id}
                  className="p-2.5 rounded-md bg-slate-50 border border-slate-200 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-semibold text-slate-900">
                      {o.orderNumber}
                    </span>{" "}
                    — {o.delivery.pickupLabel} →{" "}
                    {o.delivery.destinationBarangay}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">
                      {formatPHP(o.customerTotal)}
                    </span>
                    <StatusBadge status={o.status} />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* 2. FOOD MARKETPLACE */}
      {tab === "marketplace" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 space-y-4">
            {/* Restaurant Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {state.merchants
                .filter((m) => m.isActive)
                .map((m) => (
                  <button
                    key={m.id}
                    onClick={() => {
                      setSelectedMerchantId(m.id);
                      setCategoryFilter("ALL");
                    }}
                    className={cn(
                      "text-left p-3.5 rounded-lg border transition-colors cursor-pointer",
                      selectedMerchant?.id === m.id
                        ? "border-orange-600 bg-orange-50/50"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    )}
                  >
                    <div className="flex items-center gap-2 font-semibold text-sm text-slate-900">
                      <Store className="h-4 w-4 text-orange-600" />
                      <span>{m.name}</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      {m.category}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {m.barangay} • ~{m.prepTimeMinutes}m prep
                    </div>
                  </button>
                ))}
            </div>

            {/* Category Pills */}
            <div className="flex items-center gap-2 flex-wrap">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={cn(
                    "px-3 py-1 rounded-md text-xs font-medium cursor-pointer border",
                    categoryFilter === cat
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Menu Items */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredMenu.map((item) => {
                const inCart = cart.find((c) => c.menuItem.id === item.id);
                return (
                  <Card key={item.id}>
                    <CardContent className="p-4 flex flex-col justify-between h-full gap-3">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-semibold text-sm text-slate-900">
                            {item.name}
                          </div>
                          <Badge variant="neutral">{item.category}</Badge>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          {item.description}
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                        <span className="text-sm font-bold text-slate-900">
                          {formatPHP(item.price)}
                        </span>
                        {!item.available ? (
                          <Badge variant="danger">Unavailable</Badge>
                        ) : inCart ? (
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                updateCartQuantity(
                                  item.id,
                                  inCart.quantity - 1
                                )
                              }
                            >
                              <Minus className="h-3 w-3" />
                            </Button>
                            <span className="text-xs font-semibold w-5 text-center">
                              {inCart.quantity}
                            </span>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                updateCartQuantity(
                                  item.id,
                                  inCart.quantity + 1
                                )
                              }
                            >
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                        ) : (
                          <Button size="sm" onClick={() => addToCart(item)}>
                            <Plus className="h-3.5 w-3.5" />
                            Add to Cart
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Sticky Cart Summary */}
          <Card className="lg:col-span-4 h-fit sticky top-20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShoppingBag className="h-4 w-4 text-orange-600" />
                Your Cart ({cartCount})
              </CardTitle>
              <CardDescription>
                {cart.length > 0
                  ? state.merchants.find(
                      (m) => m.id === cart[0].menuItem.merchantId
                    )?.name
                  : "Select items to start an order"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {cart.length === 0 && (
                <div className="py-6 text-center text-xs text-slate-500">
                  Your cart is empty.
                </div>
              )}
              {cart.map((c) => (
                <div
                  key={c.menuItem.id}
                  className="flex items-center justify-between text-xs border-b border-slate-100 pb-2"
                >
                  <div className="pr-2">
                    <div className="font-medium text-slate-900">
                      {c.menuItem.name}
                    </div>
                    <div className="text-slate-500">
                      {formatPHP(c.menuItem.price)} x {c.quantity}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        updateCartQuantity(c.menuItem.id, c.quantity - 1)
                      }
                    >
                      -
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        updateCartQuantity(c.menuItem.id, c.quantity + 1)
                      }
                    >
                      +
                    </Button>
                  </div>
                </div>
              ))}
              {cart.length > 0 && (
                <>
                  <div className="flex justify-between text-sm font-bold pt-1">
                    <span>Food Subtotal</span>
                    <span>{formatPHP(cartSubtotal)}</span>
                  </div>
                  <Button
                    className="w-full"
                    size="lg"
                    onClick={() => setTab("checkout")}
                  >
                    Proceed to Checkout
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* 3. CHECKOUT */}
      {tab === "checkout" && (
        <div className="max-w-3xl mx-auto">
          {confirmedOrderNumber ? (
            <Card>
              <CardContent className="p-8 text-center space-y-3">
                <CheckCircle2 className="h-12 w-12 text-emerald-600 mx-auto" />
                <h2 className="text-xl font-bold text-slate-900">
                  Order {confirmedOrderNumber} Placed!
                </h2>
                <p className="text-sm text-slate-600">
                  Your order is now visible in the{" "}
                  <strong>Merchant Portal</strong> for confirmation and in{" "}
                  <strong>Admin Dispatch</strong>.
                </p>
                <div className="flex justify-center gap-3 pt-2">
                  <Button onClick={() => setTab("deliveries")}>
                    Track My Delivery
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setConfirmedOrderNumber(null);
                      setTab("marketplace");
                    }}
                  >
                    Order More
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : cart.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center space-y-3">
                <div className="text-sm text-slate-600">
                  Your cart is empty. Add food items from the marketplace first.
                </div>
                <Button onClick={() => setTab("marketplace")}>
                  Go to Food Marketplace
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Checkout &amp; Delivery Options</CardTitle>
                <CardDescription>
                  Select your Marawi landmark location and preferred handoff
                  method.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCheckout} className="space-y-4">
                  <div className="space-y-2 border-b border-slate-200 pb-3">
                    <div className="text-xs font-semibold text-slate-700">
                      Order Items
                    </div>
                    {cart.map((c) => (
                      <div
                        key={c.menuItem.id}
                        className="flex justify-between text-xs"
                      >
                        <span>
                          {c.quantity}x {c.menuItem.name}
                        </span>
                        <span className="font-medium">
                          {formatPHP(c.menuItem.price * c.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <Label>Delivery Address (Saved Location)</Label>
                      <Select
                        value={effectiveLocationId}
                        onChange={(e) => setCheckoutLocationId(e.target.value)}
                      >
                        {myLocations.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.label} — {l.barangay}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div>
                      <Label>Handoff Preference</Label>
                      <Select
                        value={handoffOption}
                        onChange={(e) =>
                          setHandoffOption(e.target.value as HandoffOption)
                        }
                      >
                        <option value="DIRECT_HOME">
                          Direct Home Delivery
                        </option>
                        <option value="MEET_AT_POINT">
                          Meet at Designated Point
                        </option>
                        <option value="LOCAL_HUB">
                          Agreed Local Hub (-₱10)
                        </option>
                      </Select>
                    </div>
                  </div>

                  {selectedLocation && (
                    <div className="p-3 rounded-md bg-slate-50 border border-slate-200 text-xs space-y-1">
                      <div>
                        <strong>Zone:</strong> {selectedZone?.name}
                      </div>
                      <div>
                        <strong>Landmark:</strong>{" "}
                        {selectedLocation.nearestLandmark}
                      </div>
                      <div>
                        <strong>Directions:</strong>{" "}
                        {selectedLocation.writtenDirections}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <Label>Payment Method</Label>
                      <Select
                        value={paymentMethod}
                        onChange={(e) =>
                          setPaymentMethod(e.target.value as PaymentMethod)
                        }
                      >
                        <option value="COD">Cash on Delivery (COD)</option>
                        <option value="GCASH_SIMULATED">
                          GCash (Simulated Only)
                        </option>
                      </Select>
                    </div>
                    <div>
                      <Label>Delivery Notes (Optional)</Label>
                      <Textarea
                        value={specialInstructions}
                        onChange={(e) => setSpecialInstructions(e.target.value)}
                        placeholder="Gate color, call when outside..."
                        className="min-h-[38px]"
                      />
                    </div>
                  </div>

                  <div className="p-4 rounded-md bg-slate-900 text-white space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span>Food Subtotal</span>
                      <span>{formatPHP(cartSubtotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>
                        Delivery Fee ({selectedZone?.code ?? "Zone"})
                      </span>
                      <span>
                        {formatPHP(deliveryPricing?.totalDeliveryFee ?? 0)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Service Charge</span>
                      <span>{formatPHP(serviceCharge)}</span>
                    </div>
                    <div className="flex justify-between border-t border-slate-700 pt-2 text-sm font-bold text-orange-400">
                      <span>Total Due</span>
                      <span>{formatPHP(checkoutTotal)}</span>
                    </div>
                  </div>

                  <Button type="submit" size="lg" className="w-full">
                    Confirm &amp; Place Order ({formatPHP(checkoutTotal)})
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* 4. PARCEL DELIVERY */}
      {tab === "parcel" && (
        <CustomerParcelTab onOrderCreated={() => setTab("deliveries")} />
      )}

      {/* 5. MY DELIVERIES */}
      {tab === "deliveries" && <CustomerMyDeliveriesTab />}

      {/* 6. SAVED LOCATIONS */}
      {tab === "locations" && <CustomerLocationTab />}

      {/* 7. PROFILE */}
      {tab === "profile" && activeCustomer && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Customer Profile &amp; Contact</CardTitle>
              <CardDescription>
                Demonstration customer identity — editable locally.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveProfile} className="space-y-3">
                <div>
                  <Label>Full Name</Label>
                  <Input
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Contact Number</Label>
                  <Input
                    value={profilePhone}
                    onChange={(e) => setProfilePhone(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Email Address</Label>
                  <Input
                    value={profileEmail}
                    onChange={(e) => setProfileEmail(e.target.value)}
                  />
                </div>
                <div className="flex items-center justify-between pt-2">
                  {profileSaved ? (
                    <span className="text-xs text-emerald-700 font-medium">
                      Profile updated!
                    </span>
                  ) : (
                    <span />
                  )}
                  <Button type="submit">Save Settings</Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Saved Addresses ({myLocations.length})</CardTitle>
              <CardDescription>
                Quick summary of your Marawi location profiles
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              {myLocations.map((l) => (
                <div
                  key={l.id}
                  className="p-2.5 rounded-md bg-slate-50 border border-slate-200"
                >
                  <div className="font-semibold text-slate-900">{l.label}</div>
                  <div className="text-slate-600">
                    {l.barangay} — {l.nearestLandmark}
                  </div>
                </div>
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setTab("locations")}
              >
                Manage Locations on Map
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
