/* ==========================================================
   HANDLE NEW ENTRY SUBMISSION
========================================================== */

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

  // Start loader
  loader.style.display = "block";
  entryHolder.innerHTML = "";
  button.disabled = true;

  try {
    const response = await fetch("http://localhost:3000/addEntry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ location: city, mood }),
    });

    if (!response.ok) throw new Error("Server responded with an error.");

    const data = await response.json();

    if (!data.success) throw new Error(data.error || "Entry save failed.");

    // SUCCESS — Show weather entry
    entryHolder.innerHTML = `
      <h3>📍 ${data.entry.location}</h3>
      <p>🌡️ Temperature: ${data.entry.temperature}</p>
      <p>🌤️ Condition: ${data.entry.condition}</p>
      <p>😊 Mood: ${data.entry.mood}</p>
      <p>🕒 ${new Date(data.entry.date).toLocaleString()}</p>
    `;

    // CLEAR INPUTS AFTER SUCCESS
    document.getElementById("city").value = "";
    document.getElementById("mood").value = "";

    // Refresh history page
    loadHistory();

  } catch (error) {
    console.error(error);
    alert("Something went wrong. Try again!");
  } finally {
    loader.style.display = "none";
    button.disabled = false;
  }
});

/* ==========================================================
   LOAD FULL HISTORY
========================================================== */

async function loadHistory() {
  try {
    const res = await fetch("http://localhost:3000/getEntries");
    let entries = await res.json();

    const dateFilter = document.getElementById("filterDate").value;
    const locFilter = document.getElementById("filterLocation").value.toLowerCase();

    // Apply date filter
    if (dateFilter) {
      entries = entries.filter(
        (e) => e.date.slice(0, 10) === dateFilter
      );
    }

    // Apply location filter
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
   LOAD ANALYTICS (Charts)
========================================================== */

async function loadAnalytics() {
  const res = await fetch("http://localhost:3000/getEntries");
  const entries = await res.json();

  // Extract Data
  const moods = {};
  const temps = [];
  const dates = [];
  const conditions = {};

  entries.forEach((e) => {
    // mood
    moods[e.mood] = (moods[e.mood] || 0) + 1;

    // temperature trend
    temps.push(parseFloat(e.temperature));
    dates.push(new Date(e.date).toLocaleDateString());

    // weather condition count
    conditions[e.condition] = (conditions[e.condition] || 0) + 1;
  });

  /* ---------- Render Mood Chart ---------- */
  new Chart(document.getElementById("moodChart"), {
    type: "pie",
    data: {
      labels: Object.keys(moods),
      datasets: [{
        data: Object.values(moods),
        backgroundColor: ["#3b82f6", "#10b981", "#f43f5e", "#f59e0b", "#8b5cf6"]
      }]
    }
  });

  /* ---------- Render Temperature Chart ---------- */
  new Chart(document.getElementById("tempChart"), {
    type: "line",
    data: {
      labels: dates,
      datasets: [{
        label: "Temperature (°C)",
        data: temps,
        borderColor: "#3b82f6",
        borderWidth: 2
      }]
    }
  });

  /* ---------- Render Condition Chart ---------- */
  new Chart(document.getElementById("conditionChart"), {
    type: "bar",
    data: {
      labels: Object.keys(conditions),
      datasets: [{
        label: "Occurrences",
        data: Object.values(conditions),
        backgroundColor: "#10b981"
      }]
    }
  });
}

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
   WELCOME SCREEN
========================================================== */

document.getElementById("startBtn").addEventListener("click", () => {
  const welcome = document.getElementById("welcomePage");
  welcome.style.opacity = "0";
  setTimeout(() => {
    welcome.style.display = "none";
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
    // highlight
    document.querySelectorAll(".nav-item").forEach((n) => n.classList.remove("active"));
    item.classList.add("active");

    // hide all pages
    Object.values(pages).forEach((p) => p.classList.add("hidden"));

    // show selected
    const pageName = item.dataset.page;
    pages[pageName].classList.remove("hidden");

    // load history page dynamically
    if (pageName === "history") {
      loadHistory();
    }

    // load analytics dynamically
    if (pageName === "analytics") {
      loadAnalytics();
    }
  });
});

/* ==========================================================
   ON LOAD
========================================================== */
window.addEventListener("load", () => {
  console.log("App Ready");
});

/* ==========================================================
   ANALYTICS PAGE CHARTS
========================================================== */

let moodChart, tempChart, conditionChart;

async function loadAnalytics() {
  const res = await fetch("http://localhost:3000/getEntries");
  const entries = await res.json();

  // Prepare data
  const moods = {};
  const temps = [];
  const dates = [];
  const conditions = {};

  entries.forEach(e => {
    // mood distribution
    moods[e.mood] = (moods[e.mood] || 0) + 1;

    // temperature trend
    temps.push(parseFloat(e.temperature));
    dates.push(new Date(e.date).toLocaleDateString());

    // weather condition frequency
    conditions[e.condition] = (conditions[e.condition] || 0) + 1;
  });

  // Destroy existing charts to avoid duplicates
  if (moodChart) moodChart.destroy();
  if (tempChart) tempChart.destroy();
  if (conditionChart) conditionChart.destroy();

  // Mood Pie Chart
  moodChart = new Chart(document.getElementById("moodChart"), {
    type: "pie",
    data: {
      labels: Object.keys(moods),
      datasets: [{
        data: Object.values(moods),
        backgroundColor: ["#2563eb", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"]
      }]
    }
  });

  // Temperature Trend Chart
  tempChart = new Chart(document.getElementById("tempChart"), {
    type: "line",
    data: {
      labels: dates.reverse(),
      datasets: [{
        label: "Temperature (°C)",
        data: temps.reverse(),
        borderColor: "#3b82f6",
        backgroundColor: "rgba(59, 130, 246, 0.3)",
        tension: 0.3,
        fill: true
      }]
    }
  });

  // Weather Condition Frequency
  conditionChart = new Chart(document.getElementById("conditionChart"), {
    type: "bar",
    data: {
      labels: Object.keys(conditions),
      datasets: [{
        label: "Count",
        data: Object.values(conditions),
        backgroundColor: "#f59e0b"
      }]
    }
  });
}
