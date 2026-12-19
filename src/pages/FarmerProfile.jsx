import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import { MapPin, LogOut, Plus, Trash2, ShieldCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { api } from '../api/client';
import { today, fmt, cropName, errorText, marketCrop } from '../lib/display';
import Diary from '../components/Diary';
import { OTPForm } from './Login';

function Guide({ name }) {
  const { t } = useAuth();
  const [guide, show] = useState(null);
  const [failed, fail] = useState(false);
  async function load(e) {
    if (!e.currentTarget.open || guide) return;
    try {
      fail(false);
      show((await api.getCropDetails(name)).data);
    } catch {
      fail(true);
    }
  }
  return (
    <details onToggle={load}>
      <summary>{t('Field guide', 'खेती की जानकारी (अंग्रेज़ी)')}</summary>
      {failed ? (
        <p>{t('Reopen to retry.', 'फिर खोलें।')}</p>
      ) : !guide ? (
        <p>…</p>
      ) : (
        <>
          <small>
            {t(
              'General reference only. Confirm details locally.',
              'सामान्य जानकारी है। स्थानीय स्तर पर पुष्टि करें।',
            )}
          </small>
          {['stages', 'irrigation', 'fertilizer', 'pests'].map((k) => (
            <details key={k}>
              <summary>
                {
                  {
                    stages: 'Growth stages',
                    irrigation: 'Irrigation',
                    fertilizer: 'Fertilizer',
                    pests: 'Pests',
                  }[k]
                }
              </summary>
              {guide[k].map((g, i) => (
                <div className="inset" key={i}>
                  <b>{g.pest || g.stage}</b>
                  <p>
                    {[
                      g.duration,
                      g.days && 'Day ' + g.days,
                      g.description,
                      g.fertilizer,
                      g.quantity,
                      g.symptoms,
                      g.prevention,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  {g.tasks && (
                    <ul>
                      {g.tasks.map((task) => (
                        <li key={task}>{task}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </details>
          ))}
        </>
      )}
    </details>
  );
}
Guide.propTypes = { name: PropTypes.string };

export default function FarmerProfile({ diary = false }) {
  const { farmer, t, hi, logout, updateFarmer, sms, choose } = useAuth();
  const [info, show] = useState(null),
    [error, fail] = useState(''),
    [busy, wait] = useState(false);
  const [add, open] = useState(false),
    [location, edit] = useState(false),
    [verify, start] = useState(false);
  const [markets, list] = useState([]);
  const load = useCallback(async () => {
    const [p, e] = await Promise.all([api.getFarmerProfile(), api.entries()]);
    if (p.data.user.id === farmer.id) show({ ...p.data, entries: e.data });
  }, [farmer.id]);
  useEffect(() => {
    load().catch((e) => fail(e.message));
    api
      .marketOptions()
      .then((r) => list(r.crops))
      .catch(() => {});
  }, [load]);
  async function perform(action, refresh = true) {
    wait(true);
    fail('');
    try {
      await action();
      if (refresh) await load();
    } catch (e) {
      fail(errorText(e, hi));
    } finally {
      wait(false);
    }
  }
  function saveCrop(e) {
    e.preventDefault();
    const input = Object.fromEntries(new FormData(e.currentTarget));
    perform(async () => {
      await api.addCrop(input);
      open(false);
    });
  }
  function saveLocation(e) {
    e.preventDefault();
    const name = new FormData(e.currentTarget).get('location');
    perform(async () => {
      updateFarmer((await api.updateLocation(name)).data);
      edit(false);
    });
  }
  const min = new Date(Date.parse(today()) - 730 * 86400000).toISOString().slice(0, 10);
  const unit = (u) => (u === 'acre' ? t('acre', 'एकड़') : t('hectare', 'हेक्टेयर'));
  const due = info?.entries.filter((e) => e.kind === 'task' && !e.done && e.day <= today()).length;
  return (
    <section className="stack">
      <div className="row">
        <h1>{diary ? t('Farm diary', 'खेत की डायरी') : t('My farm', 'मेरा खेत')}</h1>
        <button className="light slim" disabled={busy} onClick={() => perform(logout, false)}>
          <LogOut size={17} />
          {t('Log out', 'लॉग आउट')}
        </button>
      </div>
      <div className="tabs">
        <Link className={!diary ? 'selected' : ''} to="/farmer-profile">
          {t('My crops', 'मेरी फ़सलें')}
        </Link>
        <Link className={diary ? 'selected' : ''} to="/diary">
          {t('Farm diary', 'खेत की डायरी')}
          {due ? ' · ' + due : ''}
        </Link>
      </div>
      {error && (
        <div role="alert" className="row">
          {error}
          <button className="light" onClick={() => perform(load, false)}>
            {t('Reload', 'फिर देखें')}
          </button>
        </div>
      )}
      {!info ? (
        !error && <p role="status">{t('Loading your farm…', 'खेत की जानकारी…')}</p>
      ) : diary ? (
        <Diary entries={info.entries} crops={info.plantedCrops} busy={busy} perform={perform} />
      ) : (
        <>
          <div className="card stack">
            <div className="row">
              <div>
                <h2>{farmer.name}</h2>
                <p>
                  <MapPin size={15} /> {farmer.resolvedLocation || farmer.location} ·{' '}
                  {farmer.username ? '@' + farmer.username : '+91 ••••••' + farmer.phone.slice(-4)}{' '}
                  {farmer.verified && <ShieldCheck size={17} />}
                </p>
              </div>
              <button className="light slim" onClick={() => edit(!location)}>
                {location ? t('Cancel', 'रद्द करें') : t('Change location', 'जगह बदलें')}
              </button>
            </div>
            {!farmer.geocoded && (
              <div className="note">
                {t(
                  'Town not found. Add a nearby town and state to use local reports.',
                  'जगह नहीं मिली। पास का शहर और राज्य डालें।',
                )}
              </div>
            )}
            {location && (
              <form className="actions" onSubmit={saveLocation}>
                <input
                  name="location"
                  defaultValue={farmer.location}
                  aria-label={t('Town', 'शहर')}
                  required
                  minLength={2}
                  maxLength={100}
                />
                <button disabled={busy}>{t('Save location', 'जगह सेव करें')}</button>
              </form>
            )}
            <div className="actions">
              {farmer.geocoded && (
                <Link className="text" to="/weather-alerts" onClick={() => choose(null)}>
                  {t('Farm weather', 'खेत का मौसम')}
                  <ArrowRight size={17} />
                </Link>
              )}
              {farmer.phone && !farmer.verified && sms === 'ready' && (
                <button className="light slim" onClick={() => start(!verify)}>
                  {verify
                    ? t('Cancel', 'रद्द करें')
                    : t('Verify mobile for SMS login', 'SMS लॉग इन चालू करें')}
                </button>
              )}
            </div>
            {verify && farmer.phone && !farmer.verified && (
              <OTPForm
                phone={farmer.phone}
                purpose="verify"
                busy={busy}
                setBusy={wait}
                fail={fail}
                onSubmit={(code) =>
                  perform(async () =>
                    updateFarmer((await api.verifyOTP({ phone: farmer.phone, code })).user),
                  )
                }
              />
            )}
          </div>
          <div className="row">
            <h2>
              {t('Planted crops', 'बोई गई फ़सलें')} ({info.plantedCrops.length})
            </h2>
            <button onClick={() => open(!add)}>
              {!add && <Plus size={19} />}
              {add ? t('Cancel', 'रद्द करें') : t('Add crop', 'फ़सल जोड़ें')}
            </button>
          </div>
          {add && (
            <form className="card" onSubmit={saveCrop}>
              <fieldset disabled={busy} className="stack">
                <div className="grid two">
                  <label>
                    {t('Crop', 'फ़सल')}
                    <select name="name" defaultValue="Wheat">
                      {info.cropOptions.map((c) => (
                        <option value={c} key={c}>
                          {cropName(c, hi)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {t('Variety (optional)', 'किस्म (वैकल्पिक)')}
                    <input name="variety" maxLength={60} placeholder="HD-2967" />
                  </label>
                  <label>
                    {t('Area', 'क्षेत्रफल')}
                    <input name="area" type="number" step=".01" min=".01" max="10000" required />
                  </label>
                  <label>
                    {t('Unit', 'इकाई')}
                    <select name="areaUnit">
                      <option value="acre">{unit('acre')}</option>
                      <option value="hectare">{unit('hectare')}</option>
                    </select>
                  </label>
                  <label>
                    {t('Sowing date', 'बुवाई की तारीख')}
                    <input
                      name="plantedDate"
                      type="date"
                      min={min}
                      max={today()}
                      defaultValue={today()}
                      required
                    />
                  </label>
                </div>
                <div>
                  <button>{t('Save crop', 'फ़सल सेव करें')}</button>
                </div>
              </fieldset>
            </form>
          )}
          {!info.plantedCrops.length && !add && (
            <p className="note">
              {t(
                'Add your first crop to track days since sowing, area and expenses.',
                'बुवाई के दिन, क्षेत्रफल और खर्च देखने के लिए फ़सल जोड़ें।',
              )}
            </p>
          )}
          <div className="grid two">
            {info.plantedCrops.map((c) => (
              <article key={c.id} className="card stack">
                <div className="row">
                  <h2>
                    {cropName(c.name, hi)} {c.variety}
                  </h2>
                  <button
                    className="icon"
                    disabled={busy}
                    aria-label={t('Remove crop', 'फ़सल हटाएँ')}
                    onClick={() => {
                      if (
                        confirm(
                          t(
                            'Remove this crop? Diary entries will be retained.',
                            'फ़सल हटाएँ? डायरी के रिकॉर्ड रहेंगे।',
                          ),
                        )
                      )
                        perform(() => api.deleteCrop(c.id));
                    }}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
                <b>
                  {c.area} {unit(c.areaUnit)}
                  {!hi && c.area !== 1 ? 's' : ''} · {fmt(c.plantedDate, hi)} ·{' '}
                  {c.daysSincePlanting} {t('days', 'दिन')}
                </b>
                {c.expectedHarvest && (
                  <>
                    <progress value={c.progress} max="100" />
                    <span>
                      {t(
                        c.stageLabel,
                        {
                          sowing: 'बुवाई',
                          vegetative: 'बढ़त',
                          flowering: 'फूल या फल',
                          harvest: 'कटाई',
                        }[c.stageKey],
                      )}{' '}
                      · {t('Estimated harvest', 'कटाई का अनुमान')} {fmt(c.expectedHarvest, hi)}
                    </span>
                  </>
                )}
                <div className="actions">
                  <Link
                    className="light btn slim"
                    onClick={() => choose(null)}
                    to={
                      '/fertilizer-advisory?' +
                      new URLSearchParams({
                        crop: c.name,
                        area: c.area,
                        unit: c.areaUnit,
                        stage: c.fertilizerStage || '',
                      })
                    }
                  >
                    {t('Fertilizer guide', 'खाद की मात्रा')}
                  </Link>
                  {markets.includes(marketCrop(c.name)) && (
                    <Link
                      className="light btn slim"
                      onClick={() => choose(null)}
                      to={'/market-prices?crop=' + encodeURIComponent(marketCrop(c.name))}
                    >
                      {t('Mandi prices', 'मंडी भाव')}
                    </Link>
                  )}
                </div>
                {c.hasGuide && <Guide name={c.name} />}
              </article>
            ))}
          </div>
          {!!info.plantedCrops.length && (
            <small>
              {t(
                'Stage and harvest estimates depend on sowing date and typical duration where known. Check the variety locally.',
                'अवस्था और कटाई का अनुमान बुवाई की तारीख और सामान्य अवधि से है। अपनी किस्म की पुष्टि करें।',
              )}
            </small>
          )}
        </>
      )}
    </section>
  );
}
FarmerProfile.propTypes = { diary: PropTypes.bool };
