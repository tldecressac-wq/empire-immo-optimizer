import GlobalStrategy from "./components/GlobalStrategy";
import { prepareFactories } from "./utils/industrial";
import { loadIndustrySettings } from "./utils/industrySettings";
import { Globe } from "lucide-react";
import History from "./components/History";
import { History as HistoryIcon } from "lucide-react";
import { recordMarketSnapshot } from "./utils/marketHistory";
import Player from "./components/Player";
import { User } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import Optimizer from "./components/Optimizer";
import { Target } from "lucide-react";
import Industry from "./components/Industry";
import { Cog } from "lucide-react";
import {
  LayoutDashboard,
  Building2,
  Factory,
  TrendingUp,
  Calculator,
  Package,
  Hammer,
  Settings as SettingsIcon,
  Landmark,
  RefreshCw,
  Menu,
  X
} from "lucide-react";

import Dashboard from "./components/Dashboard";
import Investments from "./components/Investments";
import Simulator from "./components/Simulator";
import Portfolio from "./components/Portfolio";
import Companies from "./components/Companies";
import Materials from "./components/Materials";
import Works from "./components/Works";
import Settings from "./components/Settings";

import {
  fetchBuildings,
  saveLocal,
  loadLocal
} from "./utils/api";

import {
  prepareBuildings,
  formatMoney,
  toBigInt
} from "./utils/calculations";

import "./App.css";

const navigation = [
  ["dashboard", "Tableau de bord", LayoutDashboard],
  ["player", "Mon profil", User],
  ["portfolio", "Patrimoine", Building2],
  ["companies", "Entreprises", Factory],
  ["industry", "Industrie", Cog],
  ["investments", "Investissements", TrendingUp],
  ["optimizer", "Optimiseur", Target],
  ["global", "Stratégie globale", Globe],
  ["history", "Historique du marché", HistoryIcon],
  ["simulator", "Simulateur", Calculator],
  ["materials", "Matériaux", Package],
  ["works", "Travaux", Hammer],
  ["settings", "Paramètres", SettingsIcon]
];

export default function App() {
  const [page, setPage] = useState("dashboard");
  const [menuOpen, setMenuOpen] = useState(false);

  const [budget, setBudget] = useState(
    () => loadLocal("budget", "")
  );

  const [data, setData] = useState(null);
  const [industrialData, setIndustrialData] =
  useState(null);

const [industrialError, setIndustrialError] =
  useState("");

const [industrialLoading, setIndustrialLoading] =
  useState(false);

const [industryOptions, setIndustryOptions] =
  useState(loadIndustrySettings);

useEffect(() => {
  if (page !== "global") return;

  let active = true;

  setIndustryOptions(loadIndustrySettings());

  async function refreshIndustry() {
    setIndustrialLoading(true);
    setIndustrialError("");

    try {
      const response = await fetch(
        "/api/materials",
        {
          signal: AbortSignal.timeout(40000)
        }
      );

      if (!response.ok) {
        throw new Error("API industrielle indisponible");
      }

      const result = await response.json();

      if (
        !Array.isArray(result.usines) ||
        !Array.isArray(result.materiaux)
      ) {
        throw new Error("Données industrielles invalides");
      }

      if (active) {
        setIndustrialData(result);
      }
    } catch (e) {
      if (active) {
        setIndustrialError(e.message);
      }
    } finally {
      if (active) {
        setIndustrialLoading(false);
      }
    }
  }

  refreshIndustry();

  const timer = setInterval(
    refreshIndustry,
    4 * 60 * 60 * 1000
  );

  return () => {
    active = false;
    clearInterval(timer);
  };
}, [page]);

const globalFactories = useMemo(
  () => prepareFactories(
    industrialData,
    industryOptions
  ),
  [industrialData, industryOptions]
);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function refresh() {
  setLoading(true);
  setError("");

  try {
    const newData = await fetchBuildings();

    try {
      const count = await recordMarketSnapshot(newData);

      console.log(
        "Historique du marché :",
        count,
        "bâtiments traités"
      );
    } catch (historyError) {
      console.error(
        "Erreur historique :",
        historyError
      );
    }

    setData(newData);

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

  useEffect(() => {
    saveLocal("budget", budget);
  }, [budget]);

  const personal = useMemo(
    () => prepareBuildings(data?.batiments_perso),
    [data]
  );

  const companies = useMemo(
    () => prepareBuildings(data?.batiments_entreprise),
    [data]
  );

  const lands = useMemo(
    () => prepareBuildings(data?.batiments_terrain),
    [data]
  );

  const sharedProps = {
    data,
    personal,
    companies,
    lands,
    budget,
    setBudget,
    refresh,
    loading,
    error
  };

  function renderPage() {
    switch (page) {
      case "history":
  return <History {...sharedProps} />;
  
      case "optimizer":
  return <Optimizer {...sharedProps} />;
  
      case "player":
  return <Player {...sharedProps} />;
  
      case "dashboard":
        return <Dashboard {...sharedProps} />;

      case "portfolio":
        return <Portfolio {...sharedProps} />;

      case "companies":
        return <Companies {...sharedProps} />;
        
        case "industry":
  return <Industry {...sharedProps} />;

      case "investments":
        return <Investments {...sharedProps} />;

      case "simulator":
        return <Simulator {...sharedProps} />;

      case "materials":
        return <Materials {...sharedProps} />;

      case "works":
        return <Works {...sharedProps} />;

      case "settings":
        return <Settings {...sharedProps} />;

        case "global":
  return (
    <>
      {industrialLoading && (
        <div className="v2-panel">
          Chargement des données industrielles...
        </div>
      )}

      {industrialError && (
        <div className="v2-error">
          {industrialError}
        </div>
      )}

      <GlobalStrategy
        {...sharedProps}
        factories={
          industrialLoading || industrialError
            ? []
            : globalFactories
        }
      />
    </>
  );


      default:
        return <Dashboard {...sharedProps} />;
    }
  }

  return (
    <div className="v2-app">

      {menuOpen && (
        <div
          className="v2-overlay"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <aside className={
        "v2-sidebar " +
        (menuOpen ? "v2-sidebar-open" : "")
      }>

        <div className="v2-brand">
          <div className="v2-brand-icon">
            <Landmark size={28} />
          </div>

          <div>
            <strong>EMPIRE IMMO</strong>
            <span>OPTIMIZER V2</span>
          </div>

          <button
            className="v2-close-menu"
            onClick={() => setMenuOpen(false)}
            aria-label="Fermer le menu"
          >
            <X size={22} />
          </button>
        </div>

        <div className="v2-world">
          <span>MONDE ACTIF</span>
          <strong>Monde 8</strong>
        </div>

        <nav className="v2-navigation">
          {navigation.map(([key, label, Icon]) => (
            <button
              key={key}
              className={
                "v2-nav-button " +
                (page === key ? "active" : "")
              }
              onClick={() => {
                setPage(key);
                setMenuOpen(false);
              }}
            >
              <Icon size={20} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="v2-sidebar-footer">
          <div className="v2-connection">
            <span className={
              "v2-dot " +
              (loading
                ? "loading"
                : data && !error
                  ? "online"
                  : "offline")
            } />

            {loading
              ? "Connexion..."
              : data && !error
                ? "API connectée"
                : "API indisponible"}
          </div>

          <small>Empire Immo Optimizer 2.0</small>
        </div>
      </aside>

      <main className="v2-main">

        <header className="v2-topbar">

          <button
            className="v2-menu-toggle"
            onClick={() => setMenuOpen(true)}
            aria-label="Ouvrir le menu"
          >
            <Menu size={25} />
          </button>

          <div className="v2-topbar-title">
            {navigation.find(
              item => item[0] === page
            )?.[1]}
          </div>

          <div className="v2-topbar-capital">
            <span>CAPITAL DISPONIBLE</span>
            <strong>
              {formatMoney(toBigInt(budget))}
            </strong>
          </div>

          <button
            className="v2-button"
            onClick={refresh}
            disabled={loading}
            aria-label="Actualiser les bâtiments"
          >
            <RefreshCw
              size={18}
              className={loading ? "v2-spin" : ""}
            />
          </button>

        </header>

        <div className="v2-content">

          {error && (
            <div className="v2-error">
              {error}

              <button
                className="v2-button"
                onClick={refresh}
              >
                Réessayer
              </button>
            </div>
          )}

          {renderPage()}

        </div>

        <footer className="v2-footer">
          Empire Immo Optimizer V2
          {" • "}
          Monde 8
          {" • "}
          Dernière mise à jour :
          {" "}
          {data?.mise_a_jour ?? "—"}
        </footer>

      </main>
    </div>
  );
}
