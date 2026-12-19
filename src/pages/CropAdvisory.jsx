import { hindi } from '../lib/hindi';
import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Sprout, Mic, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { api } from '../api/client';
import { cropName, today } from '../lib/display';
import { Picker, Listen } from '../components/Shared';
const explanation = {
  'Confirm soil texture before sowing': 'बुवाई से पहले मिट्टी की बनावट जाँचें',
  'Fits the district’s loam range': 'ज़िले की दोमट मिट्टी के अनुरूप',
  'Seasonal temperatures suit this crop': 'मौसम का तापमान अनुकूल है',
  'Check the variety for local temperatures': 'स्थानीय तापमान के अनुसार किस्म जाँचें',
  'Hot spell ahead · check sowing date': 'गर्मी की संभावना है। बुवाई की तारीख जाँचें',
  'Cold nights ahead · check sowing date': 'रात ठंडी रह सकती है। बुवाई की तारीख जाँचें',
  'Meets the water amount you entered': 'आपके बताए पानी के अनुसार',
  'Confirm irrigation before sowing': 'बुवाई से पहले सिंचाई की व्यवस्था जाँचें',
  'Check usable rainfall and drainage': 'बारिश और पानी की निकासी जाँचें',
};
export default function CropAdvisory() {
  const { place } = useAuth();
  return (
    <section className="stack">
      <Planner key={place.resolvedLocation + place.latitude} />
    </section>
  );
}
function Planner() {
  const { hi, t, place } = useAuth();
  const [month, select] = useState(+today().slice(5, 7));
  const [field, change] = useState({ texture: '', water: '', ph: '', block: '' });
  const [options, list] = useState([]);
  const [report, show] = useState(null),
    [error, fail] = useState(false),
    [busy, wait] = useState(false);
  const [question, ask] = useState(''),
    [answer, respond] = useState(''),
    [listening, hear] = useState(false);
  const mic = useRef(null);
  useEffect(() => () => mic.current?.abort(), []);
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  const text = (s) => (hi ? explanation[s] || s : s);
  const describe = (c) => [cropName(c.name, hi), text(c.reason), text(c.caution)].join('. ');
  const temp = t('Average temperature', 'औसत तापमान') + ' ' + report?.temp + '°C';
  const rain = t('Seasonal rainfall', 'मौसमी बारिश') + ' ' + report?.rainfall + ' mm';
  function update(k, v) {
    change({ ...field, [k]: v });
    show(null);
    fail(false);
  }
  async function run(e) {
    e.preventDefault();
    wait(true);
    fail(false);
    show(null);
    respond('');
    ask('');
    try {
      const result = await api.recommend({
        ...place,
        town: place.resolvedLocation.split(',')[0],
        month,
        ...field,
      });
      list(result.region.blocks || []);
      change({ ...field, block: result.region.block || 'district' });
      show(result);
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  function reply(q) {
    const crop = report.crops.find(
      (c) => q.toLowerCase().includes(c.name.toLowerCase()) || q.includes(cropName(c.name, true)),
    );
    respond(
      /rain|बारिश|वर्षा/i.test(q)
        ? rain
        : /temp|तापमान|गर्मी/i.test(q)
          ? temp
          : crop
            ? describe(crop)
            : t(
                'Ask about rainfall, temperature or a crop in this list.',
                'बारिश, तापमान या सूची की फ़सल का नाम पूछें।',
              ),
    );
  }
  function voice() {
    if (listening) {
      mic.current?.stop();
      return;
    }
    const rec = new Speech();
    mic.current = rec;
    rec.lang = hi ? 'hi-IN' : 'en-IN';
    rec.onresult = (e) => {
      const q = e.results[0][0].transcript;
      ask(q);
      reply(q);
    };
    rec.onend = () => hear(false);
    rec.onerror = () => respond(t('Could not hear you. Type instead.', 'आवाज़ नहीं मिली। लिखकर पूछें।'));
    rec.start();
    hear(true);
  }
  const region = report?.region;
  return (
    <>
      <div className="row">
        <h1>{t('What should I sow?', 'क्या बोएँ?')}</h1>
        <Picker />
      </div>
      <form className="card" onSubmit={run}>
        <fieldset className="stack" disabled={busy}>
          <div className="grid two">
            <label>
              {t('Sowing month', 'बुवाई का महीना')}
              <select
                value={month}
                onChange={(e) => {
                  select(+e.target.value);
                  show(null);
                }}
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i} value={i + 1}>
                    {new Date(2024, i, 1).toLocaleDateString(hi ? 'hi-IN' : 'en-IN', {
                      month: 'long',
                    })}
                  </option>
                ))}
              </select>
            </label>
            {!!options.length && (
              <label>
                {t('Groundwater block', 'भूजल ब्लॉक')}
                <select value={field.block} onChange={(e) => update('block', e.target.value)}>
                  <option value="district">{t('District only', 'केवल ज़िला')}</option>
                  {options.map((b) => (
                    <option key={b}>{b}</option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <details>
            <summary>
              {t('Add soil and water details (optional)', 'मिट्टी और पानी की जानकारी जोड़ें (वैकल्पिक)')}
            </summary>
            <div className="grid">
              <label>
                {t('Soil type', 'मिट्टी का प्रकार')}
                <select value={field.texture} onChange={(e) => update('texture', e.target.value)}>
                  <option value="">{t('Unknown', 'पता नहीं')}</option>
                  <option value="Light">{t('Sandy', 'रेतीली')}</option>
                  <option value="Medium">{t('Loamy', 'दोमट')}</option>
                  <option value="Heavy">{t('Clay', 'चिकनी')}</option>
                </select>
              </label>
              <label>
                {t('Tested pH', 'मिट्टी की जाँच का pH')}
                <input
                  type="number"
                  min="0"
                  max="14"
                  step="any"
                  value={field.ph}
                  onChange={(e) => update('ph', e.target.value)}
                />
              </label>
              <label>
                {t('Usable water this season (mm)', 'इस मौसम में उपलब्ध पानी (मिमी)')}
                <input
                  type="number"
                  min="0"
                  max="5000"
                  step="any"
                  value={field.water}
                  onChange={(e) => update('water', e.target.value)}
                />
              </label>
            </div>
          </details>
          <div>
            <button>
              <Sprout size={20} />
              {busy
                ? t('Checking climate…', 'मौसम की जाँच…')
                : t('Find suitable crops', 'उपयुक्त फ़सलें देखें')}
            </button>
          </div>
        </fieldset>
      </form>
      {error && (
        <div role="alert">
          {t(
            'Complete local weather history was unavailable. Try again to compare crops.',
            'मौसम का पूरा रिकॉर्ड नहीं मिला। फिर कोशिश करें।',
          )}
        </div>
      )}
      {report && (
        <>
          <div className="row">
            <h2>{t('Crops to consider', 'उपयुक्त फ़सलें')}</h2>
            <Listen text={[temp, rain, ...report.crops.map(describe)].join('. ')} />
          </div>
          {!report.crops.length && (
            <div className="note">
              {t(
                'No clear match among the eight crops. Check the month and field details.',
                'आठ फ़सलों में सही मेल नहीं मिला। महीना और खेत की जानकारी जाँचें।',
              )}
            </div>
          )}
          <div className="grid">
            {report.crops.map((c) => (
              <article key={c.name} className="card stack">
                <h2>{cropName(c.name, hi)}</h2>
                <b>{text(c.reason)}</b>
                <span>
                  {c.temperature.join('–')}°C &nbsp; · &nbsp; {c.water.join('–')} mm{' '}
                  {t('water', 'पानी')}
                </span>
                <p>{text(c.caution)}</p>
                <Link className="text" to={'/market-prices?crop=' + encodeURIComponent(c.name)}>
                  {t('Mandi prices', 'मंडी भाव')}
                  <ArrowRight size={17} />
                </Link>
              </article>
            ))}
          </div>
          <div className="card stack">
            <h3>{t('What this is based on', 'यह सुझाव कैसे बना')}</h3>
            <p>
              {temp} · {rain} ·{' '}
              {t('Three 120-day seasons starting in', '120 दिन के तीन मौसम, शुरुआती साल')}{' '}
              {report.rows.map((r) => r.year).join(', ')}
            </p>
            {region.soil && !field.texture && (
              <p>
                {t('District soil range · sandy loam to loam', 'ज़िले की मिट्टी · बलुई दोमट से दोमट')}
              </p>
            )}
            {region.depth != null && (
              <p>
                {t('Groundwater depth', 'भूजल गहराई')} ·{' '}
                {region.block || t('District mean', 'ज़िला औसत')} · {region.depth} m ·{' '}
                {t('June', 'जून')} 2023
              </p>
            )}
            {region.risk && (
              <p>
                {region.block} · {t(region.risk, hindi(region.risk))} (2024)
              </p>
            )}
            {report.weather && (
              <p>
                {t('Next 3 days', 'अगले 3 दिन')} · {report.weather.low}–{report.weather.high}°C ·{' '}
                {t('Peak rain chance', 'बारिश की अधिकतम संभावना')} {report.weather.rain}%
              </p>
            )}
            <small>
              {t(
                'Area estimates only. Check soil, local sowing windows and variety with a local expert.',
                'क्षेत्र के अनुमान हैं। मिट्टी, बुवाई की तारीख और किस्म की पुष्टि स्थानीय विशेषज्ञ से करें।',
              )}
            </small>
          </div>
          <details className="card">
            <summary>{t('Ask about this report', 'रिपोर्ट के बारे में पूछें')}</summary>
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                reply(question);
              }}
            >
              <label>
                {t(
                  'Ask about temperature, rain or a listed crop',
                  'तापमान, बारिश या फ़सल का नाम लिखें',
                )}
                <input value={question} onChange={(e) => ask(e.target.value)} />
              </label>
              <div className="actions">
                <button>{t('Ask', 'पूछें')}</button>
                {Speech && (
                  <button type="button" className="light" onClick={voice}>
                    <Mic size={17} />
                    {listening ? t('Stop', 'रोकें') : t('Speak', 'बोलें')}
                  </button>
                )}
              </div>
              {answer && (
                <div className="row">
                  <p>{answer}</p>
                  <Listen text={answer} />
                </div>
              )}
            </form>
          </details>
        </>
      )}
    </>
  );
}
