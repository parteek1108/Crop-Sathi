import { useState } from 'react';
import { useAuth } from '../context/useAuth';
import { api } from '../api/client';
export default function Contact() {
  const { t } = useAuth();
  const [busy, wait] = useState(false),
    [msg, show] = useState('');
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    wait(true);
    show('');
    try {
      await api.submitContact(Object.fromEntries(new FormData(form)));
      show(t('Feedback saved. Thank you.', 'सुझाव सेव हो गया। धन्यवाद।'));
      form.reset();
    } catch {
      show(t('Could not save. Check your input and try again.', 'सेव नहीं हुआ। जानकारी जाँचें।'));
    } finally {
      wait(false);
    }
  }
  return (
    <section className="stack narrow">
      <h1>{t('Help & feedback', 'मदद और सुझाव')}</h1>
      <details className="card">
        <summary>{t('How fresh are the prices?', 'भाव कितने नए हैं?')}</summary>
        <p>
          {t(
            'AGMARKNET publishes daily reports. Check the date on each card. Public copies and saved results can be older.',
            'हर मंडी की रिपोर्ट की तारीख देखें। सार्वजनिक प्रति या सेव किए हुए भाव पुराने हो सकते हैं।',
          )}
        </p>
      </details>
      <details className="card">
        <summary>{t('How do I change my location?', 'जगह कैसे बदलें?')}</summary>
        <p>
          {t(
            'Tap your town on Home to check a different place in this tab. Change your saved location in My farm.',
            'होम पर शहर चुनकर इस टैब की जगह बदलें। सेव की गई जगह मेरा खेत में बदलें।',
          )}
        </p>
      </details>
      <form className="card stack" onSubmit={submit}>
        <h2>{t('Send feedback', 'सुझाव दें')}</h2>
        <p>
          {t(
            'Saved on this server. Never include passwords or SMS codes.',
            'सुझाव इस सर्वर पर सेव होगा। पासवर्ड या OTP न लिखें।',
          )}
        </p>
        <label>
          {t('Name', 'नाम')}
          <input required name="name" maxLength={60} />
        </label>
        <label>
          {t('Topic', 'विषय')}
          <input required name="subject" maxLength={100} />
        </label>
        <label>
          {t('Message', 'संदेश')}
          <textarea required name="message" maxLength={1500} />
        </label>
        <button disabled={busy}>{t('Save feedback', 'सुझाव सेव करें')}</button>
        {msg && <span role="status">{msg}</span>}
      </form>
    </section>
  );
}
