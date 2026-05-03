# ⛅ Weather Dashboard — Fullstack Application

**Built by Heramb Jayant Kulkarni**
PM Accelerator Technical Assessment — Tech Assessment #1 (Frontend) + #2 (Backend)

---

## About PM Accelerator

The **Product Manager Accelerator Program** is designed to support PM professionals through every stage of their career. From students to first-time PMs to Directors and Executives, the program has helped over **2,000+ members from 50+ countries** transition, grow, and advance in their Product careers.

🔗 [LinkedIn — Product Manager Accelerator](https://www.linkedin.com/company/product-manager-accelerator/)

---

## Features

### Frontend (Tech Assessment #1)
- **Multi-format location input** — city names, ZIP codes, GPS coordinates (`lat,lon`), and landmarks
- **Current weather display** — temperature, feels like, humidity, wind speed, pressure, visibility, cloud cover, high/low
- **5-day forecast** — daily cards with weather icons, high/low temperatures, and descriptions
- **Geolocation** — "My Location" button for browser GPS detection
- **Weather icons** — dynamic OpenWeatherMap icons
- **Error handling** — graceful messages for: invalid locations, API key issues, denied GPS, network failures
- **Responsive design** — desktop, tablet, and mobile breakpoints with CSS media queries

### Backend (Tech Assessment #2)
- **SQLite database** with full CRUD:
  - **CREATE** — every weather search stores complete weather data with validated location
  - **READ** — browse all search history in a sortable table
  - **UPDATE** — edit a record's location (re-validates via geocoding and fetches fresh weather data)
  - **DELETE** — remove individual records
- **Input validation**:
  - Location verified via OpenWeatherMap geocoding API (fuzzy match)
  - Date range validation (start ≤ end, max 365 days, valid format)
  - Coordinate bounds checking (lat: -90 to 90, lon: -180 to 180)
- **API integrations**:
  - OpenWeatherMap (current weather + 5-day forecast + geocoding)
  - YouTube Data API (travel/weather videos for searched location)
  - Google Maps embed (interactive map for searched location)
- **Data export** — download all records in JSON, CSV, XML, or Markdown

---

## Tech Stack

| Layer     | Technology                                |
|-----------|-------------------------------------------|
| Frontend  | React 18 + Vite                           |
| Backend   | Node.js + Express.js                      |
| Database  | SQLite via better-sqlite3                 |
| APIs      | OpenWeatherMap, YouTube Data API, Google Maps |
| Styling   | Custom CSS (DM Sans + Playfair Display)   |

---

## Getting Started

### Prerequisites
- **Node.js** ≥ 18
- **OpenWeatherMap API key** (free): [https://openweathermap.org/api](https://openweathermap.org/api)
- **YouTube API key** (optional): [https://console.cloud.google.com/](https://console.cloud.google.com/)

### Installation

```bash
# 1. Clone the repo
git clone https://github.com/YOUR_USERNAME/weather-app-fullstack.git
cd weather-app-fullstack

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.example .env
# Open .env and add your OpenWeatherMap API key:
#   OPENWEATHER_API_KEY=your_key_here
#   YOUTUBE_API_KEY=your_youtube_key_here  (optional)

# 4. Start both frontend + backend
npm run dev
```

### Access
- **Frontend:** [http://localhost:3000](http://localhost:3000)
- **Backend API:** [http://localhost:5000](http://localhost:5000)

---

## API Endpoints

| Method | Endpoint                                     | Description                               |
|--------|----------------------------------------------|-------------------------------------------|
| GET    | `/api/weather?location=...`                  | Current weather + 5-day forecast + videos |
| GET    | `/api/weather/range?location=...&start=...&end=...` | Weather with validated date range  |
| GET    | `/api/records`                               | READ all stored weather records           |
| PUT    | `/api/records/:id`                           | UPDATE a record (re-validates location)   |
| DELETE | `/api/records/:id`                           | DELETE a record                           |
| GET    | `/api/export/json`                           | Export all data as JSON                   |
| GET    | `/api/export/csv`                            | Export all data as CSV                    |
| GET    | `/api/export/xml`                            | Export all data as XML                    |
| GET    | `/api/export/markdown`                       | Export all data as Markdown               |

---

## Error Handling Examples

| Scenario                    | Error Message                                                    |
|-----------------------------|------------------------------------------------------------------|
| Invalid city name           | `Location "xyzabc" not found. Try a valid city name, ZIP, or coordinates.` |
| API key not set             | `Server misconfiguration: OPENWEATHER_API_KEY is not set.`       |
| GPS permission denied       | `Location access denied. Please allow permission or enter manually.` |
| Invalid date range          | `Start date must be before or equal to end date.`                |
| Invalid coordinates         | `Invalid latitude. Must be between -90 and 90.`                  |

---

## Project Structure

```
weather-app-fullstack/
├── index.html              # HTML entry point
├── vite.config.js          # Vite config with API proxy
├── package.json            # Dependencies & scripts
├── .env.example            # Environment variables template
├── .gitignore
├── server/
│   ├── index.js            # Express server (routes, CRUD, export)
│   └── database.js         # SQLite database setup
├── src/
│   ├── main.jsx            # React entry point
│   ├── App.jsx             # All React components
│   └── index.css           # Complete stylesheet (responsive)
└── README.md
```

---

## Responsive Design

The app uses CSS media queries for three breakpoints:
- **Desktop** (>768px): full 5-column forecast grid, side-by-side map/videos
- **Tablet** (≤768px): 3-column forecast, stacked extras
- **Mobile** (≤480px): 2-column forecast, vertical search bar, touch-friendly tabs

---

## License

This project was created for the PM Accelerator technical assessment.
