export const cropDoses = {
  Barley: { n: 60, p: 30, k: 20 },
  Bajra: { n: 60, p: 30, k: 30 },
  Jowar: { n: 80, p: 40, k: 40 },
  Ragi: { n: 60, p: 30, k: 30 },
  Chickpea: { n: 20, p: 40, k: 20 },
  'Pigeon Pea': { n: 20, p: 50, k: 20 },
  'Moong (Green Gram)': { n: 20, p: 40, k: 20 },
  'Urad (Black Gram)': { n: 20, p: 40, k: 20 },
  Lentil: { n: 20, p: 40, k: 20 },
  Peas: { n: 20, p: 60, k: 40 },
  Mustard: { n: 80, p: 40, k: 40 },
  Sesame: { n: 40, p: 20, k: 20 },
  Castor: { n: 60, p: 40, k: 20 },
  Jute: { n: 60, p: 30, k: 30 },
  Brinjal: { n: 100, p: 60, k: 60 },
  Chilli: { n: 120, p: 60, k: 60 },
  Okra: { n: 100, p: 50, k: 50 },
  Cabbage: { n: 120, p: 60, k: 60 },
  Cauliflower: { n: 120, p: 60, k: 60 },
  Garlic: { n: 100, p: 50, k: 50 },
  Carrot: { n: 80, p: 60, k: 60 },
  Radish: { n: 60, p: 40, k: 40 },
  Cucumber: { n: 80, p: 40, k: 40 },
  Pumpkin: { n: 80, p: 40, k: 40 },
  Watermelon: { n: 80, p: 60, k: 60 },
  Turmeric: { n: 120, p: 60, k: 120 },
  Ginger: { n: 75, p: 50, k: 50 },
  Coriander: { n: 60, p: 40, k: 20 },
  Spinach: { n: 80, p: 40, k: 40 },
  'Bottle Gourd': { n: 80, p: 40, k: 40 },
  'Bitter Gourd': { n: 80, p: 40, k: 40 },
};

const round = (v) => Math.round(v);

export function buildDoseRecommendations(crop) {
  const d = cropDoses[crop];
  if (!d) return null;

  const dap = d.p / 0.46;
  const mop = d.k / 0.6;
  const nFromDap = dap * 0.18;
  const urea = Math.max(0, (d.n - nFromDap) / 0.46);
  const split = urea >= 30;

  const items = [
    {
      stage: 'sowing', name: 'DAP (18-46-0)', type: 'Phosphorus Fertilizer', application: 'Basal Application',
      quantity: `${round(dap)} kg/hectare`, timing: 'At sowing time, mixed into the soil',
      benefits: 'Supplies phosphorus and starter nitrogen for strong root development',
    },
    {
      stage: 'sowing', name: 'Muriate of Potash (MOP)', type: 'Potassium Fertilizer', application: 'Basal Application',
      quantity: `${round(mop)} kg/hectare`, timing: 'At sowing time',
      benefits: 'Improves disease resistance, water use and crop quality',
    },
    {
      stage: 'sowing', name: 'Farmyard Manure / Compost', type: 'Organic Fertilizer', application: 'Soil Application',
      quantity: '5000 kg/hectare', timing: 'Mixed into the soil 2-3 weeks before sowing',
      benefits: 'Improves soil structure and holds moisture and nutrients',
    },
  ];

  if (urea > 0) {
    const share = split ? 0.5 : 1;
    items.push({
      stage: 'vegetative', name: 'Urea', type: 'Nitrogen Fertilizer', application: 'Top Dressing',
      quantity: `${round(urea * share)} kg/hectare`, timing: '25-30 days after sowing, when the soil has moisture',
      benefits: 'Promotes leaf and shoot growth',
    });
    if (split) {
      items.push({
        stage: 'flowering', name: 'Urea', type: 'Nitrogen Fertilizer', application: 'Second Top Dressing',
        quantity: `${round(urea * 0.5)} kg/hectare`, timing: 'Just before flowering',
        benefits: 'Supports flowering and fruit or grain filling',
      });
    }
  }

  items.push({
    stage: 'maintenance', name: 'Zinc Sulphate', type: 'Micronutrient', application: 'Soil Application',
    quantity: '20 kg/hectare', timing: 'Once a season if the soil is zinc deficient',
    benefits: 'Prevents zinc deficiency and improves yield',
  });

  return items.map((it, i) => ({ id: 1000 + i, ...it }));
}
