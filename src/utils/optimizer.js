import { toBigInt } from "./calculations";

function compareYield(a, b) {
  const left = a.net * b.price;
  const right = b.net * a.price;

  return left > right ? -1 :
    left < right ? 1 : 0;
}

export function optimizeCapital(
  buildings,
  budget,
  options = {}
) {
  const capital = toBigInt(budget);

  const minPrice = toBigInt(
    options.minPrice ?? "1000000"
  );

  const reservePercent = Number(
    options.reservePercent ?? 0
  );

  if (
    capital === null ||
    capital <= 0n ||
    minPrice === null ||
    minPrice < 0n ||
    !Number.isFinite(reservePercent) ||
    reservePercent < 0 ||
    reservePercent > 100
  ) {
    return null;
  }

  const reserve =
    capital *
    BigInt(Math.round(reservePercent * 100))
    / 10000n;

  const available = capital - reserve;

  const candidates = buildings
    .filter(b =>
      typeof b.price === "bigint" &&
      typeof b.net === "bigint" &&
      b.price > 0n &&
      b.price >= minPrice &&
      b.price <= available &&
      b.net > 0n
    )
    .sort(compareYield);

  function simulate(first, reduction = 0n) {
    let remaining = available;
    let totalNet = 0n;
    let totalQuantity = 0n;

    const purchases = new Map();

    function buy(building, quantity) {
      if (quantity <= 0n) return;

      const cost = building.price * quantity;
      const net = building.net * quantity;

      if (cost > remaining) return;

      remaining -= cost;
      totalNet += net;
      totalQuantity += quantity;

      const previous = purchases.get(building);

      purchases.set(building, {
        name: building.nom,
        price: building.price,
        quantity:
          (previous?.quantity ?? 0n) + quantity,
        cost:
          (previous?.cost ?? 0n) + cost,
        net:
          (previous?.net ?? 0n) + net,
        netYield:
          Number(building.net) /
          Number(building.price) * 100
      });
    }

    if (first) {
      const quantity =
        remaining / first.price - reduction;

      buy(first, quantity);

      for (const building of candidates) {
        if (building === first) continue;

        buy(
          building,
          remaining / building.price
        );
      }

      buy(first, remaining / first.price);

    } else {
      for (const building of candidates) {
        buy(
          building,
          remaining / building.price
        );
      }
    }

    const invested = available - remaining;

    const yieldRate = invested > 0n
      ? Number(totalNet) /
        Number(invested) * 100
      : null;

    return {
      capital,
      reserve,
      available,
      invested,
      remaining: remaining + reserve,
      unusedCapital: remaining,
      totalNet,
      totalQuantity,
      yieldRate,
      purchases: [...purchases.values()]
        .sort((a, b) =>
          a.cost > b.cost ? -1 :
          a.cost < b.cost ? 1 : 0
        )
    };
  }

  let best = simulate(null);
  let testedStrategies = 1;

  function evaluate(strategy) {
    testedStrategies++;

    if (
      strategy.totalNet > best.totalNet ||
      (
        strategy.totalNet === best.totalNet &&
        strategy.remaining > best.remaining
      )
    ) {
      best = strategy;
    }
  }

  for (const building of candidates) {
    const maximum = available / building.price;

    const reductions = [
      0n,
      1n,
      2n,
      5n,
      10n,
      20n,
      50n,
      maximum / 10n,
      maximum / 4n,
      maximum / 2n
    ];

    for (const reduction of new Set(reductions)) {
      if (reduction > maximum) continue;

      evaluate(
        simulate(building, reduction)
      );
    }
  }

  const theoreticalMaxNet =
    candidates.length > 0
      ? available * candidates[0].net /
        candidates[0].price
      : 0n;

  const efficiency = theoreticalMaxNet > 0n
    ? Number(best.totalNet) /
      Number(theoreticalMaxNet) * 100
    : null;

  return {
    ...best,
    testedStrategies,
    eligibleBuildings: candidates.length,
    theoreticalMaxNet,
    efficiency,
    optimalityGap:
      theoreticalMaxNet - best.totalNet,
    bestBuilding: candidates[0]?.nom ?? null
  };
}
