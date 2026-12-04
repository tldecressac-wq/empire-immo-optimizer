import { useState, useEffect, useMemo } from "react";

import {
  History as HistoryIcon,
  TrendingUp,
  Download
} from "lucide-react";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";

import {
  buildingKey,
  getBuildingHistory,
  getMarketHistoryCount
} from "../utils/marketHistory";

import {
  formatPercent
} from "../utils/calculations";

function money(value) {
  if (value == null) return "—";

  return BigInt(value)
    .toLocaleString("fr-FR") + " Ø";
}

function compact(value) {
  return Intl.NumberFormat("fr-FR", {
    notation: "compact",
    maximumSignificantDigits: 5
  }).format(value);
}

const metrics = [
  ["price", "Prix du bâtiment"],
  ["netYield", "Rendement net"],
  ["grossYield", "Rendement brut"],
  ["rent", "Loyer"],
  ["charges", "Charges"],
  ["tax", "Impôts"],
  ["net", "Revenu net"]
];

const periods = [
  ["1", "24 heures"],
  ["7", "7 jours"],
  ["30", "30 jours"],
  ["90", "90 jours"],
  ["all", "Tout"]
];

export default function History({
  personal = [],
  companies = [],
  lands = [],
  data
}) {
  const [category, setCategory] =
    useState("personal");

  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState("");
  const [metric, setMetric] = useState("price");
  const [period, setPeriod] = useState("all");
  const [history, setHistory] = useState([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const buildings = useMemo(() => {
    const source =
      category === "companies" ? companies :
      category === "lands" ? lands :
      personal;

    return source.filter(b =>
      b.nom.toLowerCase().includes(
        search.toLowerCase()
      )
    );
  }, [
    category,
    search,
    personal,
    companies,
    lands
  ]);

  const building =
    buildings.find(b =>
      buildingKey(category, b) === selected
    ) ?? buildings[0] ?? null;

  const key = building
    ? buildingKey(category, building)
    : "";

  useEffect(() => {
    let active = true;

    setHistory([]);
    setError("");

    if (!key) {
      setLoading(false);
      return;
    }

    setLoading(true);

    Promise.all([
      getBuildingHistory(key),
      getMarketHistoryCount()
    ])
      .then(([rows, total]) => {
        if (!active) return;

        setHistory(rows);
        setCount(total);
      })
      .catch(e => {
        if (active) {
          setError(
            "Historique indisponible : " +
            e.message
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [key, data]);

  const filtered = useMemo(() => {
    if (period === "all") return history;

    const limit =
      Date.now() -
      Number(period) * 86400000;

    return history.filter(row => {
      const date = new Date(
        row.date.replace(" ", "T")
      ).getTime();

      return date >= limit;
    });
  }, [history, period]);

  const chartData = filtered
    .filter(row => row[metric] != null)
    .map(row => ({
      ...row,
      value: Number(row[metric])
    }))
    .filter(row => Number.isFinite(row.value));

  const prices = filtered
    .filter(row => row.price != null)
    .map(row => BigInt(row.price));

  const minPrice = prices.length
    ? prices.reduce((a, b) => a < b ? a : b)
    : null;

  const maxPrice = prices.length
    ? prices.reduce((a, b) => a > b ? a : b)
    : null;

  const firstPrice = prices[0] ?? null;

  const lastPrice =
    prices[prices.length - 1] ?? null;

  const variation =
    firstPrice !== null &&
    firstPrice > 0n &&
    lastPrice !== null
      ? Number(lastPrice - firstPrice) /
        Number(firstPrice) * 100
      : null;

  const yields = filtered
    .map(row => row.netYield)
    .filter(value =>
      typeof value === "number" &&
      Number.isFinite(value)
    );

  const averageYield = yields.length
    ? yields.reduce((a, b) => a + b, 0) /
      yields.length
    : null;

  const bestYield = yields.length
    ? yields.reduce((a, b) => Math.max(a, b))
    : null;

  const cards = [
    ["Prix actuel", money(building?.price)],
    ["Rendement net actuel",
      formatPercent(building?.netYield)],
    ["Prix le plus bas", money(minPrice)],
    ["Prix le plus élevé", money(maxPrice)],
    ["Variation du prix",
      formatPercent(variation)],
    ["Rendement net moyen",
      formatPercent(averageYield)],
    ["Meilleur rendement enregistré",
      formatPercent(bestYield)],
    ["Relevés du bâtiment", filtered.length],
    ["Relevés du marché", count]
  ];

  function exportHistory() {
    const fields = [
      "date",
      "price",
      "rent",
      "charges",
      "tax",
      "net",
      "grossYield",
      "netYield"
    ];

    const lines = [
      fields.join(";"),
      ...filtered.map(row =>
        fields.map(field =>
          String(row[field] ?? "")
            .replace(".", ",")
        ).join(";")
      )
    ];

    const blob = new Blob(
      ["\uFEFF" + lines.join("\n")],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "historique-marche.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  return (
    <section>
      <div className="v2-heading">
        <div>
          <span className="v2-eyebrow">
            ANALYSE DU MARCHÉ
          </span>

          <h1>Historique du marché</h1>

          <p>
            Suivi des prix et des rendements
            immobiliers du Monde 8.
          </p>
        </div>

        <HistoryIcon
          size={30}
          color="#d4af65"
        />
      </div>

      <div className="v2-panel">
        <h2>Sélection du bâtiment</h2>

        <label>Catégorie</label>

        <select
          className="v2-input"
          value={category}
          onChange={e => {
            setCategory(e.target.value);
            setSelected("");
            setSearch("");
          }}
        >
          <option value="personal">
            Immobilier personnel
          </option>

          <option value="companies">
            Entreprises
          </option>

          <option value="lands">
            Terrains
          </option>
        </select>

        <label>Rechercher un bâtiment</label>

        <input
          className="v2-input"
          placeholder="Nom du bâtiment..."
          value={search}
          onChange={e =>
            setSearch(e.target.value)
          }
        />

        <label>Bâtiment</label>

        <select
          className="v2-input"
          value={key}
          onChange={e =>
            setSelected(e.target.value)
          }
        >
          {buildings.map(b => (
            <option
              key={buildingKey(category, b)}
              value={buildingKey(category, b)}
            >
              {b.nom}
            </option>
          ))}
        </select>

        <label>Indicateur à analyser</label>

        <select
          className="v2-input"
          value={metric}
          onChange={e =>
            setMetric(e.target.value)
          }
        >
          {metrics.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>

        <label>Période</label>

        <select
          className="v2-input"
          value={period}
          onChange={e =>
            setPeriod(e.target.value)
          }
        >
          {periods.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="v2-error">
          {error}
        </div>
      )}

      <div className="v2-panel">
        <h2>
          <TrendingUp size={22} />
          {" "}Statistiques du bâtiment
        </h2>

        <div className="v2-stats">
          {cards.map(([label, value]) => (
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
      </div>

      <div className="v2-panel">
        <h2>
          {metrics.find(
            m => m[0] === metric
          )?.[1]}
        </h2>

        <p>{building?.nom}</p>

        {loading ? (
          <p>Chargement de l'historique...</p>
        ) : chartData.length === 0 ? (
          <p>Aucun relevé disponible.</p>
        ) : (
          <>
            {chartData.length === 1 && (
              <p>
                Premier relevé disponible.
                Une deuxième actualisation sera
                nécessaire pour observer une évolution.
              </p>
            )}

            <div style={{
              width: "100%",
              height: 320,
              minWidth: 0
            }}>
              <ResponsiveContainer>
                <LineChart data={chartData}>
                  <CartesianGrid
                    stroke="#303136"
                    strokeDasharray="3 3"
                  />

                  <XAxis
                    dataKey="date"
                    stroke="#999"
                    tick={{ fontSize: 11 }}
                    tickFormatter={value =>
                      value.slice(5, 16)
                    }
                  />

                  <YAxis
                    stroke="#999"
                    width={85}
                    domain={["auto", "auto"]}
                    tickFormatter={value =>
                      metric.endsWith("Yield")
                        ? value.toFixed(2) + "%"
                        : compact(value)
                    }
                  />

                  <Tooltip
                    contentStyle={{
                      background: "#191a1d",
                      border: "1px solid #444",
                      borderRadius: 10,
                      color: "#fff"
                    }}
                    formatter={(value, name, item) => [
                      metric.endsWith("Yield")
                        ? formatPercent(value)
                        : money(item.payload[metric]),
                      metrics.find(
                        m => m[0] === metric
                      )?.[1]
                    ]}
                  />

                  <Line
                    type="linear"
                    dataKey="value"
                    stroke="#d4af65"
                    strokeWidth={3}
                    dot={chartData.length <= 30}
                    activeDot={{ r: 6 }}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </div>

      <div className="v2-panel">
        <h2>Historique détaillé</h2>

        <button
          className="v2-button"
          onClick={exportHistory}
          disabled={!filtered.length}
        >
          <Download size={18} />
          Exporter en CSV
        </button>

        <div
          className="v2-table-wrapper"
          style={{ marginTop: 20 }}
        >
          <table className="v2-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Prix</th>
                <th>Loyer</th>
                <th>Charges</th>
                <th>Impôts</th>
                <th>Revenu net</th>
                <th>Rendement</th>
              </tr>
            </thead>

            <tbody>
              {[...filtered].reverse().map(row => (
                <tr key={row.id}>
                  <td>{row.date}</td>
                  <td>{money(row.price)}</td>
                  <td>{money(row.rent)}</td>
                  <td>{money(row.charges)}</td>
                  <td>{money(row.tax)}</td>
                  <td>{money(row.net)}</td>
                  <td style={{ color: "#79c99e" }}>
                    {formatPercent(row.netYield)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <small>
          Données enregistrées localement.
          Rendements hors promotion.
          Revenus par période API.
        </small>
      </div>
    </section>
  );
}
