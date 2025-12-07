import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { connectDB } from "./utils/db.js";
import salesRoutes from "./routes/salesRoutes.js";

dotenv.config();
connectDB();

const app = express();

app.use(
  cors({
    origin: "http://localhost:5173",
  })
);

app.use(express.json());

// TEST ROUTE
app.get("/", (req, res) => {
  res.send("Backend is working");
});

// REAL ROUTE — MUST MATCH "/api/sales"
app.use("/api/sales", salesRoutes);

const PORT = process.env.PORT || 6500;
app.listen(PORT, () => {
  console.log("🚀 Server running on port", PORT);
});
