import {
  getPlayerHistory,
  recordPlayerHistory
} from "../utils/history";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from "recharts";

import { useState, useEffect } from "react";

import {
  User,
  Trophy,
  Star,
  MapPin,
  TrendingUp,
  RefreshCw,
  Search
} from "lucide-react";

import {
  loadLocal,
  saveLocal
} from "../utils/api";

export default function Player() {
  const [pseudo, setPseudo] = useState(
    () => loadLocal("pseudo", "")
  );

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [history, setHistory] = useState([]);

  async function refresh() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        "/api/players",
        { signal: AbortSignal.timeout(40000) }
      );

      if (!response.ok) {
        throw new Error("API joueurs indisponible");
      }

      const result = await response.json();

      if (!Array.isArray(result.joueurs)) {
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

  useEffect(() => {
    saveLocal("pseudo", pseudo);
  }, [pseudo]);

  const players = data?.joueurs ?? [];

  const search = pseudo.trim().toLowerCase();

  const player = search
    ? players.find(
        p => String(p.pseudo ?? "")
          .toLowerCase() === search
      )
    : null;

  const suggestions = search && !player
    ? players.filter(
        p => String(p.pseudo ?? "")
          .toLowerCase().includes(search)
      ).slice(0, 10)
    : [];
useEffect(() => {
  if (!player) {
    setHistory([]);
    return;
  }

  if (!data?.mise_a_jour) {
    setHistory(getPlayerHistory(player.pseudo));
    return;
  }

  setHistory(
    recordPlayerHistory(
      player,
      data.mise_a_jour
    )
  );
}, [player, data?.mise_a_jour]);

const chartData = history.map(entry => ({
  date: entry.date.slice(0, 16),
  points: entry.points === ""
    ? null
    : Number(entry.points),
  classement: entry.classement == null
    ? null
    : Number(entry.classement),
  niveau: entry.niveau
}));

const first = history[0];
const last = history[history.length - 1];

const rankProgress =
  history.length >= 2 &&
  first?.classement != null &&
  last?.classement != null
    ? Number(first.classement) -
      Number(last.classement)
    : null;

const pointsProgress =
  history.length >= 2 &&
  Number(first?.points) > 0 &&
  last?.points !== ""
    ? (
        Number(last.points) /
        Number(first.points) - 1
      ) * 100
    : null;

  function number(value) {
    if (value == null) return "—";

    if (
      typeof value === "number" &&
      !Number.isSafeInteger(value)
    ) {
      return "≈ " + value.toLocaleString("fr-FR");
    }

    try {
      return BigInt(value).toLocaleString("fr-FR");
    } catch {
      return String(value);
    }
  }

  const cards = player ? [
    ["Pseudo", player.pseudo, User],
    ["Classement mondial",
      number(player.classement), Trophy],
    ["Niveau", number(player.niveau), Star],
    ["Points", number(player.points), TrendingUp],
    ["Ville", player.ville ?? "—", MapPin],
    ["Joueurs recensés",
      number(players.length), User]
  ] : [];

  return (
    <section>
      <div className="v2-heading">
        <div>
          <span className="v2-eyebrow">
            PROGRESSION DU JOUEUR
          </span>

          <h1>Mon profil</h1>

          <p>
            Suis ta progression dans le Monde 8.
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
{player && (
  <>
    <div className="v2-panel">
      <h2>Historique de progression</h2>

      <div className="v2-stats">
        <div className="v2-stat">
          <span>Relevés enregistrés</span>
          <strong>{history.length}</strong>
        </div>

        <div className="v2-stat">
          <span>Places gagnées</span>

          <strong style={{
            color: rankProgress >= 0
              ? "#79c99e"
              : "#e57373"
          }}>
            {rankProgress === null
              ? "—"
              : (rankProgress > 0 ? "+" : "") +
                rankProgress}
          </strong>
        </div>

        <div className="v2-stat">
          <span>Progression des points</span>

          <strong style={{
            color: pointsProgress >= 0
              ? "#79c99e"
              : "#e57373"
          }}>
            {pointsProgress === null
              ? "—"
              : (pointsProgress > 0 ? "+" : "") +
                pointsProgress.toFixed(3) + " %"}
          </strong>
        </div>
      </div>

      {history.length < 2 && (
        <p>
          En attente de nouvelles données API.
          Les graphiques évolueront au fil
          des prochains relevés.
        </p>
      )}
    </div>

    <div className="v2-panel">
      <h2>Évolution des points</h2>

      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={chartData}>
          <CartesianGrid
            stroke="#303136"
            strokeDasharray="3 3"
          />

          <XAxis
            dataKey="date"
            stroke="#999"
            fontSize={10}
          />

          <YAxis
            stroke="#999"
            domain={["auto", "auto"]}
            tickFormatter={v =>
              Number(v).toExponential(2)
            }
          />

          <Tooltip
            contentStyle={{
              background: "#191a1d",
              border: "1px solid #444",
              color: "#fff"
            }}
            formatter={v => [
              Number(v).toLocaleString("fr-FR"),
              "Points"
            ]}
          />

          <Line
            type="monotone"
            dataKey="points"
            stroke="#d4af65"
            strokeWidth={3}
            dot={{ r: 4 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>

    <div className="v2-panel">
      <h2>Évolution du classement mondial</h2>

      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={chartData}>
          <CartesianGrid
            stroke="#303136"
            strokeDasharray="3 3"
          />

          <XAxis
            dataKey="date"
            stroke="#999"
            fontSize={10}
          />

          <YAxis
            reversed
            allowDecimals={false}
            domain={["auto", "auto"]}
            stroke="#999"
          />

          <Tooltip
            contentStyle={{
              background: "#191a1d",
              border: "1px solid #444",
              color: "#fff"
            }}
            formatter={v => [
              v,
              "Classement"
            ]}
          />

          <Line
            type="monotone"
            dataKey="classement"
            stroke="#79c99e"
            strokeWidth={3}
            dot={{ r: 4 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  </>
)}

      <div className="v2-panel">
        <h2>
          <Search size={20} />
          {" "}Rechercher mon profil
        </h2>

        <label>Pseudo Empire Immo</label>

        <input
          className="v2-input"
          placeholder="Entre ton pseudo exact"
          value={pseudo}
          onChange={e => setPseudo(e.target.value)}
        />

        {loading && (
          <p>Chargement des joueurs...</p>
        )}

        {error && (
          <div className="v2-error">
            {error}
          </div>
        )}

        {!loading && !error && search && !player && (
          <p>Aucun joueur correspondant exactement.</p>
        )}

        {suggestions.map((p, i) => (
          <button
            key={i}
            className="v2-button"
            style={{ margin: 4 }}
            onClick={() => setPseudo(p.pseudo)}
          >
            {p.pseudo}
          </button>
        ))}
      </div>

      {player && (
        <div className="v2-stats">
          {cards.map(([label, value, Icon]) => (
            <div
              className="v2-stat"
              key={label}
              style={{ minWidth: 0 }}
            >
              <Icon size={22} color="#d4af65" />

              <span>{label}</span>

              <strong style={{
                overflowWrap: "anywhere"
              }}>
                {value}
              </strong>
            </div>
          ))}
        </div>
      )}

      <div className="v2-panel">
        <h2>Informations du serveur</h2>

        <p>Monde : 8</p>

        <p>
          Joueurs recensés : {number(players.length)}
        </p>

        <p>
          Dernière mise à jour API :
          {" "}{data?.mise_a_jour ?? "Non renseignée"}
        </p>

        <small>
          Données publiques de l'API Empire Immo.
          Actualisation automatique toutes les
          quatre heures lorsque cette page est ouverte.
          Le pseudo est sauvegardé localement.
        </small>
      </div>
    </section>
  );
}
