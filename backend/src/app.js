const path = require("path");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const session = require("express-session");
const PgSession = require("connect-pg-simple")(session);
const { getPool } = require("./config/database");
const { query } = require("./utils/db");
const { asyncHandler } = require("./utils/helpers");
const { csrfProtection } = require("./middleware/csrf");
const {
  notFoundHandler,
  errorHandler,
} = require("./middleware/error-handler");
const authRoutes = require("./modules/auth/auth.routes");
const dashboardRoutes = require("./modules/dashboard/dashboard.routes");
const departmentsRoutes = require("./modules/departments/departments.routes");
const usersRoutes = require("./modules/users/users.routes");
const doctorsRoutes = require("./modules/doctors/doctors.routes");
const patientsRoutes = require("./modules/patients/patients.routes");
const appointmentsRoutes = require("./modules/appointments/appointments.routes");
const medicalRecordsRoutes = require("./modules/medical-records/medical-records.routes");
const billingRoutes = require("./modules/billing/billing.routes");
const reportsRoutes = require("./modules/reports/reports.routes");

const app = express();

app.set("trust proxy", 1);

app.use(
  helmet({
    contentSecurityPolicy: false,
  })
);

app.use(
  cors({
    origin: process.env.FRONTEND_ORIGIN || "http://localhost:5000",
    credentials: true,
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    store: new PgSession({
      pool: getPool(),
      tableName: "user_sessions",
      createTableIfMissing: true,
    }),
    name: "hms.sid",
    secret:
      process.env.SESSION_SECRET ||
      "hms-dev-session-secret-change-in-production-32chars",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 8 * 60 * 60 * 1000, // 8 hours
    },
  })
);

app.use(csrfProtection);

// Health check & DB connectivity verification
app.get(
  "/api/health",
  asyncHandler(async (_req, res) => {
    await query("SELECT 1");
    res.json({
      status: "ok",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  })
);

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/departments", departmentsRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/doctors", doctorsRoutes);
app.use("/api/patients", patientsRoutes);
app.use("/api/appointments", appointmentsRoutes);
app.use("/api", medicalRecordsRoutes);
app.use("/api/bills", billingRoutes);
app.use("/api/reports", reportsRoutes);

// Serve static frontend files
const frontendDir = path.resolve(__dirname, "../../frontend");
app.use(express.static(frontendDir));

// Root entry serves landing page
app.get("/", (_req, res) => {
  res.sendFile(path.join(frontendDir, "pages", "index.html"));
});

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
