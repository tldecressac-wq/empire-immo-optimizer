import { toBigInt } from "./calculations";

// Conversion des montants en centièmes de Ø.
export function toCents(value) {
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

// Affichage exact des montants.
export function formatCents(value) {
  if (value == null) return "—";

  const negative = value < 0n;
  const absolute = negative ? -value : value;

  const whole = absolute / 100n;
  const decimal = absolute % 100n;

  return (negative ? "-" : "") +
    whole.toLocaleString("fr-FR") +
    "," +
    decimal.toString().padStart(2, "0") +
    " Ø";
}

function normalize(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

export function calculateFactory(
  factory,
  material,
  options = {}
) {
  const price = toCents(factory.valeur);
  const charges = toCents(factory.charge);
  const tax = toCents(factory.impot);

  const production = toBigInt(
    factory.production
  );

  const salePrice = toCents(
    options.salePrice ?? material?.prix
  );

  const extraCost = toCents(
    options.extraCost ?? "0"
  );

  const costMultiplier = toCents(
    options.costMultiplier ?? "1"
  );

  const productivity = toCents(
    options.productivity ?? "100"
  );

  const soldPercent = toCents(
    options.soldPercent ?? "100"
  );

  const saleFee = toCents(
    options.saleFee ?? "0"
  );

  if (
    price === null ||
    price <= 0n ||
    charges === null ||
    tax === null ||
    production === null ||
    production < 0n ||
    salePrice === null ||
    extraCost === null ||
    costMultiplier === null ||
    productivity === null ||
    soldPercent === null ||
    soldPercent > 10000n ||
    saleFee === null ||
    saleFee > 10000n
  ) {
    return null;
  }

  const actualProduction =
    production * productivity / 10000n;

  const soldProduction =
    actualProduction * soldPercent / 10000n;

  const unsoldProduction =
    actualProduction - soldProduction;

  const revenue =
    soldProduction * salePrice;

  const monthlyCharges =
    charges * costMultiplier / 100n;

  const monthlyTax =
    tax * costMultiplier / 100n;

  const sellingCosts =
    revenue * saleFee / 10000n;

  const totalCosts =
    monthlyCharges +
    monthlyTax +
    sellingCosts +
    extraCost;

  const net = revenue - totalCosts;

  const netYield =
    Number(net) / Number(price) * 100;

  const payback = net > 0n
    ? Number(price) / Number(net)
    : null;

  const productionCost = actualProduction > 0n
    ? (
        monthlyCharges +
        monthlyTax +
        extraCost +
        actualProduction - 1n
      ) / actualProduction
    : null;

  const fixedCosts =
    monthlyCharges +
    monthlyTax +
    extraCost;

  const denominator =
    soldProduction * (10000n - saleFee);

  const breakEvenPrice = denominator > 0n
    ? (
        fixedCosts * 10000n +
        denominator - 1n
      ) / denominator
    : null;

  return {
    name: factory.usine,
    material: factory.matiere,
    unit: material?.unite ?? "",
    price,
    charges: monthlyCharges,
    tax: monthlyTax,
    extraCost,
    production: actualProduction,
    soldProduction,
    unsoldProduction,
    salePrice,
    revenue,
    sellingCosts,
    totalCosts,
    net,
    netYield,
    payback,
    productionCost,
    breakEvenPrice
  };
}

export function prepareFactories(
  data,
  options = {}
) {
  if (
    !Array.isArray(data?.usines) ||
    !Array.isArray(data?.materiaux)
  ) {
    return [];
  }

  return data.usines
    .map(factory => {
      const material = data.materiaux.find(
        m => normalize(m.nom) ===
          normalize(factory.matiere)
      );

      return calculateFactory(
        factory,
        material,
        options
      );
    })
    .filter(Boolean)
    .sort((a, b) => {
      const left = a.net * b.price;
      const right = b.net * a.price;

      return left > right ? -1 :
        left < right ? 1 : 0;
    });
}

export function simulateFactory(
  factory,
  quantity,
  budget
) {
  const qty = toBigInt(quantity);
  const capital = toCents(budget);

  if (
    !factory ||
    qty === null ||
    qty < 0n ||
    capital === null
  ) {
    return null;
  }

  const investment = factory.price * qty;

  return {
    quantity: qty,
    investment,
    remaining: capital - investment,
    affordable: investment <= capital,
    maxQuantity: capital / factory.price,
    production: factory.production * qty,
    soldProduction: factory.soldProduction * qty,
    unsoldProduction: factory.unsoldProduction * qty,
    revenue: factory.revenue * qty,
    charges: factory.charges * qty,
    tax: factory.tax * qty,
    sellingCosts: factory.sellingCosts * qty,
    totalCosts: factory.totalCosts * qty,
    net: factory.net * qty,
    netYield: qty > 0n ? factory.netYield : null,
    payback: qty > 0n ? factory.payback : null
  };
}
