import PropTypes from 'prop-types';
import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../api/client';
import { AuthContext } from './useAuth';
import { placeOnly, previous, remember } from '../lib/place';
const jind = {
  state: 'Haryana',
  district: 'Jind',
  resolvedLocation: 'Jind, Haryana',
  geocoded: true,
  latitude: 29.31577,
  longitude: 76.31502,
};
function savedTown() {
  try {
    return placeOnly(JSON.parse(sessionStorage.getItem('sathi-public-town')));
  } catch {
    return null;
  }
}
function stored(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function store(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage blocked */
  }
}
export function AuthProvider({ children }) {
  const [farmer, setFarmer] = useState(null);
  const [place, setPlace] = useState(previous);
  const [hi, setHi] = useState(() => stored('sathi-language') === 'hi');
  const [loading, wait] = useState(true);
  const [failure, setFailure] = useState(null);
  const offline = !!failure;
  const [sms, setSMS] = useState('off');
  const version = useRef(0);
  const choose = useCallback((p) => {
    remember(p);
    setPlace(placeOnly(p));
  }, []);
  const restore = useCallback(
    async (reset = false) => {
      const v = ++version.current;
      try {
        const r = await api.session();
        if (version.current !== v) return;
        setSMS(r.sms);
        setFarmer(r.user);
        if (reset) choose(null);
        setFailure(null);
      } catch (error) {
        if (version.current === v)
          setFailure((last) => ({
            count: (last?.count || 0) + 1,
            status: error.status,
            reset: reset || !!last?.reset,
            version: v,
          }));
      } finally {
        if (version.current === v) wait(false);
      }
    },
    [choose],
  );
  // Only retry the read-only session lookup. Never resend a form or SMS.
  useEffect(() => {
    if (!failure) return;
    const retry = () => {
      if (version.current === failure.version && !document.hidden && navigator.onLine)
        restore(failure.reset);
    };
    const delay = failure.status === 429 ? 60000 : Math.min(30000, 2000 * 2 ** (failure.count - 1));
    const timer = setTimeout(retry, delay);
    document.addEventListener('visibilitychange', retry);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', retry);
    };
  }, [failure, restore]);
  useEffect(() => {
    try {
      localStorage.removeItem('crop-sathi-token');
      localStorage.removeItem('crop-sathi-farmer');
    } catch {
      /* storage blocked */
    }
    restore();
    const sync = (e) => {
      if (e.key === 'sathi-auth') restore(true);
    };
    const reconnect = () => restore();
    const expired = () => restore(true);
    window.addEventListener('online', reconnect);
    window.addEventListener('auth-expired', expired);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('auth-expired', expired);
      window.removeEventListener('online', reconnect);
    };
  }, [restore]);
  useEffect(() => {
    document.documentElement.lang = hi ? 'hi' : 'en';
    store('sathi-language', hi ? 'hi' : 'en');
  }, [hi]);
  function login(user) {
    version.current++;
    setFarmer(user);
    choose(null);
    setFailure(null);
    wait(false);
    store('sathi-auth', String(Date.now()));
  }
  async function logout() {
    await api.logout();
    login(null);
    try {
      for (const k of Object.keys(sessionStorage))
        if (k.startsWith('sathi-feed:')) sessionStorage.removeItem(k);
    } catch {
      /* storage blocked */
    }
  }
  useEffect(() => {
    if (loading || offline) return;
    try {
      if (farmer?.geocoded)
        sessionStorage.setItem('sathi-public-town', JSON.stringify(placeOnly(farmer)));
      else sessionStorage.removeItem('sathi-public-town');
    } catch {
      /* optional */
    }
  }, [loading, offline, farmer]);
  const selected = place || placeOnly(farmer) || (offline ? savedTown() : null);
  return (
    <AuthContext.Provider
      value={{
        farmer,
        login,
        logout,
        updateFarmer: login,
        updateWatch: (user) => {
          setFarmer(user);
          store('sathi-auth', String(Date.now()));
        },
        loading,
        offline,
        sessionStatus: failure?.status,
        restore,
        sms,
        hi,
        t: (en, hindi) => (hi ? hindi : en),
        toggle: () => setHi(!hi),
        choose,
        place: selected || jind,
        defaultPlace: !selected,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
AuthProvider.propTypes = { children: PropTypes.node.isRequired };
