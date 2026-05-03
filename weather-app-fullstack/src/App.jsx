import React, { useState, useEffect, useCallback } from 'react';

/* ================================================================
   Weather Dashboard — Heramb Jayant Kulkarni
   PM Accelerator Technical Assessment (Fullstack)
   ================================================================ */

const API = '/api';

// ─── API Helper ─────────────────────────────────────────────────
async function apiFetch(path, opts = {}) {
  const res = await fetch(`${API}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Request failed');
  }
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('json')) return res.json();
  return res;
}

// ─── PM Accelerator Banner ──────────────────────────────────────
function PMABanner() {
  return (
    <div className="pma-banner">
      <div className="pma-icon">🚀</div>
      <div className="pma-text">
        <h3>PM Accelerator</h3>
        <p>
          The Product Manager Accelerator Program is designed to support PM
          professionals through every stage of their career. From students to
          first-time PMs to Directors and Executives, the program has helped
          over 2,000+ members from 50+ countries transition, grow, and advance
          in their Product careers.{' '}
          <a
            href="https://www.linkedin.com/company/product-manager-accelerator/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Learn more →
          </a>
        </p>
      </div>
    </div>
  );
}

// ─── Error / Success Messages ───────────────────────────────────
function ErrorMessage({ message, onDismiss }) {
  if (!message) return null;
  return (
    <div className="error-message" onClick={onDismiss}>
      <span className="error-icon">⚠️</span>
      <span className="error-text">{message}</span>
    </div>
  );
}

function SuccessMessage({ message }) {
  if (!message) return null;
  return <div className="success-message">✅ {message}</div>;
}

// ─── Loading Spinner ────────────────────────────────────────────
function Loading({ text = 'Fetching weather data…' }) {
  return (
    <div className="loading">
      <div className="spinner" />
      <div>{text}</div>
    </div>
  );
}

// ─── Weather Icon ───────────────────────────────────────────────
function WeatherIcon({ code, size = 64 }) {
  if (!code) return null;
  return (
    <img
      src={`https://openweathermap.org/img/wn/${code}@2x.png`}
      alt="weather icon"
      width={size}
      height={size}
    />
  );
}

// ─── Current Weather Display ────────────────────────────────────
function CurrentWeather({ data }) {
  if (!data) return null;
  const { main, weather, wind, clouds, sys, name, visibility, dt } = data;
  const desc = weather?.[0];
  const date = new Date(dt * 1000);

  return (
    <div className="weather-current">
      <div className="location-name">
        {name}, {sys?.country}
      </div>
      <div className="weather-date">
        {date.toLocaleDateString('en-US', {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        })}{' '}
        · {date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
      </div>

      <div className="weather-main">
        <div className="weather-icon-large">
          {desc && <WeatherIcon code={desc.icon} size={100} />}
        </div>
        <div className="temp-display">
          <div className="temp-value">{Math.round(main.temp)}°F</div>
          <div className="temp-desc">{desc?.description}</div>
          <div className="temp-feels">Feels like {Math.round(main.feels_like)}°F</div>
        </div>
      </div>

      <div className="weather-details">
        <div className="detail-item">
          <div className="detail-label">Humidity</div>
          <div className="detail-value">{main.humidity}%</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Wind</div>
          <div className="detail-value">{Math.round(wind.speed)} mph</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Pressure</div>
          <div className="detail-value">{main.pressure} hPa</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Visibility</div>
          <div className="detail-value">{(visibility / 1609).toFixed(1)} mi</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Clouds</div>
          <div className="detail-value">{clouds?.all}%</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">High / Low</div>
          <div className="detail-value">
            {Math.round(main.temp_max)}° / {Math.round(main.temp_min)}°
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── 5-Day Forecast ─────────────────────────────────────────────
function ForecastSection({ data }) {
  if (!data || !data.list) return null;

  // Group by day → pick noon reading + compute high/low
  const daily = {};
  data.list.forEach((item) => {
    const day = item.dt_txt.split(' ')[0];
    if (!daily[day]) daily[day] = [];
    daily[day].push(item);
  });

  const forecasts = Object.entries(daily)
    .slice(0, 5)
    .map(([date, items]) => {
      const noon = items.find((i) => i.dt_txt.includes('12:00:00')) || items[0];
      const temps = items.map((i) => i.main.temp);
      return {
        date,
        high: Math.round(Math.max(...temps)),
        low: Math.round(Math.min(...temps)),
        weather: noon.weather[0],
      };
    });

  return (
    <div className="forecast-section">
      <h2>5-Day Forecast</h2>
      <div className="forecast-grid">
        {forecasts.map((fc) => {
          const d = new Date(fc.date + 'T12:00:00');
          return (
            <div className="forecast-card" key={fc.date}>
              <div className="fc-day">
                {d.toLocaleDateString('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                })}
              </div>
              <div className="fc-icon">
                <WeatherIcon code={fc.weather.icon} size={48} />
              </div>
              <div className="fc-temp">{fc.high}°F</div>
              <div className="fc-temp-low">Low: {fc.low}°F</div>
              <div className="fc-desc">{fc.weather.description}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Map & YouTube Extras (API Integration) ─────────────────────
function ExtrasSection({ location, videos }) {
  if (!location) return null;
  const mapQuery = encodeURIComponent(location);

  return (
    <div className="extras-grid">
      <div className="extras-card">
        <h3>📍 Location Map</h3>
        <iframe
          title="Google Map"
          src={`https://maps.google.com/maps?q=${mapQuery}&output=embed`}
          loading="lazy"
        />
      </div>
      <div className="extras-card">
        <h3>🎥 Travel Videos</h3>
        <div className="extras-content">
          {videos && videos.length > 0 ? (
            <div className="video-list">
              {videos.slice(0, 4).map((v) => (
                <div className="video-item" key={v.id}>
                  <img src={v.thumbnail} alt="" />
                  <a href={v.url} target="_blank" rel="noopener noreferrer">
                    {v.title}
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
              Add a YOUTUBE_API_KEY to .env to see travel videos here.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── History / CRUD Table ───────────────────────────────────────
function HistorySection({ records, onRefresh, onDelete, onUpdate, error }) {
  const [editId, setEditId] = useState(null);
  const [editLocation, setEditLocation] = useState('');
  const [success, setSuccess] = useState('');

  const handleUpdate = async (id) => {
    if (editId === id) {
      const ok = await onUpdate(id, editLocation);
      if (ok) {
        setSuccess(`Record #${id} updated successfully.`);
        setTimeout(() => setSuccess(''), 3000);
      }
      setEditId(null);
    } else {
      const rec = records.find((r) => r.id === id);
      setEditLocation(rec?.location || '');
      setEditId(id);
    }
  };

  const handleDelete = async (id) => {
    const ok = await onDelete(id);
    if (ok) {
      setSuccess(`Record #${id} deleted.`);
      setTimeout(() => setSuccess(''), 3000);
    }
  };

  return (
    <div className="history-section">
      <h2>Search History — Database Records</h2>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', marginBottom: 14 }}>
        Full CRUD operations: Create (search weather), Read (this table), Update (edit icon),
        Delete (trash icon). All data is persisted in SQLite.
      </p>

      <SuccessMessage message={success} />

      <div className="history-toolbar">
        <button className="btn btn-secondary btn-sm" onClick={onRefresh}>
          🔄 Refresh
        </button>
      </div>

      {records.length === 0 ? (
        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '20px 0' }}>
          No records yet. Use the Weather tab to search — each search creates a database record.
        </p>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Location</th>
                <th>Temp (°F)</th>
                <th>Description</th>
                <th>Humidity</th>
                <th>Wind (mph)</th>
                <th>Queried At</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id}>
                  <td>{r.id}</td>
                  <td>
                    {editId === r.id ? (
                      <input
                        value={editLocation}
                        onChange={(e) => setEditLocation(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleUpdate(r.id)}
                        style={{
                          background: 'var(--bg-primary)',
                          border: '1px solid var(--accent)',
                          borderRadius: 4,
                          color: 'var(--text-primary)',
                          padding: '4px 8px',
                          width: 130,
                          fontFamily: 'inherit',
                        }}
                        autoFocus
                      />
                    ) : (
                      r.location
                    )}
                  </td>
                  <td>{r.temperature !== null ? `${Math.round(r.temperature)}°` : '—'}</td>
                  <td style={{ textTransform: 'capitalize' }}>{r.description || '—'}</td>
                  <td>{r.humidity !== null ? `${r.humidity}%` : '—'}</td>
                  <td>{r.wind_speed !== null ? Math.round(r.wind_speed) : '—'}</td>
                  <td>{r.queried_at ? new Date(r.queried_at).toLocaleString() : '—'}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleUpdate(r.id)}
                        title={editId === r.id ? 'Save' : 'Edit'}
                      >
                        {editId === r.id ? '💾' : '✏️'}
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(r.id)}
                        title="Delete"
                      >
                        🗑️
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── Export Section ──────────────────────────────────────────────
function ExportSection() {
  const [msg, setMsg] = useState('');
  const formats = [
    { key: 'json', label: 'JSON', ext: 'json' },
    { key: 'csv', label: 'CSV', ext: 'csv' },
    { key: 'xml', label: 'XML', ext: 'xml' },
    { key: 'markdown', label: 'Markdown', ext: 'md' },
  ];

  const handleExport = async (format, ext) => {
    try {
      const res = await fetch(`${API}/export/${format}`);
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `weather_data.${ext}`;
      a.click();
      URL.revokeObjectURL(url);
      setMsg(`Downloaded weather_data.${ext}`);
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
      setMsg('Export error: ' + err.message);
    }
  };

  return (
    <div className="export-section">
      <h2>Export Data</h2>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', marginBottom: 14 }}>
        Download all stored weather records from the database in your preferred format.
      </p>
      <SuccessMessage message={msg} />
      <div className="export-buttons">
        {formats.map((f) => (
          <button
            key={f.key}
            className="btn btn-secondary"
            onClick={() => handleExport(f.key, f.ext)}
          >
            📥 {f.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Date Range Search Tab ──────────────────────────────────────
function DateRangeTab({ onSearch, loading, currentWeather, forecast, error }) {
  const [location, setLocation] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [localError, setLocalError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setLocalError('');
    if (!location.trim()) return setLocalError('Please enter a location.');
    if (!startDate || !endDate)
      return setLocalError('Please select both start and end dates.');
    if (new Date(startDate) > new Date(endDate))
      return setLocalError('Start date must be before end date.');
    onSearch(location.trim(), startDate, endDate);
  };

  return (
    <>
      <form className="date-range-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Location</label>
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="City, ZIP, coordinates…"
            style={{ width: 200 }}
          />
        </div>
        <div className="form-group">
          <label>Start date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>End date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
        <button type="submit" className="btn btn-primary">
          🔍 Search Range
        </button>
      </form>

      <ErrorMessage message={localError || error} onDismiss={() => setLocalError('')} />
      {loading && <Loading />}
      {currentWeather && <CurrentWeather data={currentWeather} />}
      {forecast && <ForecastSection data={forecast} />}
    </>
  );
}

// ─── Main App ───────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState('weather');
  const [query, setQuery] = useState('');
  const [currentWeather, setCurrentWeather] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [videos, setVideos] = useState([]);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // ── Date range state (separate from main weather tab)
  const [drWeather, setDrWeather] = useState(null);
  const [drForecast, setDrForecast] = useState(null);
  const [drLoading, setDrLoading] = useState(false);
  const [drError, setDrError] = useState('');

  // ── Fetch weather ──
  const searchWeather = useCallback(async (loc) => {
    if (!loc.trim()) {
      setError('Please enter a location — city name, ZIP code, GPS coordinates, or landmark.');
      return;
    }
    setLoading(true);
    setError('');
    setCurrentWeather(null);
    setForecast(null);
    setVideos([]);
    try {
      const data = await apiFetch(`/weather?location=${encodeURIComponent(loc.trim())}`);
      setCurrentWeather(data.current);
      setForecast(data.forecast);
      setVideos(data.videos || []);
      fetchRecords(); // refresh history
    } catch (err) {
      setError(err.message || 'Failed to fetch weather data.');
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Geolocation ──
  const useMyLocation = () => {
    if (!navigator.geolocation) {
      return setError('Geolocation is not supported by your browser.');
    }
    setError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = `${pos.coords.latitude.toFixed(4)},${pos.coords.longitude.toFixed(4)}`;
        setQuery(loc);
        searchWeather(loc);
      },
      (err) => {
        if (err.code === 1) {
          setError('Location access denied. Please allow location permission or enter a city manually.');
        } else if (err.code === 2) {
          setError('Unable to determine your location. Please try entering it manually.');
        } else {
          setError('Location request timed out. Please try again or enter a city manually.');
        }
      }
    );
  };

  // ── Date range search ──
  const searchDateRange = async (location, start, end) => {
    setDrLoading(true);
    setDrError('');
    setDrWeather(null);
    setDrForecast(null);
    try {
      const data = await apiFetch(
        `/weather/range?location=${encodeURIComponent(location)}&start=${start}&end=${end}`
      );
      setDrWeather(data.current);
      setDrForecast(data.forecast);
      fetchRecords();
    } catch (err) {
      setDrError(err.message);
    } finally {
      setDrLoading(false);
    }
  };

  // ── CRUD ──
  const fetchRecords = async () => {
    try {
      const data = await apiFetch('/records');
      setRecords(data);
    } catch (err) {
      console.error('Failed to load records', err);
    }
  };

  const deleteRecord = async (id) => {
    try {
      await apiFetch(`/records/${id}`, { method: 'DELETE' });
      fetchRecords();
      return true;
    } catch (err) {
      setError('Delete failed: ' + err.message);
      return false;
    }
  };

  const updateRecord = async (id, newLocation) => {
    try {
      await apiFetch(`/records/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ location: newLocation }),
      });
      fetchRecords();
      return true;
    } catch (err) {
      setError('Update failed: ' + err.message);
      return false;
    }
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    searchWeather(query);
  };

  // ── Render ──
  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header">
        <h1>⛅ Weather Dashboard</h1>
        <div className="subtitle">
          Real-time weather · 5-day forecast · CRUD database · Data export
        </div>
        <div className="author">Built by Heramb Jayant Kulkarni</div>
      </header>

      {/* PM Accelerator Info */}
      <PMABanner />

      {/* Navigation */}
      <div className="nav-tabs">
        {[
          { key: 'weather', label: '🌤 Weather' },
          { key: 'daterange', label: '📅 Date Range' },
          { key: 'history', label: '📋 History (CRUD)' },
          { key: 'export', label: '📥 Export' },
        ].map((t) => (
          <button
            key={t.key}
            className={`nav-tab ${tab === t.key ? 'active' : ''}`}
            onClick={() => {
              setTab(t.key);
              if (t.key === 'history') fetchRecords();
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Global Error */}
      {tab !== 'daterange' && (
        <ErrorMessage message={error} onDismiss={() => setError('')} />
      )}

      {/* ── Weather Tab ── */}
      {tab === 'weather' && (
        <>
          <div className="search-section">
            <form className="search-bar" onSubmit={handleSearch}>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Enter city, ZIP code, coordinates (lat,lon), or landmark…"
              />
              <button type="submit" className="btn btn-primary">
                🔍 Search
              </button>
              <button type="button" className="btn btn-secondary" onClick={useMyLocation}>
                📍 My Location
              </button>
            </form>
          </div>

          {loading && <Loading />}
          {currentWeather && <CurrentWeather data={currentWeather} />}
          {forecast && <ForecastSection data={forecast} />}
          {currentWeather && (
            <ExtrasSection
              location={`${currentWeather.name}, ${currentWeather.sys?.country}`}
              videos={videos}
            />
          )}
        </>
      )}

      {/* ── Date Range Tab ── */}
      {tab === 'daterange' && (
        <DateRangeTab
          onSearch={searchDateRange}
          loading={drLoading}
          currentWeather={drWeather}
          forecast={drForecast}
          error={drError}
        />
      )}

      {/* ── History (CRUD) Tab ── */}
      {tab === 'history' && (
        <HistorySection
          records={records}
          onRefresh={fetchRecords}
          onDelete={deleteRecord}
          onUpdate={updateRecord}
        />
      )}

      {/* ── Export Tab ── */}
      {tab === 'export' && <ExportSection />}

      {/* Footer */}
      <footer className="app-footer">
        <p>
          Weather App — PM Accelerator Technical Assessment |{' '}
          <a
            href="https://www.linkedin.com/company/product-manager-accelerator/"
            target="_blank"
            rel="noopener noreferrer"
          >
            PM Accelerator LinkedIn
          </a>
        </p>
      </footer>
    </div>
  );
}
