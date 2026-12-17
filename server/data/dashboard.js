export const farmerCrops = [
  {
    id: 1,
    name: 'Wheat',
    variety: 'HD-2967',
    plantedDate: '2024-11-15',
    expectedHarvest: '2025-04-15',
    area: '2.5 hectares',
    currentStage: 'Tillering',
    progress: 35,
    image: 'https://images.pexels.com/photos/326082/pexels-photo-326082.jpeg?auto=compress&cs=tinysrgb&w=400',
    nextAction: 'Apply Urea fertilizer',
    nextActionDate: '2025-01-25',
    healthStatus: 'Good',
    expectedYield: '40-45 quintals/hectare',
    totalInvestment: '₹45,000',
    expectedRevenue: '₹1,12,500'
  },
  {
    id: 2,
    name: 'Maize',
    variety: 'NK-6240',
    plantedDate: '2024-06-20',
    expectedHarvest: '2024-10-20',
    area: '1.8 hectares',
    currentStage: 'Harvested',
    progress: 100,
    image: 'https://images.pexels.com/photos/547263/pexels-photo-547263.jpeg?auto=compress&cs=tinysrgb&w=400',
    nextAction: 'Field preparation for next crop',
    nextActionDate: '2024-11-01',
    healthStatus: 'Completed',
    expectedYield: '50-60 quintals/hectare',
    totalInvestment: '₹38,000',
    expectedRevenue: '₹95,000'
  }
];

export const cropStages = {
  'Wheat': [
    {
      stage: 'Land Preparation',
      duration: '15 days',
      description: 'Plowing, harrowing, and field leveling',
      tasks: [
        'Deep plowing to 20-25 cm depth',
        'Apply farmyard manure (10-15 tons/hectare)',
        'Level the field properly',
        'Prepare seed bed'
      ],
      completed: true
    },
    {
      stage: 'Sowing',
      duration: '7 days',
      description: 'Seed sowing and initial care',
      tasks: [
        'Sow seeds at 2-3 cm depth',
        'Maintain row spacing of 20-22.5 cm',
        'Apply basal fertilizer (NPK 12-32-16)',
        'Light irrigation after sowing'
      ],
      completed: true
    },
    {
      stage: 'Germination',
      duration: '10 days',
      description: 'Seed germination and emergence',
      tasks: [
        'Monitor soil moisture',
        'Check for uniform germination',
        'Apply light irrigation if needed',
        'Watch for pest attacks'
      ],
      completed: true
    },
    {
      stage: 'Tillering',
      duration: '30 days',
      description: 'Plant develops multiple shoots',
      tasks: [
        'First top dressing of Urea (87 kg/hectare)',
        'Irrigation at 21 days after sowing',
        'Weed management',
        'Monitor for aphids and other pests'
      ],
      completed: false,
      current: true
    },
    {
      stage: 'Stem Elongation',
      duration: '25 days',
      description: 'Rapid vertical growth phase',
      tasks: [
        'Second irrigation at 40-45 days',
        'Second top dressing of Urea',
        'Apply fungicide if needed',
        'Continue weed control'
      ],
      completed: false
    },
    {
      stage: 'Booting',
      duration: '15 days',
      description: 'Ear formation inside leaf sheath',
      tasks: [
        'Third irrigation at 60-65 days',
        'Monitor for rust diseases',
        'Apply micronutrients if deficient',
        'Prepare for flowering'
      ],
      completed: false
    },
    {
      stage: 'Flowering',
      duration: '10 days',
      description: 'Pollination and fertilization',
      tasks: [
        'Ensure adequate soil moisture',
        'Avoid stress conditions',
        'Monitor weather conditions',
        'Protect from birds if needed'
      ],
      completed: false
    },
    {
      stage: 'Grain Filling',
      duration: '30 days',
      description: 'Grain development and maturation',
      tasks: [
        'Fourth irrigation at 80-85 days',
        'Monitor grain development',
        'Apply foliar spray if needed',
        'Prepare harvesting equipment'
      ],
      completed: false
    },
    {
      stage: 'Maturity',
      duration: '10 days',
      description: 'Crop ready for harvest',
      tasks: [
        'Stop irrigation 10 days before harvest',
        'Monitor grain moisture content',
        'Arrange harvesting labor/machinery',
        'Prepare storage facilities'
      ],
      completed: false
    },
    {
      stage: 'Harvesting',
      duration: '7 days',
      description: 'Crop harvesting and post-harvest',
      tasks: [
        'Harvest at proper maturity',
        'Proper drying of grains',
        'Clean and grade the produce',
        'Store in proper conditions'
      ],
      completed: false
    }
  ],
  'Maize': [
    {
      stage: 'Land Preparation',
      duration: '10 days',
      description: 'Field preparation for maize cultivation',
      tasks: [
        'Deep plowing to 25-30 cm',
        'Apply organic manure',
        'Prepare ridges and furrows',
        'Soil testing and pH adjustment'
      ],
      completed: true
    },
    {
      stage: 'Sowing',
      duration: '5 days',
      description: 'Seed placement and initial care',
      tasks: [
        'Sow seeds at 3-4 cm depth',
        'Maintain plant spacing 20x60 cm',
        'Apply starter fertilizer',
        'Ensure proper seed-soil contact'
      ],
      completed: true
    },
    {
      stage: 'Germination',
      duration: '7 days',
      description: 'Seedling emergence',
      tasks: [
        'Monitor soil temperature',
        'Light irrigation if needed',
        'Check germination percentage',
        'Gap filling if required'
      ],
      completed: true
    },
    {
      stage: 'Vegetative Growth',
      duration: '45 days',
      description: 'Rapid plant growth phase',
      tasks: [
        'First top dressing at 30 days',
        'Regular irrigation schedule',
        'Weed management',
        'Pest and disease monitoring'
      ],
      completed: true
    },
    {
      stage: 'Tasseling',
      duration: '10 days',
      description: 'Male flower development',
      tasks: [
        'Ensure adequate water supply',
        'Monitor for corn borer',
        'Apply second dose of nitrogen',
        'Support tall plants if needed'
      ],
      completed: true
    },
    {
      stage: 'Silking',
      duration: '10 days',
      description: 'Female flower emergence',
      tasks: [
        'Critical irrigation period',
        'Protect from birds',
        'Monitor pollination',
        'Apply foliar nutrients'
      ],
      completed: true
    },
    {
      stage: 'Grain Filling',
      duration: '40 days',
      description: 'Kernel development',
      tasks: [
        'Maintain soil moisture',
        'Monitor for late season pests',
        'Avoid water stress',
        'Prepare for harvest'
      ],
      completed: true
    },
    {
      stage: 'Maturity',
      duration: '15 days',
      description: 'Physiological maturity',
      tasks: [
        'Check grain moisture',
        'Reduce irrigation',
        'Monitor weather for harvest timing',
        'Arrange harvesting equipment'
      ],
      completed: true
    },
    {
      stage: 'Harvesting',
      duration: '10 days',
      description: 'Crop harvesting',
      tasks: [
        'Harvest at 20-25% moisture',
        'Proper drying to 14% moisture',
        'Shelling and cleaning',
        'Storage preparation'
      ],
      completed: true
    }
  ]
};

export const irrigationSchedule = {
  'Wheat': [
    { stage: 'Crown Root Initiation', days: 21, description: 'First critical irrigation' },
    { stage: 'Tillering', days: 40, description: 'Second irrigation for tiller development' },
    { stage: 'Jointing', days: 60, description: 'Third irrigation during stem elongation' },
    { stage: 'Flowering', days: 80, description: 'Fourth irrigation during grain formation' },
    { stage: 'Milk Stage', days: 100, description: 'Fifth irrigation for grain filling' },
    { stage: 'Dough Stage', days: 115, description: 'Final irrigation before maturity' }
  ],
  'Maize': [
    { stage: 'Germination', days: 7, description: 'Light irrigation for germination' },
    { stage: 'Vegetative', days: 25, description: 'Regular irrigation for growth' },
    { stage: 'Knee High', days: 45, description: 'Critical growth period irrigation' },
    { stage: 'Tasseling', days: 65, description: 'Most critical irrigation period' },
    { stage: 'Silking', days: 75, description: 'Pollination period irrigation' },
    { stage: 'Grain Filling', days: 95, description: 'Grain development irrigation' }
  ]
};

export const fertilizerSchedule = {
  'Wheat': [
    { 
      stage: 'Basal Application', 
      days: 0, 
      fertilizer: 'NPK 12-32-16', 
      quantity: '125 kg/hectare',
      description: 'Apply at the time of sowing'
    },
    { 
      stage: 'First Top Dressing', 
      days: 21, 
      fertilizer: 'Urea', 
      quantity: '43 kg/hectare',
      description: 'Apply after first irrigation'
    },
    { 
      stage: 'Second Top Dressing', 
      days: 40, 
      fertilizer: 'Urea', 
      quantity: '44 kg/hectare',
      description: 'Apply during tillering stage'
    }
  ],
  'Maize': [
    { 
      stage: 'Basal Application', 
      days: 0, 
      fertilizer: 'NPK 10-26-26', 
      quantity: '100 kg/hectare',
      description: 'Apply at sowing time'
    },
    { 
      stage: 'First Top Dressing', 
      days: 30, 
      fertilizer: 'Urea', 
      quantity: '65 kg/hectare',
      description: 'Apply during vegetative growth'
    },
    { 
      stage: 'Second Top Dressing', 
      days: 60, 
      fertilizer: 'Urea', 
      quantity: '65 kg/hectare',
      description: 'Apply before tasseling'
    }
  ]
};

export const pestManagement = {
  'Wheat': [
    {
      pest: 'Aphids',
      stage: 'Tillering to Flowering',
      symptoms: 'Yellowing of leaves, sticky honeydew',
      treatment: 'Spray Imidacloprid 17.8% SL @ 0.3ml/liter',
      prevention: 'Monitor regularly, avoid over-fertilization'
    },
    {
      pest: 'Rust (Yellow/Brown)',
      stage: 'Stem Elongation to Grain Filling',
      symptoms: 'Yellow/brown pustules on leaves',
      treatment: 'Spray Propiconazole 25% EC @ 1ml/liter',
      prevention: 'Use resistant varieties, proper spacing'
    }
  ],
  'Maize': [
    {
      pest: 'Fall Armyworm',
      stage: 'Vegetative Growth',
      symptoms: 'Holes in leaves, frass in whorl',
      treatment: 'Spray Spinetoram 11.7% SC @ 0.4ml/liter',
      prevention: 'Early detection, pheromone traps'
    },
    {
      pest: 'Stem Borer',
      stage: 'Vegetative to Reproductive',
      symptoms: 'Dead heart, holes in stem',
      treatment: 'Apply Carbofuran 3% CG @ 33kg/hectare',
      prevention: 'Destroy crop residues, use resistant varieties'
    }
  ]
};