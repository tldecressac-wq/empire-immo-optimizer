import { useState, useMemo } from "react";

import {
  Target,
  Calculator,
  Download,
  TrendingUp
} from "lucide-react";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from "recharts";

import {
  optimizeGlobal,
  projectGrowth
} from "../utils/globalOptimizer";

import {
  formatCents
} from "../utils/industrial";

import {
  formatNumber,
  formatPercent
} from "../utils/calculations";

const strategies = [
  ["automatic", "Rentabilité maximale automatique"],
  ["property", "100 % immobilier"],
  ["industry", "100 % industrie"],
  ["balanced", "Répartition équilibrée"],
  ["custom", "Répartition personnalisée"]
];

export default function GlobalStrategy({
  personal = [],
  companies = [],
  factories = [],
  budget = ""
}) {
  const [reserve, setReserve] = useState("0");
  const [strategy, setStrategy] = useState("automatic");
  const [industryShare, setIndustryShare] = useState(50);
  const [minPrice, setMinPrice] = useState("1000000");
  const [periods, setPeriods] = useState("1");
  const [months, setMonths] = useState(12);
  const [reinvestment, setReinvestment] = useState(100);
  const [configuration, setConfiguration] = useState(null);

  const result = useMemo(() => {
    if (!configuration) return null;

    return optimizeGlobal({
      personal,
      companies,
      factories,
      budget,
      ...configuration
    });
  }, [
    personal,
    companies,
    factories,
    budget,
    configuration
  ]);

  const plan =
    result && !result.error
      ? strategy === "automatic"
        ? result.best
        : result.plans[strategy]
      : null;

  const history = useMemo(() => {
    if (!plan) return [];

    return projectGrowth(
      plan.invested,
      plan.net,
      months,
      reinvestment
    );
  }, [plan, months, reinvestment]);

  const final = history.at(-1);

  const chartData = history.map(row => ({
    month: row.month,
    wealth: Number(
      row.wealth + plan.remaining
    ) / 100,
    invested: Number(row.invested) / 100,
    cash: Number(
      row.cash + plan.remaining
    ) / 100
  }));

  function calculate() {
    setConfiguration({
      reserve,
      strategy,
      industryShare,
      minPropertyPrice: minPrice,
      propertyPeriodsPerMonth: periods
    });
  }

  function exportPlan() {
    if (!plan) return;

    const lines = [
      "Actif;Categorie;Quantite;" +
      "Prix unitaire;Capital investi;" +
      "Benefice mensuel;Rendement",

      ...plan.rows.map(row => [
        row.name,
        row.category,
        row.quantity.toString(),
        formatCents(row.price),
        formatCents(row.invested),
        formatCents(row.totalNet),
        formatPercent(row.netYield)
      ].join(";"))
    ];

    const blob = new Blob(
      ["\uFEFF" + lines.join("\n")],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "strategie-globale.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(
      () => URL.revokeObjectURL(url),
      1000
    );
  }

  function renderCards(cards) {
    return (
      <div className="v2-stats">
        {cards.map(([label, value, positive]) => (
          <div
            className="v2-stat"
            key={label}
            style={{ minWidth: 0 }}
          >
            <span>{label}</span>

            <strong style={{
              overflowWrap: "anywhere",
              color: positive
                ? "#79c99e"
                : "#d4af65"
            }}>
              {value}
            </strong>
          </div>
        ))}
      </div>
    );
  }

  const industrialPercent =
    plan && plan.invested > 0n
      ? Number(plan.industrialInvestment) /
        Number(plan.invested) * 100
      : 0;

  const compact = value =>
    Number(value).toLocaleString("fr-FR", {
      notation: "compact",
      maximumFractionDigits: 2
    });

  return (
    <div>
      <div className="v2-heading">
        <h1>Stratégie globale</h1>

        <p>
          Optimisation de tes investissements
          immobiliers et industriels.
        </p>
      </div>

      {renderCards([
        [
          "Types de biens personnels",
          personal.length
        ],
        [
          "Types de biens professionnels",
          companies.length
        ],
        [
          "Types d'usines",
          factories.length
        ],
        [
          "Capital disponible",
          budget + " Ø"
        ]
      ])}

      <div className="v2-panel">
        <h2>
          <Target size={22} />
          {" "}Configuration stratégique
        </h2>

        <label>Capital disponible (Ø)</label>

        <input
          className="v2-input"
          value={budget}
          readOnly
        />

        <label>Réserve financière (Ø)</label>

        <input
          className="v2-input"
          inputMode="numeric"
          value={reserve}
          onChange={e =>
            setReserve(e.target.value)
          }
        />

        <label>Stratégie d'investissement</label>

        <select
          className="v2-input"
          value={strategy}
          onChange={e =>
            setStrategy(e.target.value)
          }
        >
          {strategies.map(([key, name]) => (
            <option key={key} value={key}>
              {name}
            </option>
          ))}
        </select>

        {strategy === "custom" && (
          <>
            <label>
              Part du budget industriel :
              {" "}{industryShare} %
            </label>

            <input
              type="range"
              min="0"
              max="100"
              value={industryShare}
              style={{ width: "100%" }}
              onChange={e =>
                setIndustryShare(
                  Number(e.target.value)
                )
              }
            />

            <p>
              Immobilier : {100 - industryShare} %
              {" — "}
              Industrie : {industryShare} %
            </p>
          </>
        )}

        <label>
          Prix immobilier minimum (Ø)
        </label>

        <input
          className="v2-input"
          inputMode="numeric"
          value={minPrice}
          onChange={e =>
            setMinPrice(e.target.value)
          }
        />

        <label>
          Périodes de revenus immobiliers
          par mois de jeu
        </label>

        <input
          className="v2-input"
          type="number"
          min="1"
          step="1"
          value={periods}
          onChange={e =>
            setPeriods(e.target.value)
          }
        />

        <p>
          La correspondance entre les périodes
          immobilières et industrielles reste
          à confirmer. La valeur 1 est une
          hypothèse de simulation.
        </p>

        {!factories.length && (
          <div className="v2-error">
            Données industrielles indisponibles.
            La comparaison globale nécessite
            le catalogue des usines.
          </div>
        )}

        <button
          className="v2-button"
          style={{ marginTop: 20 }}
          disabled={!factories.length}
          onClick={calculate}
        >
          <Calculator size={18} />
          Calculer les stratégies
        </button>

        <p>
          Recalcule après chaque modification
          des paramètres financiers.
        </p>
      </div>

      {result?.error && (
        <div className="v2-error">
          {result.error}
        </div>
      )}

      {plan && (
        <>
          <div className="v2-panel">
            <h2>Comparaison des stratégies</h2>

            <p>
              Meilleure stratégie testée :
              {" "}{result.best.name}
            </p>

            <div className="v2-table-wrapper">
              <table className="v2-table">
                <thead>
                  <tr>
                    <th>Stratégie</th>
                    <th>Capital investi</th>
                    <th>Bénéfice mensuel</th>
                    <th>Rendement</th>
                    <th>Amortissement</th>
                  </tr>
                </thead>

                <tbody>
                  {Object.entries(result.plans)
                    .map(([key, row]) => (
                      <tr
                        key={key}
                        style={{
                          background:
                            row === result.best
                              ? "#24382e"
                              : undefined
                        }}
                      >
                        <td>{row.name}</td>

                        <td>
                          {formatCents(row.invested)}
                        </td>

                        <td style={{
                          color: "#79c99e"
                        }}>
                          {formatCents(row.net)}
                        </td>

                        <td>
                          {formatPercent(row.netYield)}
                        </td>

                        <td>
                          {row.payback === null
                            ? "—"
                            : row.payback.toFixed(2)
                              + " mois"}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="v2-panel">
            <h2>Résultats de la stratégie sélectionnée</h2>

            <p>{plan.name}</p>

            {renderCards([
              [
                "Capital disponible",
                formatCents(result.capital)
              ],
              [
                "Réserve financière",
                formatCents(result.reserve)
              ],
              [
                "Capital investi",
                formatCents(plan.invested)
              ],
              [
                "Capital restant",
                formatCents(plan.remaining)
              ],
              [
                "Investissement immobilier",
                formatCents(plan.propertyInvestment)
              ],
              [
                "Investissement industriel",
                formatCents(plan.industrialInvestment)
              ],
              [
                "Revenus immobiliers",
                formatCents(plan.propertyNet),
                true
              ],
              [
                "Bénéfices industriels",
                formatCents(plan.industrialNet),
                true
              ],
              [
                "Bénéfice mensuel total",
                formatCents(plan.net),
                true
              ],
              [
                "Rendement global",
                formatPercent(plan.netYield),
                true
              ],
              [
                "Amortissement théorique",
                plan.payback === null
                  ? "—"
                  : plan.payback.toFixed(2)
                    + " mois de jeu"
              ],
              [
                "Stratégies testées pour ce plan",
                formatNumber(plan.testedStrategies)
              ]
            ])}
          </div>

          <div className="v2-panel">
            <h2>Répartition du capital investi</h2>

            {plan.invested > 0n ? (
              <>
                <div style={{
                  display: "flex",
                  height: 28,
                  borderRadius: 10,
                  overflow: "hidden",
                  margin: "20px 0"
                }}>
                  <div style={{
                    width:
                      (100 - industrialPercent) + "%",
                    background: "#d4af65"
                  }} />

                  <div style={{
                    width: industrialPercent + "%",
                    background: "#79c99e"
                  }} />
                </div>

                <p style={{ color: "#d4af65" }}>
                  Immobilier :
                  {" "}
                  {(100 - industrialPercent)
                    .toFixed(3)} %
                </p>

                <p style={{ color: "#79c99e" }}>
                  Industrie :
                  {" "}
                  {industrialPercent.toFixed(3)} %
                </p>
              </>
            ) : (
              <p>Aucun actif accessible.</p>
            )}
          </div>

          <div className="v2-panel">
            <h2>Efficacité de la meilleure stratégie</h2>

            {renderCards([
              [
                "Actifs accessibles",
                result.accessibleAssets
              ],
              [
                "Plafond théorique",
                formatCents(
                  result.theoreticalMaximum
                )
              ],
              [
                "Écart au plafond",
                formatCents(result.gap)
              ],
              [
                "Efficacité",
                result.efficiency === null
                  ? "—"
                  : result.certifiedOptimal
                    ? "100 %"
                    : result.efficiency >= 99.999
                      ? "> 99,999 %"
                      : formatPercent(
                          result.efficiency
                        ),
                true
              ]
            ])}

            <p>
              {result.certifiedOptimal
                ? "Plafond théorique atteint."
                : "Meilleure combinaison testée, " +
                  "sans garantie d'optimalité exacte."}
            </p>
          </div>

          <div className="v2-panel">
            <h2>
              Plan d'investissement recommandé
            </h2>

            <button
              className="v2-button"
              onClick={exportPlan}
              style={{ marginBottom: 20 }}
            >
              <Download size={18} />
              Exporter le plan CSV
            </button>

            <div className="v2-table-wrapper">
              <table className="v2-table">
                <thead>
                  <tr>
                    <th>Actif</th>
                    <th>Catégorie</th>
                    <th>Quantité</th>
                    <th>Prix unitaire</th>
                    <th>Capital investi</th>
                    <th>Bénéfice mensuel</th>
                    <th>Rendement</th>
                  </tr>
                </thead>

                <tbody>
                  {plan.rows.map((row, i) => (
                    <tr key={i}>
                      <td>{row.name}</td>
                      <td>{row.category}</td>

                      <td>
                        {formatNumber(row.quantity)}
                      </td>

                      <td>
                        {formatCents(row.price)}
                      </td>

                      <td>
                        {formatCents(row.invested)}
                      </td>

                      <td style={{
                        color: "#79c99e"
                      }}>
                        {formatCents(row.totalNet)}
                      </td>

                      <td>
                        {formatPercent(row.netYield)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="v2-panel">
            <h2>
              <TrendingUp size={22} />
              {" "}Projection de croissance
            </h2>

            <label>Durée en mois de jeu</label>

            <select
              className="v2-input"
              value={months}
              onChange={e =>
                setMonths(Number(e.target.value))
              }
            >
              {[1, 3, 6, 12, 24, 60, 120]
                .map(n => (
                  <option key={n} value={n}>
                    {n} mois
                  </option>
                ))}
            </select>

            <label>
              Bénéfices réinvestis :
              {" "}{reinvestment} %
            </label>

            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={reinvestment}
              style={{ width: "100%" }}
              onChange={e =>
                setReinvestment(
                  Number(e.target.value)
                )
              }
            />

            {final && (
              <>
                {renderCards([
                  [
                    "Capital initial",
                    formatCents(result.capital)
                  ],
                  [
                    "Fortune finale théorique",
                    formatCents(
                      final.wealth + plan.remaining
                    ),
                    true
                  ],
                  [
                    "Capital investi final",
                    formatCents(final.invested)
                  ],
                  [
                    "Liquidités accumulées",
                    formatCents(
                      final.cash + plan.remaining
                    )
                  ],
                  [
                    "Bénéfices cumulés",
                    formatCents(
                      final.cumulativeProfit
                    ),
                    true
                  ],
                  [
                    "Bénéfice mensuel futur",
                    formatCents(final.monthlyNet),
                    true
                  ],
                  [
                    "Multiplication du capital",
                    "×" + (
                      Number(
                        final.wealth + plan.remaining
                      ) / Number(result.capital)
                    ).toFixed(2)
                  ],
                  [
                    "Durée de simulation",
                    months + " mois de jeu"
                  ]
                ])}

                <div style={{
                  width: "100%",
                  height: 350,
                  marginTop: 30
                }}>
                  <ResponsiveContainer>
                    <LineChart data={chartData}>
                      <CartesianGrid
                        stroke="#303136"
                        strokeDasharray="3 3"
                      />

                      <XAxis
                        dataKey="month"
                        stroke="#a0a0a0"
                        tickFormatter={v => "M" + v}
                      />

                      <YAxis
                        stroke="#a0a0a0"
                        tickFormatter={compact}
                        width={90}
                      />

                      <Tooltip
                        contentStyle={{
                          background: "#1c1d20",
                          border: "1px solid #303136",
                          borderRadius: 10
                        }}
                        formatter={v =>
                          compact(v) + " Ø"
                        }
                        labelFormatter={v =>
                          "Mois " + v
                        }
                      />

                      <Line
                        type="monotone"
                        dataKey="wealth"
                        name="Fortune totale"
                        stroke="#79c99e"
                        strokeWidth={3}
                        dot={false}
                      />

                      <Line
                        type="monotone"
                        dataKey="invested"
                        name="Capital investi"
                        stroke="#d4af65"
                        strokeWidth={2}
                        dot={false}
                      />

                      <Line
                        type="monotone"
                        dataKey="cash"
                        name="Liquidités"
                        stroke="#75a9e8"
                        strokeWidth={2}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 20,
                  marginTop: 15
                }}>
                  <span style={{ color: "#79c99e" }}>
                    ● Fortune totale
                  </span>

                  <span style={{ color: "#d4af65" }}>
                    ● Capital investi
                  </span>

                  <span style={{ color: "#75a9e8" }}>
                    ● Liquidités
                  </span>
                </div>
              </>
            )}

            <p>
              Projection théorique à rendement
              constant. Les réserves restent
              disponibles et ne produisent pas
              de revenus. Le patrimoine déjà
              possédé n'est pas inclus.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
