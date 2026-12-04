import { useState } from "react";
import { Factory, Briefcase, Wallet } from "lucide-react";

import {
  formatMoney,
  formatNumber,
  toBigInt,
  simulatePurchase
} from "../utils/calculations";

export default function Companies({
  companies = [],
  budget = ""
}) {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("price");
  const [minimum, setMinimum] = useState("0");

  const buildings = companies
    .filter(b =>
      String(b.nom).toLowerCase()
        .includes(search.toLowerCase()) &&
      b.price >= (toBigInt(minimum) ?? 0n)
    )
    .sort((a, b) => {
      const x = a[sort];
      const y = b[sort];

      if (x === y) return 0;
      if (x === null) return 1;
      if (y === null) return -1;

      return x > y ? -1 : 1;
    });

  const affordable = companies.filter(
    b => {
      const capital = toBigInt(budget);
      return capital !== null &&
        capital >= b.price;
    }
  );

  const cards = [
    {
      label: "Bâtiments professionnels",
      value: companies.length,
      icon: Factory
    },
    {
      label: "Types de bâtiments accessibles",
      value: affordable.length,
      icon: Briefcase
    },
    {
      label: "Capital disponible",
      value: formatMoney(toBigInt(budget)),
      icon: Wallet
    }
  ];

  return (
    <section>
      <div className="v2-heading">
        <div>
          <span className="v2-eyebrow">
            DEVELOPPEMENT INDUSTRIEL
          </span>
          <h1>Entreprises</h1>
          <p>
            Analyse les investissements professionnels
            du Monde 8.
          </p>
        </div>

        <Factory size={30} color="#d4af65" />
      </div>

      <div className="v2-stats">
        {cards.map(({ label, value, icon: Icon }) => (
          <div className="v2-stat" key={label}>
            <div className="v2-stat-label">
              {label}
              <Icon size={20} />
            </div>
            <strong>{value}</strong>
          </div>
        ))}
      </div>

      <div className="v2-panel">
        <h2>Filtres</h2>

        <div className="v2-filters">
          <input
            className="v2-input"
            placeholder="Rechercher une entreprise"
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
            <option value="price">Prix décroissant</option>
            <option value="charges">Charges décroissantes</option>
            <option value="tax">Impôts décroissants</option>
          </select>
        </div>
      </div>

      <div className="v2-panel">
        <h2>Catalogue des entreprises</h2>

        <p>{buildings.length} résultats</p>

        <div className="v2-table-wrapper">
          <table className="v2-table">
            <thead>
              <tr>
                <th>Bâtiment</th>
                <th>Prix d'achat</th>
                <th>Charges</th>
                <th>Impôts</th>
                <th>Quantité achetable</th>
                <th>Capital restant</th>
              </tr>
            </thead>

            <tbody>
              {buildings.map((b, i) => {
                const sim = simulatePurchase(b, budget);

                return (
                  <tr key={i}>
                    <td>{b.nom}</td>
                    <td>{formatMoney(b.price)}</td>
                    <td>{formatMoney(b.charges)}</td>
                    <td>{formatMoney(b.tax)}</td>
                    <td>
                      {formatNumber(sim?.quantity)}
                    </td>
                    <td>
                      {formatMoney(sim?.remaining)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="v2-panel">
        <h2>Rentabilité industrielle</h2>

        <p>
          L'analyse des bénéfices industriels
          nécessite les données de production,
          les prix de vente et les coûts des
          matières premières.
        </p>

        <small>
          Ces calculs seront intégrés après
          la connexion au catalogue des matériaux.
        </small>
      </div>
    </section>
  );
}
