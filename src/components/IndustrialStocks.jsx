import {
  useState,
  useEffect,
  useMemo
} from "react";

import {
  Package,
  Calculator,
  Download
} from "lucide-react";

import {
  loadIndustrialStocks,
  saveIndustrialStocks,
  calculateIndustrialStocks,
  calculateNewCump,
  priceToCents
} from "../utils/industrialStocks";

import {
  formatCents
} from "../utils/industrial";

import {
  toBigInt,
  formatNumber,
  formatPercent
} from "../utils/calculations";

export default function IndustrialStocks({
  market = []
}) {
  const [stocks, setStocks] = useState(
    loadIndustrialStocks
  );

  const [selected, setSelected] =
    useState("Brique");

  const [operation, setOperation] =
    useState("sale");

  const [quantity, setQuantity] =
    useState("1000");

  const [price, setPrice] =
    useState("");

  const [fees, setFees] =
    useState("0");

  const [message, setMessage] =
    useState("");

  const [saveError, setSaveError] =
    useState("");

  useEffect(() => {
    try {
      saveIndustrialStocks(stocks);
      setSaveError("");
    } catch {
      setSaveError(
        "Impossible de sauvegarder les stocks."
      );
    }
  }, [stocks]);

  const result = useMemo(
    () => calculateIndustrialStocks(
      stocks,
      market
    ),
    [stocks, market]
  );

  const stock = result.rows.find(
    row => row.name === selected
  );

  function updateStock(name, field, value) {
    setStocks(previous =>
      previous.map(row =>
        row.name === name
          ? { ...row, [field]: value }
          : row
      )
    );
  }

  const qty = toBigInt(quantity);
  const unitPrice = priceToCents(price);
  const feeRate = priceToCents(fees);

  const valid =
    stock &&
    qty !== null &&
    qty > 0n &&
    unitPrice !== null &&
    feeRate !== null &&
    feeRate <= 10000n;

  const gross = valid
    ? qty * unitPrice
    : null;

  const sellingFees = valid
    ? (gross * feeRate + 5000n) / 10000n
    : null;

  const netRevenue = valid
    ? gross - sellingFees
    : null;

  const cost = valid
    ? qty * stock.cump
    : null;

  const saleProfit = valid
    ? netRevenue - cost
    : null;

  const saleAllowed =
    valid && qty <= stock.available;

  const purchase = valid
    ? calculateNewCump(
        stock.quantity.toString(),
        formatRawPrice(stock.cump),
        quantity,
        price
      )
    : null;

  function formatRawPrice(cents) {
    if (cents === null || cents === undefined) {
      return "";
    }

    return (
      (cents / 100n).toString() +
      "." +
      (cents % 100n)
        .toString()
        .padStart(2, "0")
    );
  }

  function useMarketPrice() {
    if (stock?.marketPrice == null) return;

    setPrice(
      formatRawPrice(stock.marketPrice)
    );
  }

  function applyOperation() {
    if (operation === "sale") {
      if (!saleAllowed) return;

      if (!window.confirm(
        "Enregistrer cette vente dans tes stocks locaux ?"
      )) return;

      updateStock(
        selected,
        "quantity",
        (stock.quantity - qty).toString()
      );

      setMessage(
        "Vente enregistrée dans le suivi local."
      );
    } else {
      if (!purchase) return;

      if (!window.confirm(
        "Enregistrer cet achat dans tes stocks locaux ?"
      )) return;

      setStocks(previous =>
        previous.map(row =>
          row.name === selected
            ? {
                ...row,
                quantity: purchase.quantity,
                cump: purchase.cump
              }
            : row
        )
      );

      setMessage(
        "Achat enregistré et CUMP recalculé."
      );
    }
  }

  function exportStocks() {
    const lines = [
      "Materiau;Unite;Stock;En vente;" +
      "CUMP;Prix API;Valeur au cout;" +
      "Valeur marche;Plus-value",

      ...result.rows.map(row => [
        row.name,
        row.unit,
        row.quantity.toString(),
        row.forSale.toString(),
        formatRawPrice(row.cump),
        formatRawPrice(row.marketPrice),
        formatCents(row.costValue),
        formatCents(row.marketValue),
        formatCents(row.potentialProfit)
      ].join(";"))
    ];

    const blob = new Blob(
      ["\uFEFF" + lines.join("\n")],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "stocks-industriels.csv";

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
      "Valeur au coût de revient",
      formatCents(result.costValue)
    ],
    [
      "Valeur potentielle de revente",
      result.complete
        ? formatCents(result.marketValue)
        : "—"
    ],
    [
      "Plus-value potentielle",
      result.complete
        ? formatCents(result.potentialProfit)
        : "—"
    ],
    [
      "Rentabilité potentielle",
      formatPercent(result.profitRate)
    ],
    [
      "Valeur des stocks disponibles",
      result.complete
        ? formatCents(result.availableValue)
        : "—"
    ],
    [
      "Valeur des stocks en vente",
      result.complete
        ? formatCents(result.listedValue)
        : "—"
    ]
  ];

  return (
    <div>
      <div className="v2-panel">
        <h2>
          <Package size={22} />
          {" "}Mes stocks industriels
        </h2>

        <p>
          Valorisation des matières premières
          selon leur coût de revient et les
          prix actuels de l'API.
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
            {result.invalid.length}
            {" "}stock(s) invalide(s),
            {" "}
            {result.unmatched.length}
            {" "}prix indisponible(s).
          </div>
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
                  i === 2 || i === 3
                    ? result.potentialProfit >= 0n
                      ? "#79c99e"
                      : "#ef7777"
                    : "#d4af65"
              }}>
                {value}
              </strong>
            </div>
          ))}
        </div>
      </div>

      <div className="v2-panel">
        <h2>Gestion des matières premières</h2>

        <div className="v2-table-wrapper">
          <table className="v2-table">
            <thead>
              <tr>
                <th>Matériau</th>
                <th>Stock total</th>
                <th>En vente</th>
                <th>CUMP</th>
                <th>Prix API</th>
                <th>Valeur au coût</th>
                <th>Valeur marché</th>
                <th>Plus-value</th>
                <th>Rentabilité</th>
              </tr>
            </thead>

            <tbody>
              {stocks.map(entry => {
                const row = result.rows.find(
                  r => r.name === entry.name
                );

                return (
                  <tr key={entry.name}>
                    <td>
                      {entry.name}
                      <small>
                        {" "}({entry.unit})
                      </small>
                    </td>

                    {[
                      "quantity",
                      "forSale",
                      "cump"
                    ].map(field => (
                      <td key={field}>
                        <input
                          className="v2-input"
                          inputMode={
                            field === "cump"
                              ? "decimal"
                              : "numeric"
                          }
                          style={{
                            minWidth:
                              field === "cump"
                                ? 100
                                : 180
                          }}
                          value={entry[field]}
                          onChange={e =>
                            updateStock(
                              entry.name,
                              field,
                              e.target.value
                            )
                          }
                        />
                      </td>
                    ))}

                    <td>
                      {formatCents(row?.marketPrice)}
                    </td>

                    <td>
                      {formatCents(row?.costValue)}
                    </td>

                    <td>
                      {formatCents(row?.marketValue)}
                    </td>

                    <td style={{
                      color:
                        row?.potentialProfit == null
                          ? "inherit"
                          : row.potentialProfit >= 0n
                            ? "#79c99e"
                            : "#ef7777"
                    }}>
                      {formatCents(
                        row?.potentialProfit
                      )}
                    </td>

                    <td>
                      {formatPercent(row?.profitRate)}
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
          onClick={exportStocks}
          disabled={!result.complete}
        >
          <Download size={18} />
          Exporter les stocks CSV
        </button>
      </div>

      <div className="v2-panel">
        <h2>Répartition de la valeur des stocks</h2>

        {result.rows.map(row => {
          const share = result.costValue > 0n
            ? Number(row.costValue) /
              Number(result.costValue) * 100
            : 0;

          return (
            <div
              key={row.name}
              style={{ marginBottom: 22 }}
            >
              <p>{row.name}</p>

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
                  background: "#d4af65"
                }} />
              </div>

              <small>
                {formatCents(row.costValue)}
              </small>
            </div>
          );
        })}
      </div>

      <div className="v2-panel">
        <h2>
          <Calculator size={22} />
          {" "}Simulateur d'achat et de vente
        </h2>

        <label>Opération</label>

        <select
          className="v2-input"
          value={operation}
          onChange={e => {
            setOperation(e.target.value);
            setMessage("");
          }}
        >
          <option value="sale">
            Vente de matériaux
          </option>

          <option value="purchase">
            Achat de matériaux
          </option>
        </select>

        <label>Matériau</label>

        <select
          className="v2-input"
          value={selected}
          onChange={e => {
            setSelected(e.target.value);
            setPrice("");
            setMessage("");
          }}
        >
          {stocks.map(row => (
            <option
              key={row.name}
              value={row.name}
            >
              {row.name}
            </option>
          ))}
        </select>

        <p>
          Stock disponible :
          {" "}
          {formatNumber(stock?.available)}
          {" "}{stock?.unit}
        </p>

        <label>Quantité</label>

        <input
          className="v2-input"
          inputMode="numeric"
          value={quantity}
          onChange={e =>
            setQuantity(e.target.value)
          }
        />

        {operation === "sale" && (
          <button
            className="v2-button"
            disabled={!stock}
            onClick={() =>
              setQuantity(
                stock.available.toString()
              )
            }
          >
            Simuler la vente de tout le stock
          </button>
        )}

        <label>Prix unitaire (Ø)</label>

        <input
          className="v2-input"
          inputMode="decimal"
          value={price}
          onChange={e =>
            setPrice(e.target.value)
          }
        />

        <button
          className="v2-button"
          onClick={useMarketPrice}
          disabled={stock?.marketPrice == null}
        >
          Utiliser le prix API
        </button>

        {operation === "sale" && (
          <>
            <label>Frais de vente (%)</label>

            <input
              className="v2-input"
              inputMode="decimal"
              value={fees}
              onChange={e =>
                setFees(e.target.value)
              }
            />
          </>
        )}

        <div
          className="v2-stats"
          style={{ marginTop: 20 }}
        >
          {(operation === "sale"
            ? [
                [
                  "Montant brut de la vente",
                  formatCents(gross)
                ],
                [
                  "Frais de vente",
                  formatCents(sellingFees)
                ],
                [
                  "Montant net encaissé",
                  formatCents(netRevenue)
                ],
                [
                  "Coût de revient",
                  formatCents(cost)
                ],
                [
                  "Bénéfice estimé",
                  formatCents(saleProfit)
                ],
                [
                  "Stock restant",
                  saleAllowed
                    ? formatNumber(
                        stock.quantity - qty
                      )
                    : "—"
                ]
              ]
            : [
                [
                  "Coût total de l'achat",
                  formatCents(gross)
                ],
                [
                  "Nouveau stock",
                  purchase
                    ? formatNumber(
                        BigInt(purchase.quantity)
                      )
                    : "—"
                ],
                [
                  "Ancien CUMP",
                  formatCents(stock?.cump)
                ],
                [
                  "Nouveau CUMP",
                  purchase
                    ? formatCents(
                        priceToCents(purchase.cump)
                      )
                    : "—"
                ]
              ]
          ).map(([label, value]) => (
            <div
              className="v2-stat"
              key={label}
              style={{ minWidth: 0 }}
            >
              <span>{label}</span>

              <strong style={{
                overflowWrap: "anywhere",
                color: "#d4af65"
              }}>
                {value}
              </strong>
            </div>
          ))}
        </div>

        {operation === "sale" &&
          valid && !saleAllowed && (
            <div className="v2-error">
              Stock disponible insuffisant.
            </div>
          )}

        <button
          className="v2-button"
          style={{ marginTop: 20 }}
          onClick={applyOperation}
          disabled={
            operation === "sale"
              ? !saleAllowed
              : !purchase
          }
        >
          Enregistrer dans mes stocks
        </button>

        {message && <p>{message}</p>}

        <p>
          Les opérations modifient uniquement
          ton suivi local. Aucun achat ni
          aucune vente réelle n'est effectué
          dans Empire Immo.
        </p>
      </div>
    </div>
  );
}
