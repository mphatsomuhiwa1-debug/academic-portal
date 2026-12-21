import express from "express";
import {testDatabaseConnection} from "./db/client.js";

const app = express();

const PORT = 5000;

app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.status(200).json({ 
    status: "success",
    message: "STUDYY HUB Server is running",
  });
});

async function startServer() {
    try {
        await testDatabaseConnection();
        
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
    } catch (error) {
        console.error("Failed to start server due to database connection error:", error);
        process.exit(1);
    }
}

startServer();  