import ImportPortfolio from "./ImportPortfolio";
import { useState, useEffect } from "react";

import {
  Building2,
  Plus,
  Trash2,
  Pencil,
  Check,
  X
} from "lucide-react";

import {
  formatNumber,
  formatPercent,
  toBigInt
} from "../utils/calculations";

import {
  saveLocal,
  loadLocal
} from "../utils/api";

function money(value) {
  return value == null
    ? "—"
    : value.toLocaleString("fr-FR") + " Ø";
}

function getQuantities(p) {
  const qty = toBigInt(p.quantity) ?? 0n;
  const active = toBigInt(p.activeQuantity) ?? 0n;
  const inactive = toBigInt(p.inactiveQuantity) ?? 0n;

  if (
    active < 0n ||
    inactive < 0n ||
    active + inactive > qty
  ) {
    return {
      qty,
      active: 0n,
      inactive: 0n,
      unknown: qty
    };
  }

  return {
    qty,
    active,
    inactive,
    unknown: qty - active - inactive
  };
}

export default function Portfolio({
  personal = [],
  companies = [],
  lands = []
}) {
  const [portfolio, setPortfolio] = useState(
    () => loadLocal("portfolio", [])
  );

  const [category, setCategory] = useState("personal");
  const [selected, setSelected] = useState("0");
  const [quantity, setQuantity] = useState("");
  const [status, setStatus] = useState("unknown");

  const [editing, setEditing] = useState(null);
  const [editActive, setEditActive] = useState("");
  const [editInactive, setEditInactive] = useState("");
  const [editUnknown, setEditUnknown] = useState("");
  const [error, setError] = useState("");

  const categories = {
    personal,
    companies,
    lands
  };

  const buildings = categories[category];

  useEffect(() => {
    saveLocal("portfolio", portfolio);
  }, [portfolio]);

  function addBuilding() {
    const building = buildings[Number(selected)];
    const qty = toBigInt(quantity);

    if (!building || qty === null || qty <= 0n) {
      setError("Quantité ou bâtiment invalide.");
      return;
    }

    setError("");

    const active = status === "active" ? qty : 0n;
    const inactive = status === "inactive" ? qty : 0n;
    const unknown = status === "unknown" ? qty : 0n;

    setPortfolio(previous => {
      const existing = previous.find(
        p => p.name === building.nom &&
          p.category === category
      );

      if (existing) {
        const old = getQuantities(existing);

        return previous.map(p =>
          p.id === existing.id
            ? {
                ...p,
                quantity: (old.qty + qty).toString(),
                activeQuantity:
                  (old.active + active).toString(),
                inactiveQuantity:
                  (old.inactive + inactive).toString(),
                unknownQuantity:
                  (old.unknown + unknown).toString()
              }
            : p
        );
      }

      return [
        ...previous,
        {
          id: crypto.randomUUID(),
          name: building.nom,
          category,
          quantity: qty.toString(),
          activeQuantity: active.toString(),
          inactiveQuantity: inactive.toString(),
          unknownQuantity: unknown.toString()
        }
      ];
    });

    setQuantity("");
  }

  function removeBuilding(id) {
    if (!window.confirm(
      "Supprimer ce bâtiment du patrimoine ?"
    )) return;

    setPortfolio(previous =>
      previous.filter(p => p.id !== id)
    );
  }

  function startEditing(p) {
    setEditing(p.id);
    setEditActive(p.active.toString());
    setEditInactive(p.inactive.toString());
    setEditUnknown(p.unknown.toString());
    setError("");
  }

  function saveEditing(id) {
    const active = toBigInt(editActive);
    const inactive = toBigInt(editInactive);
    const unknown = toBigInt(editUnknown);

    if (
      active === null ||
      inactive === null ||
      unknown === null ||
      active < 0n ||
      inactive < 0n ||
      unknown < 0n
    ) {
      setError("Les quantités doivent être positives ou nulles.");
      return;
    }

    const qty = active + inactive + unknown;

    if (qty <= 0n) {
      setError("Utilise le bouton supprimer pour retirer ce bien.");
      return;
    }

    setPortfolio(previous =>
      previous.map(p =>
        p.id === id
          ? {
              ...p,
              quantity: qty.toString(),
              activeQuantity: active.toString(),
              inactiveQuantity: inactive.toString(),
              unknownQuantity: unknown.toString()
            }
          : p
      )
    );

    setEditing(null);
    setError("");
  }

  const rows = portfolio.map(p => {
    const building = categories[p.category]?.find(
      b => b.nom === p.name
    );

    const {
      qty,
      active,
      inactive,
      unknown
    } = getQuantities(p);

    const value = building?.price != null
      ? building.price * qty
      : null;

    const rentPotential = building?.rent != null
      ? building.rent * qty
      : null;

    const rentActual =
      building?.rent != null && unknown === 0n
        ? building.rent * active
        : null;

    const lostRent = building?.rent != null
      ? building.rent * inactive
      : null;

    const charges = building?.charges != null
      ? building.charges * qty
      : null;

    const tax = building?.tax != null
      ? building.tax * qty
      : null;

    const netActual =
      rentActual !== null &&
      charges !== null &&
      tax !== null
        ? rentActual - charges - tax
        : null;

    const netPotential =
      rentPotential !== null &&
      charges !== null &&
      tax !== null
        ? rentPotential - charges - tax
        : null;

    return {
      ...p,
      building,
      qty,
      active,
      inactive,
      unknown,
      value,
      rentActual,
      rentPotential,
      lostRent,
      charges,
      tax,
      netActual,
      netPotential
    };
  });

  function total(field, source = rows) {
    if (source.some(p => p[field] == null)) {
      return null;
    }

    return source.reduce(
      (sum, p) => sum + p[field],
      0n
    );
  }

  const residential = rows.filter(
    p => p.category === "personal"
  );

  const totalValue = total("value");
  const totalQuantity = total("qty");

  const residentialValue = total("value", residential);
  const residentialQuantity = total("qty", residential);

  const totalActive = total("active", residential);
  const totalInactive = total("inactive", residential);
  const totalUnknown = total("unknown", residential);

  const totalRentActual = total("rentActual", residential);
  const totalRentPotential = total("rentPotential", residential);
  const totalLostRent = total("lostRent", residential);

  const totalCharges = total("charges", residential);
  const totalTax = total("tax", residential);

  const totalNetActual = total("netActual", residential);
  const totalNetPotential = total("netPotential", residential);

  function ratio(a, b) {
    if (a === null || b === null || b <= 0n) {
      return null;
    }

    return Number(a) / Number(b) * 100;
  }

  const occupancy =
    totalUnknown === 0n
      ? ratio(totalActive, residentialQuantity)
      : null;

  const activePercent =
    ratio(totalActive, residentialQuantity) ?? 0;

  const inactivePercent =
    ratio(totalInactive, residentialQuantity) ?? 0;

  const unknownPercent =
    ratio(totalUnknown, residentialQuantity) ?? 0;

  const yieldActual = ratio(
    totalNetActual,
    residentialValue
  );

  const yieldPotential = ratio(
    totalNetPotential,
    residentialValue
  );

  const cards = [
    [
      "Valeur totale du patrimoine",
      money(totalValue)
    ],
    [
      "Nombre total de bâtiments",
      formatNumber(totalQuantity)
    ],
    [
      "Bâtiments personnels en location",
      formatNumber(totalActive),
      "#79c99e"
    ],
    [
      "Bâtiments personnels inactifs",
      formatNumber(totalInactive),
      "#e09b45"
    ],
    [
      "Statut locatif inconnu",
      formatNumber(totalUnknown)
    ],
    [
      "Taux d'occupation",
      formatPercent(occupancy),
      "#79c99e"
    ],
    [
      "Loyers actuels estimés",
      money(totalRentActual),
      "#79c99e"
    ],
    [
      "Loyers potentiels",
      money(totalRentPotential)
    ],
    [
      "Manque à gagner identifié",
      money(totalLostRent),
      "#e09b45"
    ],
    [
      "Charges personnelles estimées",
      money(totalCharges)
    ],
    [
      "Impôts personnels estimés",
      money(totalTax)
    ],
    [
      "Revenu net actuel estimé",
      money(totalNetActual),
      "#79c99e"
    ],
    [
      "Revenu net potentiel",
      money(totalNetPotential)
    ],
    [
      "Rendement net actuel estimé",
      formatPercent(yieldActual),
      "#79c99e"
    ],
    [
      "Rendement net potentiel",
      formatPercent(yieldPotential)
    ]
  ];

  return (
    <section>
      <div className="v2-heading">
        <div>
          <span className="v2-eyebrow">
            GESTION DU PATRIMOINE
          </span>

          <h1>Mon patrimoine</h1>

          <p>
            Analyse financière et occupation
            de ton patrimoine.
          </p>
        </div>

        <Building2 size={30} color="#d4af65" />
      </div>

      <div className="v2-stats">
        {cards.map(([label, value, color]) => (
          <div
            className="v2-stat"
            key={label}
            style={{ minWidth: 0 }}
          >
            <span>{label}</span>

            <strong style={{
              color: color || "#d4af65",
              overflowWrap: "anywhere"
            }}>
              {value}
            </strong>
          </div>
        ))}
      </div>

      <div className="v2-panel">
        <h2>Occupation du patrimoine personnel</h2>

        <div style={{
          fontSize: 30,
          color: "#79c99e",
          fontWeight: 700,
          marginBottom: 15
        }}>
          {formatPercent(occupancy)}
        </div>

        <div style={{
          display: "flex",
          height: 18,
          background: "#25262a",
          borderRadius: 10,
          overflow: "hidden"
        }}>
          <div style={{
            width: `${activePercent}%`,
            background: "#79c99e"
          }} />

          <div style={{
            width: `${inactivePercent}%`,
            background: "#e09b45"
          }} />

          <div style={{
            width: `${unknownPercent}%`,
            background: "#777"
          }} />
        </div>

        <div style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 20,
          marginTop: 15
        }}>
          <span style={{ color: "#79c99e" }}>
            Loués : {formatNumber(totalActive)}
          </span>

          <span style={{ color: "#e09b45" }}>
            Inactifs : {formatNumber(totalInactive)}
          </span>

          <span>
            Inconnus : {formatNumber(totalUnknown)}
          </span>
        </div>

        <p>
          Estimation hors promotion, par période API.
          Les charges et impôts sont provisoirement
          calculés sur tous les biens personnels,
          y compris les biens inactifs.
        </p>

        {totalUnknown > 0n && (
          <p style={{ color: "#e09b45" }}>
            Certains statuts sont inconnus.
            Les revenus actuels et le taux
            d'occupation ne peuvent pas être
            déterminés précisément.
          </p>
        )}
      </div>

      <ImportPortfolio
        personal={personal}
        companies={companies}
        lands={lands}
        onImported={next => {
          setPortfolio(next);
          setEditing(null);
          setError("");
        }}
      />

      <div className="v2-panel">
        <h2>Ajouter un bâtiment</h2>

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

        <label>Bâtiment</label>

        <select
          className="v2-input"
          value={selected}
          onChange={e => setSelected(e.target.value)}
        >
          {buildings.map((b, i) => (
            <option key={i} value={i}>
              {b.nom}
            </option>
          ))}
        </select>

        <label>Quantité</label>

        <input
          className="v2-input"
          type="text"
          inputMode="numeric"
          value={quantity}
          onChange={e => setQuantity(e.target.value)}
          placeholder="Nombre de bâtiments"
        />

        <label>Statut</label>

        <select
          className="v2-input"
          value={status}
          onChange={e => setStatus(e.target.value)}
        >
          <option value="unknown">
            Statut inconnu
          </option>

          <option value="active">
            En location
          </option>

          <option value="inactive">
            Inactif
          </option>
        </select>

        <button
          className="v2-button"
          onClick={addBuilding}
        >
          <Plus size={18} />
          Ajouter au patrimoine
        </button>
      </div>

      {error && (
        <div className="v2-error">
          {error}
        </div>
      )}

      <div className="v2-panel">
        <h2>Mes bâtiments</h2>

        {rows.length === 0 ? (
          <p>Aucun bâtiment enregistré.</p>
        ) : (
          <div className="v2-table-wrapper">
            <table className="v2-table">
              <thead>
                <tr>
                  <th>Bâtiment</th>
                  <th>Quantité</th>
                  <th>En location</th>
                  <th>Inactifs</th>
                  <th>Inconnus</th>
                  <th>Valeur totale</th>
                  <th>Loyers estimés</th>
                  <th>Loyers potentiels</th>
                  <th>Manque à gagner</th>
                  <th>Charges</th>
                  <th>Impôts</th>
                  <th>Net estimé</th>
                  <th>Net potentiel</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {rows.map(p => (
                  <tr key={p.id}>
                    <td>
                      {p.name}

                      <small style={{
                        display: "block",
                        opacity: 0.6
                      }}>
                        {p.category === "personal"
                          ? "Immobilier personnel"
                          : p.category === "companies"
                            ? "Entreprise"
                            : "Terrain"}
                      </small>
                    </td>

                    <td>{formatNumber(p.qty)}</td>

                    {editing === p.id ? (
                      <>
                        <td>
                          <input
                            className="v2-input"
                            inputMode="numeric"
                            value={editActive}
                            onChange={e =>
                              setEditActive(e.target.value)
                            }
                          />
                        </td>

                        <td>
                          <input
                            className="v2-input"
                            inputMode="numeric"
                            value={editInactive}
                            onChange={e =>
                              setEditInactive(e.target.value)
                            }
                          />
                        </td>

                        <td>
                          <input
                            className="v2-input"
                            inputMode="numeric"
                            value={editUnknown}
                            onChange={e =>
                              setEditUnknown(e.target.value)
                            }
                          />
                        </td>
                      </>
                    ) : (
                      <>
                        <td style={{ color: "#79c99e" }}>
                          {formatNumber(p.active)}
                        </td>

                        <td style={{ color: "#e09b45" }}>
                          {formatNumber(p.inactive)}
                        </td>

                        <td>
                          {formatNumber(p.unknown)}
                        </td>
                      </>
                    )}

                    <td>{money(p.value)}</td>

                    <td style={{ color: "#79c99e" }}>
                      {money(p.rentActual)}
                    </td>

                    <td>{money(p.rentPotential)}</td>

                    <td style={{ color: "#e09b45" }}>
                      {money(p.lostRent)}
                    </td>

                    <td>{money(p.charges)}</td>
                    <td>{money(p.tax)}</td>
                    <td>{money(p.netActual)}</td>
                    <td>{money(p.netPotential)}</td>

                    <td>
                      <div style={{
                        display: "flex",
                        gap: 8
                      }}>
                        {editing === p.id ? (
                          <>
                            <button
                              className="v2-button"
                              onClick={() =>
                                saveEditing(p.id)
                              }
                              aria-label="Enregistrer"
                            >
                              <Check size={16} />
                            </button>

                            <button
                              className="v2-button"
                              onClick={() => {
                                setEditing(null);
                                setError("");
                              }}
                              aria-label="Annuler"
                            >
                              <X size={16} />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              className="v2-button"
                              onClick={() =>
                                startEditing(p)
                              }
                              aria-label="Modifier"
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              className="v2-button"
                              onClick={() =>
                                removeBuilding(p.id)
                              }
                              aria-label="Supprimer"
                            >
                              <Trash2 size={16} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <small>
          Patrimoine sauvegardé localement.
          Valorisation selon les prix actuels de l'API.
          Les indicateurs locatifs globaux concernent
          uniquement l'immobilier personnel.
          Bénéfices industriels non inclus.
          Les montants financiers sont des estimations.
        </small>
      </div>
    </section>
  );
}
