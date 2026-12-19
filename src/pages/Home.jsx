import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Sprout,
  NotebookPen,
  FlaskConical,
  Tractor,
  Store,
  CloudSun,
  CalendarDays,
  CloudRain,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/useAuth';
import { useFeed } from '../lib/feeds';
import { condition, fmt, today } from '../lib/display';
import { Picker, WeatherIcon } from '../components/Shared';
import MarketPrices from './MarketPrices';
import { TargetStatus } from '../components/PriceWatch';
import { api } from '../api/client';
export default function Home() {
  const { t, hi, farmer, place, defaultPlace } = useAuth();
  const { data, busy } = useFeed(place);
  const day = data?.data?.[0];
  const [tasks, set] = useState([]);
  useEffect(() => {
    let active = true;
    set([]);
    if (farmer)
      api
        .entries()
        .then((r) => {
          if (active)
            set(r.data.filter((e) => e.kind === 'task' && !e.done && e.day <= today()).reverse());
        })
        .catch(() => {});
    return () => {
      active = false;
    };
  }, [farmer]);
  const tools = [
    [Sprout, t('Crop planner', 'फ़सल चुनें'), t('What to sow', 'क्या बोएँ'), '/crop-advisory', 'mint'],
    [
      FlaskConical,
      t('Fertilizer guide', 'खाद की मात्रा'),
      t('Calculate quantity', 'खेत के हिसाब से'),
      '/fertilizer-advisory',
      'blue',
    ],
    [Tractor, t('My crops', 'मेरी फ़सलें'), t('Track growth', 'बढ़त देखें'), '/farmer-profile', 'gold'],
    [
      NotebookPen,
      t('Farm diary', 'खेत की डायरी'),
      t('Tasks & expenses', 'काम और खर्च'),
      '/diary',
      'peach',
    ],
  ];
  return (
    <>
      <div className="row intro">
        <div className="actions">
          <Picker />
          {defaultPlace && <small>{t('Default town', 'चुना शहर')}</small>}
        </div>
        <span className="date">
          <CalendarDays size={17} />
          {fmt(today(), hi, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}
        </span>
      </div>
      <section className="hero">
        <h1>
          {t('Namaste, ', 'नमस्ते, ')}
          {farmer ? farmer.name.split(' ')[0] : t('Kisan ji', 'किसान जी')}!
        </h1>
        <div className="hero-weather">
          {day && !data.saved && day.date === today() ? (
            <>
              <WeatherIcon night={data.now?.night} code={data.now?.code ?? day.code} size={36} />
              <strong>
                {data.now
                  ? data.now.temperature + '°C'
                  : day.temperature.max + '° / ' + day.temperature.min + '°'}
              </strong>
              <span>{condition(data.now?.code ?? day.code, hi)}</span>
              <span>
                <CloudRain size={18} />
                {day.precipitation}% {t('rain today', 'आज बारिश')}
              </span>
            </>
          ) : (
            <span>
              {busy
                ? t('Checking the local weather…', 'मौसम देख रहे हैं…')
                : t('Current weather unavailable', 'मौसम अभी उपलब्ध नहीं है')}
            </span>
          )}
        </div>
        <div className="actions">
          <Link className="btn yellow" to="/market-prices">
            <Store size={20} />
            {t('Mandi prices', 'मंडी भाव')}
          </Link>
          <Link className="btn glass" to="/weather-alerts">
            <CloudSun size={20} />
            {t('Weather', 'मौसम')}
          </Link>
        </div>
      </section>
      {!!farmer && !!tasks.length && (
        <Link className="note row" to="/diary">
          <b>
            {t('Tasks due', 'बाकी काम')} ({tasks.length}) · {tasks[0].title}
          </b>
          <ArrowRight size={20} />
        </Link>
      )}
      {farmer?.watch && farmer.geocoded && <TargetStatus />}
      <div className="toolgrid">
        {tools.map(([Icon, title, hint, to, color]) => (
          <Link key={to} to={to} className="tool">
            <span className={'symbol ' + color}>
              <Icon />
            </span>
            <div>
              <h3>{title}</h3>
              <small>{hint}</small>
            </div>
            <ArrowRight className="go" size={18} />
          </Link>
        ))}
      </div>
      <MarketPrices compact />
    </>
  );
}
