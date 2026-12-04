import {
  useState,
  useEffect,
  useMemo
} from "react";

import {
  Factory,
  Calculator,
  TrendingUp,
  RefreshCw
} from "lucide-react";

import {
  prepareFactories,
  simulateFactory,
  formatCents
} from "../utils/industrial";

import {
  formatNumber,
  formatPercent
} from "../utils/calculations";

import IndustrialPortfolio from "./IndustrialPortfolio";

import IndustrialStocks from "./IndustrialStocks";

import IndustrialOptimizer from "./IndustrialOptimizer";

export default function Industry({
  budget = "",
  setBudget
}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [material, setMaterial] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("yield");

  const [productivity, setProductivity] =
    useState("100");

  const [soldPercent, setSoldPercent] =
    useState("100");

  const [saleFee, setSaleFee] =
    useState("0");

  const [costMultiplier, setCostMultiplier] =
    useState("1");

  const [extraCost, setExtraCost] =
    useState("0");

  const [selected, setSelected] =
    useState("");

  const [quantity, setQuantity] =
    useState("1");

  const [customPrice, setCustomPrice] =
    useState("");

  async function refresh() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        "/api/materials",
        {
          signal: AbortSignal.timeout(40000)
        }
      );

      if (!response.ok) {
        throw new Error("API indisponible");
      }

      const result = await response.json();

      if (
        !Array.isArray(result.usines) ||
        !Array.isArray(result.materiaux)
      ) {
        throw new Error("Données API invalides");
      }

      setData(result);

    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();

    const timer = setInterval(
      refresh,
      4 * 60 * 60 * 1000
    );

    return () => clearInterval(timer);
  }, []);

  const options = useMemo(() => ({
    productivity,
    soldPercent,
    saleFee,
    costMultiplier,
    extraCost
  }), [
    productivity,
    soldPercent,
    saleFee,
    costMultiplier,
    extraCost
  ]);

  const factories = useMemo(
    () => prepareFactories(data, options),
    [data, options]
  );

  const materials = [
    ...new Set(factories.map(f => f.material))
  ];

  const filtered = useMemo(() => {
    const rows = factories.filter(f =>
      (
        material === "all" ||
        f.material === material
      ) &&
      f.name.toLowerCase().includes(
        search.toLowerCase()
      )
    );

    return rows.sort((a, b) => {
      if (sort === "net") {
        return a.net > b.net ? -1 :
          a.net < b.net ? 1 : 0;
      }

      if (sort === "price") {
        return a.price > b.price ? -1 :
          a.price < b.price ? 1 : 0;
      }

      if (sort === "production") {
        return a.production > b.production ? -1 :
          a.production < b.production ? 1 : 0;
      }

      const left = a.net * b.price;
      const right = b.net * a.price;

      return left > right ? -1 :
        left < right ? 1 : 0;
    });
  }, [factories, material, search, sort]);

  const best = factories[0] ?? null;

  const selectedFactory =
    factories.find(f => f.name === selected)
    ?? best;

  const simulationFactory = useMemo(() => {
    if (!selectedFactory) return null;

    if (!customPrice.trim()) {
      return selectedFactory;
    }

    return prepareFactories(data, {
      ...options,
      salePrice: customPrice
    }).find(
      f => f.name === selectedFactory.name
    ) ?? null;

  }, [
    selectedFactory,
    customPrice,
    data,
    options
  ]);

  const simulation = simulateFactory(
    simulationFactory,
    quantity,
    budget
  );

  const maximum = simulateFactory(
    simulationFactory,
    "1",
    budget
  );

  const cards = simulation ? [
    ["Capital investi",
      formatCents(simulation.investment)],

    ["Capital restant",
      formatCents(simulation.remaining)],

    ["Production mensuelle",
      formatNumber(simulation.production) +
      " " + simulationFactory.unit],

    ["Production vendue",
      formatNumber(simulation.soldProduction) +
      " " + simulationFactory.unit],

    ["Production invendue",
      formatNumber(simulation.unsoldProduction) +
      " " + simulationFactory.unit],

    ["Chiffre d'affaires",
      formatCents(simulation.revenue)],

    ["Charges",
      formatCents(simulation.charges)],

    ["Impôts",
      formatCents(simulation.tax)],

    ["Frais de vente",
      formatCents(simulation.sellingCosts)],

    ["Coûts totaux",
      formatCents(simulation.totalCosts)],

    ["Bénéfice mensuel estimé",
      formatCents(simulation.net)],

    ["Rentabilité nette",
      formatPercent(simulation.netYield)],

    ["Amortissement",
      simulation.payback !== null
        ? simulation.payback.toFixed(2) +
          " mois de jeu"
        : "—"],

    ["Nombre maximal achetable",
      formatNumber(simulation.maxQuantity)]
  ] : [];

  return (
    <section>
      <div className="v2-heading">
        <div>
          <span className="v2-eyebrow">
            GESTION INDUSTRIELLE
          </span>

          <h1>Industrie</h1>

          <p>
            Analyse et optimisation de la
            production de matières premières.
          </p>
        </div>

        <Factory
          size={30}
          color="#d4af65"
        />
      </div>

      <div className="v2-panel">
        <button
          className="v2-button"
          onClick={refresh}
          disabled={loading}
        >
          <RefreshCw size={18} />
          Actualiser les données
        </button>

        <p>
          Dernière mise à jour :
          {" "}{data?.mise_a_jour ?? "—"}
        </p>

        {loading && <p>Chargement...</p>}

        {error && (
          <div className="v2-error">
            {error}
          </div>
        )}
      </div>

      <div className="v2-stats">
        {[
          ["Types d'usines", factories.length],
          ["Matériaux", materials.length],
          ["Meilleure usine", best?.name ?? "—"],
          ["Meilleur rendement",
            formatPercent(best?.netYield)]
        ].map(([label, value]) => (
          <div
            className="v2-stat"
            key={label}
            style={{ minWidth: 0 }}
          >
            <span>{label}</span>

            <strong style={{
              color: "#d4af65",
              overflowWrap: "anywhere"
            }}>
              {value}
            </strong>
          </div>
        ))}
      </div>

      <div className="v2-panel">
        <h2>Hypothèses de production</h2>

        {[
          ["Productivité (%)",
            productivity, setProductivity],

          ["Production vendue (%)",
            soldPercent, setSoldPercent],

          ["Frais de vente (%)",
            saleFee, setSaleFee],

          ["Multiplicateur mensuel des charges et impôts",
            costMultiplier, setCostMultiplier],

          ["Coûts supplémentaires mensuels par usine (Ø)",
            extraCost, setExtraCost]
        ].map(([label, value, setter]) => (
          <div key={label} style={{
            marginBottom: 15
          }}>
            <label>{label}</label>

            <input
              className="v2-input"
              inputMode="decimal"
              value={value}
              onChange={e =>
                setter(e.target.value)
              }
            />
          </div>
        ))}

        <button
          className="v2-button"
          onClick={() => {
            setProductivity("100");
            setSoldPercent("100");
            setSaleFee("0");
            setCostMultiplier("1");
            setExtraCost("0");
          }}
        >
          Réinitialiser les paramètres
        </button>

        <p>
          Les charges et impôts sont supposés
          mensuels par défaut.
        </p>

        {data && factories.length !==
          data.usines.length && (
          <div className="v2-error">
            Certaines données ou hypothèses
            sont invalides. Vérifie les paramètres.
          </div>
        )}
      </div>

      <div className="v2-panel">
        <h2>
          <TrendingUp size={22} />
          {" "}Classement des usines
        </h2>

        <label>Matériau</label>

        <select
          className="v2-input"
          value={material}
          onChange={e =>
            setMaterial(e.target.value)
          }
        >
          <option value="all">
            Tous les matériaux
          </option>

          {materials.map(m => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

        <label>Recherche</label>

        <input
          className="v2-input"
          placeholder="Nom de l'usine..."
          value={search}
          onChange={e =>
            setSearch(e.target.value)
          }
        />

        <label>Classement par</label>

        <select
          className="v2-input"
          value={sort}
          onChange={e =>
            setSort(e.target.value)
          }
        >
          <option value="yield">
            Rentabilité nette
          </option>

          <option value="net">
            Bénéfice net
          </option>

          <option value="price">
            Prix d'achat
          </option>

          <option value="production">
            Volume de production
          </option>
        </select>

        <div
          className="v2-table-wrapper"
          style={{ marginTop: 20 }}
        >
          <table className="v2-table">
            <thead>
              <tr>
                <th>Rang</th>
                <th>Usine</th>
                <th>Matériau</th>
                <th>Prix d'achat</th>
                <th>Production</th>
                <th>Prix de vente</th>
                <th>Chiffre d'affaires</th>
                <th>Charges</th>
                <th>Impôts</th>
                <th>Bénéfice estimé</th>
                <th>Rentabilité</th>
                <th>Amortissement</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map((f, i) => (
                <tr key={f.name}>
                  <td>{i + 1}</td>
                  <td>{f.name}</td>
                  <td>{f.material}</td>
                  <td>{formatCents(f.price)}</td>

                  <td>
                    {formatNumber(f.production)}
                    {" "}{f.unit}
                  </td>

                  <td>
                    {formatCents(f.salePrice)}
                  </td>

                  <td>
                    {formatCents(f.revenue)}
                  </td>

                  <td>
                    {formatCents(f.charges)}
                  </td>

                  <td>
                    {formatCents(f.tax)}
                  </td>

                  <td style={{
                    color: f.net >= 0n
                      ? "#79c99e"
                      : "#ef7777"
                  }}>
                    {formatCents(f.net)}
                  </td>

                  <td style={{
                    color: f.net >= 0n
                      ? "#79c99e"
                      : "#ef7777"
                  }}>
                    {formatPercent(f.netYield)}
                  </td>

                  <td>
                    {f.payback !== null
                      ? f.payback.toFixed(2) +
                        " mois"
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <small>
          Rentabilité estimée à partir des prix
          des matériaux fournis par l'API.
          Les ventes ne sont pas garanties.
        </small>
      </div>

      <div className="v2-panel">
        <h2>
          <Calculator size={22} />
          {" "}Simulateur industriel
        </h2>

        <label>Capital disponible (Ø)</label>

        <input
          className="v2-input"
          inputMode="numeric"
          value={budget}
          onChange={e =>
            setBudget(e.target.value)
          }
        />

        <label>Usine sélectionnée</label>

        <select
          className="v2-input"
          value={selectedFactory?.name ?? ""}
          onChange={e => {
            setSelected(e.target.value);
            setCustomPrice("");
          }}
        >
          {factories.map(f => (
            <option key={f.name} value={f.name}>
              {f.name}
            </option>
          ))}
        </select>

        <label>
          Prix de vente personnalisé (Ø)
        </label>

        <input
          className="v2-input"
          inputMode="decimal"
          placeholder={
            selectedFactory
              ? formatCents(
                  selectedFactory.salePrice
                )
              : "Prix API automatique"
          }
          value={customPrice}
          onChange={e =>
            setCustomPrice(e.target.value)
          }
        />

        <label>Nombre d'usines</label>

        <input
          className="v2-input"
          inputMode="numeric"
          value={quantity}
          onChange={e =>
            setQuantity(e.target.value)
          }
        />

        <button
          className="v2-button"
          disabled={!maximum}
          onClick={() => {
            if (maximum) {
              setQuantity(
                maximum.maxQuantity.toString()
              );
            }
          }}
        >
          Investir tout le capital
        </button>

        {!simulation && (
          <p>
            Vérifie le capital, la quantité
            et les paramètres de simulation.
          </p>
        )}

        {simulation && !simulation.affordable && (
          <div className="v2-error">
            Capital insuffisant pour cet achat.
          </div>
        )}

        {simulationFactory && (
          <div className="v2-panel">
            <p>
              Coût de production unitaire :
              {" "}
              {formatCents(
                simulationFactory.productionCost
              )}
            </p>

            <p>
              Prix de vente minimal rentable :
              {" "}
              {formatCents(
                simulationFactory.breakEvenPrice
              )}
            </p>
          </div>
        )}

        <div
          className="v2-stats"
          style={{ marginTop: 20 }}
        >
          {cards.map(([label, value]) => (
            <div
              className="v2-stat"
              key={label}
              style={{ minWidth: 0 }}
            >
              <span>{label}</span>

              <strong style={{
                overflowWrap: "anywhere",
                color:
                  label === "Bénéfice mensuel estimé" ||
                  label === "Rentabilité nette"
                    ? simulation.net >= 0n
                      ? "#79c99e"
                      : "#ef7777"
                    : "#d4af65"
              }}>
                {value}
              </strong>
            </div>
          ))}
        </div>

        <small>
          Simulation sans limitation de stock.
          Aucun achat réel effectué.
          Les périodes correspondent aux mois
          du jeu et non aux mois calendaires.
        </small>
            </div>

      <IndustrialPortfolio factories={factories} />

<IndustrialStocks market={data?.materiaux ?? []} />

<IndustrialOptimizer
  factories={factories}
  budget={budget}
/>

    </section>
  );
}
