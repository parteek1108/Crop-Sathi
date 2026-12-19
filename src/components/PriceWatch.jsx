import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, ArrowRight } from 'lucide-react';
import PropTypes from 'prop-types';
import { useAuth } from '../context/useAuth';
import { api } from '../api/client';
import { useFeed } from '../lib/feeds';
import { today, cropName, money, errorText } from '../lib/display';
import { todaysTarget } from '../lib/compare';

export function TargetStatus() {
  const { farmer, choose, t, hi } = useAuth();
  const { crop, target } = farmer.watch;
  const { data, busy } = useFeed(farmer, crop);
  const { hit, reported } = todaysTarget(data, crop, target, today());
  return (
    <Link
      className="note row"
      to={'/market-prices?crop=' + encodeURIComponent(crop)}
      onClick={() => choose(null)}
    >
      <div>
        <b>
          <Bell size={17} /> {cropName(crop, hi)} · {t('Target', 'लक्ष्य')} {money(target)} ·{' '}
          {farmer.location}
        </b>
        <p>
          {busy
            ? t('Checking…', 'जाँच रहे हैं…')
            : hit
              ? t('Target reached today at ', 'आज लक्ष्य मिल गया · ') +
                hit.town +
                ' · ' +
                money(hit.price)
              : reported
                ? t('Below target today', 'आज लक्ष्य से कम')
                : t('No fresh local quote for today', 'आज का नया स्थानीय भाव नहीं मिला')}
        </p>
      </div>
      <ArrowRight size={18} />
    </Link>
  );
}
export function PriceWatch({ crop }) {
  const { farmer, place, updateWatch, t, hi } = useAuth();
  const [busy, wait] = useState(false),
    [error, fail] = useState('');
  if (
    !farmer?.geocoded ||
    place.latitude !== farmer.latitude ||
    place.longitude !== farmer.longitude
  )
    return null;
  const saved = farmer.watch?.crop === crop;
  async function save(c, value) {
    wait(true);
    fail('');
    try {
      updateWatch((await api.setWatch(c, value)).data);
    } catch (e) {
      fail(errorText(e, hi));
    } finally {
      wait(false);
    }
  }
  return (
    <details className="card returns">
      <summary>
        <Bell size={19} />
        {saved
          ? t('Target saved', 'लक्ष्य सेव है') + ' · ' + money(farmer.watch.target)
          : t('Set a target price', 'अपना लक्ष्य भाव रखें')}
      </summary>
      <p>
        {t(
          'Home checks one crop while open. Only today’s reports near your saved farm count.',
          'होम खुला रहने पर आपकी एक फ़सल का आज का भाव देखा जाएगा। सिर्फ़ सेव की गई जगह के पास की रिपोर्ट गिनी जाएगी।',
        )}
      </p>
      {farmer.watch && !saved && (
        <small>
          {t('This replaces your current target for ', 'यह पिछला लक्ष्य बदल देगा · ')}
          {cropName(farmer.watch.crop, hi)}
        </small>
      )}
      <form
        className="actions"
        onSubmit={(e) => {
          e.preventDefault();
          save(crop, Number(new FormData(e.currentTarget).get('price')));
        }}
      >
        <label>
          {cropName(crop, hi)} · {t('₹ per quintal', '₹ प्रति क्विंटल')}
          <input
            name="price"
            type="number"
            min="1"
            max="999999"
            step="1"
            required
            defaultValue={saved ? farmer.watch.target : ''}
          />
        </label>
        <button disabled={busy}>{t('Save target', 'सेव करें')}</button>
        {saved && (
          <button type="button" disabled={busy} className="light" onClick={() => save(null)}>
            {t('Remove target', 'लक्ष्य हटाएँ')}
          </button>
        )}
      </form>
      {error && <p role="alert">{error}</p>}
    </details>
  );
}
PriceWatch.propTypes = { crop: PropTypes.string };
