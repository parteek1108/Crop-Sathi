const DEFAULT = { latitude: 28.6139, longitude: 77.209 };

export async function geocodeLocation(input) {
  const parts = String(input).split(',').map((s) => s.trim()).filter(Boolean);
  const query = parts[0] || String(input);
  const hint = (parts[1] || '').toLowerCase();

  try {
    const url =
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}` +
      `&count=10&language=en&format=json&countryCode=IN`;
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (res.ok) {
      const json = await res.json();
      const list = json.results || [];
      const match = (hint && list.find((r) => (r.admin1 || '').toLowerCase().includes(hint))) || list[0];
      if (match) {
        return {
          latitude: match.latitude,
          longitude: match.longitude,
          resolvedLocation: [match.name, match.admin1, match.country].filter(Boolean).join(', '),
          state: match.admin1 || '',
          geocoded: true,
        };
      }
    }
  } catch (err) {
    console.error('Geocoding failed, using default coordinates:', err.message);
  }
  return { ...DEFAULT, resolvedLocation: String(input), state: '', geocoded: false };
}
