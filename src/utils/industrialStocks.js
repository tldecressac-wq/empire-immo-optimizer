import { loadLocal, saveLocal } from "./api";
import { toBigInt } from "./calculations";

const STORAGE_KEY = "industrial_stocks";

export const INITIAL_STOCKS = [
  {
    name: "Béton",
    unit: "m3",
    quantity: "1440000",
    forSale: "0",
    cump: "201.04"
  },
  {
    name: "Acier",
    unit: "tonne",
    quantity: "13248001413000",
    forSale: "0",
    cump: "962.55"
  },
  {
    name: "Bois",
    unit: "m2",
    quantity: "32640001267500",
    forSale: "0",
    cump: "39.33"
  },
  {
    name: "Brique",
    unit: "m3",
    quantity: "28492801299700",
    forSale: "0",
    cump: "574.39"
  },
  {
    name: "Verre",
    unit: "m2",
    quantity: "1152000",
    forSale: "0",
    cump: "200.38"
  }
];

function normalize(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

// Conversion exacte des prix en centimes.
export function priceToCents(value) {
  const text = String(value ?? "")
    .replace(/\s/g, "")
    .replace(",", ".");

  if (!/^\d+(\.\d{1,2})?$/.test(text)) {
    return null;
  }

  const [whole, decimal = ""] = text.split(".");

  return BigInt(whole) * 100n +
    BigInt(decimal.padEnd(2, "0"));
}

export function loadIndustrialStocks() {
  const saved = loadLocal(STORAGE_KEY, null);

  return Array.isArray(saved)
    ? saved
    : INITIAL_STOCKS.map(row => ({ ...row }));
}

export function saveIndustrialStocks(stocks) {
  saveLocal(STORAGE_KEY, stocks);
}

export function calculateIndustrialStocks(
  stocks,
  market = []
) {
  const totals = {
    costValue: 0n,
    marketValue: 0n,
    potentialProfit: 0n,
    listedValue: 0n,
    availableValue: 0n
  };

  const rows = [];
  const invalid = [];
  const unmatched = [];

  for (const stock of stocks) {
    const quantity = toBigInt(stock.quantity);
    const forSale = toBigInt(stock.forSale);
    const cump = priceToCents(stock.cump);

    if (
      quantity === null ||
      quantity < 0n ||
      forSale === null ||
      forSale < 0n ||
      forSale > quantity ||
      cump === null
    ) {
      invalid.push(stock);
      continue;
    }

    const matches = market.filter(
      m => normalize(m.nom) ===
        normalize(stock.name)
    );

    const material = matches.length === 1
      ? matches[0]
      : null;

    const marketPrice = material
      ? priceToCents(material.prix)
      : null;

    const available = quantity - forSale;
    const costValue = quantity * cump;

    totals.costValue += costValue;

    if (marketPrice === null) {
      unmatched.push(stock.name);

      rows.push({
        ...stock,
        quantity,
        forSale,
        available,
        cump,
        costValue,
        marketPrice: null,
        marketValue: null,
        potentialProfit: null,
        profitRate: null
      });

      continue;
    }

    const marketValue = quantity * marketPrice;

    const potentialProfit =
      marketValue - costValue;

    const listedValue =
      forSale * marketPrice;

    const availableValue =
      available * marketPrice;

    const profitRate = costValue > 0n
      ? Number(potentialProfit) /
        Number(costValue) * 100
      : null;

    totals.marketValue += marketValue;
    totals.potentialProfit += potentialProfit;
    totals.listedValue += listedValue;
    totals.availableValue += availableValue;

    rows.push({
      ...stock,
      quantity,
      forSale,
      available,
      cump,
      marketPrice,
      costValue,
      marketValue,
      potentialProfit,
      listedValue,
      availableValue,
      profitRate
    });
  }

  const complete =
    invalid.length === 0 &&
    unmatched.length === 0;

  return {
    ...totals,
    complete,
    rows,
    invalid,
    unmatched,

    profitRate:
      complete && totals.costValue > 0n
        ? Number(totals.potentialProfit) /
          Number(totals.costValue) * 100
        : null
  };
}

// Calcul du nouveau CUMP après une acquisition.
export function calculateNewCump(
  oldQuantity,
  oldPrice,
  addedQuantity,
  addedPrice
) {
  const oldQty = toBigInt(oldQuantity);
  const addedQty = toBigInt(addedQuantity);

  const oldCents = priceToCents(oldPrice);
  const addedCents = priceToCents(addedPrice);

  if (
    oldQty === null ||
    addedQty === null ||
    oldCents === null ||
    addedCents === null ||
    oldQty < 0n ||
    addedQty <= 0n
  ) {
    return null;
  }

  const totalQuantity = oldQty + addedQty;

  const totalCost =
    oldQty * oldCents +
    addedQty * addedCents;

  // Arrondi au centime le plus proche.
  const newCump =
    (totalCost + totalQuantity / 2n) /
    totalQuantity;

  return {
    quantity: totalQuantity.toString(),
    cump:
      (newCump / 100n).toString() +
      "." +
      (newCump % 100n)
        .toString()
        .padStart(2, "0")
  };
}
