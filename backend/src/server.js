require("dotenv").config();

const app = require("./app");
const { getPool } = require("./config/database");

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    await getPool().query("SELECT 1");
    console.log("PostgreSQL connection verified.");

    app.listen(PORT, () => {
      console.log(`HMS Express server running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start HMS Express server:", error);
    process.exit(1);
  }
}

startServer();
