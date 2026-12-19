import { hindi } from '../lib/hindi';
import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/useAuth';
import { Picker } from '../components/Shared';
import { cropName } from '../lib/display';

const stages = {
  sowing: ['Sowing', 'बुवाई'],
  vegetative: ['Growth', 'बढ़त'],
  flowering: ['Flowering / fruiting', 'फूल या फल'],
  maintenance: ['Maintenance', 'देखभाल'],
};
export default function FertilizerAdvisory() {
  const { place, t, hi } = useAuth();
  const [query] = useSearchParams();
  const [crops, list] = useState([]);
  const [crop, select] = useState(query.get('crop') || 'Wheat');
  const [stage, setStage] = useState(query.get('stage') || '');
  const [area, size] = useState(query.get('area') || ''),
    [unit, setUnit] = useState(query.get('unit') === 'hectare' ? 'hectare' : 'acre');
  const [result, show] = useState(null),
    [busy, wait] = useState(false),
    [error, fail] = useState(false),
    [retry, again] = useState(0);
  useEffect(() => {
    api
      .getFertilizerCrops()
      .then((r) => list(r.data))
      .catch(() => fail(true));
  }, [retry]);
  const key = [crop, stage, area, unit, place.latitude, place.longitude].join('/');
  const data = result?.key === key ? result : null;
  async function run(e) {
    e.preventDefault();
    wait(true);
    fail(false);
    show(null);
    try {
      const r = await api.getFertilizerRecommendations(crop, stage, {
        area,
        unit,
        lat: place.latitude,
        lon: place.longitude,
      });
      show({ ...r, key });
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  const status = data?.timing?.status;
  return (
    <section className="stack">
      <div className="row">
        <h1>{t('Fertilizer guide', 'खाद की मात्रा')}</h1>
        <Picker />
      </div>
      <form className="card" onSubmit={run}>
        <fieldset className="stack" disabled={busy}>
          <div className="grid two">
            <label>
              {t('Crop', 'फ़सल')}
              <select
                required
                value={crops.includes(crop) ? crop : ''}
                onChange={(e) => {
                  select(e.target.value);
                  setStage('');
                }}
              >
                <option value="" disabled>
                  {t('Choose a crop', 'फ़सल चुनें')}
                </option>
                {crops.map((c) => (
                  <option value={c} key={c}>
                    {cropName(c, hi)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t('Growth stage', 'फ़सल की अवस्था')}
              <select value={stage} onChange={(e) => setStage(e.target.value)}>
                <option value="">{t('All stages', 'सभी अवस्थाएँ')}</option>
                {Object.entries(stages).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v[+hi]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t('Field area', 'खेत का क्षेत्रफल')}
              <input
                type="number"
                required
                min=".01"
                max="10000"
                step=".01"
                placeholder="2"
                value={area}
                onChange={(e) => size(e.target.value)}
              />
            </label>
            <label>
              {t('Unit', 'इकाई')}
              <select value={unit} onChange={(e) => setUnit(e.target.value)}>
                <option value="acre">{t('Acre', 'एकड़')}</option>
                <option value="hectare">{t('Hectare', 'हेक्टेयर')}</option>
              </select>
            </label>
          </div>
          <small>
            {t(
              'These are general reference rates. Confirm the dose, timing and soil test with a local agricultural expert.',
              'ये सामान्य दरें हैं। मात्रा, समय और मिट्टी की जाँच की पुष्टि स्थानीय कृषि विशेषज्ञ से करें।',
            )}
          </small>
          <div>
            <button disabled={!crops.length}>
              {busy ? t('Checking…', 'जाँच रहे हैं…') : t('Calculate quantity', 'मात्रा निकालें')}
            </button>
          </div>
        </fieldset>
      </form>
      {error && (
        <div role="alert" className="row">
          {t('Unable to load the guide.', 'जानकारी नहीं मिली।')}
          <button
            onClick={() => {
              fail(false);
              again(retry + 1);
            }}
          >
            {t('Retry', 'फिर देखें')}
          </button>
        </div>
      )}
      {data && (
        <>
          <div className="note">
            {status === 'unknown'
              ? t('Weather check unavailable.', 'मौसम की जानकारी उपलब्ध नहीं है।')
              : status === 'ok'
                ? t(
                    'No high rain probability or strong wind flagged in the next two days. Check local conditions before use.',
                    'अगले दो दिन तेज़ हवा या बारिश की अधिक संभावना नहीं दिखी। पहले खेत की स्थिति देखें।',
                  )
                : t(
                    'Rain or strong wind possible. Check the forecast and field conditions before applying.',
                    'बारिश या तेज़ हवा हो सकती है। पहले मौसम और खेत की स्थिति देखें।',
                  )}
          </div>
          {!data.data.length && (
            <p>
              {t(
                'No guide for this stage. Try all stages.',
                'इस अवस्था की जानकारी नहीं है। सभी अवस्थाएँ चुनें।',
              )}
            </p>
          )}
          <div className="grid">
            {data.data.map((f) => (
              <article key={f.id} className="card stack">
                <small>{stages[f.stage]?.[+hi]}</small>
                <h3>{t(f.name, hindi(f.name))}</h3>
                {f.totalKg !== null && (
                  <h2>
                    {f.totalKg} kg {t('total', 'कुल')}
                  </h2>
                )}
                <span>{t(f.quantity, hindi(f.quantity))}</span>
                <p>{t(f.timing, hindi(f.timing))}</p>
                {/split/i.test(f.quantity) && (
                  <strong>
                    {t('Divide the total across applications.', 'कुल मात्रा को अलग-अलग बार में बाँटें।')}
                  </strong>
                )}
                <details>
                  <summary>{t('Application notes', 'अधिक जानकारी (अंग्रेज़ी)')}</summary>
                  <p>
                    {f.application} · {f.benefits}
                  </p>
                </details>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
