const express = require("express");
const cors = require("cors");
require("dotenv").config();

const authRoutes = require("./routes/auth");
const testRoutes = require("./routes/tests");
const submissionRoutes = require("./routes/submissions");

const app = express();
const PORT = process.env.PORT || 5000;

// ==========================================
// Middleware
// ==========================================
app.use(cors({
  origin: process.env.FRONTEND_URL || "*",
  credentials: true,
}));
app.use(express.json({ limit: "5mb" }));

// ==========================================
// Routes
// ==========================================
app.use("/api", authRoutes);          // /api/register, /api/login
app.use("/api/tests", testRoutes);    // /api/tests, /api/tests/:id
app.use("/api", submissionRoutes);    // /api/submit, /api/results, /api/result/:id

// Health check (Render uses this)
app.get("/", (req, res) => {
  res.json({ status: "ok", message: "ExamForge API is running" });
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// ==========================================
// Start server
// ==========================================
app.listen(PORT, () => {
  console.log(`\n🚀 ExamForge API running on port ${PORT}`);
  console.log(`   Health: http://localhost:${PORT}/api/health\n`);
});
