import { useEffect, useState, useRef } from 'react';
import {
  MapPin,
  ChevronDown,
  Volume2,
  Square,
  X,
  Moon,
  MoonStar,
  Sun,
  CloudSun,
  Cloudy,
  CloudFog,
  CloudRain,
  CloudLightning,
  CloudSnow,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { api } from '../api/client';
import { errorText } from '../lib/display';
import PropTypes from 'prop-types';
export function WeatherIcon({ code, size = 32, night = false }) {
  const Icon =
    code === 0
      ? night
        ? Moon
        : Sun
      : code <= 2
        ? night
          ? MoonStar
          : CloudSun
        : code === 3
          ? Cloudy
          : code <= 48
            ? CloudFog
            : code >= 95
              ? CloudLightning
              : (code >= 71 && code <= 77) || code === 85 || code === 86
                ? CloudSnow
                : CloudRain;
  return <Icon aria-hidden size={size} strokeWidth={1.7} />;
}
WeatherIcon.propTypes = { night: PropTypes.bool, code: PropTypes.number, size: PropTypes.number };
export function Picker() {
  const { place, choose, farmer, t, hi } = useAuth();
  const [places, set] = useState([]),
    [busy, wait] = useState(false),
    [error, fail] = useState('');
  const modal = useRef(null);
  function pick(p) {
    choose(p);
    modal.current.close();
  }
  async function search(e) {
    e.preventDefault();
    const name = new FormData(e.currentTarget).get('town');
    wait(true);
    fail('');
    set([]);
    try {
      const result = await api.places(name);
      if (!modal.current?.open) return;
      if (!result.places.length)
        fail(t('Try your nearest town with the state.', 'पास के शहर के साथ राज्य भी लिखें।'));
      else if (result.places.length === 1) pick(result.places[0]);
      else set(result.places);
    } catch (err) {
      fail(errorText(err, hi));
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <button
        className="picker light"
        onClick={() => {
          fail('');
          set([]);
          modal.current.showModal();
        }}
      >
        <MapPin size={17} />
        {place.resolvedLocation}
        <ChevronDown size={16} />
      </button>
      <dialog ref={modal} aria-label={t('Change town', 'शहर बदलें')}>
        <div className="row">
          <h2>{t('Choose your town', 'अपना शहर चुनें')}</h2>
          <button
            className="icon"
            aria-label={t('Close', 'बंद करें')}
            onClick={() => modal.current.close()}
          >
            <X />
          </button>
        </div>
        <form onSubmit={search} className="stack">
          <label>
            {t('Village or town, state', 'गाँव या शहर, राज्य')}
            <input
              name="town"
              minLength={2}
              maxLength={100}
              placeholder="Jind, Haryana"
              required
              disabled={busy}
              onInput={() => set([])}
            />
          </label>
          <button disabled={busy}>
            {busy ? t('Checking…', 'खोज रहे हैं…') : t('Use this location', 'यह जगह चुनें')}
          </button>
          {error && <span role="alert">{error}</span>}
          {places.map((p, i) => (
            <button type="button" className="light" key={i} onClick={() => pick(p)}>
              {p.resolvedLocation} ({p.latitude}, {p.longitude})
            </button>
          ))}
          {farmer?.geocoded && (
            <button className="text" type="button" onClick={() => pick(null)}>
              {t('Back to my farm', 'मेरे खेत पर वापस')} · {farmer.location}
            </button>
          )}
        </form>
      </dialog>
    </>
  );
}
export function Listen({ text }) {
  const { hi, t } = useAuth();
  const [on, set] = useState(false),
    [error, fail] = useState(false);
  const speaker = window.speechSynthesis;
  useEffect(() => {
    set(false);
    fail(false);
    return () => speaker?.cancel();
  }, [speaker, text, hi]);
  if (!speaker || !text) return null;
  function play() {
    speaker.cancel();
    if (on) {
      set(false);
      return;
    }
    fail(false);
    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = hi ? 'hi-IN' : 'en-IN';
    speech.rate = 0.91;
    speech.onend = () => set(false);
    speech.onerror = (e) => {
      set(false);
      if (!['canceled', 'interrupted'].includes(e.error)) fail(true);
    };
    speaker.speak(speech);
    set(true);
  }
  return (
    <>
      <button className="light slim" onClick={play}>
        {on ? <Square size={16} /> : <Volume2 size={18} />}
        {on ? t('Stop', 'रोकें') : t('Listen', 'सुनें')}
      </button>
      {error && (
        <small role="status">
          {t('Voice unavailable on this device.', 'इस डिवाइस पर आवाज़ उपलब्ध नहीं है।')}
        </small>
      )}
    </>
  );
}
Listen.propTypes = { text: PropTypes.string };
export function Refresh({ busy, refresh }) {
  const { t } = useAuth();
  return (
    <button className="light slim" disabled={busy} onClick={refresh}>
      <RefreshCw size={16} className={busy ? 'spin' : ''} />
      {t('Refresh', 'फिर देखें')}
    </button>
  );
}
Refresh.propTypes = { busy: PropTypes.bool, refresh: PropTypes.func };
