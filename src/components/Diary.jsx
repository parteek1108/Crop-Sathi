import { useState } from 'react';
import PropTypes from 'prop-types';
import { Trash2, Plus, Check, CalendarDays, Printer } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { cropName, fmt, today, money } from '../lib/display';
import { api } from '../api/client';
import { Listen } from './Shared';
export default function Diary({ crops, entries, perform, busy }) {
  const { t, hi } = useAuth();
  const [filter, choose] = useState('');
  const [kind, set] = useState('expense');
  const [open, edit] = useState(false);
  const kinds = { expense: t('Expense', 'खर्च'), sale: t('Sale', 'बिक्री'), task: t('Task', 'काम') };
  const active = entries.filter((e) => !filter || e.crop_id === filter);
  const total = (k) => active.reduce((s, e) => s + (e.kind === k ? e.paise : 0), 0);
  const sales = total('sale'),
    expenses = total('expense');
  const summary = [
    [kinds.sale, sales],
    [kinds.expense, expenses],
    [t('Balance', 'शेष'), sales - expenses],
  ];
  const tasks = active.filter((e) => e.kind === 'task' && !e.done).reverse();
  const done = active.filter((e) => e.kind !== 'task' || e.done);
  const options = crops.map((c) => (
    <option key={c.id} value={c.id}>
      {cropName(c.name, hi)} · {c.variety || c.area + ' ' + c.areaUnit} · {fmt(c.plantedDate, hi)}
    </option>
  ));
  function save(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    perform(async () => {
      await api.record({ ...data, kind });
      if (filter && filter !== data.cropId) choose('');
      edit(false);
    });
  }
  function line(e) {
    const task = e.kind === 'task',
      due = task && !e.done && e.day <= today();
    const remove = () => {
      if (confirm(t('Delete this entry?', 'यह एंट्री हटाएँ?'))) perform(() => api.remove(e.id));
    };
    return (
      <div key={e.id} className="row record">
        <div className="actions">
          {task && (
            <button
              disabled={busy}
              className={'tick ' + (e.done ? '' : 'light')}
              aria-label={t('Change task status', 'काम की स्थिति बदलें')}
              aria-pressed={!!e.done}
              onClick={() => perform(() => api.toggle(e.id, !e.done))}
            >
              {!!e.done && <Check size={18} />}
            </button>
          )}
          <div>
            <b className={e.done ? 'finished' : ''}>{e.title}</b>
            <small className={due ? 'older' : ''}>
              {fmt(e.day, hi)} · {e.crop ? cropName(e.crop, hi) : t('Farm', 'खेत')} · {kinds[e.kind]}
            </small>
          </div>
        </div>
        <div className="actions">
          {!task && (
            <b className={e.kind === 'expense' ? 'older' : 'credit'}>
              {e.kind === 'expense' ? '−' : '+'}
              {money(e.paise / 100)}
            </b>
          )}
          <button
            disabled={busy}
            aria-label={t('Delete entry', 'एंट्री हटाएँ')}
            className="icon"
            onClick={remove}
          >
            <Trash2 size={17} />
          </button>
        </div>
      </div>
    );
  }
  return (
    <section className="stack">
      <div className="row">
        <select
          className="cropSelect"
          aria-label={t('Filter diary', 'डायरी फ़िल्टर')}
          value={filter}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="">{t('Whole farm', 'पूरा खेत')}</option>
          {options}
        </select>
        <div className="actions">
          <button className="light" onClick={() => window.print()}>
            <Printer size={17} />
            {t('Print', 'प्रिंट')}
          </button>
          <button onClick={() => edit(!open)}>
            {!open && <Plus size={19} />}
            {open ? t('Cancel', 'रद्द करें') : t('Add entry', 'एंट्री जोड़ें')}
          </button>
        </div>
      </div>
      {open && (
        <form className="card" onSubmit={save}>
          <fieldset className="stack" disabled={busy}>
            <div className="tabs">
              {Object.keys(kinds).map((k) => (
                <button
                  type="button"
                  onClick={() => set(k)}
                  key={k}
                  className={k === kind ? 'selected' : ''}
                >
                  {kinds[k]}
                </button>
              ))}
            </div>
            <div className="grid two">
              <label>
                {t('Description', 'विवरण')}
                <input
                  required
                  name="title"
                  maxLength={100}
                  placeholder={
                    kind === 'task'
                      ? t('Check soil moisture', 'मिट्टी की नमी देखें')
                      : kind === 'expense'
                        ? t('Seeds, diesel, labour…', 'बीज, डीज़ल, मज़दूरी…')
                        : t('Wheat sold', 'गेहूँ की बिक्री')
                  }
                />
              </label>
              {kind !== 'task' && (
                <label>
                  {t('Amount', 'राशि')} (₹)
                  <input
                    required
                    min="0.01"
                    max="99999999.99"
                    step="0.01"
                    type="number"
                    name="amount"
                    inputMode="decimal"
                  />
                </label>
              )}
              <label>
                {kind === 'task' ? t('Due date', 'काम की तारीख') : t('Date', 'तारीख')}
                <input
                  type="date"
                  required
                  name="day"
                  defaultValue={today()}
                  min="2000-01-01"
                  max={kind === 'task' ? '2099-12-31' : today()}
                />
              </label>
              <label>
                {t('Crop', 'फ़सल')}
                <select key={filter} name="cropId" defaultValue={filter}>
                  <option value="">{t('Whole farm', 'पूरा खेत')}</option>
                  {options}
                </select>
              </label>
            </div>
            <div>
              <button>{t('Save entry', 'सेव करें')}</button>
            </div>
          </fieldset>
        </form>
      )}
      <div className="grid totals">
        {summary.map(([k, n]) => (
          <div className="card" key={k}>
            <small>{k}</small>
            <h2>{money(n / 100)}</h2>
          </div>
        ))}
      </div>
      <div className="row">
        <small>
          {t(
            'All recorded sales minus expenses. Estimates from mandi prices are excluded.',
            'दर्ज की गई बिक्री में से खर्च घटाया है। मंडी के अनुमान शामिल नहीं हैं।',
          )}
        </small>
        <Listen
          text={
            summary.map(([k, n]) => k + ' ' + n / 100 + t(' rupees', ' रुपये')).join('. ') +
            '. ' +
            tasks
              .slice(0, 3)
              .map((e) => e.title + ' ' + fmt(e.day, hi))
              .join('. ')
          }
        />
      </div>
      {!!tasks.length && (
        <div className="card">
          <h3>
            <CalendarDays size={20} />
            {t('Pending tasks', 'बाकी काम')}
          </h3>
          {tasks.map(line)}
        </div>
      )}
      <div className="card">
        <h3>{t('Records', 'हिसाब और पूरे हुए काम')}</h3>
        {done.length ? (
          done.map(line)
        ) : (
          <p>
            {t(
              'Your sales, expenses and completed tasks will appear here.',
              'यहाँ बिक्री, खर्च और पूरे किए काम दिखेंगे।',
            )}
          </p>
        )}
      </div>
    </section>
  );
}
Diary.propTypes = {
  crops: PropTypes.array,
  entries: PropTypes.array,
  perform: PropTypes.func,
  busy: PropTypes.bool,
};
