/**
 * Weather App JavaScript Functionality
 * WEB 100-106 Individual Project
 * 
 * Integrates Open-Meteo APIs (Geocoding & Forecast) to display current weather
 * conditions, 5-day forecasts, and implements advanced bonus features:
 * - Geolocation detection
 * - Units toggle (°C / °F)
 * - LocalStorage search history
 * - CSS animated weather icons
 */

// Global state variables
let currentWeatherData = null; // Store fetched weather data
let currentCityName = "";      // Store the active city name
let currentCountryName = "";   // Store the active country name
let temperatureUnit = "C";     // Toggle state: 'C' or 'F'

// DOM elements
const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");
const searchButton = document.getElementById("search-button");
const searchHistoryContainer = document.getElementById("search-history");
const geoButton = document.getElementById("geo-button");
const unitToggleButton = document.getElementById("unit-toggle");
const unitC = document.getElementById("unit-c");
const unitF = document.getElementById("unit-f");

const loadingState = document.getElementById("loading-state");
const errorMessage = document.getElementById("error-message");
const errorText = document.getElementById("error-text");
const weatherDashboard = document.getElementById("weather-dashboard");

const cityDisplay = document.getElementById("city-name");
const tempDisplay = document.getElementById("temperature-display");
const descDisplay = document.getElementById("weather-description");
const iconContainer = document.getElementById("hero-icon-container");

const humidityValue = document.getElementById("humidity-value");
const windValue = document.getElementById("wind-value");
const uvValue = document.getElementById("uv-value");
const forecastList = document.getElementById("forecast-list");

/**
 * Get coordinates (Latitude & Longitude) for a city name.
 * Uses Open-Meteo Geocoding API.
 * 
 * @param {string} city - The city name searched by the user.
 * @returns {Promise<object|null>} Object containing name, country, latitude, and longitude, or null if not found.
 */
async function getCoordinates(city) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error("Geocoding API network response was not ok");
    }
    const data = await response.json();
    if (!data.results || data.results.length === 0) {
      return null;
    }
    const result = data.results[0];
    return {
      name: result.name,
      country: result.country || "",
      latitude: result.latitude,
      longitude: result.longitude
    };
  } catch (error) {
    console.error("Error in getCoordinates:", error);
    throw error;
  }
}

/**
 * Fetch current weather and 5-day forecast.
 * Uses Open-Meteo Forecast API.
 * 
 * @param {number} lat - Latitude coordinate.
 * @param {number} lon - Longitude coordinate.
 * @returns {Promise<object>} JSON response containing weather data.
 */
async function getWeather(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code,uv_index_max&timezone=auto`;
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error("Weather API network response was not ok");
    }
    return await response.json();
  } catch (error) {
    console.error("Error in getWeather:", error);
    throw error;
  }
}

/**
 * Convert a Celsius temperature to Fahrenheit.
 * 
 * @param {number} tempC - Temperature in Celsius.
 * @returns {number} Temperature in Fahrenheit.
 */
function celsiusToFahrenheit(tempC) {
  return (tempC * 9 / 5) + 32;
}

/**
 * Format temperature value based on current unit selection.
 * 
 * @param {number} tempC - Raw temperature in Celsius.
 * @returns {string} Formatted temperature string (e.g. "23°C" or "73°F").
 */
function formatTemperature(tempC) {
  if (temperatureUnit === "F") {
    const tempF = celsiusToFahrenheit(tempC);
    return `${Math.round(tempF)}°F`;
  }
  return `${Math.round(tempC)}°C`;
}

/**
 * Convert a WMO weather code to a description and icon configurations.
 * Supports HTML/CSS animated weather icons.
 * 
 * @param {number} code - WMO weather code.
 * @returns {object} Object containing description, plain emoji, and animated HTML.
 */
function getWeatherDescription(code) {
  // Mapping WMO codes to descriptions, static emojis, and animated icon layouts
  switch (code) {
    case 0:
      return {
        description: "Clear sky",
        emoji: "☀️",
        animatedHTML: `<div class="animate-spin-sun">☀️</div>`
      };
    case 1:
    case 2:
    case 3:
      return {
        description: "Partly cloudy",
        emoji: "⛅",
        animatedHTML: `
          <div class="composite-icon animate-float-cloud">
            <span class="composite-bg animate-spin-sun">☀️</span>
            <span class="composite-fg">☁️</span>
          </div>`
      };
    case 45:
    case 48:
      return {
        description: "Foggy",
        emoji: "🌫️",
        animatedHTML: `<div class="animate-drift-fog">🌫️</div>`
      };
    case 51:
    case 53:
    case 55:
    case 56:
    case 57:
      return {
        description: "Drizzle",
        emoji: "🌦️",
        animatedHTML: `
          <div class="composite-icon animate-float-cloud">
            <span class="composite-bg">☁️</span>
            <span class="composite-fg animate-fall-rain" style="font-size: 2.2rem; bottom: -5px; right: 15px;">💧</span>
          </div>`
      };
    case 61:
    case 63:
    case 65:
    case 66:
    case 67:
      return {
        description: "Rain",
        emoji: "🌧️",
        animatedHTML: `
          <div class="composite-icon animate-float-cloud">
            <span class="composite-bg">☁️</span>
            <span class="composite-fg animate-fall-rain" style="font-size: 2.2rem; bottom: -5px; right: 15px;">🌧️</span>
          </div>`
      };
    case 71:
    case 73:
    case 75:
    case 77:
      return {
        description: "Snow",
        emoji: "❄️",
        animatedHTML: `
          <div class="composite-icon animate-float-cloud">
            <span class="composite-bg">☁️</span>
            <span class="composite-fg animate-spin-sun" style="font-size: 2.2rem; bottom: -5px; right: 15px;">❄️</span>
          </div>`
      };
    case 80:
    case 81:
    case 82:
      return {
        description: "Rain showers",
        emoji: "🌦️",
        animatedHTML: `
          <div class="composite-icon animate-float-cloud">
            <span class="composite-bg">☁️</span>
            <span class="composite-fg animate-fall-rain" style="font-size: 2.2rem; bottom: -5px; right: 15px;">🌧️</span>
          </div>`
      };
    case 85:
    case 86:
      return {
        description: "Snow showers",
        emoji: "❄️",
        animatedHTML: `
          <div class="composite-icon animate-float-cloud">
            <span class="composite-bg">☁️</span>
            <span class="composite-fg animate-spin-sun" style="font-size: 2.2rem; bottom: -5px; right: 15px;">❄️</span>
          </div>`
      };
    case 95:
    case 96:
    case 99:
      return {
        description: "Thunderstorm",
        emoji: "⛈️",
        animatedHTML: `<div class="animate-shake-thunder">⛈️</div>`
      };
    default:
      return {
        description: "Cloudy",
        emoji: "☁️",
        animatedHTML: `<div class="animate-float-cloud">☁️</div>`
      };
  }
}

/**
 * Format UV Index value with a descriptive risk level label.
 * 
 * @param {number} uv - The raw UV index number.
 * @returns {string} Formatted UV display text.
 */
function getUVLabel(uv) {
  if (uv === undefined || uv === null) return "--";
  let label = "Low";
  if (uv >= 3 && uv < 6) label = "Mod";
  else if (uv >= 6 && uv < 8) label = "High";
  else if (uv >= 8 && uv < 11) label = "Very High";
  else if (uv >= 11) label = "Extrem";
  return `${uv.toFixed(1)} (${label})`;
}

/**
 * Update the DOM with current weather data.
 * 
 * @param {object} data - Weather API response object.
 * @param {string} cityName - Name of the city.
 * @param {string} country - Name of the country.
 */
function displayCurrentWeather(data, cityName, country) {
  const current = data.current;
  const daily = data.daily;
  const wmoInfo = getWeatherDescription(current.weather_code);
  
  // Set location text
  cityDisplay.textContent = country ? `${cityName}, ${country}` : cityName;
  
  // Set temperature based on current unit
  tempDisplay.textContent = formatTemperature(current.temperature_2m);
  
  // Set description
  descDisplay.textContent = wmoInfo.description;
  
  // Set animated weather icon
  iconContainer.innerHTML = wmoInfo.animatedHTML;
  
  // Update stats row columns
  humidityValue.textContent = `${current.relative_humidity_2m}%`;
  windValue.textContent = `${current.wind_speed_10m.toFixed(1)} km/h`;
  
  // UV Index is retrieved from the daily weather array for today (index 0)
  const currentUV = daily.uv_index_max[0];
  uvValue.textContent = getUVLabel(currentUV);
}

/**
 * Helper to get weekday name from date string.
 * Converts "2026-06-19" into "Friday" or "Today/Tomorrow".
 * 
 * @param {string} dateStr - Date string from API (YYYY-MM-DD).
 * @param {number} index - Index in the forecast array (0 is today).
 * @returns {string} Descriptive day string.
 */
function getForecastDayName(dateStr, index) {
  if (index === 0) return "Today";
  if (index === 1) return "Tomorrow";
  
  // Appending local time boundary T00:00:00 ensures date is parsed in local time,
  // avoiding timezone roll-back bugs.
  const date = new Date(dateStr + "T00:00:00");
  return date.toLocaleDateString("en-US", { weekday: "long" });
}

/**
 * Update the DOM with 5-day forecast.
 * 
 * @param {object} daily - Daily forecast parameters from the weather API.
 */
function displayForecast(daily) {
  forecastList.innerHTML = "";
  
  // Build exactly 5 days of forecast
  for (let i = 0; i < 5; i++) {
    const dateStr = daily.time[i];
    const code = daily.weather_code[i];
    const maxTemp = daily.temperature_2m_max[i];
    const minTemp = daily.temperature_2m_min[i];
    
    const dayName = getForecastDayName(dateStr, i);
    const wmoInfo = getWeatherDescription(code);
    
    // Create row structure
    const row = document.createElement("div");
    row.className = "forecast-row";
    
    row.innerHTML = `
      <div class="forecast-day">${dayName}</div>
      <div class="forecast-icon" title="${wmoInfo.description}">${wmoInfo.emoji}</div>
      <div class="forecast-temps">
        <span class="temp-max">${formatTemperature(maxTemp)}</span>
        <span class="temp-min">${formatTemperature(minTemp)}</span>
      </div>
    `;
    
    forecastList.appendChild(row);
  }
}

/**
 * Toggle the active loading spinner and display states.
 * 
 * @param {boolean} show - True to display loading spinner, false to hide.
 */
function showLoading(show) {
  if (show) {
    loadingState.classList.remove("hidden");
    errorMessage.classList.add("hidden");
    weatherDashboard.classList.add("hidden");
  } else {
    loadingState.classList.add("hidden");
  }
}

/**
 * Show a styled error message on the page.
 * 
 * @param {string} message - Message text to display in the error box.
 */
function showError(message) {
  errorText.textContent = message;
  errorMessage.classList.remove("hidden");
  loadingState.classList.add("hidden");
  weatherDashboard.classList.add("hidden");
}

/**
 * Main function triggered by search form submit.
 * Gets input text, fetches coordinates, retrieves weather details, and updates DOM.
 */
async function handleSearch() {
  const query = searchInput.value.trim();
  if (!query) return;
  
  showLoading(true);
  
  try {
    const coords = await getCoordinates(query);
    if (!coords) {
      showError(`City "${query}" not found. Please check the spelling and try again.`);
      return;
    }
    
    // Fetch and display weather details
    const weatherData = await getWeather(coords.latitude, coords.longitude);
    
    // Save search details to local variables for unit toggling without fetching
    currentWeatherData = weatherData;
    currentCityName = coords.name;
    currentCountryName = coords.country;
    
    // Render Dashboard
    displayCurrentWeather(weatherData, coords.name, coords.country);
    displayForecast(weatherData.daily);
    
    // Save to Search History list
    saveSearchHistory(coords.name);
    
    // Reveal Dashboard
    showLoading(false);
    weatherDashboard.classList.remove("hidden");
    
    // Reset input field focus & value
    searchInput.value = "";
    searchInput.blur();
  } catch (error) {
    showError("Could not connect to weather services. Please check your network connection.");
    console.error(error);
  }
}

/**
 * Toggle between Celsius and Fahrenheit temperature units.
 * Updates DOM contents in-memory without calling the APIs again.
 */
function toggleUnit() {
  if (temperatureUnit === "C") {
    temperatureUnit = "F";
    unitC.classList.remove("active");
    unitF.classList.add("active");
  } else {
    temperatureUnit = "C";
    unitF.classList.remove("active");
    unitC.classList.add("active");
  }
  
  // Update view if data is loaded
  if (currentWeatherData) {
    displayCurrentWeather(currentWeatherData, currentCityName, currentCountryName);
    displayForecast(currentWeatherData.daily);
  }
}

/**
 * Save search city to localStorage history.
 * Keeps only the last 5 unique cities.
 * 
 * @param {string} cityName - Name of the successfully searched city.
 */
function saveSearchHistory(cityName) {
  let history = loadSearchHistory();
  
  // Filter out duplicate if it already exists
  history = history.filter(item => item.toLowerCase() !== cityName.toLowerCase());
  
  // Insert at front
  history.unshift(cityName);
  
  // Keep only top 5
  if (history.length > 5) {
    history = history.slice(0, 5);
  }
  
  localStorage.setItem("weather_search_history", JSON.stringify(history));
  renderSearchHistory();
}

/**
 * Load search history array from localStorage.
 * 
 * @returns {Array<string>} List of last searched cities.
 */
function loadSearchHistory() {
  const stored = localStorage.getItem("weather_search_history");
  if (!stored) return [];
  try {
    return JSON.parse(stored);
  } catch (e) {
    return [];
  }
}

/**
 * Render history pills below search input.
 */
function renderSearchHistory() {
  searchHistoryContainer.innerHTML = "";
  const history = loadSearchHistory();
  
  if (history.length === 0) {
    searchHistoryContainer.classList.add("hidden");
    return;
  }
  
  searchHistoryContainer.classList.remove("hidden");
  
  history.forEach(city => {
    const pill = document.createElement("button");
    pill.className = "history-pill";
    pill.type = "button";
    pill.textContent = city;
    pill.addEventListener("click", () => {
      searchInput.value = city;
      handleSearch();
    });
    searchHistoryContainer.appendChild(pill);
  });
}

/**
 * Fetch locality name from bigdatacloud keyless API based on location coordinates.
 * Falls back to default coordinates if not resolvable.
 * 
 * @param {number} lat - Latitude.
 * @param {number} lon - Longitude.
 * @returns {Promise<object>} City and Country name details.
 */
async function getReverseGeocode(lat, lon) {
  const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`;
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("Reverse geocoding request failed");
    const data = await res.json();
    return {
      city: data.city || data.locality || data.principalSubdivision || "Current Location",
      country: data.countryName || ""
    };
  } catch (e) {
    console.error("Reverse geocoding error:", e);
    return { city: "Local Area", country: "" };
  }
}

/**
 * Fetch and display weather based on Geolocation coordinates.
 */
function handleGeolocation() {
  if (!navigator.geolocation) {
    // Geolocation is not supported by this browser, load default city "London"
    console.log("Geolocation is not supported by this browser.");
    loadDefaultCity();
    return;
  }
  
  showLoading(true);
  
  navigator.geolocation.getCurrentPosition(
    async (position) => {
      const lat = position.coords.latitude;
      const lon = position.coords.longitude;
      
      try {
        // Find city name for geolocation
        const geoInfo = await getReverseGeocode(lat, lon);
        
        // Fetch weather data
        const weatherData = await getWeather(lat, lon);
        
        currentWeatherData = weatherData;
        currentCityName = geoInfo.city;
        currentCountryName = geoInfo.country;
        
        displayCurrentWeather(weatherData, geoInfo.city, geoInfo.country);
        displayForecast(weatherData.daily);
        
        showLoading(false);
        weatherDashboard.classList.remove("hidden");
      } catch (err) {
        console.error("Error fetching local weather:", err);
        loadDefaultCity(); // Fallback on lookup failure
      }
    },
    (error) => {
      // User denied location access or error occurred, load default city
      console.log("Geolocation error / denied:", error.message);
      loadDefaultCity();
    },
    { timeout: 8000 }
  );
}

/**
 * Fallback loader to retrieve default city weather (London).
 */
async function loadDefaultCity() {
  searchInput.value = "London";
  await handleSearch();
}

// ==========================================================================
// Event Listeners & Initialize
// ==========================================================================

// Form Submission listener
searchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  handleSearch();
});

// Unit toggle listener
unitToggleButton.addEventListener("click", toggleUnit);

// Manual Geolocation click listener
geoButton.addEventListener("click", () => {
  handleGeolocation();
});

// Initialize app: Load search history pill display, trigger geolocation on start
window.addEventListener("DOMContentLoaded", () => {
  renderSearchHistory();
  handleGeolocation();
});
