import { useState, useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { api } from '../api/client';
import { errorText } from '../lib/display';
import PropTypes from 'prop-types';

export function OTPForm({ phone, purpose, onSubmit, busy, setBusy, fail }) {
  const { t, hi } = useAuth();
  const [code, set] = useState(''),
    [sent, mark] = useState(false),
    [seconds, count] = useState(0);
  useEffect(() => {
    if (!seconds) return;
    const timer = setTimeout(() => count((x) => x - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);
  async function send() {
    setBusy(true);
    fail('');
    try {
      await api.sendOTP(phone, purpose);
      mark(true);
      count(60);
      set('');
    } catch (err) {
      fail(errorText(err, hi));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {sent ? (
        <>
          <label>
            {t('Enter the SMS code', 'SMS में आया कोड डालें')}
            <input
              value={code}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={10}
              onChange={(e) => set(e.target.value.replace(/\D/g, ''))}
            />
          </label>
          <button disabled={busy || code.length < 4} type="button" onClick={() => onSubmit(code)}>
            {t('Verify and continue', 'कोड जाँचें और आगे बढ़ें')}
          </button>
          <button type="button" className="text" disabled={busy || seconds > 0} onClick={send}>
            {t('Resend code', 'दोबारा भेजें')} {seconds > 0 ? seconds + 's' : ''}
          </button>
        </>
      ) : (
        <>
          <small>
            {t(
              'By continuing, you agree to receive a verification SMS on this number via Twilio. Carrier charges may apply.',
              'आगे बढ़ने पर आप इस नंबर पर Twilio से SMS पाने की सहमति देते हैं। शुल्क लग सकता है।',
            )}
          </small>
          <button type="button" disabled={busy} onClick={send}>
            {t('Send SMS code', 'कोड भेजें')}
          </button>
        </>
      )}
    </>
  );
}
OTPForm.propTypes = {
  phone: PropTypes.string,
  purpose: PropTypes.string,
  onSubmit: PropTypes.func,
  busy: PropTypes.bool,
  setBusy: PropTypes.func,
  fail: PropTypes.func,
};

export default function Login() {
  const { farmer, login, sms, t, hi, offline } = useAuth();
  const from = useLocation().state?.from;
  const [mode, switchTo] = useState('login'),
    [show, display] = useState(false),
    [busy, wait] = useState(false),
    [err, fail] = useState(''),
    [pending, prepare] = useState(null);
  const [byName, setByName] = useState(true);
  const sign = mode === 'signup',
    otp = mode === 'otp';
  if (farmer) return <Navigate to={from || '/farmer-profile'} replace />;
  function changeIdentifier() {
    setByName(!byName);
    prepare(null);
    fail('');
    display(false);
  }
  function change(m) {
    if (m === 'signup') setByName(true);
    switchTo(m);
    prepare(null);
    fail('');
    display(false);
  }
  async function submit(data) {
    wait(true);
    fail('');
    try {
      const response = await (sign ? api.signup(data) : otp ? api.loginOTP(data) : api.login(data));
      const session = await api.session();
      if (!session.user || session.user.id !== response.user.id) {
        fail(t('Enable cookies in this browser, then log in.', 'कुकी चालू करके लॉग इन करें।'));
        return;
      }
      login(session.user);
    } catch (e) {
      fail(errorText(e, hi));
    } finally {
      wait(false);
    }
  }
  function next(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    data.remember = !!data.remember;
    if (mode === 'login') {
      const id = data.identifier.trim();
      delete data.identifier;
      if (/^[a-z]/i.test(id)) data.username = id;
      else data.phone = id;
    }
    if (otp || (sign && !byName && sms === 'ready')) prepare(data);
    else submit(data);
  }
  return (
    <section className="login-layout">
      <div className="illustration"></div>
      <div className="login-form stack">
        <h1>{sign ? t('Create your account', 'खाता बनाएँ') : t('Welcome back', 'फिर से स्वागत है')}</h1>
        <div className="tabs">
          {[
            ['login', t('Log in', 'लॉग इन')],
            ['signup', t('Sign up', 'नया खाता')],
          ].map(([k, label]) => (
            <button
              key={k}
              className={(sign ? k === 'signup' : k === 'login') ? 'selected' : ''}
              disabled={busy}
              onClick={() => change(k)}
            >
              {label}
            </button>
          ))}
        </div>
        <form key={mode} className="stack" hidden={!!pending} onSubmit={next}>
          {sign && (
            <label>
              {t('Full name', 'पूरा नाम')}
              <input name="name" minLength={2} maxLength={60} autoComplete="name" required />
            </label>
          )}
          {mode === 'login' ? (
            <label>
              {t('Username or mobile number', 'यूज़रनेम या मोबाइल नंबर')}
              <input
                name="identifier"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={24}
                required
              />
            </label>
          ) : sign && byName ? (
            <label>
              {t('Username', 'यूज़रनेम')}
              <input
                name="username"
                key="username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="kisan_123"
                minLength={3}
                maxLength={24}
                pattern="[A-Za-z][A-Za-z0-9_]{2,23}"
                aria-describedby="username-tip"
                required
              />
              <small id="username-tip">
                {t(
                  'Use 3–24 letters, numbers or _. Start with a letter. No SMS needed.',
                  'अंग्रेज़ी अक्षर से शुरू करें। 3–24 अक्षर, अंक या _ लिखें। SMS की ज़रूरत नहीं।',
                )}
              </small>
            </label>
          ) : (
            <label>
              {t('Mobile number', 'मोबाइल नंबर')}
              <div className="joined">
                <span>+91</span>
                <input
                  name="phone"
                  type="tel"
                  autoComplete="tel-national"
                  inputMode="tel"
                  placeholder={t('10-digit number', '10 अंकों का नंबर')}
                  minLength={10}
                  maxLength={22}
                  required
                />
              </div>
            </label>
          )}
          {sign && sms !== 'incomplete' && (
            <button type="button" className="text" onClick={changeIdentifier} disabled={busy}>
              {byName
                ? sms === 'ready'
                  ? t('Use mobile OTP instead', 'मोबाइल OTP से खाता बनाएँ')
                  : t('Use mobile number instead', 'मोबाइल नंबर से खाता बनाएँ')
                : t('Use a username instead', 'यूज़रनेम से खाता बनाएँ')}
            </button>
          )}
          {sign && (
            <label>
              {t('Village or town, state', 'गाँव या शहर, राज्य')}
              <input
                name="location"
                placeholder="Jind, Haryana"
                minLength={2}
                maxLength={100}
                required
              />
            </label>
          )}
          {!otp && (
            <label>
              {t('Password', 'पासवर्ड')}
              <div className="joined">
                <input
                  name="password"
                  minLength={sign ? 8 : 1}
                  maxLength={100}
                  type={show ? 'text' : 'password'}
                  placeholder={sign ? t('At least 8 characters', 'कम से कम 8 अक्षर') : ''}
                  autoComplete={sign ? 'new-password' : 'current-password'}
                  required
                />
                <button
                  type="button"
                  className="icon"
                  aria-label={t('Show or hide password', 'पासवर्ड देखें या छिपाएँ')}
                  onClick={() => display(!show)}
                >
                  {show ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </label>
          )}
          <label className="check">
            <input type="checkbox" name="remember" defaultChecked />
            {t('Keep me signed in for 30 days', '30 दिन तक लॉग इन रखें')}
          </label>
          {sign && !byName && sms === 'incomplete' && (
            <p role="alert">
              {t(
                'SMS setup is incomplete. Ask the administrator to check the settings.',
                'SMS सेटअप अधूरा है। संचालक से संपर्क करें।',
              )}
            </p>
          )}
          <button disabled={busy || offline || (sign && !byName && sms === 'incomplete')}>
            {busy
              ? t('Please wait…', 'रुकें…')
              : sign
                ? !byName && sms === 'ready'
                  ? t('Continue', 'आगे बढ़ें')
                  : t('Create account', 'खाता बनाएँ')
                : otp
                  ? t('Continue', 'आगे बढ़ें')
                  : t('Log in', 'लॉग इन')}
            <ArrowRight size={18} />
          </button>
          {!sign && sms === 'ready' && (
            <button type="button" className="light" onClick={() => change(otp ? 'login' : 'otp')}>
              <ShieldCheck size={18} />
              {otp
                ? t('Use password', 'पासवर्ड से लॉग इन')
                : t('Log in with SMS code', 'SMS से लॉग इन')}
            </button>
          )}
        </form>
        {pending && (
          <>
            <div className="row">
              <b>{pending.phone}</b>
              <button className="text" disabled={busy} onClick={() => prepare(null)}>
                {t('Edit', 'बदलें')}
              </button>
            </div>
            <OTPForm
              phone={pending.phone}
              purpose={sign ? 'signup' : 'login'}
              onSubmit={(code) => submit({ ...pending, code })}
              busy={busy}
              setBusy={wait}
              fail={fail}
            />
          </>
        )}
        {err && <p role="alert">{err}</p>}
        {pending && sign && (
          <button type="button" className="light" onClick={changeIdentifier} disabled={busy}>
            {t('Sign up with a username instead', 'यूज़रनेम से खाता बनाएँ')}
          </button>
        )}
        {pending && otp && (
          <button type="button" className="light" disabled={busy} onClick={() => change('login')}>
            {t('Use password', 'पासवर्ड से लॉग इन')}
          </button>
        )}
      </div>
    </section>
  );
}
