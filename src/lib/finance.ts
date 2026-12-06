import type {
  DeliveryZone,
  Expense,
  HandoffOption,
  MerchantSettlement,
  Order,
  PackageSize,
  RiderLedger,
  ServiceType,
  Transaction,
} from "@/types/domain";

export interface DeliveryFeeBreakdown {
  baseFee: number;
  difficultyFee: number;
  sizeSurcharge: number;
  handoffDiscount: number;
  totalDeliveryFee: number;
  suggestedRiderCompensation: number;
}

export function calculateDeliveryPricing(
  zone: DeliveryZone,
  serviceType: ServiceType,
  handoffOption: HandoffOption,
  packageSize: PackageSize = "SMALL"
): DeliveryFeeBreakdown {
  const baseFee = zone.baseFee;
  // Meeting at a designated point or local hub waives the narrow-pathway difficulty fee
  const difficultyFee =
    handoffOption === "DIRECT_HOME" ? zone.difficultyFee : 0;

  let sizeSurcharge = 0;
  if (serviceType !== "FOOD_DELIVERY") {
    if (packageSize === "MEDIUM") sizeSurcharge = 15;
    if (packageSize === "LARGE") sizeSurcharge = 35;
  }

  const handoffDiscount = handoffOption === "LOCAL_HUB" ? 10 : 0;
  const totalDeliveryFee = Math.max(
    30,
    baseFee + difficultyFee + sizeSurcharge - handoffDiscount
  );

  // Rider compensation scales with zone difficulty but stays bounded
  const suggestedRiderCompensation = Math.min(
    totalDeliveryFee - 10,
    zone.defaultRiderCompensation + (handoffOption === "DIRECT_HOME" && difficultyFee > 0 ? Math.round(difficultyFee * 0.6) : 0)
  );

  return {
    baseFee,
    difficultyFee,
    sizeSurcharge,
    handoffDiscount,
    totalDeliveryFee,
    suggestedRiderCompensation: Math.max(30, suggestedRiderCompensation),
  };
}

export interface OrderFinancialBreakdown {
  foodSubtotal: number;
  deliveryFee: number;
  serviceCharge: number;
  customerTotal: number;
  platformCommission: number;
  merchantPayable: number;
  riderCompensation: number;
  deliveryContribution: number;
}

export function calculateOrderFinancials(params: {
  serviceType: ServiceType;
  foodSubtotal: number;
  deliveryFee: number;
  serviceCharge: number;
  commissionRate: number;
  riderCompensation: number;
}): OrderFinancialBreakdown {
  const {
    serviceType,
    foodSubtotal,
    deliveryFee,
    serviceCharge,
    commissionRate,
    riderCompensation,
  } = params;

  const isFood = serviceType === "FOOD_DELIVERY";
  const cleanSubtotal = isFood ? Math.max(0, foodSubtotal) : 0;
  const customerTotal = cleanSubtotal + deliveryFee + serviceCharge;

  const platformCommission = isFood
    ? Math.round(cleanSubtotal * commissionRate * 100) / 100
    : 0;
  const merchantPayable = isFood
    ? Math.round((cleanSubtotal - platformCommission) * 100) / 100
    : 0;

  const deliveryContribution =
    Math.round((deliveryFee - riderCompensation) * 100) / 100;

  return {
    foodSubtotal: cleanSubtotal,
    deliveryFee,
    serviceCharge,
    customerTotal,
    platformCommission,
    merchantPayable,
    riderCompensation,
    deliveryContribution,
  };
}

export interface PlatformFinancialSummary {
  grossTransactionValue: number;
  deliveryFeeRevenue: number;
  platformCommissionRevenue: number;
  serviceChargeRevenue: number;
  totalCompanyRevenue: number;
  directCostRiderCompensation: number;
  grossProfitBeforeOpex: number;
  operatingExpenses: number;
  netOperatingProfit: number;
  liabilities: {
    merchantPayableBalance: number;
    riderUnpaidEarnings: number;
    outstandingCodCollections: number;
    refundObligations: number;
  };
}

export function computeFinancialSummary(
  orders: Order[],
  transactions: Transaction[],
  expenses: Expense[],
  settlements: MerchantSettlement[],
  riderLedgers: RiderLedger[]
): PlatformFinancialSummary {
  const activeOrCompleted = orders.filter(
    (o) => o.status !== "CANCELLED" && o.status !== "FAILED"
  );
  const deliveredOrders = orders.filter((o) => o.status === "DELIVERED");

  const grossTransactionValue = activeOrCompleted.reduce(
    (sum, o) => sum + o.customerTotal,
    0
  );

  // Company revenue comes from delivery fees + commissions + service charges on completed orders
  const deliveryFeeRevenue = deliveredOrders.reduce(
    (sum, o) => sum + o.deliveryFee,
    0
  );
  const platformCommissionRevenue = deliveredOrders.reduce(
    (sum, o) => sum + o.platformCommission,
    0
  );
  const serviceChargeRevenue = deliveredOrders.reduce(
    (sum, o) => sum + o.serviceCharge,
    0
  );

  const totalCompanyRevenue =
    deliveryFeeRevenue + platformCommissionRevenue + serviceChargeRevenue;

  const directCostRiderCompensation = deliveredOrders.reduce(
    (sum, o) => sum + o.riderCompensation,
    0
  );

  const grossProfitBeforeOpex =
    totalCompanyRevenue - directCostRiderCompensation;

  const operatingExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const netOperatingProfit = grossProfitBeforeOpex - operatingExpenses;

  // Liabilities calculation
  const settledTotal = settlements
    .filter((s) => s.status === "COMPLETED")
    .reduce((sum, s) => sum + s.netPayable, 0);
  const totalMerchantEarned = deliveredOrders.reduce(
    (sum, o) => sum + o.merchantPayable,
    0
  );
  const merchantPayableBalance = Math.max(0, totalMerchantEarned - settledTotal);

  // Rider ledger balances
  let riderEarnings = 0;
  let codCollected = 0;
  let codRemitted = 0;
  let refundObligations = 0;

  for (const entry of riderLedgers) {
    if (entry.type === "RIDER_EARNING") riderEarnings += entry.amount;
    if (entry.type === "COD_COLLECTION") codCollected += entry.amount;
    if (entry.type === "CASH_REMITTANCE") codRemitted += entry.amount;
    if (entry.type === "REFUND") refundObligations += entry.amount;
  }

  // Also add any refund transactions
  for (const tx of transactions) {
    if (tx.category === "REFUND") {
      refundObligations += tx.amount;
    }
  }

  const outstandingCodCollections = Math.max(0, codCollected - codRemitted);
  const riderUnpaidEarnings = Math.max(0, riderEarnings);

  return {
    grossTransactionValue,
    deliveryFeeRevenue,
    platformCommissionRevenue,
    serviceChargeRevenue,
    totalCompanyRevenue,
    directCostRiderCompensation,
    grossProfitBeforeOpex,
    operatingExpenses,
    netOperatingProfit,
    liabilities: {
      merchantPayableBalance,
      riderUnpaidEarnings,
      outstandingCodCollections,
      refundObligations,
    },
  };
}

export function computeRiderCashBalance(
  riderId: string,
  ledgers: RiderLedger[]
): {
  startingBalance: number;
  codCollections: number;
  earnings: number;
  refunds: number;
  cashRemitted: number;
  outstandingCashToRemit: number;
} {
  const mine = ledgers.filter((l) => l.riderId === riderId);
  let startingBalance = 0;
  let codCollections = 0;
  let earnings = 0;
  let refunds = 0;
  let cashRemitted = 0;

  for (const entry of mine) {
    switch (entry.type) {
      case "STARTING_BALANCE":
        startingBalance += entry.amount;
        break;
      case "COD_COLLECTION":
        codCollections += entry.amount;
        break;
      case "RIDER_EARNING":
        earnings += entry.amount;
        break;
      case "REFUND":
        refunds += entry.amount;
        break;
      case "CASH_REMITTANCE":
        cashRemitted += entry.amount;
        break;
    }
  }

  const outstandingCashToRemit = Math.max(
    0,
    startingBalance + codCollections - refunds - cashRemitted
  );

  return {
    startingBalance,
    codCollections,
    earnings,
    refunds,
    cashRemitted,
    outstandingCashToRemit,
  };
}
