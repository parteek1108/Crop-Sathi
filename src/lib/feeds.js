import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { stateName } from './display';
const requests = new Map();
function cached(key) {
  try {
    const saved = JSON.parse(sessionStorage.getItem('sathi-feed:' + key));
    if (saved && Date.now() - saved.checked < 7 * 86400000) return { ...saved, saved: true };
  } catch {
    /* optional */
  }
  return null;
}
// Public reports only. Key includes coordinates, state, district and the exact crop.
export function useFeed(place, crop) {
  const key = JSON.stringify([
    place.latitude,
    place.longitude,
    place.state,
    place.district,
    crop || null,
  ]);
  const [result, set] = useState(null);
  const [version, change] = useState(0);
  useEffect(() => {
    let active = true;
    const [lat, lon, state, district, selected] = JSON.parse(key);
    async function load() {
      set((prev) => ({ key, busy: true, data: prev?.key === key ? prev.data : null }));
      try {
        if (!requests.has(key))
          requests.set(
            key,
            (selected
              ? api.getMarketPrices({
                  lat,
                  lon,
                  state: stateName(state),
                  district,
                  crop: selected,
                  backup: 1,
                })
              : api.getWeatherForecast({ lat, lon })
            ).finally(() => requests.delete(key)),
          );
        const data = await requests.get(key);
        if (!active) return;
        if (['unavailable', 'no-key'].includes(data.source) && cached(key)) {
          set({ key, data: cached(key) });
          return;
        }
        try {
          if (data.checked) sessionStorage.setItem('sathi-feed:' + key, JSON.stringify(data));
        } catch {
          /* optional */
        }
        set({ key, data });
      } catch {
        if (active) set({ key, data: cached(key), failed: true });
      }
    }
    load();
    const timer = setInterval(load, selected ? 900000 : 600000);
    window.addEventListener('online', load);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener('online', load);
    };
  }, [key, version]);
  return {
    ...(result?.key === key ? result : { busy: true }),
    refresh: () => change((x) => x + 1),
  };
}
