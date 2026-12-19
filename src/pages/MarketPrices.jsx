import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Calculator, MapPin, Share2, Store } from 'lucide-react';
import PropTypes from 'prop-types';
import { api } from '../api/client';
import { useAuth } from '../context/useAuth';
import { useFeed } from '../lib/feeds';
import { fmt, money, cropName, today, timeAt } from '../lib/display';
import { estimated, comparable } from '../lib/compare';
import { PriceWatch } from '../components/PriceWatch';
import { Picker, Listen, Refresh } from '../components/Shared';
const fallback = [
  'Wheat',
  'Rice',
  'Paddy (Dhan)',
  'Maize',
  'Soybean',
  'Cotton',
  'Groundnut',
  'Barley',
  'Sorghum',
  'Mustard',
  'Sunflower',
  'Potato',
  'Onion',
  'Banana',
  'Tomato',
  'Chana',
  'Bajra (Pearl Millet)',
];
const label = (r) => r.label || r.crop;
function Returns({ rows, other }) {
  const { hi, t } = useAuth();
  const [a, selectA] = useState(''),
    [b, selectB] = useState(''),
    [quantity, setQty] = useState(''),
    [tripA, costA] = useState(''),
    [tripB, costB] = useState('');
  const first = rows.find((x) => x.series === a) || rows[0];
  const [wide, expand] = useState(false);
  const distant = other.filter((x) => comparable(first, x));
  const matches = [...rows.filter((x) => comparable(first, x)), ...(wide ? distant : [])];
  const second = matches.find((x) => x.series === b) || matches[0];
  const netA = estimated(first, quantity, tripA),
    netB = estimated(second, quantity, tripB);
  const option = (r) => (
    <option value={r.series} key={r.series}>
      {r.town} · {r.district} · {cropName(label(r), hi)} ·{' '}
      {r.quality !== label(r) ? r.quality + ' · ' : ''}
      {fmt(r.day, hi)} · {money(r.price)}
    </option>
  );
  return (
    <details className="card returns">
      <summary>
        <Calculator />
        {t('How much will I take home?', 'भाड़ा काटकर कितना मिलेगा?')}
      </summary>
      <p>
        {t(
          'Use the full round-trip cost for each mandi. Compare the same crop, reported quality and date. Confirm grade and other charges before selling.',
          'हर मंडी का पूरा आने-जाने का भाड़ा डालें। फ़सल, बताई गई किस्म और तारीख एक जैसी होने पर तुलना करें। बेचने से पहले ग्रेड और अन्य खर्च जाँचें।',
        )}
      </p>
      <label>
        {t('Quantity in quintals', 'मात्रा (क्विंटल)')}
        <input
          type="number"
          min="0.01"
          max="100000"
          step=".01"
          value={quantity}
          onChange={(e) => setQty(e.target.value)}
        />
      </label>
      {!!distant.length && (
        <label className="check">
          <input
            type="checkbox"
            checked={wide}
            onChange={(e) => {
              expand(e.target.checked);
              selectB('');
              costB('');
            }}
          />
          {t('Include other mandis in this state', 'राज्य की दूसरी मंडियाँ भी देखें')} ({distant.length})
        </label>
      )}
      <div className="grid two">
        <div className="stack inset">
          <label>
            {t('First mandi', 'पहली मंडी')}
            <select
              value={first.series}
              onChange={(e) => {
                selectA(e.target.value);
                selectB('');
                costA('');
                costB('');
                expand(false);
              }}
            >
              {rows.map(option)}
            </select>
          </label>
          <small>
            {first.town} · {fmt(first.day, hi)} · {money(first.price)}
          </small>
          <label>
            {t('Trip cost', 'भाड़ा')} · ₹
            <input
              type="number"
              min="0"
              max="9999999"
              value={tripA}
              onChange={(e) => costA(e.target.value)}
            />
          </label>
          {netA !== null && <h2>{money(netA / 100)}</h2>}
        </div>
        {second ? (
          <div className="stack inset">
            <label>
              {t('Second mandi', 'दूसरी मंडी')}
              <select
                value={second.series}
                onChange={(e) => {
                  selectB(e.target.value);
                  costB('');
                }}
              >
                {matches.map(option)}
              </select>
            </label>
            <small>
              {second.town} · {fmt(second.day, hi)} · {money(second.price)}
            </small>
            <label>
              {t('Trip cost', 'भाड़ा')} · ₹
              <input
                type="number"
                min="0"
                max="9999999"
                value={tripB}
                onChange={(e) => costB(e.target.value)}
              />
            </label>
            {netB !== null && <h2>{money(netB / 100)}</h2>}
          </div>
        ) : (
          <p>
            {t(
              'No second mandi with a matching report. You can still calculate the amount for the first one.',
              'इस तारीख और किस्म की दूसरी रिपोर्ट नहीं है। पहली मंडी का हिसाब देख सकते हैं।',
            )}
          </p>
        )}
      </div>
      {netA !== null && netB !== null && (
        <strong className="note" role="status">
          {netA === netB
            ? t('Both estimates are equal.', 'दोनों का अनुमान बराबर है।')
            : (netA > netB ? first : second).town +
              ' · ' +
              money(Math.abs(netA - netB) / 100) +
              t(' more after transport', ' ज़्यादा मिलेंगे')}
        </strong>
      )}
      <small>
        {t(
          'Estimate = reported price × quantity − trip cost. Other costs excluded.',
          'अनुमान = मंडी भाव × मात्रा − भाड़ा। बाकी खर्च अलग हैं।',
        )}
      </small>
    </details>
  );
}
Returns.propTypes = { rows: PropTypes.array.isRequired, other: PropTypes.array.isRequired };
export default function MarketPrices({ compact = false }) {
  const { place, t, hi } = useAuth();
  const [query, setQuery] = useSearchParams();
  const [options, list] = useState(fallback);
  const [quick, setQuick] = useState('All');
  const [more, showMore] = useState(12);
  const [msg, notify] = useState('');
  const crop = compact ? quick : options.includes(query.get('crop')) ? query.get('crop') : 'All';
  const { data, busy, refresh } = useFeed(place, crop);
  const rows = data?.local || [],
    other = data?.other || [];
  const shown = rows.slice(0, compact ? 3 : more);
  useEffect(() => {
    api
      .marketOptions()
      .then((r) => list(r.crops.sort()))
      .catch(() => {});
  }, []);
  useEffect(() => {
    showMore(12);
    notify('');
  }, [crop, place]);
  const reports =
    data?.saved || data?.source === 'stale'
      ? t('Saved report · update unavailable', 'पुरानी रिपोर्ट · अपडेट नहीं मिला')
      : data?.source === 'mirror'
        ? t('Public copy · check dates', 'सार्वजनिक प्रति · तारीख देखें')
        : data?.source === 'agmarknet'
          ? t('Daily report', 'दैनिक रिपोर्ट')
          : '';
  const titles = shown
    .slice(0, 5)
    .map((r) =>
      [
        r.town,
        cropName(label(r), hi),
        r.price,
        t('rupees per quintal', 'रुपये प्रति क्विंटल'),
        fmt(r.day, hi),
      ].join(' '),
    )
    .join('. ');
  const speech = shown.length ? reports + '. ' + titles : '';
  const location = place.resolvedLocation.split(',')[0];
  const link = '/market-prices?crop=' + encodeURIComponent(crop);
  async function share() {
    const text =
      reports +
      '\n' +
      shown
        .slice(0, 5)
        .map((r) =>
          [
            r.town,
            cropName(label(r), hi),
            r.quality,
            money(r.price) + t(' per quintal', ' प्रति क्विंटल'),
            fmt(r.day, hi),
          ]
            .filter(Boolean)
            .join(' · '),
        )
        .join('\n');
    try {
      if (navigator.share) await navigator.share({ title: 'Crop Sathi', text });
      else {
        await navigator.clipboard.writeText(text);
        notify(t('Copied', 'कॉपी हो गया'));
      }
    } catch (e) {
      if (e.name !== 'AbortError') notify(t('Sharing unavailable', 'शेयर नहीं हो पाया'));
    }
  }
  function cards(items) {
    return (
      <div className="grid quotes">
        {items.map((r) => (
          <article key={r.series} className="card quote">
            <div className="row">
              <h3>
                <Store size={19} />
                {r.town}
              </h3>
              <small className="distance">
                <MapPin size={14} />
                {r.km == null
                  ? r.same
                    ? t('Same district', 'इसी ज़िले में')
                    : r.district
                  : r.km === 0
                    ? t('Same town', 'इसी शहर में')
                    : '≈ ' + r.km + ' km'}
              </small>
            </div>
            <p>
              {cropName(label(r), hi)}
              {r.quality && r.quality !== label(r) ? ' · ' + r.quality : ''}
            </p>
            <div className="price">
              <strong>{money(r.price)}</strong> / {t('quintal', 'क्विंटल')}
            </div>
            {!compact && (
              <p>
                {t('Low', 'कम')} {money(r.minPrice)} &nbsp; · &nbsp; {t('High', 'ज़्यादा')}{' '}
                {money(r.maxPrice)}
              </p>
            )}
            <div className="row divider">
              <small className={r.day !== today() ? 'older' : ''}>
                {r.day === today() ? t('Today', 'आज') + ' · ' : ''}
                {fmt(r.day, hi)}
              </small>
              {compact && options.includes(label(r)) ? (
                <Link className="text" to={'/market-prices?crop=' + encodeURIComponent(label(r))}>
                  {t('Compare', 'तुलना')}
                  <ArrowRight size={15} />
                </Link>
              ) : (
                <small>{r.district}</small>
              )}
            </div>
            {!compact && r.history?.length > 1 && (
              <details>
                <summary>{t('Price history', 'पुराने भाव')}</summary>
                {r.history.map((o) => (
                  <p key={o.day}>
                    {fmt(o.day, hi)} · {money(o.price)}
                  </p>
                ))}
              </details>
            )}
          </article>
        ))}
      </div>
    );
  }
  const empty =
    !data || ['unavailable', 'no-key'].includes(data?.source)
      ? t('Prices are unavailable. Try again shortly.', 'भाव अभी उपलब्ध नहीं हैं। थोड़ी देर बाद देखें।')
      : t(
          'No nearby report for this selection. Try another crop or town.',
          'यहाँ कोई रिपोर्ट नहीं मिली। दूसरी फ़सल या जगह चुनें।',
        );
  return (
    <section className="stack market">
      <div className="row">
        {compact ? (
          <h2>{t('Nearby mandi prices', 'आसपास के मंडी भाव')}</h2>
        ) : (
          <h1>{t('Mandi prices', 'मंडी भाव')}</h1>
        )}
        {compact ? (
          <Link className="text" to={link}>
            {t('View all', 'सभी देखें')}
            <ArrowRight size={18} />
          </Link>
        ) : (
          <Picker />
        )}
      </div>
      <div className="row">
        <div className="actions">
          <select
            className="cropSelect"
            aria-label={t('Crop', 'फ़सल')}
            value={crop}
            onChange={(e) =>
              compact ? setQuick(e.target.value) : setQuery({ crop: e.target.value })
            }
          >
            {['All', ...options].map((c) => (
              <option key={c} value={c}>
                {cropName(c, hi)}
              </option>
            ))}
          </select>
          {!compact && (
            <small>
              {t('Near', 'आसपास')} {location} ·{' '}
              {t('within 75 km or same district', '75 किमी तक या एक ही ज़िले में')}
            </small>
          )}
        </div>
        <div className="actions">
          <Listen text={speech} />
          {!compact && rows.length > 0 && (
            <button className="light slim" onClick={share}>
              <Share2 size={16} />
              {msg || t('Share', 'भेजें')}
            </button>
          )}
          <Refresh busy={busy} refresh={refresh} />
        </div>
      </div>
      {!compact && crop !== 'All' && <PriceWatch crop={crop} key={crop} />}
      {busy && !data ? (
        <div className="placeholder" role="status">
          {t('Checking mandi reports…', 'मंडी भाव देख रहे हैं…')}
        </div>
      ) : (
        <>
          {reports && (
            <small>
              {reports}
              {data.checked
                ? ' · ' +
                  t('Checked ', 'जाँच ') +
                  fmt(data.checked, hi, { day: 'numeric', month: 'short' }) +
                  ' ' +
                  timeAt(data.checked, hi) +
                  ' IST'
                : ''}
              {data.partial ? ' · ' + t('Partial coverage', 'कुछ मंडियाँ बाकी हैं') : ''}
            </small>
          )}
          {!compact && rows.length > 0 && (
            <Returns
              key={JSON.stringify([crop, place.resolvedLocation, rows.map((x) => x.series)])}
              rows={rows}
              other={other}
            />
          )}
          {rows.length ? (
            cards(shown)
          ) : (
            <div role="status" className="note">
              {empty}
            </div>
          )}
          {!compact && rows.length > more && (
            <button className="light" onClick={() => showMore(more + 12)}>
              {t('Show more', 'और देखें')}
            </button>
          )}
          {!compact && !!other.length && (
            <details>
              <summary>
                {t('Other markets in', 'अन्य मंडियाँ')} {place.state} ({other.length})
              </summary>
              {cards(other.slice(0, more))}
              {other.length > more && (
                <button className="light" onClick={() => showMore(more + 12)}>
                  {t('Show more', 'और देखें')}
                </button>
              )}
            </details>
          )}
          {!compact && (
            <small>
              {t(
                'Modal wholesale prices. Distances are straight-line estimates. Confirm the date, grade and price with the mandi.',
                'थोक के प्रचलित भाव। दूरी सीधी रेखा में है। मंडी से तारीख, ग्रेड और भाव पक्का करें।',
              )}
            </small>
          )}
        </>
      )}
    </section>
  );
}
MarketPrices.propTypes = { compact: PropTypes.bool };
