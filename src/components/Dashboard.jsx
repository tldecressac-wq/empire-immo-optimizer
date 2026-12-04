import {
  Wallet, Building2, TrendingUp,
  Briefcase, RefreshCw, Landmark
} from "lucide-react";

import {
  formatMoney,
  formatPercent,
  toBigInt,
  simulatePurchase
} from "../utils/calculations";

export default function Dashboard({
  data,
  personal = [],
  companies = [],
  budget = "",
  setBudget,
  refresh,
  loading,
  error
}) {
  const capital = toBigInt(budget);

  const top = personal
    .filter(b => b.netYield !== null && b.netYield > 0)
    .slice(0, 5);

  const best = top[0];

  const affordable = personal.find(
    b => capital !== null &&
    capital >= b.price &&
    b.netYield > 0
  );

  const simulation = affordable
    ? simulatePurchase(affordable, budget)
    : null;

  const cards = [
    {
      label: "Capital disponible",
      value: formatMoney(capital),
      icon: Wallet
    },
    {
      label: "Bâtiments personnels",
      value: personal.length,
      icon: Building2
    },
    {
      label: "Bâtiments d'entreprise",
      value: companies.length,
      icon: Briefcase
    },
    {
      label: "Meilleur rendement net",
      value: formatPercent(best?.netYield ?? null),
      icon: TrendingUp
    }
  ];

  return (
    <section className="v2-dashboard">

      <div className="v2-heading">
        <div>
          <span className="v2-eyebrow">
            CENTRE DE CONTRÔLE
          </span>
          <h1>Vue d'ensemble</h1>
          <p>Pilote ton empire immobilier.</p>
        </div>

        <button
          className="v2-button"
          onClick={refresh}
          disabled={loading}
        >
          <RefreshCw size={17} />
          {loading ? "Chargement..." : "Actualiser"}
        </button>
      </div>

      <div className="v2-status">
        <strong>
          {error ? "Erreur de connexion" :
            loading ? "Actualisation..." :
            data ? "API connectée" : "Non connecté"}
        </strong>

        <p>
          {error || (
            "Dernière mise à jour : " +
            (data?.mise_a_jour ?? "—")
          )}
        </p>
      </div>

      <div className="v2-panel">
        <label>Capital disponible</label>

        <input
          className="v2-input"
          type="text"
          inputMode="numeric"
          placeholder="Saisir ton capital exact"
          value={budget}
          onChange={e => setBudget(e.target.value)}
        />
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

      <div className="v2-columns">

        <div className="v2-panel">
          <h2>Meilleures opportunités</h2>
          <p>Rendement net hors promotion</p>

          {top.map((b, i) => (
            <div className="v2-ranking" key={i}>
              <div className="v2-ranking-title">
                <span>{i + 1}. {b.nom}</span>
                <strong>
                  {formatPercent(b.netYield)}
                </strong>
              </div>

              <div className="v2-progress">
                <div style={{
                  width: `${b.netYield / best.netYield * 100}%`
                }} />
              </div>

              <small>{formatMoney(b.price)}</small>
            </div>
          ))}
        </div>

        <div className="v2-panel">
          <Landmark color="#d4af65" size={28} />

          <h2>Meilleur rendement accessible</h2>

          {affordable && simulation ? (
            <>
              <h3>{affordable.nom}</h3>

              <div className="v2-result">
                <span>Rendement net</span>
                <strong>
                  {formatPercent(affordable.netYield)}
                </strong>
              </div>

              <div className="v2-result">
                <span>Quantité achetable</span>
                <strong>
                  {simulation.quantity.toLocaleString("fr-FR")}
                </strong>
              </div>

              <div className="v2-result">
                <span>Investissement total</span>
                <strong>
                  {formatMoney(simulation.totalCost)}
                </strong>
              </div>

              <div className="v2-result">
                <span>Capital restant</span>
                <strong>
                  {formatMoney(simulation.remaining)}
                </strong>
              </div>

              <div className="v2-result">
                <span>Revenu net par période</span>
                <strong>
                  {formatMoney(simulation.totalNet)}
                </strong>
              </div>
            </>
          ) : (
            <p>
              Renseigne un capital suffisant pour
              afficher une opportunité accessible.
            </p>
          )}

          <small>
            Simulation sur un seul type de bâtiment,
            hors promotion et sans limite de stock.
          </small>
        </div>

      </div>
    </section>
  );
}
