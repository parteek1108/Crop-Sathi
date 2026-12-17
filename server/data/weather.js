export const weatherData = [
  {
    id: 1,
    date: '2025-01-20',
    day: 'Today',
    location: 'Delhi',
    temperature: { max: 18, min: 8 },
    condition: 'Sunny',
    humidity: 65,
    windSpeed: 12,
    precipitation: 0,
    alert: null,
    icon: '☀️',
    recommendation: 'Perfect day for outdoor farming activities'
  },
  {
    id: 2,
    date: '2025-01-21',
    day: 'Tomorrow',
    location: 'Delhi',
    temperature: { max: 20, min: 10 },
    condition: 'Partly Cloudy',
    humidity: 70,
    windSpeed: 8,
    precipitation: 10,
    alert: null,
    icon: '⛅',
    recommendation: 'Good conditions for irrigation and fertilizer application'
  },
  {
    id: 3,
    date: '2025-01-22',
    day: 'Wednesday',
    location: 'Delhi',
    temperature: { max: 22, min: 12 },
    condition: 'Cloudy',
    humidity: 80,
    windSpeed: 15,
    precipitation: 30,
    alert: 'Light Rain Expected',
    icon: '☁️',
    recommendation: 'Prepare drainage systems, avoid harvesting'
  },
  {
    id: 4,
    date: '2025-01-23',
    day: 'Thursday',
    location: 'Delhi',
    temperature: { max: 16, min: 6 },
    condition: 'Rainy',
    humidity: 90,
    windSpeed: 20,
    precipitation: 80,
    alert: 'Heavy Rain Warning',
    icon: '🌧️',
    recommendation: 'Avoid field operations, protect crops from waterlogging'
  },
  {
    id: 5,
    date: '2025-01-24',
    day: 'Friday',
    location: 'Delhi',
    temperature: { max: 14, min: 4 },
    condition: 'Cold',
    humidity: 85,
    windSpeed: 25,
    precipitation: 0,
    alert: 'Cold Wave Alert',
    icon: '🥶',
    recommendation: 'Protect sensitive crops from frost damage'
  },
  {
    id: 6,
    date: '2025-01-25',
    day: 'Saturday',
    location: 'Delhi',
    temperature: { max: 17, min: 7 },
    condition: 'Sunny',
    humidity: 60,
    windSpeed: 10,
    precipitation: 0,
    alert: null,
    icon: '☀️',
    recommendation: 'Ideal weather for spraying pesticides and fertilizers'
  },
  {
    id: 7,
    date: '2025-01-26',
    day: 'Sunday',
    location: 'Delhi',
    temperature: { max: 19, min: 9 },
    condition: 'Clear',
    humidity: 55,
    windSpeed: 8,
    precipitation: 0,
    alert: null,
    icon: '🌞',
    recommendation: 'Perfect for harvesting and post-harvest activities'
  }
];

export const weatherAlerts = [
  {
    id: 1,
    type: 'warning',
    title: 'Heavy Rainfall Alert',
    description: 'Heavy rainfall expected in Northern regions. Farmers should prepare drainage systems.',
    regions: ['Punjab', 'Haryana', 'Delhi', 'Uttar Pradesh'],
    validFrom: '2025-01-23',
    validTo: '2025-01-25',
    severity: 'high',
    recommendations: [
      'Ensure proper drainage in fields',
      'Avoid harvesting operations',
      'Protect stored grains from moisture',
      'Check irrigation channels for blockages'
    ]
  },
  {
    id: 2,
    type: 'advisory',
    title: 'Temperature Drop Expected',
    description: 'Significant temperature drop forecasted. Cold-sensitive crops need protection.',
    regions: ['Rajasthan', 'Gujarat', 'Madhya Pradesh'],
    validFrom: '2025-01-24',
    validTo: '2025-01-27',
    severity: 'medium',
    recommendations: [
      'Cover sensitive crops during night hours',
      'Use smoke or heaters in nurseries',
      'Delay sowing of warm-season crops',
      'Apply potash fertilizer to improve cold tolerance'
    ]
  },
  {
    id: 3,
    type: 'info',
    title: 'Favorable Growing Conditions',
    description: 'Excellent weather conditions expected for crop growth and development.',
    regions: ['Karnataka', 'Tamil Nadu', 'Kerala', 'Andhra Pradesh'],
    validFrom: '2025-01-20',
    validTo: '2025-01-30',
    severity: 'low',
    recommendations: [
      'Ideal time for transplanting',
      'Good conditions for foliar sprays',
      'Plan irrigation schedule efficiently',
      'Monitor pest activity regularly'
    ]
  }
];