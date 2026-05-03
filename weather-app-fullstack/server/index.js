import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import axios from 'axios';
import db from './database.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const OWM_KEY = process.env.OPENWEATHER_API_KEY;
const YT_KEY = process.env.YOUTUBE_API_KEY;
const PORT = process.env.PORT || 5000;

// ─────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────

/**
 * Resolve user input to lat/lon via OpenWeatherMap Geocoding.
 * Supports: city names, ZIP codes, GPS coordinates (lat,lon), landmarks.
 */
async function resolveLocation(input) {
  if (!OWM_KEY) {
    throw new Error(
      'Server misconfiguration: OPENWEATHER_API_KEY is not set. Add it to .env file.'
    );
  }

  const trimmed = input.trim();

  // 1. GPS coordinates: "40.7128,-74.0060" or "40.7128, -74.0060"
  const coordMatch = trimmed.match(/^(-?\d+\.?\d*)\s*,\s*(-?\d+\.?\d*)$/);
  if (coordMatch) {
    const lat = parseFloat(coordMatch[1]);
    const lon = parseFloat(coordMatch[2]);
    if (lat < -90 || lat > 90) throw new Error('Invalid latitude. Must be between -90 and 90.');
    if (lon < -180 || lon > 180)
      throw new Error('Invalid longitude. Must be between -180 and 180.');
    return { lat, lon };
  }

  // 2. US ZIP code: "10001" or "10001-1234"
  const zipMatch = trimmed.match(/^(\d{5})(-\d{4})?$/);
  if (zipMatch) {
    try {
      const res = await axios.get(
        `https://api.openweathermap.org/geo/1.0/zip?zip=${zipMatch[1]},US&appid=${OWM_KEY}`
      );
      return { lat: res.data.lat, lon: res.data.lon };
    } catch {
      throw new Error(`ZIP code "${trimmed}" not found. Please check and try again.`);
    }
  }

  // 3. City name / landmark (geocoding API)
  try {
    const res = await axios.get(
      `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(trimmed)}&limit=1&appid=${OWM_KEY}`
    );
    if (!res.data || res.data.length === 0) {
      throw new Error(
        `Location "${trimmed}" not found. Try a valid city name, ZIP code, or coordinates (lat,lon).`
      );
    }
    return { lat: res.data[0].lat, lon: res.data[0].lon };
  } catch (err) {
    if (err.response?.status === 401) {
      throw new Error('Invalid API key. Please check your OPENWEATHER_API_KEY in .env.');
    }
    throw err;
  }
}

async function fetchCurrentWeather(lat, lon) {
  const res = await axios.get(
    `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=imperial&appid=${OWM_KEY}`
  );
  return res.data;
}

async function fetchForecast(lat, lon) {
  const res = await axios.get(
    `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=imperial&appid=${OWM_KEY}`
  );
  return res.data;
}

async function fetchYouTubeVideos(location) {
  if (!YT_KEY) return [];
  try {
    const res = await axios.get('https://www.googleapis.com/youtube/v3/search', {
      params: {
        part: 'snippet',
        q: `${location} travel weather`,
        type: 'video',
        maxResults: 4,
        key: YT_KEY,
      },
    });
    return (res.data.items || []).map((item) => ({
      id: item.id.videoId,
      title: item.snippet.title,
      thumbnail: item.snippet.thumbnails.medium.url,
      url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
    }));
  } catch {
    return [];
  }
}

function saveRecord(current, locationInput, dateStart = null, dateEnd = null) {
  const stmt = db.prepare(`
    INSERT INTO weather_records
      (location, latitude, longitude, temperature, feels_like, temp_min, temp_max,
       humidity, pressure, wind_speed, description, icon, clouds, visibility,
       country, date_start, date_end)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  stmt.run(
    current.name || locationInput,
    current.coord?.lat,
    current.coord?.lon,
    current.main?.temp,
    current.main?.feels_like,
    current.main?.temp_min,
    current.main?.temp_max,
    current.main?.humidity,
    current.main?.pressure,
    current.wind?.speed,
    current.weather?.[0]?.description,
    current.weather?.[0]?.icon,
    current.clouds?.all,
    current.visibility,
    current.sys?.country,
    dateStart,
    dateEnd
  );
}

// ─────────────────────────────────────────────────────────────────
// WEATHER ROUTES
// ─────────────────────────────────────────────────────────────────

// GET /api/weather?location=...
app.get('/api/weather', async (req, res) => {
  try {
    const { location } = req.query;
    if (!location || !location.trim()) {
      return res.status(400).json({ error: 'Location parameter is required.' });
    }

    const { lat, lon } = await resolveLocation(location);
    const [current, forecast] = await Promise.all([
      fetchCurrentWeather(lat, lon),
      fetchForecast(lat, lon),
    ]);
    const videos = await fetchYouTubeVideos(current.name || location);

    // CREATE — save to database
    saveRecord(current, location);

    res.json({ current, forecast, videos });
  } catch (err) {
    const status = err.response?.status === 404 ? 404 : err.response?.status === 401 ? 401 : 500;
    res.status(status).json({ error: err.message || 'Failed to fetch weather data.' });
  }
});

// GET /api/weather/range?location=...&start=...&end=...
app.get('/api/weather/range', async (req, res) => {
  try {
    const { location, start, end } = req.query;

    // Validate inputs
    if (!location || !location.trim()) {
      return res.status(400).json({ error: 'Location is required.' });
    }
    if (!start || !end) {
      return res.status(400).json({ error: 'Both start and end dates are required.' });
    }

    const startDate = new Date(start);
    const endDate = new Date(end);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD.' });
    }
    if (startDate > endDate) {
      return res.status(400).json({ error: 'Start date must be before or equal to end date.' });
    }

    // Validate the date range isn't too large
    const diffDays = (endDate - startDate) / (1000 * 60 * 60 * 24);
    if (diffDays > 365) {
      return res.status(400).json({ error: 'Date range cannot exceed 365 days.' });
    }

    const { lat, lon } = await resolveLocation(location);
    const [current, forecast] = await Promise.all([
      fetchCurrentWeather(lat, lon),
      fetchForecast(lat, lon),
    ]);
    const videos = await fetchYouTubeVideos(current.name || location);

    // CREATE — save with date range
    saveRecord(current, location, start, end);

    res.json({ current, forecast, videos });
  } catch (err) {
    const status = err.response?.status === 404 ? 404 : 500;
    res.status(status).json({ error: err.message || 'Failed to fetch weather.' });
  }
});

// ─────────────────────────────────────────────────────────────────
// CRUD ROUTES
// ─────────────────────────────────────────────────────────────────

// READ — GET /api/records
app.get('/api/records', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM weather_records ORDER BY queried_at DESC').all();
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// UPDATE — PUT /api/records/:id
app.put('/api/records/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { location } = req.body;

    if (!location || !location.trim()) {
      return res.status(400).json({ error: 'Location cannot be empty.' });
    }

    // Validate the new location exists
    const { lat, lon } = await resolveLocation(location.trim());

    // Fetch fresh weather for the updated location
    const current = await fetchCurrentWeather(lat, lon);

    const stmt = db.prepare(`
      UPDATE weather_records
      SET location = ?, latitude = ?, longitude = ?, temperature = ?, feels_like = ?,
          temp_min = ?, temp_max = ?, humidity = ?, pressure = ?, wind_speed = ?,
          description = ?, icon = ?, clouds = ?, visibility = ?, country = ?
      WHERE id = ?
    `);

    const result = stmt.run(
      current.name || location.trim(),
      current.coord?.lat,
      current.coord?.lon,
      current.main?.temp,
      current.main?.feels_like,
      current.main?.temp_min,
      current.main?.temp_max,
      current.main?.humidity,
      current.main?.pressure,
      current.wind?.speed,
      current.weather?.[0]?.description,
      current.weather?.[0]?.icon,
      current.clouds?.all,
      current.visibility,
      current.sys?.country,
      id
    );

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Record not found.' });
    }
    res.json({ success: true, message: `Record #${id} updated.` });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE — DELETE /api/records/:id
app.delete('/api/records/:id', (req, res) => {
  try {
    const { id } = req.params;
    const result = db.prepare('DELETE FROM weather_records WHERE id = ?').run(id);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Record not found.' });
    }
    res.json({ success: true, message: `Record #${id} deleted.` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────
// EXPORT ROUTES (JSON, CSV, XML, Markdown)
// ─────────────────────────────────────────────────────────────────

// JSON
app.get('/api/export/json', (req, res) => {
  const rows = db.prepare('SELECT * FROM weather_records ORDER BY queried_at DESC').all();
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', 'attachment; filename="weather_data.json"');
  res.json(rows);
});

// CSV
app.get('/api/export/csv', (req, res) => {
  const rows = db.prepare('SELECT * FROM weather_records ORDER BY queried_at DESC').all();
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="weather_data.csv"');

  if (rows.length === 0) {
    return res.send('No data to export');
  }

  const headers = Object.keys(rows[0]);
  const csvLines = [
    headers.join(','),
    ...rows.map((r) =>
      headers
        .map((h) => {
          const val = r[h] ?? '';
          const str = String(val);
          return str.includes(',') || str.includes('"') || str.includes('\n')
            ? `"${str.replace(/"/g, '""')}"`
            : str;
        })
        .join(',')
    ),
  ];
  res.send(csvLines.join('\n'));
});

// XML
app.get('/api/export/xml', (req, res) => {
  const rows = db.prepare('SELECT * FROM weather_records ORDER BY queried_at DESC').all();
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n<weather_records>\n';
  rows.forEach((r) => {
    xml += '  <record>\n';
    Object.entries(r).forEach(([key, val]) => {
      const escaped = String(val ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      xml += `    <${key}>${escaped}</${key}>\n`;
    });
    xml += '  </record>\n';
  });
  xml += '</weather_records>';
  res.setHeader('Content-Type', 'application/xml');
  res.setHeader('Content-Disposition', 'attachment; filename="weather_data.xml"');
  res.send(xml);
});

// Markdown
app.get('/api/export/markdown', (req, res) => {
  const rows = db.prepare('SELECT * FROM weather_records ORDER BY queried_at DESC').all();
  let md = '# Weather Data Export\n\n';
  md += `_Exported on ${new Date().toISOString()}_\n\n`;
  md += `_Weather App by Heramb Jayant Kulkarni — PM Accelerator Assessment_\n\n`;

  if (rows.length === 0) {
    md += 'No records found.\n';
  } else {
    md += '| ID | Location | Temp (°F) | Description | Humidity | Wind (mph) | Queried At |\n';
    md += '|----|----------|-----------|-------------|----------|------------|------------|\n';
    rows.forEach((r) => {
      md += `| ${r.id} | ${r.location} | ${r.temperature !== null ? Math.round(r.temperature) : '—'} | ${r.description || '—'} | ${r.humidity !== null ? r.humidity + '%' : '—'} | ${r.wind_speed !== null ? Math.round(r.wind_speed) : '—'} | ${r.queried_at || '—'} |\n`;
    });
    md += `\n_Total records: ${rows.length}_\n`;
  }

  res.setHeader('Content-Type', 'text/markdown');
  res.setHeader('Content-Disposition', 'attachment; filename="weather_data.md"');
  res.send(md);
});

// ─────────────────────────────────────────────────────────────────
// START SERVER
// ─────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`
  ╔════════════════════════════════════════════╗
  ║  ⛅ Weather API Server                     ║
  ║  Running at: http://localhost:${PORT}         ║
  ║  Database:   weather.db (SQLite)           ║
  ╠════════════════════════════════════════════╣
  ║  OpenWeather: ${OWM_KEY ? '✅ configured' : '❌ MISSING — add to .env'}             ║
  ║  YouTube:     ${YT_KEY ? '✅ configured' : '⚠️  optional'}                  ║
  ╚════════════════════════════════════════════╝
  `);
});
