
import { useEffect, useState } from 'react';
import './App.css';

const weatherDescriptions = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Heavy drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  71: 'Slight snow',
  73: 'Moderate snow',
  75: 'Heavy snow',
  80: 'Rain showers',
  81: 'Moderate rain showers',
  82: 'Heavy rain showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm with hail',
  99: 'Heavy thunderstorm with hail'
};

function App() {
  const [city, setCity] = useState('Seoul');
  const [search, setSearch] = useState('Seoul');
  const [latitude, setLatitude] = useState('37.5665');
  const [longitude, setLongitude] = useState('126.9780');

  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [location, setLocation] = useState({
    latitude: 37.5665,
    longitude: 126.9780
  });

  useEffect(() => {
    const controller = new AbortController();

    async function fetchWeather() {
      setLoading(true);
      setError('');

      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&timezone=auto`;

        const response = await fetch(url, {
          signal: controller.signal
        });

        if (!response.ok) {
          throw new Error('Unable to fetch weather data.');
        }

        const data = await response.json();
        setWeather(data.current);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError('Could not load weather. Please try again.');
          setWeather(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchWeather();
    return () => controller.abort();
  }, [location]);

  async function searchCity(e) {
    e.preventDefault();

    if (!search.trim()) {
      setError('Please enter a city name.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(search)}&count=1&language=en&format=json`
      );

      if (!response.ok) throw new Error('City search failed.');

      const data = await response.json();

      if (!data.results || data.results.length === 0) {
        throw new Error('City not found. Check the spelling.');
      }

      const place = data.results[0];

      setCity(`${place.name}${place.country ? ', ' + place.country : ''}`);
      setLatitude(String(place.latitude));
      setLongitude(String(place.longitude));

      setLocation({
        latitude: place.latitude,
        longitude: place.longitude
      });
    } catch (err) {
      setError(err.message || 'Could not find this city.');
      setLoading(false);
    }
  }

  function searchCoordinates(e) {
    e.preventDefault();

    const lat = Number(latitude);
    const lon = Number(longitude);

    if (
      latitude.trim() === '' ||
      longitude.trim() === '' ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      lat < -90 ||
      lat > 90 ||
      lon < -180 ||
      lon > 180
    ) {
      setError('Enter valid coordinates. Latitude: -90 to 90, Longitude: -180 to 180.');
      return;
    }

    setError('');
    setCity('Selected Coordinates');
    setLocation({
      latitude: lat,
      longitude: lon
    });
  }

  function detectLocation() {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }

    setLoading(true);
    setError('');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;

        setCity('Your Current Location');
        setLatitude(String(lat));
        setLongitude(String(lon));

        setLocation({
          latitude: lat,
          longitude: lon
        });
      },
      () => {
        setLoading(false);
        setError('Location permission denied. Search for a city instead.');
      }
    );
  }

  return (
    <main className="app">
      <div className="dashboard">
        <header>
          <div className="logo">☀️ WEATHER NOW</div>
          <p>Live weather updates around the world</p>
        </header>

        <section className="search-section">
          <form onSubmit={searchCity}>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Enter city name..."
            />
            <button type="submit" disabled={loading}>Search City</button>
          </form>

          <form onSubmit={searchCoordinates}>
            <h3>Search by Coordinates</h3>
            <input
              type="number"
              step="any"
              value={latitude}
              onChange={(e) => setLatitude(e.target.value)}
              placeholder="Latitude (-90 to 90)"
              aria-label="Latitude"
            />
            <input
              type="number"
              step="any"
              value={longitude}
              onChange={(e) => setLongitude(e.target.value)}
              placeholder="Longitude (-180 to 180)"
              aria-label="Longitude"
            />
            <button type="submit" disabled={loading}>
              Get Weather by Coordinates
            </button>
          </form>

          <button className="location-btn" onClick={detectLocation}>
            📍 Use My Location
          </button>
        </section>

        {loading && <div className="message">Loading weather data...</div>}
        {error && <div className="error">{error}</div>}

        {weather && !loading && (
          <section className="weather-card">
            <div className="city">{city}</div>
            <div className="weather-icon">
              {weather.is_day ? '☀️' : '🌙'}
            </div>
            <div className="temperature">
              {Math.round(weather.temperature_2m)}°C
            </div>
            <div className="description">
              {weatherDescriptions[weather.weather_code] || 'Weather information'}
            </div>

            <p>
              Latitude: {location.latitude.toFixed(4)} |
              Longitude: {location.longitude.toFixed(4)}
            </p>

            <div className="weather-details">
              <div className="detail">
                <span>💨</span>
                <p>Wind Speed</p>
                <strong>{weather.wind_speed_10m} km/h</strong>
              </div>
              <div className="detail">
                <span>💧</span>
                <p>Humidity</p>
                <strong>{weather.relative_humidity_2m}%</strong>
              </div>
              <div className="detail">
                <span>🌡️</span>
                <p>Feels Like</p>
                <strong>{Math.round(weather.apparent_temperature)}°C</strong>
              </div>
            </div>
          </section>
        )}

        <footer>
          Weather data provided by Open-Meteo · Free weather API
        </footer>
      </div>
    </main>
  );
}

export default App;
