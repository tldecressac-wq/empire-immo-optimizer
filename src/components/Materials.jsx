import { useState, useEffect } from "react";
import { Factory, Package, RefreshCw } from "lucide-react";

import {
  formatMoney,
  formatNumber,
  toBigInt
} from "../utils/calculations";

export default function Materials({ budget = "" }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("production");

  async function refresh() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/materials", {
        signal: AbortSignal.timeout(40000)
      });

      if (!response.ok) {
        throw new Error("API indisponible");
      }

      const result = await response.json();

      if (
        !Array.isArray(result.materiaux) ||
        !Array.isArray(result.usines)
      ) {
        throw new Error("Données invalides");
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

  const materials = data?.materiaux ?? [];
  const capital = toBigInt(budget);

  const factories = (data?.usines ?? [])
    .map(u => {
      const material = materials.find(
        m => m.nom === u.matiere
      );

      const price = toBigInt(u.valeur);
      const charges = toBigInt(u.charge);
      const tax = toBigInt(u.impot);
      const production = toBigInt(u.production);

      const quantity =
        capital !== null &&
        capital >= 0n &&
        price !== null &&
        price > 0n
          ? capital / price
          : null;

      return {
        ...u,
        price,
        charges,
        tax,
        production,
        quantity,
        unitPrice: material?.prix,
        unit: material?.unite,
        expenses:
          charges !== null && tax !== null
            ? charges + tax
            : null
      };
    })
    .filter(u =>
      `${u.usine} ${u.matiere}`
        .toLowerCase()
        .includes(search.toLowerCase())
    )
    .sort((a, b) => {
      const x = a[sort];
      const y = b[sort];

      if (x === y) return 0;
      if (x == null) return 1;
      if (y == null) return -1;

      return x > y ? -1 : 1;
    });

  return (
    <section>
      <div className="v2-heading">
        <div>
          <span className="v2-eyebrow">
            MARCHE INDUSTRIEL
          </span>
          <h1>Matériaux et usines</h1>
          <p>Analyse industrielle du Monde 8.</p>
        </div>

        <button
          className="v2-button"
          onClick={refresh}
          disabled={loading}
        >
          <RefreshCw size={18} />
          Actualiser
        </button>
      </div>

      {loading && <p>Chargement des données...</p>}
      {error && <p>{error}</p>}

      <div className="v2-stats">
        <div className="v2-stat">
          <Package size={22} />
          <span>Matériaux disponibles</span>
          <strong>{materials.length}</strong>
        </div>

        <div className="v2-stat">
          <Factory size={22} />
          <span>Types d'usines</span>
          <strong>{data?.usines?.length ?? 0}</strong>
        </div>

        <div className="v2-stat">
          <span>Capital disponible</span>
          <strong>{formatMoney(capital)}</strong>
        </div>

        <div className="v2-stat">
          <span>Dernière mise à jour API</span>
          <strong>{data?.mise_a_jour ?? "—"}</strong>
        </div>
      </div>

      <div className="v2-panel">
        <h2>Prix des matériaux</h2>

        <div className="v2-table-wrapper">
          <table className="v2-table">
            <thead>
              <tr>
                <th>Matériau</th>
                <th>Prix unitaire</th>
                <th>Unité</th>
              </tr>
            </thead>

            <tbody>
              {materials.map((m, i) => (
                <tr key={i}>
                  <td>{m.nom}</td>
                  <td>
                    {String(m.prix).replace(".", ",")} €
                  </td>
                  <td>{m.unite}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="v2-panel">
        <h2>Catalogue des usines</h2>

        <div className="v2-filters">
          <input
            className="v2-input"
            placeholder="Rechercher une usine"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          <select
            className="v2-input"
            value={sort}
            onChange={e => setSort(e.target.value)}
          >
            <option value="production">
              Production décroissante
            </option>
            <option value="price">
              Prix décroissant
            </option>
            <option value="expenses">
              Coûts décroissants
            </option>
            <option value="quantity">
              Quantité achetable
            </option>
          </select>
        </div>

        <div className="v2-table-wrapper">
          <table className="v2-table">
            <thead>
              <tr>
                <th>Usine</th>
                <th>Matériau</th>
                <th>Prix d'achat</th>
                <th>Production API</th>
                <th>Prix du matériau</th>
                <th>Charges</th>
                <th>Impôts</th>
                <th>Coûts cumulés</th>
                <th>Quantité achetable</th>
              </tr>
            </thead>

            <tbody>
              {factories.map((u, i) => (
                <tr key={i}>
                  <td>{u.usine}</td>
                  <td>{u.matiere}</td>
                  <td>{formatMoney(u.price)}</td>
                  <td>
                    {formatNumber(u.production)}
                    {" "}{u.unit}
                  </td>
                  <td>
                    {u.unitPrice ?? "—"} €/{u.unit}
                  </td>
                  <td>{formatMoney(u.charges)}</td>
                  <td>{formatMoney(u.tax)}</td>
                  <td>{formatMoney(u.expenses)}</td>
                  <td>{formatNumber(u.quantity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <small>
          Données actualisées automatiquement.
          Quantités calculées sans limite de stock.
          Périodes de production et de charges
          à confirmer avant le calcul des bénéfices.
        </small>
      </div>
    </section>
  );
}
