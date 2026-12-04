import { useState } from "react";
import { Calculator, TrendingUp } from "lucide-react";

import {
  formatMoney,
  formatNumber,
  formatPercent,
  simulatePurchase
} from "../utils/calculations";

export default function Simulator({
  personal = [],
  companies = [],
  lands = [],
  budget = "",
  setBudget
}) {
  const [category, setCategory] = useState("personal");
  const [selected, setSelected] = useState("0");

  const categories = {
    personal,
    companies,
    lands
  };

  const buildings = categories[category];
  const building = buildings[Number(selected)];

  const result = building
    ? simulatePurchase(building, budget)
    : null;

  const cards = result ? [
    ["Quantité maximale", formatNumber(result.quantity)],
    ["Investissement total", formatMoney(result.totalCost)],
    ["Capital restant", formatMoney(result.remaining)],
    ["Loyers générés", formatMoney(result.totalRent)],
    ["Charges totales", formatMoney(result.totalCharges)],
    ["Impôts totaux", formatMoney(result.totalTax)],
    ["Bénéfice net", formatMoney(result.totalNet)],
    ["Rendement net", formatPercent(building.netYield)]
  ] : [];

  return (
    <section>
      <div className="v2-heading">
        <div>
          <span className="v2-eyebrow">
            STRATEGIE D'INVESTISSEMENT
          </span>
          <h1>Simulateur</h1>
          <p>Optimise l'utilisation de ton capital.</p>
        </div>

        <Calculator size={30} color="#d4af65" />
      </div>

      <div className="v2-panel">
        <h2>Paramètres de simulation</h2>

        <label>Capital disponible</label>

        <input
          className="v2-input"
          type="text"
          inputMode="numeric"
          value={budget}
          placeholder="Saisir ton capital"
          onChange={e => setBudget(e.target.value)}
        />

        <label>Catégorie</label>

        <select
          className="v2-input"
          value={category}
          onChange={e => {
            setCategory(e.target.value);
            setSelected("0");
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

        <label>Bâtiment à acheter</label>

        <select
          className="v2-input"
          value={selected}
          onChange={e => setSelected(e.target.value)}
        >
          {buildings.map((b, i) => (
            <option key={i} value={i}>
              {b.nom} — {formatMoney(b.price)}
            </option>
          ))}
        </select>
      </div>

      {building && (
        <div className="v2-panel">
          <h2>{building.nom}</h2>

          <div className="v2-result">
            <span>Prix unitaire</span>
            <strong>{formatMoney(building.price)}</strong>
          </div>

          <div className="v2-result">
            <span>Loyer unitaire</span>
            <strong>{formatMoney(building.rent)}</strong>
          </div>

          <div className="v2-result">
            <span>Bénéfice net unitaire</span>
            <strong>{formatMoney(building.net)}</strong>
          </div>

          <div className="v2-result">
            <span>Rendement brut</span>
            <strong>
              {formatPercent(building.grossYield)}
            </strong>
          </div>

          <div className="v2-result">
            <span>Rendement net</span>
            <strong>
              {formatPercent(building.netYield)}
            </strong>
          </div>
        </div>
      )}

      <div className="v2-panel">
        <h2>
          <TrendingUp size={22} />
          {" "}Résultats de la simulation
        </h2>

        {result ? (
          <div className="v2-stats">
            {cards.map(([label, value]) => (
              <div className="v2-stat" key={label}>
                <span>{label}</span>
                <strong style={{
                  color: label === "Bénéfice net"
                    ? result.totalNet !== null &&
                      result.totalNet >= 0n
                      ? "#79c99e"
                      : "#d4af65"
                    : "#d4af65"
                }}>
                  {value}
                </strong>
              </div>
            ))}
          </div>
        ) : (
          <p>
            Renseigne ton capital et sélectionne
            un bâtiment pour lancer la simulation.
          </p>
        )}

        <small>
          Simulation hors promotion, sans limite
          de stock. Revenus exprimés par période API.
          Bénéfices industriels non inclus.
        </small>
      </div>
    </section>
  );
}
