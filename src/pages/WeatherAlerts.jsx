import { CloudRain, Wind } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { useFeed } from '../lib/feeds';
import { fmt, timeAt, condition, today } from '../lib/display';
import { Picker, Listen, WeatherIcon, Refresh } from '../components/Shared';
function advice(d, t) {
  if (d.code >= 95)
    return t(
      'Thunderstorms forecast. Check local warnings before heading out.',
      'गरज के साथ बारिश हो सकती है। बाहर जाने से पहले स्थानीय चेतावनी देखें।',
    );
  if (d.precipitation >= 60 || [65, 67, 82].includes(d.code))
    return t(
      'Rain is likely. Check drainage and cover harvested grain.',
      'बारिश की संभावना है। निकासी जाँचें और कटा अनाज ढकें।',
    );
  if (d.windSpeed >= 30)
    return t(
      'Strong winds possible. Secure covers and check conditions before spraying.',
      'तेज़ हवा हो सकती है। तिरपाल बाँधें और छिड़काव से पहले हवा जाँचें।',
    );
  if (d.temperature.max >= 40)
    return t(
      'A hot day is forecast. Plan field visits for cooler hours.',
      'गर्मी हो सकती है। ठंडे समय में खेत का काम रखें।',
    );
  if (d.temperature.min <= 5)
    return t(
      'Cold night expected. Check local frost warnings.',
      'रात ठंडी रह सकती है। पाले की स्थानीय चेतावनी देखें।',
    );
  return t(
    'Check soil moisture before scheduling irrigation.',
    'सिंचाई तय करने से पहले मिट्टी की नमी देखें।',
  );
}
export default function WeatherAlerts() {
  const { t, hi, place } = useAuth();
  const { data, busy, refresh } = useFeed(place);
  const day = data?.data?.[0],
    current = data?.now;
  const old = data?.saved || day?.date !== today();
  const rain = t('Rain chance', 'बारिश की संभावना');
  const message =
    day && !old
      ? [
          place.resolvedLocation,
          condition(day.code, hi),
          day.temperature.max + t(' degrees Celsius. ', ' डिग्री सेल्सियस। '),
          rain + ' ' + day.precipitation + '%.',
          advice(day, t),
        ].join('. ')
      : '';
  return (
    <section className="stack">
      <div className="row">
        <h1>{t('Weather', 'मौसम')}</h1>
        <Picker />
      </div>
      <div className="row">
        <small>
          {data
            ? t('Checked ', 'जाँच ') +
              fmt(data.checked, hi) +
              ' · ' +
              timeAt(data.checked, hi) +
              ' IST'
            : ''}
        </small>
        <div className="actions">
          <Listen text={message} />
          <Refresh busy={busy} refresh={refresh} />
        </div>
      </div>
      {!day ? (
        <div role="status" className="note">
          {busy
            ? t('Checking forecast…', 'मौसम देख रहे हैं…')
            : t('Forecast unavailable. Please retry.', 'मौसम उपलब्ध नहीं है। फिर कोशिश करें।')}
        </div>
      ) : (
        <>
          {old ? (
            <p className="note">
              {t(
                'Saved forecast. Check the dates before using it.',
                'पुराना पूर्वानुमान है। तारीख देखकर ही इस्तेमाल करें।',
              )}
            </p>
          ) : (
            <div className="weatherHead stack">
              <div className="actions">
                <WeatherIcon night={current?.night} code={current?.code ?? day.code} size={48} />
                <h1>
                  {current
                    ? current.temperature + '°C'
                    : day.temperature.max + '° / ' + day.temperature.min + '°C'}
                </h1>
                <div>
                  <h3>{condition(current?.code ?? day.code, hi)}</h3>
                  <span>
                    {current
                      ? t('As of ', 'समय ') + current.time.slice(11) + ' IST'
                      : t('Today’s high & low', 'आज का अधिकतम और न्यूनतम')}
                  </span>
                </div>
              </div>
              <div className="actions">
                <span>
                  <CloudRain size={19} /> {rain} · {day.precipitation}%
                </span>
                <span>
                  <Wind size={19} /> {t('Peak wind', 'अधिकतम हवा')} · {day.windSpeed} km/h
                </span>
              </div>
              <b>{advice(day, t)}</b>
            </div>
          )}
          <h2>{t('Seven-day forecast', 'सात दिन का मौसम')}</h2>
          <div className="week">
            {data.data.map((d) => (
              <article className="card" key={d.date}>
                <b>{fmt(d.date, hi, { weekday: 'short', day: 'numeric' })}</b>
                <WeatherIcon code={d.code} />
                <strong>
                  {d.temperature.max}° / {d.temperature.min}°
                </strong>
                <small>
                  <CloudRain size={16} /> {d.precipitation}%
                </small>
                <small>
                  <Wind size={16} /> {d.windSpeed} km/h
                </small>
              </article>
            ))}
          </div>
          <small>
            {t(
              'Daily high and low in °C, peak rain probability and maximum wind. Model forecasts can change. Check local alerts too.',
              'तापमान °C में है। बारिश और हवा के अधिकतम अनुमान दिखाए हैं। स्थानीय चेतावनी भी देखें।',
            )}
          </small>
        </>
      )}
    </section>
  );
}
