import { toBigInt } from "./calculations";

import {
  optimizeIndustry
} from "./industrialOptimizer";

export function optimizeGlobal({
  personal = [],
  companies = [],
  factories = [],
  budget = "0",
  reserve = "0",
  strategy = "automatic",
  industryShare = 50,
  minPropertyPrice = "1000000",
  propertyPeriodsPerMonth = 1
}) {
  const capital = toBigInt(budget);
  const safety = toBigInt(reserve);
  const minimum = toBigInt(minPropertyPrice);

  if (
    capital === null ||
    safety === null ||
    minimum === null ||
    capital <= 0n ||
    safety < 0n ||
    safety >= capital ||
    minimum < 0n
  ) {
    return {
      error: "Paramètres financiers invalides."
    };
  }

  const periods = Number(
    propertyPeriodsPerMonth
  );

  if (
    !Number.isSafeInteger(periods) ||
    periods <= 0
  ) {
    return {
      error: "Période immobilière invalide."
    };
  }

  const available =
    (capital - safety) * 100n;

  // Conversion des bâtiments en centimes.
  function prepareProperties(list, category) {
    return list
      .filter(b =>
        typeof b.price === "bigint" &&
        typeof b.net === "bigint" &&
        b.price > 0n &&
        b.price >= minimum &&
        b.net > 0n
      )
      .map(b => ({
        name: b.nom,
        category,
        price: b.price * 100n,
        net:
          b.net * 100n * BigInt(periods)
      }));
  }

  const properties = [
    ...prepareProperties(
      personal,
      "Immobilier personnel"
    ),
    ...prepareProperties(
      companies,
      "Immobilier entreprise"
    )
  ];

  const industries = factories
    .filter(f =>
      typeof f.price === "bigint" &&
      typeof f.net === "bigint" &&
      f.price > 0n &&
      f.net > 0n
    )
    .map(f => ({
      name: f.name,
      category: "Industrie",
      material: f.material,
      price: f.price,
      net: f.net
    }));

  const assets = [
    ...properties,
    ...industries
  ].filter(a => a.price <= available);

  function compareYield(a, b) {
    const left = a.net * b.price;
    const right = b.net * a.price;

    return left > right ? -1 :
      left < right ? 1 : 0;
  }

  assets.sort(compareYield);

  function allocate(list, amount) {
    const eligible = list
      .filter(a => a.price <= amount)
      .sort(compareYield);

    let best = {
      rows: [],
      invested: 0n,
      net: 0n,
      remaining: amount
    };

    let tested = 0;

    function evaluate(first, reduction = 0n) {
      let remaining = amount;
      let net = 0n;

      const quantities = new Map();

      function buy(asset, quantity) {
        if (quantity <= 0n) return;

        remaining -=
          asset.price * quantity;

        net += asset.net * quantity;

        quantities.set(
          asset,
          (quantities.get(asset) ?? 0n)
            + quantity
        );
      }

      if (first) {
        const maximum =
          remaining / first.price;

        buy(
          first,
          maximum > reduction
            ? maximum - reduction
            : 0n
        );
      }

      for (const asset of eligible) {
        if (asset === first) continue;

        buy(
          asset,
          remaining / asset.price
        );
      }

      if (first) {
        buy(
          first,
          remaining / first.price
        );
      }

      tested++;

      if (
        net > best.net ||
        (
          net === best.net &&
          remaining > best.remaining
        )
      ) {
        best = {
          net,
          remaining,
          invested: amount - remaining,

          rows: [...quantities.entries()]
            .map(([asset, quantity]) => ({
              ...asset,
              quantity,

              invested:
                asset.price * quantity,

              totalNet:
                asset.net * quantity,

              netYield:
                Number(asset.net) /
                Number(asset.price) * 100
            }))
        };
      }
    }

    evaluate(null);

    for (const asset of eligible) {
      const maximum =
        amount / asset.price;

      for (
        let reduction = 0n;
        reduction <= 32n &&
        reduction <= maximum;
        reduction++
      ) {
        evaluate(asset, reduction);
      }
    }

    return {
      ...best,
      tested
    };
  }

  function summarize(name, plans) {
    const rows = plans
      .flatMap(p => p.rows)
      .sort((a, b) =>
        a.invested > b.invested ? -1 :
        a.invested < b.invested ? 1 : 0
      );

    const invested = rows.reduce(
      (sum, r) => sum + r.invested,
      0n
    );

    const net = rows.reduce(
      (sum, r) => sum + r.totalNet,
      0n
    );

    const industrialRows = rows.filter(
      r => r.category === "Industrie"
    );

    const industrialInvestment =
      industrialRows.reduce(
        (sum, r) => sum + r.invested,
        0n
      );

    const industrialNet =
      industrialRows.reduce(
        (sum, r) => sum + r.totalNet,
        0n
      );

    return {
      name,
      rows,
      invested,
      net,

      remaining:
        capital * 100n - invested,

      unusedBudget:
        available - invested,

      industrialInvestment,
      industrialNet,

      propertyInvestment:
        invested - industrialInvestment,

      propertyNet:
        net - industrialNet,

      testedStrategies:
        plans.reduce(
          (sum, p) => sum + p.tested,
          0
        ),

      netYield:
        invested > 0n
          ? Number(net) /
            Number(invested) * 100
          : null,

      payback:
        net > 0n
          ? Number(invested) /
            Number(net)
          : null
    };
  }

  const propertyPlan = summarize(
    "100 % immobilier",
    [allocate(properties, available)]
  );

  const industryPlan = summarize(
    "100 % industrie",
    [allocate(industries, available)]
  );

  function mixedPlan(share, name) {
    const industryBudget =
      available * BigInt(share) / 100n;

    const propertyBudget =
      available - industryBudget;

    return summarize(name, [
      allocate(properties, propertyBudget),
      allocate(industries, industryBudget)
    ]);
  }

  const balancedPlan = mixedPlan(
    50,
    "Répartition équilibrée"
  );

  const automaticPlan = summarize(
    "Rentabilité maximale automatique",
    [allocate(assets, available)]
  );

  const share = Number(industryShare);

  if (
    !Number.isInteger(share) ||
    share < 0 ||
    share > 100
  ) {
    return {
      error: "Répartition personnalisée invalide."
    };
  }

  const customPlan = mixedPlan(
    share,
    "Répartition personnalisée"
  );

  const plans = {
    property: propertyPlan,
    industry: industryPlan,
    balanced: balancedPlan,
    automatic: automaticPlan,
    custom: customPlan
  };

  const best = Object.values(plans)
    .reduce((a, b) =>
      b.net > a.net ? b : a
    );

  const theoreticalMaximum =
    assets.length > 0
      ? available * assets[0].net /
        assets[0].price
      : 0n;

  return {
    capital: capital * 100n,
    reserve: safety * 100n,
    available,

    accessibleAssets: assets.length,

    plans,
    best,

    selected:
      plans[strategy] ?? automaticPlan,

    theoreticalMaximum,

    gap:
      theoreticalMaximum - best.net,

    certifiedOptimal:
      theoreticalMaximum === best.net,

    efficiency:
      theoreticalMaximum > 0n
        ? Number(best.net) /
          Number(theoreticalMaximum) * 100
        : null
  };
}

// Projection avec réinvestissement théorique.
export function projectGrowth(
  initialCapital,
  monthlyNet,
  months = 60,
  reinvestment = 100
) {
  if (
    typeof initialCapital !== "bigint" ||
    typeof monthlyNet !== "bigint" ||
    initialCapital <= 0n ||
    monthlyNet < 0n ||
    !Number.isInteger(months) ||
    months < 0 ||
    months > 1200 ||
    !Number.isInteger(reinvestment) ||
    reinvestment < 0 ||
    reinvestment > 100
  ) {
    return [];
  }

  let invested = initialCapital;
  let cash = 0n;
  let cumulativeProfit = 0n;

  const history = [];

  for (let month = 0; month <= months; month++) {
    if (month > 0) {
      const profit =
        invested * monthlyNet /
        initialCapital;

      const reinvested =
        profit * BigInt(reinvestment) / 100n;

      invested += reinvested;
      cash += profit - reinvested;
      cumulativeProfit += profit;
    }

    history.push({
      month,
      invested,
      cash,
      cumulativeProfit,

      wealth: invested + cash,

      monthlyNet:
        invested * monthlyNet /
        initialCapital
    });
  }

  return history;
}
