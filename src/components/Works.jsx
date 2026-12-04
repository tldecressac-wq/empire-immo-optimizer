import { useState, useEffect } from "react";

import {
  Hammer,
  RefreshCw,
  Calculator
} from "lucide-react";

import {
  toBigInt,
  formatNumber,
  formatPercent
} from "../utils/calculations";

import {
  normalizeName
} from "../utils/importPortfolio";

function money(value) {
  return value == null
    ? "—"
    : value.toLocaleString("fr-FR") + " Ø";
}

export default function Works({
  personal = [],
  companies = [],
  lands = [],
  budget = ""
}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [category, setCategory] = useState("personal");
  const [type, setType] = useState("Construction");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [labor, setLabor] = useState("");
  const [landCost, setLandCost] = useState("");
  const [sort, setSort] = useState("cost");

  async function refresh() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        "/api/works",
        { signal: AbortSignal.timeout(40000) }
      );

      if (!response.ok) {
        throw new Error("API travaux indisponible");
      }

      const result = await response.json();

      if (
        !Array.isArray(result.travaux_perso) ||
        !Array.isArray(result.travaux_entreprise)
      ) {
        throw new Error("Format API non reconnu");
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

  const source = category === "personal"
    ? data?.travaux_perso ?? []
    : data?.travaux_entreprise ?? [];

  const catalog = category === "personal"
    ? personal
    : companies;

  const types = [...new Set(
    source.map(w => w.type).filter(Boolean)
  )];

  const capital = toBigInt(budget);
  const qty = toBigInt(quantity);
  const laborPrice = toBigInt(labor);
  const terrainPrice = toBigInt(landCost);

  const rows = source.map((w, index) => {
    const matches = catalog.filter(
      b => normalizeName(b.nom) ===
        normalizeName(w.nom)
    );

    const building = matches.length === 1
      ? matches[0]
      : null;

    const cost = toBigInt(w.cout);

    const purchasePrice =
      w.type === "Construction"
        ? building?.price ?? null
        : null;

    const landMatches = lands.filter(
      b => normalizeName(b.nom) ===
        normalizeName(w.terrain)
    );

    const suggestedLandPrice =
      landMatches.length === 1
        ? landMatches[0].price
        : null;

    const difference =
      purchasePrice !== null &&
      cost !== null
        ? purchasePrice - cost
        : null;

    return {
      ...w,
      key: category + "-" + index,
      cost,
      building,
      purchasePrice,
      suggestedLandPrice,
      difference
    };
  });

  const filtered = rows.filter(w =>
    (type === "all" || w.type === type) &&
    normalizeName(w.nom).includes(
      normalizeName(search)
    )
  );

  function compareBigInt(a, b, descending = false) {
    if (a == null && b == null) return 0;
    if (a == null) return 1;
    if (b == null) return -1;

    const result = a < b ? -1 : a > b ? 1 : 0;

    return descending ? -result : result;
  }

  filtered.sort((a, b) => {
    if (sort === "saving") {
      return compareBigInt(
        a.difference,
        b.difference,
        true
      );
    }

    if (sort === "duration") {
      return Number(a.duree ?? Infinity) -
        Number(b.duree ?? Infinity);
    }

    if (sort === "costDesc") {
      return compareBigInt(a.cost, b.cost, true);
    }

    return compareBigInt(a.cost, b.cost);
  });

  const work = filtered.find(
    w => w.key === selected
  ) ?? filtered[0] ?? null;

  const isConstruction =
    work?.type === "Construction";

  const extrasKnown =
    laborPrice !== null &&
    laborPrice >= 0n &&
    (
      !isConstruction ||
      (
        terrainPrice !== null &&
        terrainPrice >= 0n
      )
    );

  const unitCost =
    work?.cost != null &&
    work.cost >= 0n &&
    extrasKnown
      ? work.cost +
        laborPrice +
        (isConstruction ? terrainPrice : 0n)
      : null;

  const totalCost =
    unitCost !== null &&
    qty !== null &&
    qty > 0n
      ? unitCost * qty
      : null;

  const totalPurchase =
    work?.purchasePrice != null &&
    qty !== null &&
    qty > 0n
      ? work.purchasePrice * qty
      : null;

  const saving =
    totalPurchase !== null &&
    totalCost !== null
      ? totalPurchase - totalCost
      : null;

  const savingRate =
    saving !== null &&
    totalPurchase > 0n
      ? Number(saving) /
        Number(totalPurchase) * 100
      : null;

  const remaining =
    capital !== null &&
    totalCost !== null
      ? capital - totalCost
      : null;

  const maxQuantity =
    capital !== null &&
    capital >= 0n &&
    unitCost !== null &&
    unitCost > 0n
      ? capital / unitCost
      : null;
const maxLabor =
  isConstruction &&
  work?.purchasePrice != null &&
  work?.cost != null &&
  terrainPrice !== null &&
  terrainPrice >= 0n
    ? work.purchasePrice -
      work.cost -
      terrainPrice
    : null;

  const cards = [
    ["Capital disponible", money(capital)],
    ["Coût unitaire API", money(work?.cost)],
    ["Coût unitaire estimé", money(unitCost)],
    ["Coût total des travaux", money(totalCost)],
    ["Capital restant", money(remaining)],
    ["Quantité maximale", formatNumber(maxQuantity)]
  ];

  if (isConstruction) {
    cards.push(
      ["Prix total à l'achat", money(totalPurchase)],
      ["Économie estimée", money(saving)],
      ["Économie relative", formatPercent(savingRate)],
["Seuil de rentabilité de la main-d'œuvre", money(maxLabor)]
    );
  }

  return (
    <section>
      <div className="v2-heading">
        <div>
          <span className="v2-eyebrow">
            OPTIMISATION IMMOBILIÈRE
          </span>

          <h1>Travaux et construction</h1>

          <p>
            Compare les coûts et simule tes travaux.
          </p>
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

      {loading && (
        <p>Chargement des travaux...</p>
      )}

      {error && (
        <div className="v2-error">{error}</div>
      )}

      <div className="v2-panel">
        <h2>
          <Hammer size={22} />
          {" "}Sélection des travaux
        </h2>

        <label>Catégorie</label>

        <select
          className="v2-input"
          value={category}
          onChange={e => {
            setCategory(e.target.value);
            setSelected("");
            setType("all");
            setLabor("");
            setLandCost("");
          }}
        >
          <option value="personal">
            Immobilier personnel
          </option>

          <option value="companies">
            Entreprises
          </option>
        </select>

        <label>Type de travaux</label>

        <select
          className="v2-input"
          value={type}
          onChange={e => {
            setType(e.target.value);
            setSelected("");
            setLabor("");
            setLandCost("");
          }}
        >
          <option value="all">
            Tous les travaux
          </option>

          {types.map(t => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>

        <label>Rechercher un bâtiment</label>

        <input
          className="v2-input"
          value={search}
          placeholder="Nom du bâtiment"
          onChange={e => {
            setSearch(e.target.value);
            setSelected("");
            setLabor("");
            setLandCost("");
          }}
        />

        <label>Bâtiment et opération</label>

        <select
          className="v2-input"
          value={work?.key ?? ""}
          onChange={e => {
            setSelected(e.target.value);
            setLabor("");
            setLandCost("");
          }}
        >
          {filtered.map(w => (
            <option key={w.key} value={w.key}>
              {w.nom} — {w.type}
            </option>
          ))}
        </select>

        {work && (
          <>
            <p>
              Durée API : {work.duree ?? "—"}
              {" — unité à confirmer"}
            </p>

            {isConstruction && (
              <p>
                Terrain nécessaire :
                {" "}{work.terrain ?? "Non renseigné"}
              </p>
            )}
          </>
        )}

        <label>Quantité de travaux</label>

        <input
          className="v2-input"
          inputMode="numeric"
          value={quantity}
          onChange={e => setQuantity(e.target.value)}
        />

        <label>
          Main-d'œuvre par opération (Ø)
        </label>

        <input
          className="v2-input"
          inputMode="numeric"
          value={labor}
          placeholder="Coût à renseigner"
          onChange={e => setLabor(e.target.value)}
        />

        {isConstruction && (
          <>
            <label>
              Coût supplémentaire du terrain (Ø)
            </label>

            <input
              className="v2-input"
              inputMode="numeric"
              value={landCost}
              placeholder="Coût à renseigner"
              onChange={e => setLandCost(e.target.value)}
            />

            {work.suggestedLandPrice != null && (
              <button
                className="v2-button"
                onClick={() =>
                  setLandCost(
                    work.suggestedLandPrice.toString()
                  )
                }
              >
                Utiliser le prix API :
                {" "}{money(work.suggestedLandPrice)}
              </button>
            )}
          </>
        )}

        <small style={{
          display: "block",
          marginTop: 15
        }}>
          Saisis 0 uniquement si aucun coût
          supplémentaire ne s'applique.
          Vérifie que le terrain n'est pas déjà
          inclus dans le coût API.
        </small>
      </div>

      <div className="v2-panel">
        <h2>
          <Calculator size={22} />
          {" "}Simulation financière
        </h2>

        {!extrasKnown && (
          <p style={{ color: "#e09b45" }}>
            Renseigne les coûts supplémentaires
            pour obtenir une estimation complète.
          </p>
        )}

        <div className="v2-stats">
          {cards.map(([label, value]) => (
            <div
              className="v2-stat"
              key={label}
              style={{ minWidth: 0 }}
            >
              <span>{label}</span>

              <strong style={{
                overflowWrap: "anywhere"
              }}>
                {value}
              </strong>
            </div>
          ))}
        </div>

        {maxQuantity !== null && (
          <button
            className="v2-button"
            onClick={() =>
              setQuantity(maxQuantity.toString())
            }
          >
            Utiliser le capital maximal
          </button>
        )}

        {saving !== null && (
          <p style={{
            color: saving > 0n
              ? "#79c99e"
              : saving < 0n
                ? "#e57373"
                : "#d4af65",
            fontWeight: 700
          }}>
            {saving > 0n
              ? "La construction est moins coûteuse selon les coûts renseignés."
              : saving < 0n
                ? "L'achat direct est moins coûteux selon les coûts renseignés."
                : "Les deux options ont le même coût estimé."}
          </p>
        )}

        {remaining !== null && remaining < 0n && (
          <p style={{ color: "#e57373" }}>
            Capital insuffisant.
          </p>
        )}
      </div>

      <div className="v2-panel">
        <h2>Catalogue des travaux</h2>

        <p>
          {filtered.length} opérations disponibles
        </p>

        <label>Trier par</label>

        <select
          className="v2-input"
          value={sort}
          onChange={e => setSort(e.target.value)}
        >
          <option value="cost">
            Coût croissant
          </option>

          <option value="costDesc">
            Coût décroissant
          </option>

          <option value="saving">
            Écart achat / coût API
          </option>

          <option value="duration">
            Durée croissante
          </option>
        </select>

        <div className="v2-table-wrapper">
          <table className="v2-table">
            <thead>
              <tr>
                <th>Bâtiment</th>
                <th>Travaux</th>
                <th>Terrain</th>
                <th>Coût API</th>
                <th>Durée API</th>
                <th>Prix d'achat</th>
                <th>Écart brut</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map(w => (
                <tr key={w.key}>
                  <td>{w.nom}</td>
                  <td>{w.type}</td>
                  <td>{w.terrain ?? "—"}</td>
                  <td>{money(w.cost)}</td>
                  <td>{w.duree ?? "—"}</td>
                  <td>{money(w.purchasePrice)}</td>

                  <td style={{
                    color: w.difference == null
                      ? "inherit"
                      : w.difference >= 0n
                        ? "#79c99e"
                        : "#e57373"
                  }}>
                    {money(w.difference)}
                  </td>

                  <td>
                    <button
                      className="v2-button"
                      onClick={() => {
                        setSelected(w.key);
                        setLabor("");
                        setLandCost("");

                        window.scrollTo({
                          top: 0,
                          behavior: "smooth"
                        });
                      }}
                    >
                      Simuler
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <small>
          Dernière mise à jour API :
          {" "}{data?.mise_a_jour ?? "—"}.
          Les écarts bruts excluent les coûts
          supplémentaires. Les simulations ne
          tiennent pas compte des stocks,
          des capacités de construction ni
          des loyers perdus pendant les travaux.
        </small>
      </div>
    </section>
  );
}
