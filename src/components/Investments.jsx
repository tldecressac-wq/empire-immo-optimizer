import { useState } from "react";
import { Search, Download, TrendingUp } from "lucide-react";

import {
  formatMoney,
  formatNumber,
  formatPercent,
  toBigInt,
  simulatePurchase
} from "../utils/calculations";

export default function Investments({
  personal = [],
  companies = [],
  lands = [],
  budget = ""
}) {
  const [category, setCategory] = useState("personal");
  const [search, setSearch] = useState("");
  const [minimum, setMinimum] = useState("1000000");
  const [sort, setSort] = useState("netYield");

  const categories = {
    personal,
    companies,
    lands
  };

  const buildings = categories[category]
    .filter(b =>
      b.price >= (toBigInt(minimum) ?? 0n) &&
      String(b.nom).toLowerCase()
        .includes(search.toLowerCase())
    )
    .sort((a, b) => {
      const x = a[sort];
      const y = b[sort];

      if (x === y) return 0;
      if (x === null) return 1;
      if (y === null) return -1;

      return x > y ? -1 : 1;
    });

  function exportCSV() {
    const rows = [
      [
        "Batiment", "Prix", "Loyer",
        "Charges", "Impots", "Net",
        "Rendement brut (%)",
        "Rendement net (%)",
        "Quantite achetable"
      ],
      ...buildings.map(b => [
        b.nom,
        b.price,
        b.rent,
        b.charges,
        b.tax,
        b.net,
        b.grossYield?.toFixed(3),
        b.netYield?.toFixed(3),
        simulatePurchase(b, budget)?.quantity
      ])
    ];

    const csv = rows.map(row =>
      row.map(v =>
        '"' + String(v ?? "")
          .replaceAll('"', '""') + '"'
      ).join(";")
    ).join("\n");

    const blob = new Blob(
      ["\uFEFF" + csv],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "empire-immo-investissements.csv";
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section>
      <div className="v2-heading">
        <div>
          <span className="v2-eyebrow">
            OPTIMISATION IMMOBILIERE
          </span>
          <h1>Investissements</h1>
          <p>Compare les opportunités du Monde 8.</p>
        </div>

        <button
          className="v2-button"
          onClick={exportCSV}
        >
          <Download size={18} />
          Exporter CSV
        </button>
      </div>

      <div className="v2-panel">
        <div className="v2-filters">
          {[
            ["personal", "Immobilier personnel"],
            ["companies", "Entreprises"],
            ["lands", "Terrains"]
          ].map(([key, label]) => (
            <button
              key={key}
              className={
                "v2-button " +
                (category === key ? "active" : "")
              }
              onClick={() => setCategory(key)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="v2-filters">
          <Search size={20} />

          <input
            className="v2-input"
            placeholder="Rechercher un bâtiment"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          <select
            className="v2-input"
            value={minimum}
            onChange={e => setMinimum(e.target.value)}
          >
            <option value="0">Tous les prix</option>
            <option value="1000000">1 million minimum</option>
            <option value="10000000">10 millions minimum</option>
            <option value="100000000">100 millions minimum</option>
            <option value="1000000000">1 milliard minimum</option>
          </select>

          <select
            className="v2-input"
            value={sort}
            onChange={e => setSort(e.target.value)}
          >
            <option value="netYield">Rendement net</option>
            <option value="grossYield">Rendement brut</option>
            <option value="net">Revenu net</option>
            <option value="rent">Loyer</option>
            <option value="price">Prix décroissant</option>
          </select>
        </div>
      </div>

      <div className="v2-panel">
        <h2>
          <TrendingUp size={20} />
          {" "}Classement des bâtiments
        </h2>

        <p>{buildings.length} résultats</p>

        <div className="v2-table-wrapper">
          <table className="v2-table">
            <thead>
              <tr>
                <th>Rang</th>
                <th>Bâtiment</th>
                <th>Prix</th>
                <th>Loyer</th>
                <th>Charges</th>
                <th>Impôts</th>
                <th>Revenu net</th>
                <th>Rendement brut</th>
                <th>Rendement net</th>
                <th>Quantité achetable</th>
              </tr>
            </thead>

            <tbody>
              {buildings.map((b, i) => {
                const sim = simulatePurchase(b, budget);

                return (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td>{b.nom}</td>
                    <td>{formatMoney(b.price)}</td>
                    <td>{formatMoney(b.rent)}</td>
                    <td>{formatMoney(b.charges)}</td>
                    <td>{formatMoney(b.tax)}</td>
                    <td>{formatMoney(b.net)}</td>
                    <td>{formatPercent(b.grossYield)}</td>
                    <td style={{
                      color: b.netYield > 0
                        ? "#79c99e"
                        : "#aaa"
                    }}>
                      {formatPercent(b.netYield)}
                    </td>
                    <td>
                      {formatNumber(sim?.quantity)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <small>
          Calculs hors promotion et sans limite de stock.
          Rendements par période API.
          Bénéfices industriels non inclus.
        </small>
      </div>
    </section>
  );
}
