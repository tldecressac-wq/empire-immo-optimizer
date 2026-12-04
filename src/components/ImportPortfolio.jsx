import { useState } from "react";
import {
  FileUp,
  ScanText,
  CheckCircle,
  AlertTriangle
} from "lucide-react";

import {
  parsePortfolio
} from "../utils/importPortfolio";

import {
  loadLocal,
  saveLocal
} from "../utils/api";

import {
  formatNumber
} from "../utils/calculations";

export default function ImportPortfolio({
  personal = [],
  companies = [],
  lands = [],
  onImported
}) {
  const [text, setText] = useState("");
  const [result, setResult] = useState(null);
  const [mode, setMode] = useState("merge");
  const [message, setMessage] = useState("");

  function analyze() {
    setMessage("");

    setResult(
      parsePortfolio(
        text,
        personal,
        companies,
        lands
      )
    );
  }

  function importBuildings() {
    if (!result?.imported.length) return;

    if (
      mode === "replace" &&
      result.rejected.length > 0
    ) {
      setMessage(
        "Corrige les lignes rejetées avant de remplacer ton patrimoine."
      );
      return;
    }

    if (
      mode === "replace" &&
      !window.confirm(
        "Remplacer entièrement le patrimoine actuel ?"
      )
    ) return;

    try {
      const previous = loadLocal("portfolio", []);

      saveLocal("portfolio_backup", previous);

      const next = mode === "replace"
        ? []
        : previous.map(p => ({ ...p }));

      for (const building of result.imported) {
        const existing = next.find(
          p => p.name === building.name &&
            p.category === building.category
        );

        if (existing) {
          existing.quantity = building.quantity;
existing.activeQuantity = building.activeQuantity;
existing.inactiveQuantity = building.inactiveQuantity;
existing.unknownQuantity = building.unknownQuantity;
        } else {
          next.push({ ...building });
        }
      }

      saveLocal("portfolio", next);

      setMessage(
        `${result.imported.length} types de bâtiments importés.`
      );

      setResult(null);
      setText("");

      onImported?.(next);

    } catch {
      setMessage(
        "Impossible d'enregistrer le patrimoine."
      );
    }
  }

  const totalQuantity = result
    ? result.imported.reduce(
        (sum, p) => sum + BigInt(p.quantity),
        0n
      )
    : 0n;

  return (
    <div className="v2-panel">
      <h2>
        <FileUp size={22} />
        {" "}Importer mon patrimoine
      </h2>

      <p>
        Colle la liste de tes bâtiments
        et leurs quantités.
      </p>

      <textarea
        className="v2-input"
        style={{
          minHeight: "220px",
          resize: "vertical",
          fontFamily: "inherit"
        }}
        placeholder={
          "Nom du bâtiment ; Quantité\n" +
          "Res. 12 T2 grand luxe ; 15000\n" +
          "Grand complexe résidentiel tout confort ; 8500"
        }
        value={text}
        onChange={e => {
          setText(e.target.value);
          setResult(null);
          setMessage("");
        }}
      />

      <label>Mode d'importation</label>

      <select
        className="v2-input"
        value={mode}
        onChange={e => setMode(e.target.value)}
      >
        <option value="merge">
          Mettre à jour les bâtiments importés
        </option>
        <option value="replace">
          Remplacer tout le patrimoine
        </option>
      </select>

      <button
        className="v2-button"
        onClick={analyze}
        disabled={
          !text.trim() ||
          personal.length +
          companies.length +
          lands.length === 0
        }
      >
        <ScanText size={18} />
        Analyser les données
      </button>

      {result && (
        <>
          <div
            className="v2-stats"
            style={{ marginTop: 24 }}
          >
            <div className="v2-stat">
              <span>Types reconnus</span>
              <strong>
                {result.imported.length}
              </strong>
            </div>

            <div className="v2-stat">
              <span>Nombre de bâtiments</span>
              <strong>
                {formatNumber(totalQuantity)}
              </strong>
            </div>

            <div className="v2-stat">
              <span>Lignes rejetées</span>
              <strong>
                {result.rejected.length}
              </strong>
            </div>
          </div>

          {result.imported.length > 0 && (
            <>
              <h2>
                <CheckCircle size={20} />
                {" "}Bâtiments reconnus
              </h2>

              <div className="v2-table-wrapper">
                <table className="v2-table">
                  <thead>
                    <tr>
                      <th>Bâtiment</th>
<th>Quantité totale</th>
<th>En location</th>
<th>Inactifs</th>
<th>Statut inconnu</th>
                    
                    </tr>
                  </thead>

                  <tbody>
                    {result.imported.map(p => (
                      <tr key={p.id}>
                        <td>{p.name}</td>
                          <td>
  {formatNumber(BigInt(p.quantity))}
</td>

<td style={{ color: "#79c99e" }}>
  {formatNumber(BigInt(p.activeQuantity ?? "0"))}
</td>

<td style={{ color: "#e09b45" }}>
  {formatNumber(BigInt(p.inactiveQuantity ?? "0"))}
</td>

<td>
  {formatNumber(BigInt(p.unknownQuantity ?? "0"))}
</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {result.rejected.length > 0 && (
            <>
              <h2 style={{ color: "#e57373" }}>
                <AlertTriangle size={20} />
                {" "}Lignes non reconnues
              </h2>

              {result.rejected.map((r, i) => (
                <div
                  className="v2-result"
                  key={i}
                >
                  <span>{r.line}</span>
                  <strong>{r.reason}</strong>
                </div>
              ))}
            </>
          )}

          <button
            className="v2-button"
            style={{ marginTop: 20 }}
            onClick={importBuildings}
            disabled={
              result.imported.length === 0 ||
              (
                mode === "replace" &&
                result.rejected.length > 0
              )
            }
          >
            <FileUp size={18} />
            Confirmer l'importation
          </button>
        </>
      )}

      {message && (
        <p style={{
          marginTop: 20,
          color: "#d4af65"
        }}>
          {message}
        </p>
      )}

      <small style={{
        display: "block",
        marginTop: 16
      }}>
        Une sauvegarde locale du patrimoine
        précédent est créée avant chaque importation.
        Les données sont associées au catalogue API.
      </small>
    </div>
  );
}
