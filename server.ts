import express from "express";
import path from "path";
import cors from "cors";
import { createServer as createViteServer } from "vite";
import { setupMockDb, Drug } from "./server/db";
import { getJobs, createJob, getNotifications } from "./server/scraper/queue";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Setup Middleware
  app.use(cors());
  app.use(express.json());

  // Setup DB (Using JSON File DB in development for preview capability)
  await setupMockDb();

  // ----- REST API ENDPOINTS -----
  
  // Healthcheck
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", service: "VetsDrugs Backend", db: "connected" });
  });

  // Scraper API Endpoints
  app.get("/api/scraper/jobs", (req, res) => {
    res.json({ jobs: getJobs() });
  });

  app.post("/api/scraper/jobs", (req, res) => {
    const { sourceUrl } = req.body;
    if (!sourceUrl) {
      return res.status(400).json({ error: "sourceUrl is required" });
    }
    const job = createJob(sourceUrl);
    res.json({ job });
  });

  app.get("/api/notifications", (req, res) => {
    res.json({ notifications: getNotifications() });
  });

  app.post("/api/notifications/read", (req, res) => {
    // mark all as read
    const notifs = getNotifications();
    notifs.forEach(n => n.read = true);
    res.json({ success: true });
  });

  // Example Drug Search Endpoint
  app.get("/api/drugs/search", async (req, res) => {
    const q = (req.query.q || "") as string;
    try {
      const dbResults = await Drug.findAll({
        where: q ? {
          [Symbol.for('or')]: [
            { name: { 'like': `%${q}%` } },
            { generic: { 'like': `%${q}%` } },
            { class: { 'like': `%${q}%` } }
          ]
        } : null
      });
      res.json({
        results: dbResults,
        query: q
      });
    } catch (e) {
      console.error("Db error", e);
      res.status(500).json({ error: "Db error" });
    }
  });

  // Fetch drug by id
  app.get("/api/drugs/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const results = await Drug.findAll();
      const drug = results.find((d: any) => d.id === id);
      if (drug) {
        res.json(drug);
      } else {
        res.status(404).json({ error: "Drug not found" });
      }
    } catch (e) {
      console.error("Db error", e);
      res.status(500).json({ error: "Db error" });
    }
  });

  // Create drug
  app.post("/api/drugs", async (req, res) => {
    try {
      const newDrug = await Drug.create(req.body);
      res.json(newDrug);
    } catch (e) {
      console.error("Db error", e);
      res.status(500).json({ error: "Db error" });
    }
  });

  // Update drug
  app.put("/api/drugs/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updatedDrug = await Drug.update(id, req.body);
      if (updatedDrug) {
        res.json(updatedDrug);
      } else {
        res.status(404).json({ error: "Drug not found" });
      }
    } catch (e) {
      console.error("Db error", e);
      res.status(500).json({ error: "Db error" });
    }
  });

  // Delete drug
  app.delete("/api/drugs/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const deletedDrug = await Drug.delete(id);
      if (deletedDrug) {
        res.json({ success: true, deleted: deletedDrug });
      } else {
        res.status(404).json({ error: "Drug not found" });
      }
    } catch (e) {
      console.error("Db error", e);
      res.status(500).json({ error: "Db error" });
    }
  });

  // Example Categories Endpoint
  app.get("/api/categories", (req, res) => {
    res.json({
      species: ["Canine", "Feline", "Equine", "Bovine", "Porcine", "Poultry", "Exotic"],
      diseases: ["Bacterial Infections", "Viral Diseases", "Parasitic", "Respiratory", "Gastrointestinal", "Cardiovascular", "Dermatological"]
    });
  });

  // Example Auth Endpoint
  app.post("/api/auth/login", (req, res) => {
    // In production, verity credentials and issue a JWT using process.env.JWT_SECRET
    res.json({ token: "mock_jwt_token_123", user: { id: 99, email: req.body.email, role: "vet" } });
  });

  // ----- VITE MIDDLEWARE (Development) OR STATIC SERVING (Production) -----
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`VetsDrugs API and Client Server running on http://localhost:${PORT}`);
  });
}

startServer();
