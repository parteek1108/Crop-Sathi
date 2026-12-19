const timings = {
  '21 days after sowing and at tillering stage': 'बुवाई के 21 दिन बाद और कल्ले निकलने पर',
  '25, 45, and 65 days after transplanting': 'रोपाई के 25, 45 और 65 दिन बाद',
  '30 and 60 days after sowing': 'बुवाई के 30 और 60 दिन बाद',
  '30 and 60 days after transplanting': 'रोपाई के 30 और 60 दिन बाद',
  '30 days after sowing': 'बुवाई के 30 दिन बाद',
  '30, 60, and 90 days after sowing': 'बुवाई के 30, 60 और 90 दिन बाद',
  '45 days after planting': 'लगाने के 45 दिन बाद',
  '45 days after sowing': 'बुवाई के 45 दिन बाद',
  '60 and 120 days after planting': 'लगाने के 60 और 120 दिन बाद',
  'At planting and 45 days after': 'लगाते समय और 45 दिन बाद',
  'At planting': 'लगाते समय',
  'At sowing time': 'बुवाई के समय',
  'At sowing': 'बुवाई के समय',
  'At transplanting': 'रोपाई के समय',
  'Before sowing': 'बुवाई से पहले',
  'Before transplanting': 'रोपाई से पहले',
  'During fruit development': 'फल बढ़ने के समय',
  'Every 6 months': 'हर 6 महीने',
  'Every month after planting': 'लगाने के बाद हर महीने',
  'Weekly applications after transplanting': 'रोपाई के बाद हर हफ्ते',
  'At sowing time, mixed into the soil': 'बुवाई के समय मिट्टी में मिलाएँ',
  'Mixed into the soil 2-3 weeks before sowing': 'बुवाई से 2–3 हफ्ते पहले मिट्टी में मिलाएँ',
  '25-30 days after sowing, when the soil has moisture': 'बुवाई के 25–30 दिन बाद, जब मिट्टी में नमी हो',
  'Just before flowering': 'फूल आने से ठीक पहले',
  'Once a season if the soil is zinc deficient': 'जिंक की कमी होने पर मौसम में एक बार',
  Urea: 'यूरिया',
  'Zinc Sulphate': 'जिंक सल्फेट',
  Gypsum: 'जिप्सम',
  'Muriate of Potash': 'म्यूरेट ऑफ पोटाश',
  'Muriate of Potash (MOP)': 'म्यूरेट ऑफ पोटाश (MOP)',
  'Organic Compost': 'जैविक खाद',
  'Farmyard Manure / Compost': 'गोबर की खाद या कम्पोस्ट',
  'Rhizobium Culture': 'राइजोबियम कल्चर',
  'Calcium Nitrate': 'कैल्शियम नाइट्रेट',
  'Phosphorus (SSP)': 'फॉस्फोरस (SSP)',
  'Over Exploited': 'अत्यधिक दोहन',
  Critical: 'गंभीर',
  'Semi Critical': 'अर्ध-गंभीर',
  Safe: 'सुरक्षित',
};
export const hindi = (value) =>
  timings[value] ||
  value
    .replace('kg/hectare', 'किलो प्रति हेक्टेयर')
    .replace('(split doses)', '(अलग-अलग खुराक)')
    .replace(/\((\d) splits\)/, '($1 खुराक)')
    .replace('200g/plant (monthly)', '200 ग्राम प्रति पौधा हर महीने')
    .replace('10kg/plant (biannually)', '10 किलो प्रति पौधा हर 6 महीने')
    .replace('200g/hectare seed', '200 ग्राम प्रति हेक्टेयर बीज');
