
import "dotenv/config";

import app from "./app.js";
import { testDatabaseConnection } from "./db/client.js";

const PORT = Number(process.env.PORT) || 5000;

// Start the server after confirming database connectivity.
async function startServer() {
  try {
    await testDatabaseConnection();

    app.listen(PORT, () => {
      console.log(`Study Hub. server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error(
      "Failed to start server due to database connection error:",
      error
    );

    process.exit(1);
  }
}

startServer();
