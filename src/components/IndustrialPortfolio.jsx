import {
  useState,
  useEffect,
  useMemo
} from "react";

import {
  Factory,
  Plus,
  Trash2,
  Download
} from "lucide-react";

import {
  loadIndustrialPortfolio,
  saveIndustrialPortfolio,
  calculateIndustrialPortfolio
} from "../utils/industrialPortfolio";

import {
  formatCents
} from "../utils/industrial";

import {
  formatNumber,
  formatPercent
} from "../utils/calculations";

export default function IndustrialPortfolio({
  factories = []
}) {
  const [portfolio, setPortfolio] = useState(
    loadIndustrialPortfolio
  );

  const [selected, setSelected] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [message, setMessage] = useState("");
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    try {
      saveIndustrialPortfolio(portfolio);
      setSaveError("");
    } catch {
      setSaveError(
        "Impossible de sauvegarder le patrimoine."
      );
    }
  }, [portfolio]);

  const result = useMemo(
    () => calculateIndustrialPortfolio(
      portfolio,
      factories
    ),
    [portfolio, factories]
  );

  function addFactory() {
    const name = selected || factories[0]?.name;

    const text = quantity.replace(/\s/g, "");

    if (!name || !/^\d+$/.test(text)) {
      setMessage("Quantité invalide.");
      return;
    }

    const qty = BigInt(text);

    if (qty <= 0n) {
      setMessage(
        "La quantité doit être positive."
      );
      return;
    }

    setPortfolio(previous => {
      const existing = previous.find(
        row => row.name === name
      );

      if (existing) {
        return previous.map(row =>
          row.name === name
            ? {
                ...row,
                quantity: (
                  BigInt(row.quantity) + qty
                ).toString()
              }
            : row
        );
      }

      return [
        ...previous,
        {
          name,
          quantity: qty.toString()
        }
      ];
    });

    setQuantity("1");
    setMessage("Usines ajoutées au patrimoine.");
  }

  function updateQuantity(name, value) {
    const text = value.replace(/\s/g, "");

    if (!/^\d*$/.test(text)) return;

    setPortfolio(previous =>
      previous.map(row =>
        row.name === name
          ? {
              ...row,
              quantity: text || "0"
            }
          : row
      )
    );
  }

  function removeFactory(name) {
    if (!window.confirm(
      "Retirer cette usine du patrimoine ?"
    )) return;

    setPortfolio(previous =>
      previous.filter(row => row.name !== name)
    );
  }

  function exportPortfolio() {
    const lines = [
      "Usine;Quantite;Valeur;Production;" +
      "Unite;Chiffre affaires;Charges;" +
      "Impots;Couts totaux;Benefice;Rendement",

      ...result.rows.map(row => [
        row.name,
        row.quantity.toString(),
        formatCents(row.value),
        row.production.toString(),
        row.unit,
        formatCents(row.revenue),
        formatCents(row.charges),
        formatCents(row.tax),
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
    link.download = "patrimoine-industriel.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(
      () => URL.revokeObjectURL(url),
      1000
    );
  }

  const cards = [
    [
      "Nombre total d'usines",
      formatNumber(result.quantity)
    ],
    [
      "Types d'usines valorisés",
      result.types
    ],
    [
      "Valeur actuelle des usines",
      formatCents(result.value)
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
      "Bénéfice mensuel estimé",
      formatCents(result.net)
    ],
    [
      "Rentabilité globale",
      formatPercent(result.netYield)
    ],
    [
      "Amortissement théorique",
      result.payback !== null
        ? result.payback.toFixed(2) +
          " mois de jeu"
        : "—"
    ]
  ];

  return (
    <div>
      <div className="v2-panel">
        <h2>
          <Factory size={22} />
          {" "}Mon patrimoine industriel
        </h2>

        <p>
          Analyse de tes usines selon les prix
          actuels et les hypothèses de production.
        </p>

        {saveError && (
          <div className="v2-error">
            {saveError}
          </div>
        )}

        {!result.complete && (
          <div className="v2-error">
            Valorisation incomplète :
            {" "}
            {result.unmatched.length}
            {" "}type(s) non reconnu(s) et
            {" "}
            {result.invalid.length}
            {" "}quantité(s) invalide(s).
            Les résultats financiers sont partiels.
          </div>
        )}

        {factories.length === 0 && (
          <p>
            En attente des données industrielles.
          </p>
        )}

        <div className="v2-stats">
          {cards.map(([label, value], i) => (
            <div
              className="v2-stat"
              key={label}
              style={{ minWidth: 0 }}
            >
              <span>{label}</span>

              <strong style={{
                overflowWrap: "anywhere",
                color:
                  i === 9 || i === 10
                    ? result.net >= 0n
                      ? "#79c99e"
                      : "#ef7777"
                    : "#d4af65"
              }}>
                {i >= 2 && factories.length === 0
                  ? "—"
                  : value}
              </strong>
            </div>
          ))}
        </div>
      </div>

      <div className="v2-panel">
        <h2>Production par matériau</h2>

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
                <th>Bénéfice</th>
                <th>Rendement</th>
              </tr>
            </thead>

            <tbody>
              {result.materials.map(m => (
                <tr key={m.name + m.unit}>
                  <td>{m.name}</td>

                  <td>
                    {formatNumber(m.quantity)}
                  </td>

                  <td>
                    {formatNumber(m.production)}
                    {" "}{m.unit}
                  </td>

                  <td>
                    {formatNumber(m.soldProduction)}
                    {" "}{m.unit}
                  </td>

                  <td>
                    {formatNumber(m.unsoldProduction)}
                    {" "}{m.unit}
                  </td>

                  <td>
                    {formatCents(m.revenue)}
                  </td>

                  <td>
                    {formatCents(m.totalCosts)}
                  </td>

                  <td style={{
                    color: m.net >= 0n
                      ? "#79c99e"
                      : "#ef7777"
                  }}>
                    {formatCents(m.net)}
                  </td>

                  <td>
                    {formatPercent(m.netYield)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="v2-panel">
        <h2>Répartition du capital industriel</h2>

        {result.materials.map(m => {
          const share = result.value > 0n
            ? Number(m.value) /
              Number(result.value) * 100
            : 0;

          return (
            <div
              key={m.name + m.unit}
              style={{ marginBottom: 22 }}
            >
              <p>{m.name}</p>

              <strong style={{
                color: "#d4af65"
              }}>
                {share.toFixed(3)} %
              </strong>

              <div style={{
                height: 12,
                background: "#303136",
                borderRadius: 10,
                marginTop: 8,
                overflow: "hidden"
              }}>
                <div style={{
                  height: "100%",
                  width: share + "%",
                  background: "#d4af65",
                  borderRadius: 10
                }} />
              </div>

              <small>
                {formatCents(m.value)}
              </small>
            </div>
          );
        })}
      </div>

      <div className="v2-panel">
        <h2>Gestion des usines détenues</h2>

        <label>Type d'usine</label>

        <select
          className="v2-input"
          value={selected || factories[0]?.name || ""}
          onChange={e =>
            setSelected(e.target.value)
          }
        >
          {factories.map(f => (
            <option key={f.name} value={f.name}>
              {f.name}
            </option>
          ))}
        </select>

        <label>Quantité à ajouter</label>

        <input
          className="v2-input"
          inputMode="numeric"
          value={quantity}
          onChange={e =>
            setQuantity(e.target.value)
          }
        />

        <button
          className="v2-button"
          onClick={addFactory}
          disabled={!factories.length}
        >
          <Plus size={18} />
          Ajouter au patrimoine
        </button>

        {message && <p>{message}</p>}

        <div
          className="v2-table-wrapper"
          style={{ marginTop: 20 }}
        >
          <table className="v2-table">
            <thead>
              <tr>
                <th>Usine</th>
                <th>Quantité détenue</th>
                <th>Valeur actuelle</th>
                <th>Bénéfice estimé</th>
                <th>Rendement</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {portfolio.map(entry => {
                const row = result.rows.find(
                  r => r.name === entry.name
                );

                return (
                  <tr key={entry.name}>
                    <td>{entry.name}</td>

                    <td>
                      <input
                        className="v2-input"
                        inputMode="numeric"
                        style={{ minWidth: 150 }}
                        value={entry.quantity}
                        onChange={e =>
                          updateQuantity(
                            entry.name,
                            e.target.value
                          )
                        }
                      />
                    </td>

                    <td>
                      {formatCents(row?.value)}
                    </td>

                    <td style={{
                      color: row
                        ? row.net >= 0n
                          ? "#79c99e"
                          : "#ef7777"
                        : "inherit"
                    }}>
                      {formatCents(row?.net)}
                    </td>

                    <td>
                      {formatPercent(row?.netYield)}
                    </td>

                    <td>
                      <button
                        className="v2-button"
                        onClick={() =>
                          removeFactory(entry.name)
                        }
                        aria-label={
                          "Retirer " + entry.name
                        }
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <button
          className="v2-button"
          style={{ marginTop: 20 }}
          onClick={exportPortfolio}
          disabled={!result.complete}
        >
          <Download size={18} />
          Exporter le patrimoine CSV
        </button>

        <p>
          Les quantités sont sauvegardées
          automatiquement sur cet appareil.
        </p>

        <small>
          Les modifications ne réalisent aucun
          achat ni aucune vente dans Empire Immo.
          Les bénéfices sont des estimations.
        </small>
      </div>
    </div>
  );
}
