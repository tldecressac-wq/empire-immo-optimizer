import { useState, useEffect } from "react";
import {
  Settings as SettingsIcon,
  Database,
  ShieldCheck,
  Download,
  RefreshCw
} from "lucide-react";

import {
  fetchStatus,
  loadLocal
} from "../utils/api";

import {
  formatMoney,
  toBigInt
} from "../utils/calculations";

export default function Settings({
  budget = "",
  setBudget,
  data,
  refresh
}) {
  const [status, setStatus] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function checkConnection() {
    setLoading(true);
    setError("");

    try {
      setStatus(await fetchStatus());
    } catch (e) {
      setStatus(null);
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    checkConnection();
  }, []);

  function exportBackup() {
    const backup = {
      version: 2,
      monde: 8,
      date: new Date().toISOString(),
      budget,
      portfolio: loadLocal("portfolio", [])
    };

    const blob = new Blob(
      [JSON.stringify(backup, null, 2)],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "empire-immo-sauvegarde.json";
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section>
      <div className="v2-heading">
        <div>
          <span className="v2-eyebrow">
            CONFIGURATION
          </span>
          <h1>Paramètres</h1>
          <p>Configure ton Empire Immo Optimizer.</p>
        </div>

        <SettingsIcon size={30} color="#d4af65" />
      </div>

      <div className="v2-panel">
        <h2>Capital disponible</h2>

        <input
          className="v2-input"
          type="text"
          inputMode="numeric"
          value={budget}
          placeholder="Saisir ton capital"
          onChange={e => setBudget(e.target.value)}
        />

        <div className="v2-result">
          <span>Capital enregistré</span>
          <strong>
            {formatMoney(toBigInt(budget))}
          </strong>
        </div>
      </div>

      <div className="v2-panel">
        <h2>
          <Database size={22} />
          {" "}Connexion API
        </h2>

        <div className="v2-result">
          <span>Monde</span>
          <strong>Monde 8</strong>
        </div>

        <div className="v2-result">
          <span>Serveur Express</span>
          <strong>
            {status?.serveur === "actif"
              ? "Connecté"
              : "Non confirmé"}
          </strong>
        </div>

        <div className="v2-result">
          <span>Clé API configurée</span>
          <strong>
            {status
              ? status.cleConfiguree
                ? "Oui"
                : "Non"
              : "Non confirmé"}
          </strong>
        </div>

        <div className="v2-result">
          <span>Cache du serveur</span>
          <strong>4 heures</strong>
        </div>

        <div className="v2-result">
          <span>Dernière mise à jour des bâtiments</span>
          <strong>
            {data?.mise_a_jour ?? "—"}
          </strong>
        </div>

        {error && <p>{error}</p>}

        <div className="v2-filters">
          <button
            className="v2-button"
            onClick={checkConnection}
            disabled={loading}
          >
            <RefreshCw size={18} />
            Tester la connexion
          </button>

          <button
            className="v2-button"
            onClick={() => refresh?.()}
          >
            <RefreshCw size={18} />
            Recharger les bâtiments
          </button>
        </div>
      </div>

      <div className="v2-panel">
        <h2>Stratégie de calcul</h2>

        {[
          ["Promotion", "Exclue"],
          ["Limite de stock", "Ignorée"],
          ["Classement", "Rendement net"],
          ["Prix", "Données API"],
          ["Calcul des montants entiers", "BigInt"],
          ["Période des revenus", "Période API"],
          ["Patrimoine", "Saisie manuelle"]
        ].map(([label, value]) => (
          <div className="v2-result" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>

      <div className="v2-panel">
        <h2>Sauvegarde des données</h2>

        <p>
          Exporte ton capital et ton patrimoine
          dans un fichier de sauvegarde.
        </p>

        <button
          className="v2-button"
          onClick={exportBackup}
        >
          <Download size={18} />
          Télécharger la sauvegarde
        </button>
      </div>

      <div className="v2-panel">
        <h2>
          <ShieldCheck size={22} />
          {" "}Sécurité
        </h2>

        <p>
          La clé API reste stockée dans les secrets
          GitHub Codespaces et utilisée par le serveur.
          Elle n'est pas incluse dans les sauvegardes.
        </p>
      </div>

      <div className="v2-panel">
        <h2>À propos</h2>

        <div className="v2-result">
          <span>Application</span>
          <strong>Empire Immo Optimizer</strong>
        </div>

        <div className="v2-result">
          <span>Version</span>
          <strong>2.0</strong>
        </div>
      </div>
    </section>
  );
}
