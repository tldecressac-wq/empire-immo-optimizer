import { loadLocal, saveLocal } from "./api";

export function getPlayerHistory(pseudo) {
  const key = "player_history_" +
    pseudo.trim().toLowerCase();

  return loadLocal(key, []);
}

export function recordPlayerHistory(player, date) {
  if (!player?.pseudo || !date) return [];

  const key = "player_history_" +
    player.pseudo.trim().toLowerCase();

  const history = getPlayerHistory(player.pseudo);

  const snapshot = {
    date: String(date),
    pseudo: player.pseudo,
    points: String(player.points ?? ""),
    classement: player.classement,
    niveau: player.niveau,
    ville: player.ville,
    approximatePoints:
      typeof player.points === "number" &&
      !Number.isSafeInteger(player.points)
  };

  const next = history.filter(
    entry => entry.date !== snapshot.date
  );

  next.push(snapshot);

  next.sort(
    (a, b) => a.date.localeCompare(b.date)
  );

  saveLocal(key, next);

  return next;
}
