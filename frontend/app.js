/* ==========================================================
   HANDLE NEW ENTRY SUBMISSION
========================================================== */

// ✅ CHANGE THIS to your deployed backend URL
const BASE_URL = "https://weather-journal-app-zs25.onrender.com";

const button = document.getElementById("generate");
const entryHolder = document.getElementById("entryHolder");
const loader = document.getElementById("loader");

button.addEventListener("click", async () => {
  const city = document.getElementById("city").value.trim();
  const mood = document.getElementById("mood").value.trim();

  if (!city || !mood) {
    alert("Please enter both city and mood!");
    return;
  }

  loader.style.display = "block";
  entryHolder.innerHTML = "";
  button.disabled = true;

  try {
    const response = await fetch(`${BASE_URL}/addEntry`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ location: city, mood })
    });

    const data = await response.json();

    if (!data.success) {
      alert("Error fetching weather. Please check city name.");
      return;
    }

    entryHolder.innerHTML = `
      <h3>📍 ${data.entry.location}</h3>
      <p>🌡️ Temperature: ${data.entry.temperature}</p>
      <p>🌤️ Condition: ${data.entry.condition}</p>
      <p>😊 Mood: ${data.entry.mood}</p>
      <p>🕒 ${new Date(data.entry.date).toLocaleString()}</p>
    `;

    document.getElementById("city").value = "";
    document.getElementById("mood").value = "";

  } catch (error) {
    console.error(error);
    alert("Something went wrong. Try again!");
  } finally {
    loader.style.display = "none";
    button.disabled = false;
  }
});


/* ==========================================================
   DISPLAY FULL HISTORY
========================================================== */

async function loadHistory() {
  try {
    const res = await fetch(`${BASE_URL}/getEntries`);
    let entries = await res.json();

    const dateFilter = document.getElementById("filterDate").value;
    const locFilter = document.getElementById("filterLocation").value.toLowerCase();

    if (dateFilter) {
      entries = entries.filter((e) => e.date.slice(0, 10) === dateFilter);
    }

    if (locFilter) {
      entries = entries.filter((e) =>
        e.location.toLowerCase().includes(locFilter)
      );
    }

    const historyList = document.getElementById("historyList");
    historyList.innerHTML = "";

    entries.forEach((entry) => {
      const card = document.createElement("div");
      card.className = "entry-card";
      card.innerHTML = `
        <h3>📍 ${entry.location}</h3>
        <p>🌡️ Temperature: ${entry.temperature}</p>
        <p>🌤️ Condition: ${entry.condition}</p>
        <p>😊 Mood: ${entry.mood}</p>
        <p>🕒 ${new Date(entry.date).toLocaleString()}</p>
      `;
      historyList.appendChild(card);
    });
  } catch (err) {
    console.error("Error loading history:", err);
  }
}

document.getElementById("applyFilter").addEventListener("click", loadHistory);


/* ==========================================================
   SIDEBAR TOGGLE
========================================================== */
const sidebar = document.getElementById("sidebar");
const menuBtn = document.getElementById("menuBtn");

menuBtn.addEventListener("click", () => {
  sidebar.classList.toggle("active");
});


/* ==========================================================
   DARK MODE
========================================================== */
const darkBtn = document.getElementById("darkToggle");

darkBtn.addEventListener("click", () => {
  document.body.classList.toggle("dark");

  darkBtn.innerHTML = document.body.classList.contains("dark")
    ? `<span class="material-icons">light_mode</span>`
    : `<span class="material-icons">dark_mode</span>`;
});


/* ==========================================================
   WELCOME PAGE
========================================================== */
document.getElementById("startBtn").addEventListener("click", () => {
  const w = document.getElementById("welcomePage");
  w.style.opacity = "0";
  setTimeout(() => {
    w.style.display = "none";
  }, 500);
});


/* ==========================================================
   PAGE NAVIGATION
========================================================== */

const pages = {
  dashboard: document.getElementById("page-dashboard"),
  history: document.getElementById("page-history"),
  analytics: document.getElementById("page-analytics"),
  about: document.getElementById("page-about"),
};

document.querySelectorAll(".nav-item").forEach((item) => {
  item.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach((n) =>
      n.classList.remove("active")
    );
    item.classList.add("active");

    Object.values(pages).forEach((p) => p.classList.add("hidden"));
    pages[item.dataset.page].classList.remove("hidden");

    if (item.dataset.page === "history") {
      loadHistory();
    }
    if (item.dataset.page === "analytics") {
      loadAnalytics();
    }
  });
});


/* ==========================================================
   ANALYTICS CHARTS
========================================================== */

let moodChart, tempChart, conditionChart, moodWeatherChart;

async function loadAnalytics() {
  const res = await fetch(`${BASE_URL}/getEntries`);
  const entries = await res.json();

  /* ---------------------------------------------
     1. Process Mood Count (Pie Chart)
  --------------------------------------------- */
  const moods = {};
  entries.forEach((e) => {
    moods[e.mood] = (moods[e.mood] || 0) + 1;
  });

  /* ---------------------------------------------
     2. Temperature Trend (Line Chart)
  --------------------------------------------- */
  const temps = [];
  const labels = [];
  entries.forEach((e) => {
    labels.push(new Date(e.date).toLocaleDateString());
    temps.push(parseFloat(e.temperature));
  });

  /* ---------------------------------------------
     3. Weather Condition Frequency (Bar Chart)
  --------------------------------------------- */
  const conditions = {};
  entries.forEach((e) => {
    conditions[e.condition] = (conditions[e.condition] || 0) + 1;
  });

  /* ---------------------------------------------
     4. Mood vs Weather Condition (Stacked Bar Chart)
  --------------------------------------------- */
  const moodWeatherMap = {};

  entries.forEach((e) => {
    const condition = e.condition.toLowerCase();
    const mood = e.mood;

    if (!moodWeatherMap[condition]) {
      moodWeatherMap[condition] = {};
    }

    if (!moodWeatherMap[condition][mood]) {
      moodWeatherMap[condition][mood] = 0;
    }

    moodWeatherMap[condition][mood] += 1;
  });

  const conditionLabels = Object.keys(moodWeatherMap);
  const allMoods = [...new Set(entries.map(e => e.mood))];

  const moodWeatherDatasets = allMoods.map(mood => ({
    label: mood,
    data: conditionLabels.map(cond => moodWeatherMap[cond][mood] || 0),
    backgroundColor: randomColor(),
  }));

  /* ---------------------------------------------
     Destroy old charts
  --------------------------------------------- */
  if (moodChart) moodChart.destroy();
  if (tempChart) tempChart.destroy();
  if (conditionChart) conditionChart.destroy();
  if (moodWeatherChart) moodWeatherChart.destroy();

  /* ---------------------------------------------
     Render Charts
  --------------------------------------------- */

  // 1. Mood Pie Chart
  moodChart = new Chart(document.getElementById("moodChart"), {
    type: "pie",
    data: {
      labels: Object.keys(moods),
      datasets: [{ data: Object.values(moods), backgroundColor: autoColors(Object.keys(moods).length) }],
    }
  });

  // 2. Temperature Line Chart
  tempChart = new Chart(document.getElementById("tempChart"), {
    type: "line",
    data: {
      labels,
      datasets: [{
        label: "Temperature (°C)",
        data: temps,
        borderWidth: 2,
        borderColor: "#4a90e2",
        tension: 0.3
      }],
    }
  });

  // 3. Weather Condition Bar Chart
  conditionChart = new Chart(document.getElementById("conditionChart"), {
    type: "bar",
    data: {
      labels: Object.keys(conditions),
      datasets: [{
        label: "Frequency",
        data: Object.values(conditions),
        backgroundColor: autoColors(Object.keys(conditions).length)
      }],
    }
  });

  // 4. Mood vs Weather Stacked Chart
  moodWeatherChart = new Chart(document.getElementById("moodWeatherChart"), {
    type: "bar",
    data: {
      labels: conditionLabels,
      datasets: moodWeatherDatasets
    },
    options: {
      responsive: true,
      scales: {
        x: { stacked: true },
        y: { stacked: true, beginAtZero: true }
      }
    }
  });
}

/* ==========================================================
   HELPERS
========================================================== */
function randomColor() {
  return `hsl(${Math.floor(Math.random() * 360)}, 70%, 60%)`;
}

function autoColors(n) {
  return Array.from({ length: n }, () => randomColor());
}


/* ==========================================================
   ON LOAD
========================================================== */
window.addEventListener("load", () => {
  console.log("App Ready");
});

