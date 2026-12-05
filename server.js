import express from "express";
const app = express();
app.get("/health", (req, res) => res.status(200).send("OK"));
if (process.env.RENDER === "true") {
  const username = process.env.APP_USERNAME;
  const password = process.env.APP_PASSWORD;

  if (!username || !password) {
    throw new Error("Identifiants manquants");
  }
  app.use((req, res, next) => {
    const expected = "Basic " + Buffer.from(
      username + ":" + password
    ).toString("base64");

    if (req.headers.authorization === expected) {
      return next();
    }

    res.setHeader(
      "WWW-Authenticate",
      'Basic realm="Empire Immo Optimizer"'
    );

    return res.status(401).send(
      "Authentification requise"
    );
  });
}
import path from "node:path";
import { fileURLToPath } from "node:url";

const PORT = process.env.PORT || 3001;

const API_KEY = process.env.EMPIRE_IMMO_API_KEY;
const BASE_URL = "https://monde8.empireimmo.com/api";

const CACHE_DURATION = 4 * 60 * 60 * 1000;

let cache = null;
let lastUpdate = 0;
let pending = null;


app.get("/api/status", (req, res) => {
  res.json({
    serveur: "actif",
    monde: 8,
    cleConfiguree: Boolean(API_KEY)
  });
});

app.get("/api/buildings", async (req, res) => {
  try {
    if (!API_KEY) {
      return res.status(503).json({
        erreur: "Clé API absente"
      });
    }

    if (cache && Date.now() - lastUpdate < CACHE_DURATION) {
      return res.json(cache);
    }

    if (!pending) {
      pending = (async () => {
        const response = await fetch(
          `${BASE_URL}/buildings.json?key=${encodeURIComponent(API_KEY)}`,
          { signal: AbortSignal.timeout(30000) }
        );

        if (!response.ok) {
          throw new Error("Erreur API");
        }

        const data = await response.json();

        if (!data.batiments_perso) {
          throw new Error("Données invalides");
        }

        cache = data;
        lastUpdate = Date.now();

        return cache;
      })().finally(() => {
        pending = null;
      });
    }

    res.json(await pending);

  } catch {
    res.status(502).json({
      erreur: "Impossible de récupérer les bâtiments"
    });
  }
});
let materialsCache = null;
let materialsUpdate = 0;
let materialsPending = null;
let materialsRetryAfter = 0;

app.get("/api/materials", async (req, res) => {
  try {
    if (!API_KEY) {
      return res.status(503).json({
        erreur: "Clé API absente"
      });
    }

    if (
      materialsCache &&
      Date.now() - materialsUpdate < CACHE_DURATION
    ) {
      return res.json(materialsCache);
    }

    if (Date.now() < materialsRetryAfter) {
      return res.status(503).json({
        erreur: "Actualisation temporairement suspendue"
      });
    }

    if (!materialsPending) {
      materialsPending = (async () => {
        const response = await fetch(
          `${BASE_URL}/materials.json?key=${encodeURIComponent(API_KEY)}`,
          { signal: AbortSignal.timeout(30000) }
        );

        if (!response.ok) {
          throw new Error("Erreur API matériaux");
        }

        const data = await response.json();

        materialsCache = data;
        materialsUpdate = Date.now();

        return data;
      })().catch(error => {
        materialsRetryAfter = Date.now() + 3600000;
        throw error;
      }).finally(() => {
        materialsPending = null;
      });
    }

    res.json(await materialsPending);

  } catch {
    res.status(502).json({
      erreur: "Impossible de récupérer les matériaux"
    });
  }
});
let playersCache = null;
let playersUpdate = 0;
let playersPending = null;
let playersRetryAfter = 0;

app.get("/api/players", async (req, res) => {
  try {
    if (!API_KEY) {
      return res.status(503).json({
        erreur: "Clé API absente"
      });
    }

    if (
      playersCache &&
      Date.now() - playersUpdate < CACHE_DURATION
    ) {
      return res.json(playersCache);
    }

    if (Date.now() < playersRetryAfter) {
      if (playersCache) {
        return res.json(playersCache);
      }

      return res.status(503).json({
        erreur: "Actualisation temporairement suspendue"
      });
    }

    if (!playersPending) {
      playersPending = (async () => {
        const response = await fetch(
          `${BASE_URL}/players.json?key=${encodeURIComponent(API_KEY)}`,
          {
            signal: AbortSignal.timeout(30000)
          }
        );

        if (!response.ok) {
          throw new Error("Erreur API joueurs");
        }

        const data = await response.json();

        playersCache = data;
        playersUpdate = Date.now();

        return data;
      })()
        .catch(error => {
          playersRetryAfter =
            Date.now() + 60 * 60 * 1000;

          throw error;
        })
        .finally(() => {
          playersPending = null;
        });
    }

    res.json(await playersPending);

  } catch {
    if (playersCache) {
      return res.json(playersCache);
    }

    res.status(502).json({
      erreur: "Impossible de récupérer les joueurs"
    });
  }
});
let worksCache = null;
let worksUpdate = 0;
let worksPending = null;
let worksRetryAfter = 0;

app.get("/api/works", async (req, res) => {
  try {
    if (!API_KEY) {
      return res.status(503).json({
        erreur: "Clé API absente"
      });
    }

    if (
      worksCache &&
      Date.now() - worksUpdate < CACHE_DURATION
    ) {
      return res.json(worksCache);
    }

    if (Date.now() < worksRetryAfter) {
      if (worksCache) {
        return res.json(worksCache);
      }

      return res.status(503).json({
        erreur: "Actualisation temporairement suspendue"
      });
    }

    if (!worksPending) {
      worksPending = (async () => {
        const response = await fetch(
          `${BASE_URL}/works.json?key=${encodeURIComponent(API_KEY)}`,
          {
            signal: AbortSignal.timeout(30000)
          }
        );

        if (!response.ok) {
          const reset = Number(
            response.headers.get("X-RateLimit-Reset")
          );

          worksRetryAfter = Math.max(
            Date.now() + 3600000,
            Number.isFinite(reset)
              ? reset * 1000
              : 0
          );

          throw new Error("Erreur API travaux");
        }

        const data = await response.json();

        worksCache = data;
        worksUpdate = Date.now();

        return data;
      })()
        .catch(error => {
          worksRetryAfter = Math.max(
            worksRetryAfter,
            Date.now() + 3600000
          );

          throw error;
        })
        .finally(() => {
          worksPending = null;
        });
    }

    res.json(await worksPending);

  } catch {
    if (worksCache) {
      return res.json(worksCache);
    }

    res.status(502).json({
      erreur: "Impossible de récupérer les travaux"
    });
  }
});

const __dirname = path.dirname(
  fileURLToPath(import.meta.url)
);

app.use(express.static(
  path.join(__dirname, "dist")
));

app.get("/", (req, res) => {
  res.sendFile(
    path.join(__dirname, "dist", "index.html")
  );
});

app.listen(PORT, "0.0.0.0", () => {
  console.log("Serveur Empire Immo actif");
  console.log("Port : " + PORT);
  console.log("Clé API : " + (API_KEY ? "OK" : "ABSENTE"));
});
