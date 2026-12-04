import { toBigInt } from "./calculations";

export function normalizeName(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

export function parsePortfolio(
  text,
  personal = [],
  companies = [],
  lands = []
) {
  const catalog = [
    ...personal.map(b => ({
      ...b, category: "personal"
    })),
    ...companies.map(b => ({
      ...b, category: "companies"
    })),
    ...lands.map(b => ({
      ...b, category: "lands"
    }))
  ];

  const imported = [];
  const rejected = [];

  const lines = text.split(/\r?\n/);
  const records = [];

  let current = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) continue;

    const full = line.match(
      /^(.+?)\t+([\d\s]+)\t+([\d\s]+)\s*[Ø€]/
    );

    const simple = line.match(
      /^(.+?)[;\t|]\s*([\d\s]+)$/
    );

    if (full || simple) {
      if (current) records.push(current);

      current = {
        name: (full || simple)[1].trim(),
        quantity: (full || simple)[2],
        status: simple && !full
          ? "unknown"
          : "pending"
      };

      continue;
    }

    if (current) {
      if (/En location/i.test(line)) {
        current.status = "active";
      } else if (/\bInactif\b/i.test(line)) {
        current.status = "inactive";
      }
    }
  }

  if (current) records.push(current);

  if (!records.length && text.trim()) {
    rejected.push({
      line: text,
      reason: "Aucun bâtiment reconnu"
    });
  }

  for (const record of records) {
    const quantity = toBigInt(record.quantity);

    if (quantity === null || quantity <= 0n) {
      rejected.push({
        line: record.name,
        reason: "Quantité invalide"
      });
      continue;
    }

    const matches = catalog.filter(
      b => normalizeName(b.nom) ===
        normalizeName(record.name)
    );

    if (matches.length !== 1) {
      rejected.push({
        line: record.name,
        reason: matches.length === 0
          ? "Bâtiment introuvable"
          : "Plusieurs correspondances"
      });
      continue;
    }

    const building = matches[0];

    let existing = imported.find(
      p => p.name === building.nom &&
        p.category === building.category
    );

    if (!existing) {
      existing = {
        id: crypto.randomUUID(),
        name: building.nom,
        category: building.category,
        quantity: "0",
        activeQuantity: "0",
        inactiveQuantity: "0",
        unknownQuantity: "0"
      };

      imported.push(existing);
    }

    existing.quantity = (
      BigInt(existing.quantity) + quantity
    ).toString();

    const field =
      record.status === "active"
        ? "activeQuantity"
        : record.status === "inactive"
          ? "inactiveQuantity"
          : "unknownQuantity";

    existing[field] = (
      BigInt(existing[field]) + quantity
    ).toString();
  }

  return { imported, rejected };
}
