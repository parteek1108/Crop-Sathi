export const soilTypes = [
  'Loamy Soil',
  'Clay Soil',
  'Sandy Soil',
  'Silt Soil',
  'Peaty Soil',
  'Chalky Soil'
];

export const weatherConditions = [
  'Hot and Dry',
  'Moderate',
  'Cool and Wet',
  'Tropical',
  'Temperate',
  'Arid'
];

export const cropRecommendations = {
  'Loamy Soil': {
    'Hot and Dry': [
      {
        id: 1,
        name: 'Cotton',
        description: 'Perfect for hot, dry conditions with loamy soil',
        season: 'Kharif',
        duration: '180-200 days',
        expectedYield: '15-20 quintals/hectare',
        image: 'https://images.pexels.com/photos/1459505/pexels-photo-1459505.jpeg?auto=compress&cs=tinysrgb&w=400'
      },
      {
        id: 2,
        name: 'Sorghum',
        description: 'Drought-resistant crop ideal for hot climates',
        season: 'Kharif',
        duration: '110-130 days',
        expectedYield: '25-30 quintals/hectare',
        image: 'https://images.pexels.com/photos/2589457/pexels-photo-2589457.jpeg?auto=compress&cs=tinysrgb&w=400'
      }
    ],
    'Moderate': [
      {
        id: 3,
        name: 'Wheat',
        description: 'Excellent choice for moderate climate with loamy soil',
        season: 'Rabi',
        duration: '120-150 days',
        expectedYield: '40-45 quintals/hectare',
        image: 'https://images.pexels.com/photos/326082/pexels-photo-326082.jpeg?auto=compress&cs=tinysrgb&w=400'
      },
      {
        id: 4,
        name: 'Maize',
        description: 'High-yielding crop for moderate conditions',
        season: 'Kharif',
        duration: '90-120 days',
        expectedYield: '50-60 quintals/hectare',
        image: 'https://images.pexels.com/photos/547263/pexels-photo-547263.jpeg?auto=compress&cs=tinysrgb&w=400'
      }
    ],
    'Cool and Wet': [
      {
        id: 5,
        name: 'Rice',
        description: 'Perfect for cool, wet conditions',
        season: 'Kharif',
        duration: '120-150 days',
        expectedYield: '60-70 quintals/hectare',
        image: 'https://images.pexels.com/photos/1459505/pexels-photo-1459505.jpeg?auto=compress&cs=tinysrgb&w=400'
      },
      {
        id: 6,
        name: 'Barley',
        description: 'Suitable for cool, moist conditions',
        season: 'Rabi',
        duration: '120-140 days',
        expectedYield: '30-35 quintals/hectare',
        image: 'https://images.pexels.com/photos/326082/pexels-photo-326082.jpeg?auto=compress&cs=tinysrgb&w=400'
      }
    ],
    'Tropical': [
      {
        id: 7,
        name: 'Sugarcane',
        description: 'Thrives in tropical climate with good soil',
        season: 'Annual',
        duration: '12-18 months',
        expectedYield: '800-1000 quintals/hectare',
        image: 'https://images.pexels.com/photos/1459505/pexels-photo-1459505.jpeg?auto=compress&cs=tinysrgb&w=400'
      },
      {
        id: 8,
        name: 'Banana',
        description: 'Ideal fruit crop for tropical regions',
        season: 'Annual',
        duration: '12-15 months',
        expectedYield: '400-500 quintals/hectare',
        image: 'https://images.pexels.com/photos/2294471/pexels-photo-2294471.jpeg?auto=compress&cs=tinysrgb&w=400'
      }
    ],
    'Temperate': [
      {
        id: 9,
        name: 'Apple',
        description: 'Perfect fruit crop for temperate regions',
        season: 'Annual',
        duration: 'Perennial',
        expectedYield: '200-300 quintals/hectare',
        image: 'https://images.pexels.com/photos/209439/pexels-photo-209439.jpeg?auto=compress&cs=tinysrgb&w=400'
      },
      {
        id: 10,
        name: 'Potato',
        description: 'Excellent tuber crop for temperate climate',
        season: 'Rabi',
        duration: '90-120 days',
        expectedYield: '250-300 quintals/hectare',
        image: 'https://images.pexels.com/photos/144248/potatoes-vegetables-erdfrucht-bio-144248.jpeg?auto=compress&cs=tinysrgb&w=400'
      }
    ],
    'Arid': [
      {
        id: 11,
        name: 'Bajra',
        description: 'Drought-tolerant millet for arid regions',
        season: 'Kharif',
        duration: '75-90 days',
        expectedYield: '15-20 quintals/hectare',
        image: 'https://images.pexels.com/photos/2589457/pexels-photo-2589457.jpeg?auto=compress&cs=tinysrgb&w=400'
      },
      {
        id: 12,
        name: 'Date Palm',
        description: 'Hardy fruit tree for arid conditions',
        season: 'Annual',
        duration: 'Perennial',
        expectedYield: '100-150 kg/tree',
        image: 'https://images.pexels.com/photos/209439/pexels-photo-209439.jpeg?auto=compress&cs=tinysrgb&w=400'
      }
    ]
  },
  'Clay Soil': {
    'Hot and Dry': [
      {
        id: 13,
        name: 'Sunflower',
        description: 'Adapts well to clay soil in hot conditions',
        season: 'Kharif',
        duration: '90-120 days',
        expectedYield: '15-20 quintals/hectare',
        image: 'https://images.pexels.com/photos/1459505/pexels-photo-1459505.jpeg?auto=compress&cs=tinysrgb&w=400'
      }
    ],
    'Moderate': [
      {
        id: 14,
        name: 'Soybean',
        description: 'Nitrogen-fixing crop suitable for clay soil',
        season: 'Kharif',
        duration: '90-120 days',
        expectedYield: '20-25 quintals/hectare',
        image: 'https://images.pexels.com/photos/2589457/pexels-photo-2589457.jpeg?auto=compress&cs=tinysrgb&w=400'
      }
    ],
    'Cool and Wet': [
      {
        id: 15,
        name: 'Rice',
        description: 'Excellent water retention in clay soil',
        season: 'Kharif',
        duration: '120-150 days',
        expectedYield: '55-65 quintals/hectare',
        image: 'https://images.pexels.com/photos/1459505/pexels-photo-1459505.jpeg?auto=compress&cs=tinysrgb&w=400'
      }
    ]
  },
  'Sandy Soil': {
    'Hot and Dry': [
      {
        id: 16,
        name: 'Groundnut',
        description: 'Well-drained sandy soil is perfect',
        season: 'Kharif',
        duration: '120-140 days',
        expectedYield: '20-25 quintals/hectare',
        image: 'https://images.pexels.com/photos/2589457/pexels-photo-2589457.jpeg?auto=compress&cs=tinysrgb&w=400'
      }
    ],
    'Moderate': [
      {
        id: 17,
        name: 'Carrot',
        description: 'Root vegetable thrives in sandy soil',
        season: 'Rabi',
        duration: '90-120 days',
        expectedYield: '200-250 quintals/hectare',
        image: 'https://images.pexels.com/photos/143133/pexels-photo-143133.jpeg?auto=compress&cs=tinysrgb&w=400'
      }
    ]
  }
};

const defaultCrops = [
  {
    id: 18,
    name: 'Tomato',
    description: 'Versatile vegetable crop',
    season: 'Rabi',
    duration: '120-150 days',
    expectedYield: '400-500 quintals/hectare',
    image: 'https://images.pexels.com/photos/533280/pexels-photo-533280.jpeg?auto=compress&cs=tinysrgb&w=400'
  },
  {
    id: 19,
    name: 'Onion',
    description: 'Essential vegetable crop',
    season: 'Rabi',
    duration: '120-150 days',
    expectedYield: '200-250 quintals/hectare',
    image: 'https://images.pexels.com/photos/533342/pexels-photo-533342.jpeg?auto=compress&cs=tinysrgb&w=400'
  }
];

Object.keys(cropRecommendations).forEach(soil => {
  weatherConditions.forEach(weather => {
    if (!cropRecommendations[soil][weather]) {
      cropRecommendations[soil][weather] = defaultCrops;
    }
  });
});

soilTypes.forEach(soil => {
  if (!cropRecommendations[soil]) {
    cropRecommendations[soil] = {};
    weatherConditions.forEach(weather => {
      cropRecommendations[soil][weather] = defaultCrops;
    });
  }
});