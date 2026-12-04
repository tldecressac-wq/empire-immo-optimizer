import { useState, useMemo } from "react";

import {
  Target,
  Calculator,
  Download
} from "lucide-react";

import {
  optimizeIndustry
} from "../utils/industrialOptimizer";

import {
  formatCents
} from "../utils/industrial";

import {
  formatNumber,
  formatPercent
} from "../utils/calculations";

export default function IndustrialOptimizer({
  factories = [],
  budget = ""
}) {
  const [reserve, setReserve] = useState("0");
  const [minPrice, setMinPrice] = useState("0");
  const [material, setMaterial] = useState("all");
  const [configuration, setConfiguration] =
    useState(null);

  const materials = [
    ...new Set(
      factories.map(f => f.material)
    )
  ].filter(Boolean);

  const result = useMemo(() => {
    if (!configuration) return null;

    return optimizeIndustry(
      factories,
      budget,
      configuration
    );
  }, [factories, budget, configuration]);

  function optimize() {
    setConfiguration({
      reserve,
      minPrice,
      material
    });
  }

  function exportPlan() {
    if (!result || result.error) return;

    const lines = [
      "Usine;Materiau;Quantite;" +
      "Prix unitaire;Capital investi;" +
      "Production mensuelle;" +
      "Production vendue;" +
      "Chiffre affaires;Couts;" +
      "Benefice net;Rendement",

      ...result.rows.map(row => [
        row.name,
        row.material,
        row.quantity.toString(),
        formatCents(row.price),
        formatCents(row.invested),
        row.production.toString(),
        row.soldProduction.toString(),
        formatCents(row.revenue),
        formatCents(row.totalCosts),
        formatCents(row.net),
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
    link.download =
      "plan-investissement-industriel.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(
      () => URL.revokeObjectURL(url),
      1000
    );
  }

  const cards =
    result && !result.error
      ? [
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
            formatCents(result.invested)
          ],
          [
            "Capital restant",
            formatCents(result.totalRemaining)
          ],
          [
            "Usines achetables",
            formatNumber(result.quantity)
          ],
          [
            "Chiffre d'affaires mensuel",
            formatCents(result.revenue)
          ],
          [
            "Charges mensuelles",
            formatCents(result.charges)
          ],
          [
            "Impôts mensuels",
            formatCents(result.tax)
          ],
          [
            "Frais de vente",
            formatCents(result.sellingCosts)
          ],
          [
            "Coûts supplémentaires",
            formatCents(result.extraCost)
          ],
          [
            "Coûts totaux",
            formatCents(result.totalCosts)
          ],
          [
            "Bénéfice mensuel supplémentaire",
            formatCents(result.net),
            true
          ],
          [
            "Rendement net",
            formatPercent(result.netYield),
            true
          ],
          [
            "Amortissement théorique",
            result.payback === null
              ? "—"
              : result.payback.toFixed(2) +
                " mois de jeu"
          ],
          [
            "Stratégies testées",
            formatNumber(result.testedStrategies)
          ],
          [
            "Types d'usines accessibles",
            result.accessibleFactories
          ],
          [
            "Plafond théorique de bénéfice",
            formatCents(
              result.theoreticalMaximum
            )
          ],
          [
            "Écart au plafond théorique",
            formatCents(result.gap)
          ]
        ]
      : [];

  return (
    <div>
      <div className="v2-panel">
        <h2>
          <Target size={22} />
          {" "}Optimiseur industriel automatique
        </h2>

        <p>
          Recherche de la combinaison d'usines
          maximisant le bénéfice mensuel
          selon ton capital et les hypothèses
          de production actuelles.
        </p>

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

        <label>Prix minimum par usine (Ø)</label>

        <input
          className="v2-input"
          inputMode="numeric"
          value={minPrice}
          onChange={e =>
            setMinPrice(e.target.value)
          }
        />

        <label>Matériau à privilégier</label>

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

          {materials.map(name => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>

        <button
          className="v2-button"
          style={{ marginTop: 20 }}
          onClick={optimize}
          disabled={!factories.length}
        >
          <Calculator size={18} />
          Optimiser mon capital industriel
        </button>

        <p>
          Sans promotion ni limitation de stock.
          Les hypothèses de productivité,
          de vente et de coûts sont celles
          du module Industrie.
        </p>
      </div>

      {result?.error && (
        <div className="v2-error">
          {result.error}
        </div>
      )}

      {result && !result.error && (
        <>
          <div className="v2-panel">
            <h2>
              Résultats de l'optimisation
            </h2>

            <div className="v2-stats">
              {cards.map(
                ([label, value, positive]) => (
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
                )
              )}
            </div>
          </div>

          <div className="v2-panel">
            <h2>Efficacité de la stratégie</h2>

            <strong style={{
              color: "#79c99e",
              fontSize: 32
            }}>
              {result.certifiedOptimal
                ? "100 %"
                : result.efficiency >= 99.999
                  ? "> 99,999 %"
                  : formatPercent(
                      result.efficiency
                    )}
            </strong>

            <div style={{
              height: 14,
              borderRadius: 10,
              background: "#303136",
              overflow: "hidden",
              marginTop: 15
            }}>
              <div style={{
                height: "100%",
                width:
                  Math.min(
                    100,
                    result.efficiency ?? 0
                  ) + "%",
                background: "#79c99e"
              }} />
            </div>

            <p>
              Meilleur rendement unitaire :
              {" "}{result.bestFactory}
            </p>

            <p>
              {result.certifiedOptimal
                ? "Optimum mathématique atteint."
                : "Meilleure stratégie testée. " +
                  "L'optimum exact n'est pas garanti."}
            </p>
          </div>

          <div className="v2-panel">
            <h2>
              Répartition du capital industriel
            </h2>

            {result.rows.map(row => {
              const share =
                result.invested > 0n
                  ? Number(row.invested) /
                    Number(result.invested) *
                    100
                  : 0;

              return (
                <div
                  key={row.name}
                  style={{ marginBottom: 25 }}
                >
                  <p>{row.name}</p>

                  <strong style={{
                    color: "#d4af65"
                  }}>
                    {share > 0 && share < 0.001
                      ? "< 0,001 %"
                      : share.toFixed(3) + " %"}
                  </strong>

                  <div style={{
                    height: 12,
                    background: "#303136",
                    borderRadius: 10,
                    overflow: "hidden",
                    marginTop: 8
                  }}>
                    <div style={{
                      height: "100%",
                      width: share + "%",
                      background: "#d4af65"
                    }} />
                  </div>

                  <small>
                    {formatNumber(row.quantity)}
                    {" "}usines —
                    {" "}
                    {formatCents(row.invested)}
                  </small>
                </div>
              );
            })}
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
                    <th>Usine</th>
                    <th>Matériau</th>
                    <th>Quantité</th>
                    <th>Prix unitaire</th>
                    <th>Capital investi</th>
                    <th>Bénéfice mensuel</th>
                    <th>Rendement</th>
                  </tr>
                </thead>

                <tbody>
                  {result.rows.map(row => (
                    <tr key={row.name}>
                      <td>{row.name}</td>
                      <td>{row.material}</td>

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
                        {formatCents(row.net)}
                      </td>

                      <td style={{
                        color: "#79c99e"
                      }}>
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
              Production supplémentaire par matériau
            </h2>

            <div className="v2-table-wrapper">
              <table className="v2-table">
                <thead>
                  <tr>
                    <th>Matériau</th>
                    <th>Usines</th>
                    <th>Production mensuelle</th>
                    <th>Production vendue</th>
                    <th>Production invendue</th>
                    <th>Chiffre d'affaires</th>
                    <th>Coûts</th>
                    <th>Bénéfice net</th>
                  </tr>
                </thead>

                <tbody>
                  {result.materials.map(row => (
                    <tr key={row.name + row.unit}>
                      <td>{row.name}</td>

                      <td>
                        {formatNumber(row.quantity)}
                      </td>

                      <td>
                        {formatNumber(row.production)}
                        {" "}{row.unit}
                      </td>

                      <td>
                        {formatNumber(
                          row.soldProduction
                        )}
                        {" "}{row.unit}
                      </td>

                      <td>
                        {formatNumber(
                          row.unsoldProduction
                        )}
                        {" "}{row.unit}
                      </td>

                      <td>
                        {formatCents(row.revenue)}
                      </td>

                      <td>
                        {formatCents(row.totalCosts)}
                      </td>

                      <td style={{
                        color: "#79c99e"
                      }}>
                        {formatCents(row.net)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p>
              Simulation uniquement. Les bénéfices
              dépendent des prix de vente, de la
              demande et des coûts réels.
              Aucun achat automatique.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
