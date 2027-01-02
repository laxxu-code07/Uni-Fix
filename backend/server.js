import "dotenv/config";
import cookieParser from "cookie-parser";
import express from "express";
import path from "node:path";
import { initializeDatabase } from "./src/config/initDb.js";
import { errorHandler } from "./src/middleware/errorHandler.js";
import { notFound } from "./src/middleware/notFound.js";
import { requestLogger } from "./src/middleware/requestLogger.js";
import authRoutes from "./src/routes/authRoutes.js";
import maintenanceRequestRoutes from "./src/routes/maintenanceRequestRoutes.js";
import userRoutes from "./src/routes/userRoutes.js";

const app = express();
const port = Number(process.env.PORT) || 8000;

app.use(requestLogger);
app.use(express.json());
app.use(cookieParser());
app.use("/uploads/profile-pictures", express.static(path.resolve("uploads/profile-pictures")));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", message: "Uni-Fix API is healthy" });
});

app.use("/api/auth", authRoutes);
app.use("/api/requests", maintenanceRequestRoutes);
app.use("/api/users", userRoutes);
app.use(notFound);
app.use(errorHandler);

async function startServer() {
  try {
    await initializeDatabase();
    app.listen(port, () => {
      console.log(`Uni-Fix API listening on http://localhost:${port}`);
    });
  } catch (error) {
    console.error("Could not start the Uni-Fix API:", error.message);
    process.exitCode = 1;
  }
}

startServer();
