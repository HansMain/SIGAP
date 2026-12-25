import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import authRoutes from "./routes/auth";
import publicRoutes from "./routes/public";
import dashboardRoutes from "./routes/dashboard";
import masterRoutes from "./routes/master";
import subjectsRoutes from "./routes/subjects";
import assessmentsRoutes from "./routes/assessments";
import announcementsRoutes from "./routes/announcements";
import rulesRoutes from "./routes/rules";
import literatureRoutes from "./routes/literature";
import recommendationsRoutes from "./routes/recommendations";
import journalsRoutes from "./routes/journals";
import monitoringRoutes from "./routes/monitoring";

const app = express();
app.set("trust proxy", 1);
const PORT = Number(process.env.PORT || 4000);
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "http://localhost:3000";

app.use(
  cors({
    origin: (origin, cb) => {
      if (
        !origin ||
        origin === FRONTEND_ORIGIN ||
        /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/.test(
          origin
        ) ||
        /^https:\/\/[a-zA-Z0-9.-]+\.(lhr\.life|trycloudflare\.com|loca\.lt)$/.test(origin)
      ) {
        cb(null, true);
      } else {
        cb(null, false);
      }
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "BE - SIGAP", timestamp: new Date().toISOString() });
});

app.use("/api/public", publicRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/master", masterRoutes);
app.use("/api/subjects", subjectsRoutes);
app.use("/api/assessments", assessmentsRoutes);
app.use("/api/announcements", announcementsRoutes);
app.use("/api/rules", rulesRoutes);
app.use("/api/literature", literatureRoutes);
app.use("/api/recommendations", recommendationsRoutes);
app.use("/api/journals", journalsRoutes);
app.use("/api/monitoring", monitoringRoutes);

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Endpoint API SIGAP tidak ditemukan." });
});

app.listen(PORT, "127.0.0.1", () => {
  console.log(`[BE - SIGAP] Backend API Server berjalan di http://127.0.0.1:${PORT}`);
});
