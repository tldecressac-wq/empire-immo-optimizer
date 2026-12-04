export function toBigInt(value) {
  if (typeof value === "number" && !Number.isSafeInteger(value)) {
    return null;
  }

  const text = String(value ?? "").replace(/\s/g, "");

  return /^-?\d+$/.test(text) ? BigInt(text) : null;
}

export function formatMoney(value) {
  if (value === null || value === undefined) return "—";
  return value.toLocaleString("fr-FR") + " €";
}

export function formatNumber(value) {
  if (value === null || value === undefined) return "—";
  return value.toLocaleString("fr-FR");
}

export function formatPercent(value) {
  if (value === null || !Number.isFinite(value)) return "—";
  return value.toFixed(3) + " %";
}

export function extractBuildings(data) {
  if (!data || typeof data !== "object") return [];

  if ("nom" in data && "valeur" in data) {
    return [data];
  }

  return Object.values(data).flatMap(extractBuildings);
}

export function calculateBuilding(building) {
  const price = toBigInt(building.valeur);
  const rent = toBigInt(building.loyer);
  const charges = toBigInt(building.charge);
  const tax = toBigInt(building.impot);

  const net = rent !== null &&
    charges !== null &&
    tax !== null
    ? rent - charges - tax
    : null;

  const grossYield = price > 0n && rent !== null
    ? Number(rent) / Number(price) * 100
    : null;

  const netYield = price > 0n && net !== null
    ? Number(net) / Number(price) * 100
    : null;

  return {
    ...building,
    price,
    rent,
    charges,
    tax,
    net,
    grossYield,
    netYield
  };
}

export function simulatePurchase(building, budget) {
  const capital = toBigInt(budget);
  const price = building.price;

  if (capital === null || capital < 0n ||
      price === null || price <= 0n) {
    return null;
  }

  const quantity = capital / price;
  const totalCost = quantity * price;
  const remaining = capital - totalCost;

  return {
    quantity,
    totalCost,
    remaining,
    totalRent: building.rent === null
      ? null : quantity * building.rent,
    totalCharges: building.charges === null
      ? null : quantity * building.charges,
    totalTax: building.tax === null
      ? null : quantity * building.tax,
    totalNet: building.net === null
      ? null : quantity * building.net
  };
}

export function rankBuildings(buildings) {
  return [...buildings].sort(
    (a, b) =>
      (b.netYield ?? -Infinity) -
      (a.netYield ?? -Infinity)
  );
}

export function prepareBuildings(data) {
  return rankBuildings(
    extractBuildings(data)
      .map(calculateBuilding)
      .filter(b => b.price !== null && b.price > 0n)
  );
}
