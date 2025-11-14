// server.js
const express = require("express");
const mongoose = require("mongoose");
const axios = require("axios");
const dotenv = require("dotenv");
const cors = require("cors");

dotenv.config();
const app = express();

// ⚠ THIS IS IMPORTANT FOR RENDER
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => console.log("❌ MongoDB Error:", err));

// Schema & Model
const entrySchema = new mongoose.Schema({
  location: String,
  mood: String,
  temperature: String,
  condition: String,
  date: { type: Date, default: Date.now },
});

const Entry = mongoose.model("Entry", entrySchema);

// 🔹 Fetch weather from OpenWeather
app.get("/weather/:city", async (req, res) => {
  try {
    const city = req.params.city;
    const apiKey = process.env.API_KEY;

    const url = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${apiKey}&units=metric`;

    const response = await axios.get(url);

    res.json(response.data);
  } catch (error) {
    console.error("❌ Error fetching weather:", error.message);
    res.status(500).json({ error: "Failed to fetch weather data" });
  }
});

// 🔹 Add new entry
app.post("/addEntry", async (req, res) => {
  const { location, mood } = req.body;

  try {
    const apiKey = process.env.API_KEY;
    const weatherURL = `https://api.openweathermap.org/data/2.5/weather?q=${location}&appid=${apiKey}&units=metric`;

    const weatherData = await axios.get(weatherURL);

    const newEntry = new Entry({
      location,
      mood,
      temperature: `${weatherData.data.main.temp}°C`,
      condition: weatherData.data.weather[0].description,
    });

    await newEntry.save();

    res.json({ success: true, entry: newEntry });
  } catch (error) {
    console.error("❌ Error saving entry:", error.message);
    res.status(500).json({ success: false, error: "Error saving entry" });
  }
});

// 🔹 Get all entries
app.get("/getEntries", async (req, res) => {
  try {
    const entries = await Entry.find().sort({ date: -1 });
    res.json(entries);
  } catch (error) {
    console.error("❌ Error fetching entries:", error.message);
    res.status(500).json({ success: false, error: "Error fetching entries" });
  }
});

// 🟢 Start Server (Render Compatible)
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
