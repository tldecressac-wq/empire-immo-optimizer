import { loadLocal, saveLocal } from "./api";
import { toBigInt } from "./calculations";

const STORAGE_KEY = "industrial_portfolio";

// Patrimoine initial issu de tes captures.
export const INITIAL_PORTFOLIO = [
  {
    name: "Usine de béton automatisée",
    quantity: "10"
  },
  {
    name: "Aciérie",
    quantity: "175"
  },
  {
    name: "Complexe sidérurgique industriel",
    quantity: "10000001"
  },
  {
    name: "Petite scierie",
    quantity: "1500"
  },
  {
    name: "Usine de traitement du bois industrielle",
    quantity: "20000000"
  },
  {
    name: "Fabrique de briques",
    quantity: "4100"
  },
  {
    name: "Usine de briques industrielle",
    quantity: "56000000"
  },
  {
    name: "Grande usine de verre industrielle",
    quantity: "1"
  }
];

function normalize(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function loadIndustrialPortfolio() {
  const saved = loadLocal(STORAGE_KEY, null);

  return Array.isArray(saved)
    ? saved
    : INITIAL_PORTFOLIO.map(row => ({ ...row }));
}

export function saveIndustrialPortfolio(portfolio) {
  saveLocal(STORAGE_KEY, portfolio);
}

export function calculateIndustrialPortfolio(
  portfolio,
  factories
) {
  const totals = {
    quantity: 0n,
    matchedQuantity: 0n,
    value: 0n,
    revenue: 0n,
    charges: 0n,
    tax: 0n,
    sellingCosts: 0n,
    extraCost: 0n,
    totalCosts: 0n,
    net: 0n
  };

  const rows = [];
  const unmatched = [];
  const invalid = [];
  const materials = new Map();

  for (const entry of portfolio) {
    const quantity = toBigInt(entry.quantity);

    if (quantity === null || quantity < 0n) {
      invalid.push(entry);
      continue;
    }

    if (quantity === 0n) continue;

    totals.quantity += quantity;

    const matches = factories.filter(
      f => normalize(f.name) ===
        normalize(entry.name)
    );

    if (matches.length !== 1) {
      unmatched.push(entry);
      continue;
    }

    const factory = matches[0];

    const row = {
      name: factory.name,
      material: factory.material,
      unit: factory.unit,
      quantity,
      value: factory.price * quantity,
      production: factory.production * quantity,
      soldProduction:
        factory.soldProduction * quantity,
      unsoldProduction:
        factory.unsoldProduction * quantity,
      revenue: factory.revenue * quantity,
      charges: factory.charges * quantity,
      tax: factory.tax * quantity,
      sellingCosts:
        factory.sellingCosts * quantity,
      extraCost: factory.extraCost * quantity,
      totalCosts: factory.totalCosts * quantity,
      net: factory.net * quantity,
      netYield: factory.netYield,
      payback: factory.payback
    };

    totals.matchedQuantity += quantity;
    totals.value += row.value;
    totals.revenue += row.revenue;
    totals.charges += row.charges;
    totals.tax += row.tax;
    totals.sellingCosts += row.sellingCosts;
    totals.extraCost += row.extraCost;
    totals.totalCosts += row.totalCosts;
    totals.net += row.net;

    rows.push(row);

    const key = normalize(row.material) +
      "|" + row.unit;

    if (!materials.has(key)) {
      materials.set(key, {
        name: row.material,
        unit: row.unit,
        quantity: 0n,
        production: 0n,
        soldProduction: 0n,
        unsoldProduction: 0n,
        value: 0n,
        revenue: 0n,
        totalCosts: 0n,
        net: 0n
      });
    }

    const material = materials.get(key);

    material.quantity += quantity;
    material.production += row.production;
    material.soldProduction += row.soldProduction;
    material.unsoldProduction += row.unsoldProduction;
    material.value += row.value;
    material.revenue += row.revenue;
    material.totalCosts += row.totalCosts;
    material.net += row.net;
  }

  const complete =
    unmatched.length === 0 &&
    invalid.length === 0;

  return {
    ...totals,
    complete,
    types: rows.length,

    netYield: totals.value > 0n
      ? Number(totals.net) /
        Number(totals.value) * 100
      : null,

    payback: totals.net > 0n
      ? Number(totals.value) /
        Number(totals.net)
      : null,

    unmatched,
    invalid,

    rows: rows.sort((a, b) =>
      a.net > b.net ? -1 :
      a.net < b.net ? 1 : 0
    ),

    materials: [...materials.values()]
      .map(material => ({
        ...material,

        netYield: material.value > 0n
          ? Number(material.net) /
            Number(material.value) * 100
          : null
      }))
      .sort((a, b) =>
        a.net > b.net ? -1 :
        a.net < b.net ? 1 : 0
      )
  };
}
