import { useState } from "react";

import {
  Calculator,
  TrendingUp,
  Wallet,
  Target,
  Download
} from "lucide-react";

import {
  optimizeCapital
} from "../utils/optimizer";

import {
  formatNumber,
  formatPercent
} from "../utils/calculations";

function money(value) {
  return value == null
    ? "—"
    : value.toLocaleString("fr-FR") + " Ø";
}

export default function Optimizer({
  personal = [],
  budget = "",
  setBudget
}) {
  const [minPrice, setMinPrice] =
    useState("1000000");

  const [reservePercent, setReservePercent] =
    useState("0");

  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  function calculate() {
    setError("");

    const optimization = optimizeCapital(
      personal,
      budget,
      {
        minPrice,
        reservePercent
      }
    );

    if (!optimization) {
      setResult(null);
      setError("Vérifie les paramètres saisis.");
      return;
    }

    setResult(optimization);
  }

  function exportPlan() {
    if (!result) return;

    const lines = [
      [
        "Bâtiment",
        "Quantité",
        "Prix unitaire",
        "Capital investi",
        "Revenu net",
        "Rendement net (%)"
      ].join(";"),

      ...result.purchases.map(p => [
        '"' + p.name.replace(/"/g, '""') + '"',
        p.quantity.toString(),
        p.price.toString(),
        p.cost.toString(),
        p.net.toString(),
        p.netYield.toFixed(3).replace(".", ",")
      ].join(";"))
    ];

    const blob = new Blob(
      ["\uFEFF" + lines.join("\n")],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "plan-investissement.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const cards = result ? [
    ["Capital disponible", money(result.capital)],
    ["Réserve financière", money(result.reserve)],
    ["Capital investi", money(result.invested)],
    ["Capital restant", money(result.remaining)],
    ["Bâtiments achetables",
      formatNumber(result.totalQuantity)],
    ["Revenu net supplémentaire",
      money(result.totalNet)],
    ["Rendement net obtenu",
      formatPercent(result.yieldRate)],
    ["Efficacité de l'optimisation",
      formatPercent(result.efficiency)],
    ["Stratégies testées",
      formatNumber(result.testedStrategies)],
    ["Types de bâtiments accessibles",
      formatNumber(result.eligibleBuildings)],
    ["Plafond théorique de revenu",
      money(result.theoreticalMaxNet)],
    ["Écart au plafond théorique",
      money(result.optimalityGap)]
  ] : [];

  return (
    <section>
      <div className="v2-heading">
        <div>
          <span className="v2-eyebrow">
            STRATÉGIE D'INVESTISSEMENT
          </span>

          <h1>Optimiseur de capital</h1>

          <p>
            Recherche une allocation rentable
            de ton capital immobilier.
          </p>
        </div>

        <Target size={30} color="#d4af65" />
      </div>

      <div className="v2-panel">
        <h2>
          <Wallet size={22} />
          {" "}Paramètres d'investissement
        </h2>

        <label>Capital disponible (Ø)</label>

        <input
          className="v2-input"
          inputMode="numeric"
          value={budget}
          onChange={e => {
            setBudget(e.target.value);
            setResult(null);
          }}
        />

        <label>Prix minimal des bâtiments (Ø)</label>

        <input
          className="v2-input"
          inputMode="numeric"
          value={minPrice}
          onChange={e => {
            setMinPrice(e.target.value);
            setResult(null);
          }}
        />

        <label>Réserve financière (%)</label>

        <input
          className="v2-input"
          type="number"
          min="0"
          max="100"
          step="0.01"
          value={reservePercent}
          onChange={e => {
            setReservePercent(e.target.value);
            setResult(null);
          }}
        />

        <div className="v2-panel">
          <p>Objectif : maximiser le revenu net.</p>
          <p>Catégorie : immobilier personnel.</p>
          <p>Promotion : exclue.</p>
          <p>Stock disponible : ignoré.</p>
          <p>Entreprises : exclues.</p>
        </div>

        <button
          className="v2-button"
          onClick={calculate}
          disabled={personal.length === 0}
        >
          <Calculator size={20} />
          Optimiser mon capital
        </button>

        {error && (
          <div className="v2-error">
            {error}
          </div>
        )}
      </div>

      {result && (
        <>
          <div className="v2-panel">
            <h2>
              <TrendingUp size={22} />
              {" "}Résultats de l'optimisation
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
                    overflowWrap: "anywhere",
                    color:
                      label === "Revenu net supplémentaire" ||
                      label === "Rendement net obtenu" ||
                      label === "Efficacité de l'optimisation"
                        ? "#79c99e"
                        : "#d4af65"
                  }}>
                    {value}
                  </strong>
                </div>
              ))}
            </div>
          </div>

          <div className="v2-panel">
            <h2>Efficacité de la stratégie</h2>

            <h1 style={{ color: "#79c99e" }}>
              {formatPercent(result.efficiency)}
            </h1>

            <div style={{
              height: 18,
              background: "#303136",
              borderRadius: 10,
              overflow: "hidden"
            }}>
              <div style={{
                height: "100%",
                width: Math.max(
                  0,
                  Math.min(100, result.efficiency ?? 0)
                ) + "%",
                background: "#79c99e"
              }} />
            </div>

            <p>
              Meilleur rendement unitaire accessible :
              {" "}{result.bestBuilding ?? "—"}
            </p>

            <small>
              L'efficacité compare le revenu obtenu
              au plafond théorique calculé avec
              le meilleur rendement accessible.
            </small>
          </div>

          <div className="v2-panel">
            <h2>Répartition du capital investi</h2>

            {result.purchases.map((p, i) => {
              const share = result.invested > 0n
                ? Number(p.cost) /
                  Number(result.invested) * 100
                : 0;

              return (
                <div
                  key={i}
                  style={{ marginBottom: 24 }}
                >
                  <p>{p.name}</p>

                  <strong style={{ color: "#d4af65" }}>
                    {formatPercent(share)}
                  </strong>

                  <div style={{
                    height: 12,
                    background: "#303136",
                    borderRadius: 8,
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
                    {formatNumber(p.quantity)}
                    {" bâtiments — "}
                    {money(p.cost)}
                  </small>
                </div>
              );
            })}
          </div>

          <div className="v2-panel">
            <h2>Plan d'investissement recommandé</h2>

            <button
              className="v2-button"
              onClick={exportPlan}
              disabled={result.purchases.length === 0}
            >
              <Download size={18} />
              Exporter le plan CSV
            </button>

            {result.purchases.length === 0 ? (
              <p>
                Aucun bâtiment rentable accessible
                avec ces paramètres.
              </p>
            ) : (
              <div
                className="v2-table-wrapper"
                style={{ marginTop: 20 }}
              >
                <table className="v2-table">
                  <thead>
                    <tr>
                      <th>Bâtiment</th>
                      <th>Quantité</th>
                      <th>Prix unitaire</th>
                      <th>Capital investi</th>
                      <th>Revenu net</th>
                      <th>Rendement</th>
                    </tr>
                  </thead>

                  <tbody>
                    {result.purchases.map((p, i) => (
                      <tr key={i}>
                        <td>{p.name}</td>

                        <td>
                          {formatNumber(p.quantity)}
                        </td>

                        <td>{money(p.price)}</td>
                        <td>{money(p.cost)}</td>

                        <td style={{
                          color: "#79c99e"
                        }}>
                          {money(p.net)}
                        </td>

                        <td style={{
                          color: "#79c99e"
                        }}>
                          {formatPercent(p.netYield)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <small>
              Simulation hors promotion et sans
              limitation de stock. Revenus potentiels
              à occupation complète, par période API.
              Aucune acquisition automatique.
              Recalcule après chaque actualisation
              des prix.
            </small>
          </div>
        </>
      )}
    </section>
  );
}
