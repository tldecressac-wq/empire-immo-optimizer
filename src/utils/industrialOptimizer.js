import { toBigInt } from "./calculations";

export function optimizeIndustry(
  factories,
  budget,
  options = {}
) {
  const capital = toBigInt(budget);

  const reserve = toBigInt(
    options.reserve ?? "0"
  );

  const minPrice = toBigInt(
    options.minPrice ?? "0"
  );

  const material = options.material ?? "all";

  if (
    capital === null ||
    reserve === null ||
    minPrice === null ||
    capital <= 0n ||
    reserve < 0n ||
    reserve > capital ||
    minPrice < 0n
  ) {
    return {
      error: "Paramètres financiers invalides."
    };
  }

  // Conversion du capital en centimes.
  const available =
    (capital - reserve) * 100n;

  const eligible = factories
    .filter(f =>
      typeof f.price === "bigint" &&
      typeof f.net === "bigint" &&
      f.price > 0n &&
      f.net > 0n &&
      f.price >= minPrice * 100n &&
      f.price <= available &&
      (
        material === "all" ||
        f.material === material
      )
    )
    .sort((a, b) => {
      const left = a.net * b.price;
      const right = b.net * a.price;

      return left > right ? -1 :
        left < right ? 1 : 0;
    });

  if (!eligible.length) {
    return {
      error:
        "Aucune usine rentable accessible " +
        "avec ces paramètres."
    };
  }

  let testedStrategies = 0;
  let best = null;

  function evaluate(first, reduction = 0n) {
    let remaining = available;
    let totalNet = 0n;

    const quantities = new Map();

    function buy(factory, quantity) {
      if (quantity <= 0n) return;

      remaining -= factory.price * quantity;
      totalNet += factory.net * quantity;

      quantities.set(
        factory,
        (quantities.get(factory) ?? 0n) +
          quantity
      );
    }

    if (first) {
      const maximum =
        remaining / first.price;

      const quantity =
        maximum > reduction
          ? maximum - reduction
          : 0n;

      buy(first, quantity);
    }

    for (const factory of eligible) {
      if (factory === first) continue;

      buy(
        factory,
        remaining / factory.price
      );
    }

    if (first) {
      buy(first, remaining / first.price);
    }

    testedStrategies++;

    if (
      best === null ||
      totalNet > best.net ||
      (
        totalNet === best.net &&
        remaining > best.remaining
      )
    ) {
      best = {
        net: totalNet,
        remaining,
        quantities
      };
    }
  }

  // Première stratégie : rendement décroissant.
  evaluate(null);

  // Tester chaque usine comme investissement
  // principal, avec plusieurs ajustements.
  for (const factory of eligible) {
    const maximum =
      available / factory.price;

    for (
      let reduction = 0n;
      reduction <= 32n &&
      reduction <= maximum;
      reduction++
    ) {
      evaluate(factory, reduction);
    }
  }

  const totals = {
    quantity: 0n,
    invested: 0n,
    revenue: 0n,
    charges: 0n,
    tax: 0n,
    sellingCosts: 0n,
    extraCost: 0n,
    totalCosts: 0n,
    net: 0n
  };

  const rows = [];
  const materials = new Map();

  for (
    const [factory, quantity]
    of best.quantities
  ) {
    const row = {
      name: factory.name,
      material: factory.material,
      unit: factory.unit,
      quantity,
      price: factory.price,

      invested:
        factory.price * quantity,

      production:
        factory.production * quantity,

      soldProduction:
        factory.soldProduction * quantity,

      unsoldProduction:
        factory.unsoldProduction * quantity,

      revenue:
        factory.revenue * quantity,

      charges:
        factory.charges * quantity,

      tax:
        factory.tax * quantity,

      sellingCosts:
        factory.sellingCosts * quantity,

      extraCost:
        factory.extraCost * quantity,

      totalCosts:
        factory.totalCosts * quantity,

      net:
        factory.net * quantity,

      netYield: factory.netYield
    };

    for (const key of Object.keys(totals)) {
      totals[key] += row[key];
    }

    rows.push(row);

    const key =
      row.material + "|" + row.unit;

    if (!materials.has(key)) {
      materials.set(key, {
        name: row.material,
        unit: row.unit,
        quantity: 0n,
        production: 0n,
        soldProduction: 0n,
        unsoldProduction: 0n,
        invested: 0n,
        revenue: 0n,
        totalCosts: 0n,
        net: 0n
      });
    }

    const m = materials.get(key);

    m.quantity += row.quantity;
    m.production += row.production;
    m.soldProduction += row.soldProduction;
    m.unsoldProduction += row.unsoldProduction;
    m.invested += row.invested;
    m.revenue += row.revenue;
    m.totalCosts += row.totalCosts;
    m.net += row.net;
  }

  // Plafond théorique calculé avec
  // le meilleur rendement accessible.
  const bestFactory = eligible[0];

  const theoreticalMaximum =
    available * bestFactory.net /
    bestFactory.price;

  const gap =
    theoreticalMaximum - totals.net;

  const efficiency =
    theoreticalMaximum > 0n
      ? Number(totals.net) /
        Number(theoreticalMaximum) * 100
      : null;

  return {
    ...totals,

    capital: capital * 100n,
    reserve: reserve * 100n,
    available,

    remaining:
      available - totals.invested,

    totalRemaining:
      capital * 100n - totals.invested,

    testedStrategies,

    accessibleFactories: eligible.length,

    bestFactory: bestFactory.name,

    theoreticalMaximum,
    gap,
    efficiency,

    certifiedOptimal: gap === 0n,

    netYield: totals.invested > 0n
      ? Number(totals.net) /
        Number(totals.invested) * 100
      : null,

    payback: totals.net > 0n
      ? Number(totals.invested) /
        Number(totals.net)
      : null,

    rows: rows.sort((a, b) =>
      a.invested > b.invested ? -1 :
      a.invested < b.invested ? 1 : 0
    ),

    materials: [...materials.values()]
      .sort((a, b) =>
        a.net > b.net ? -1 :
        a.net < b.net ? 1 : 0
      )
  };
}
