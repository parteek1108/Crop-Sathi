import towns from '../data/towns.json' with { type: 'json' };
const local = Object.entries(towns).flatMap(([state, places]) =>
  places.map(([name, district, latitude, longitude]) => ({
    resolvedLocation: [...new Set([name, district, state].filter(Boolean))].join(', '),
    state,
    district,
    latitude,
    longitude,
    geocoded: true,
  })),
);
const hindi = {
  जींद: 'jind',
  जीन्द: 'jind',
  हरियाणा: 'haryana',
  करनाल: 'karnal',
  रोहतक: 'rohtak',
  हिसार: 'hisar',
  रादौर: 'radaur',
  पानीपत: 'panipat',
  अंबाला: 'ambala',
  सोनीपत: 'sonipat',
  नरवाना: 'narwana',
};
const normalize = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase();
export async function findPlaces(input) {
  const [query, ...parts] = String(input)
    .split(',')
    .map((s) => (Object.hasOwn(hindi, s.trim()) ? hindi[s.trim()] : s.trim()));
  if (query.length < 2 || input.length > 100) return [];
  const exact = local.filter(
    (p) =>
      normalize(query) === normalize(p.resolvedLocation.split(',')[0]) &&
      parts.every((q) => normalize(p.resolvedLocation + ' India').includes(normalize(q))),
  );
  if (exact.length) return exact;
  const params = new URLSearchParams({
    name: query,
    count: 30,
    language: 'en',
    format: 'json',
    countryCode: 'IN',
  });
  const response = await fetch('https://geocoding-api.open-meteo.com/v1/search?' + params, {
    signal: AbortSignal.timeout(5500),
  });
  if (!response.ok) throw Error('Geocoding unavailable');
  const json = await response.json();
  return (json.results || [])
    .filter(
      (r) =>
        r.country_code === 'IN' &&
        parts.every((part) =>
          normalize([r.admin2, r.admin1, 'India'].join(' ')).includes(normalize(part)),
        ),
    )
    .map((r) => ({
      latitude: r.latitude,
      longitude: r.longitude,
      geocoded: true,
      state: r.admin1 || '',
      district: r.admin2 || '',
      resolvedLocation: [r.name, r.admin2, r.admin1].filter(Boolean).join(', '),
    }));
}
export async function geocodeLocation(input) {
  try {
    const places = await findPlaces(input);
    if (places.length === 1) return places[0];
    const exact = places.filter(
      (p) => normalize(p.resolvedLocation.split(',')[0]) === normalize(input.split(',')[0]),
    );
    if (exact.length === 1) return exact[0];
  } catch {
    /* Unresolved profiles can still log in and edit their location. */
  }
  return {
    latitude: null,
    longitude: null,
    resolvedLocation: String(input),
    state: '',
    geocoded: false,
  };
}
