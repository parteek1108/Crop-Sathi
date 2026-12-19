const labels = {
  All: 'सभी फ़सलें',
  Wheat: 'गेहूँ',
  Rice: 'चावल',
  'Paddy (Dhan)': 'धान',
  Barley: 'जौ',
  Maize: 'मक्का',
  Cotton: 'कपास',
  Sugarcane: 'गन्ना',
  Soybean: 'सोयाबीन',
  Groundnut: 'मूँगफली',
  Sunflower: 'सूरजमुखी',
  Potato: 'आलू',
  Tomato: 'टमाटर',
  Onion: 'प्याज़',
  Banana: 'केला',
  Mustard: 'सरसों',
  Chana: 'चना',
  Chickpea: 'चना',
  Sorghum: 'ज्वार',
  Jowar: 'ज्वार',
  Bajra: 'बाजरा',
  'Bajra (Pearl Millet)': 'बाजरा',
  Ragi: 'रागी',
  'Pigeon Pea': 'अरहर',
  'Moong (Green Gram)': 'मूंग',
  'Urad (Black Gram)': 'उड़द',
  Lentil: 'मसूर',
  Peas: 'मटर',
  Sesame: 'तिल',
  Castor: 'अरंडी',
  Jute: 'जूट',
  Brinjal: 'बैंगन',
  Chilli: 'मिर्च',
  Okra: 'भिंडी',
  Cabbage: 'पत्तागोभी',
  Cauliflower: 'फूलगोभी',
  Garlic: 'लहसुन',
  Carrot: 'गाजर',
  Radish: 'मूली',
  Cucumber: 'खीरा',
  Pumpkin: 'कद्दू',
  Watermelon: 'तरबूज',
  Turmeric: 'हल्दी',
  Ginger: 'अदरक',
  Coriander: 'धनिया',
  Spinach: 'पालक',
  'Bottle Gourd': 'लौकी',
  'Bitter Gourd': 'करेला',
};
export const cropName = (name, hi) =>
  hi && Object.hasOwn(labels, name) ? labels[name] : name === 'All' ? 'All crops' : name;
export const today = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10);
export const fmt = (day, hi, options = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  new Date(day).toLocaleDateString(hi ? 'hi-IN' : 'en-IN', {
    ...options,
    timeZone: 'Asia/Kolkata',
  });
export const timeAt = (value, hi) =>
  new Date(value).toLocaleTimeString(hi ? 'hi-IN' : 'en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
  });
export const money = (n) =>
  Number.isFinite(n)
    ? '₹' +
      n.toLocaleString('en-IN', {
        minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
        maximumFractionDigits: 2,
      })
    : '—';
export const condition = (code, hi) => {
  const pair =
    code === 0
      ? ['Clear sky', 'आसमान साफ़']
      : code === 1
        ? ['Mostly clear', 'ज्यादातर साफ़']
        : code === 2
          ? ['Partly cloudy', 'हल्के बादल']
          : code === 3
            ? ['Cloudy', 'बादल']
            : code === 45 || code === 48
              ? ['Fog', 'कोहरा']
              : code >= 95
                ? ['Thunderstorms', 'गरज और बारिश']
                : (code >= 71 && code <= 77) || code === 85 || code === 86
                  ? ['Snow', 'बर्फ़बारी']
                  : code >= 51 && code <= 57
                    ? ['Drizzle', 'बूंदाबांदी']
                    : code >= 60 && code <= 82
                      ? ['Rain', 'बारिश']
                      : ['Unknown', 'जानकारी नहीं'];
  return pair[hi ? 1 : 0];
};
export const stateName = (s) =>
  ({ Uttarakhand: 'Uttrakhand', 'NCT of Delhi': 'Delhi', Orissa: 'Odisha' })[s] || s;
export const marketCrop = (c) =>
  ({ Chickpea: 'Chana', Jowar: 'Sorghum', Bajra: 'Bajra (Pearl Millet)', Rice: 'Paddy (Dhan)' })[
    c
  ] || c;
export function errorText(e, hi) {
  if (!e.status)
    return hi ? 'इंटरनेट और सर्वर जाँचकर फिर कोशिश करें।' : 'Check your connection and try again.';
  if (!hi) return e.message;
  return (
    {
      'This username is taken. Try another or log in.':
        'यह यूज़रनेम पहले से लिया गया है। दूसरा चुनें या लॉग इन करें।',
      'Start with a letter. Use 3 to 24 letters, numbers or underscores.':
        'अंग्रेज़ी अक्षर से शुरू करें। 3 से 24 अक्षर, अंक या _ लिखें।',
      'Incorrect username or password.': 'यूज़रनेम या पासवर्ड गलत है।',
      'Incorrect mobile number or password.': 'मोबाइल नंबर या पासवर्ड गलत है।',
      'Incorrect or expired OTP. Try again.': 'कोड गलत है या उसका समय खत्म हो गया।',
      'This number is already registered. Sign in instead.': 'यह नंबर पहले से जुड़ा है। लॉग इन करें।',
      'Enter a valid Indian mobile number.': 'सही मोबाइल नंबर डालें।',
      'Too many attempts. Please wait and try again.': 'कुछ देर बाद फिर कोशिश करें।',
      'Too many SMS attempts. Wait before requesting a new code.':
        'कई बार कोड भेजा गया है। कुछ देर बाद कोशिश करें।',
      'The SMS trial can only send codes to numbers registered with the provider.':
        'अभी केवल SMS सेवा में पहले से दर्ज नंबर पर कोड भेज सकते हैं।',
      'The provider blocked SMS delivery to this number.': 'SMS सेवा ने इस नंबर पर कोड रोक दिया है।',
      'Check the mobile number. This number cannot receive a code.':
        'मोबाइल नंबर जाँचें। इस नंबर पर कोड नहीं भेज सकते।',
      'The SMS service needs attention. Please contact support.':
        'SMS सेवा में दिक्कत है। सहायता के लिए संपर्क करें।',
      'SMS is unavailable. Please try again later.': 'अभी SMS नहीं भेज पाए। बाद में कोशिश करें।',
      'Use your password first and verify your number in My farm.':
        'पासवर्ड से लॉग इन करें और मेरा खेत में नंबर सत्यापित करें।',
      'Include the state or choose a nearby town.': 'राज्य जोड़ें या पास का शहर चुनें।',
    }[e.message] || 'जानकारी जाँचकर फिर कोशिश करें।'
  );
}
