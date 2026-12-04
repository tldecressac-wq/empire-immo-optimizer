export async function fetchBuildings() {
  const response = await fetch("/api/buildings", {
    signal: AbortSignal.timeout(40000)
  });

  if (!response.ok) {
    throw new Error("Impossible de récupérer les bâtiments");
  }

  const data = await response.json();

  if (!data.batiments_perso) {
    throw new Error("Données API invalides");
  }

  return data;
}

export async function fetchStatus() {
  const response = await fetch("/api/status", {
    signal: AbortSignal.timeout(10000)
  });

  if (!response.ok) {
    throw new Error("Serveur indisponible");
  }

  return response.json();
}

export function saveLocal(key, value) {
  localStorage.setItem(
    "empire_immo_v2_" + key,
    JSON.stringify(value, (_, v) =>
      typeof v === "bigint" ? v.toString() : v
    )
  );
}

export function loadLocal(key, fallback = null) {
  try {
    const value = localStorage.getItem(
      "empire_immo_v2_" + key
    );

    return value === null
      ? fallback
      : JSON.parse(value);
  } catch {
    return fallback;
  }
}
