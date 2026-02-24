import express from "express";
import { createServer as createViteServer } from "vite";
import { getEntries, createEntry, updateEntry, deleteEntry } from "./src/db";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/entries", (req, res) => {
    try {
      const entries = getEntries();
      res.json(entries);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "获取日志失败" });
    }
  });

  app.post("/api/entries", (req, res) => {
    try {
      const { date, completed_work, next_day_plan, blockers } = req.body;
      if (!date || !completed_work || !next_day_plan) {
        return res.status(400).json({ error: "缺少必填字段" });
      }
      createEntry({ date, completed_work, next_day_plan, blockers: blockers || "" });
      res.status(201).json({ success: true });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "创建日志失败" });
    }
  });

  app.put("/api/entries/:id", (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updates = req.body;
      updateEntry(id, updates);
      res.json({ success: true });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "更新日志失败" });
    }
  });

  app.delete("/api/entries/:id", (req, res) => {
    try {
      const id = parseInt(req.params.id);
      deleteEntry(id);
      res.json({ success: true });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "删除日志失败" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production static file serving would go here if we were building for prod
    // For this environment, we mostly rely on the dev server structure
    app.use(express.static('dist'));
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
