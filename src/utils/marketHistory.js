import { prepareBuildings } from "./calculations";

const DB_NAME = "EmpireImmoMarket";
const DB_VERSION = 1;
const STORE = "snapshots";

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(
      DB_NAME,
      DB_VERSION
    );

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(
          STORE,
          { keyPath: "id" }
        );

        store.createIndex(
          "building",
          "buildingKey",
          { unique: false }
        );

        store.createIndex(
          "date",
          "date",
          { unique: false }
        );
      }
    };

    request.onsuccess = () =>
      resolve(request.result);

    request.onerror = () =>
      reject(request.error);
  });
}

function serialize(value) {
  return value == null
    ? null
    : value.toString();
}

export function buildingKey(category, building) {
  return JSON.stringify([
    category,
    building.id ?? null,
    building.nom,
    building.type ?? "",
    building.niveau ?? ""
  ]);
}

export async function recordMarketSnapshot(data) {
  if (!data?.mise_a_jour) return 0;

  const date = String(data.mise_a_jour);

  const categories = [
    ["personal", data.batiments_perso],
    ["companies", data.batiments_entreprise],
    ["lands", data.batiments_terrain]
  ];

  const snapshots = [];

  for (const [category, source] of categories) {
    const buildings = prepareBuildings(source);

    for (const building of buildings) {
      const key = buildingKey(
        category,
        building
      );

      snapshots.push({
        id: JSON.stringify([key, date]),
        buildingKey: key,
        category,
        name: building.nom,
        type: building.type ?? "",
        level: building.niveau ?? "",
        date,
        price: serialize(building.price),
        rent: serialize(building.rent),
        charges: serialize(building.charges),
        tax: serialize(building.tax),
        net: serialize(building.net),
        grossYield: building.grossYield,
        netYield: building.netYield,
        promotion: serialize(building.promotion)
      });
    }
  }

  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(
      STORE,
      "readwrite"
    );

    const store = transaction.objectStore(STORE);

    for (const snapshot of snapshots) {
      store.put(snapshot);
    }

    transaction.oncomplete = () => {
      db.close();
      resolve(snapshots.length);
    };

    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };

    transaction.onabort = () => {
      db.close();
      reject(transaction.error);
    };
  });
}

export async function getBuildingHistory(key) {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(
      STORE,
      "readonly"
    );

    const request = transaction
      .objectStore(STORE)
      .index("building")
      .getAll(key);

    request.onsuccess = () => {
      const rows = request.result.sort(
        (a, b) => a.date.localeCompare(b.date)
      );

      db.close();
      resolve(rows);
    };

    request.onerror = () => {
      db.close();
      reject(request.error);
    };
  });
}

export async function getAllMarketHistory() {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(
      STORE,
      "readonly"
    );

    const request = transaction
      .objectStore(STORE)
      .getAll();

    request.onsuccess = () => {
      db.close();
      resolve(request.result);
    };

    request.onerror = () => {
      db.close();
      reject(request.error);
    };
  });
}

export async function getMarketHistoryCount() {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const request = db
      .transaction(STORE, "readonly")
      .objectStore(STORE)
      .count();

    request.onsuccess = () => {
      db.close();
      resolve(request.result);
    };

    request.onerror = () => {
      db.close();
      reject(request.error);
    };
  });
}
