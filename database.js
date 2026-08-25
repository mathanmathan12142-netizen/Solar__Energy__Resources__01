/**
 * HeliosPulse - Global Solar Resource Database
 * Monthly average daily GHI (kWh/m2/day), DNI (kWh/m2/day), DHI (kWh/m2/day),
 * ambient temperature (°C), elevation (m), and average electricity tariff ($/kWh).
 */

const SOLAR_DATABASE = {
  "los_angeles": {
    name: "Los Angeles, USA",
    country: "United States",
    lat: 34.0522,
    lon: -118.2437,
    elevation: 89,
    tariff: 0.28, // $/kWh
    gridEmissionsFactor: 0.23, // kg CO2/kWh (California clean grid)
    ghiMonthly: [3.2, 4.1, 5.4, 6.7, 7.3, 7.8, 7.9, 7.3, 6.1, 4.7, 3.6, 3.0],
    dniMonthly: [5.2, 5.8, 6.7, 7.6, 7.7, 8.2, 8.5, 8.1, 7.3, 6.4, 5.6, 5.0],
    dhiMonthly: [1.1, 1.3, 1.6, 1.8, 2.1, 2.0, 1.9, 1.7, 1.5, 1.3, 1.1, 1.0],
    tempMonthly: [14.5, 15.0, 16.1, 17.5, 19.0, 21.0, 23.5, 24.0, 23.2, 20.8, 17.1, 14.2]
  },
  "phoenix": {
    name: "Phoenix (Sonoran Desert), USA",
    country: "United States",
    lat: 33.4484,
    lon: -112.0740,
    elevation: 331,
    tariff: 0.14,
    gridEmissionsFactor: 0.38,
    ghiMonthly: [3.6, 4.7, 6.2, 7.6, 8.4, 8.7, 8.1, 7.5, 6.6, 5.1, 3.9, 3.3],
    dniMonthly: [6.1, 6.9, 7.8, 8.7, 9.2, 9.3, 7.9, 7.6, 7.8, 7.2, 6.5, 5.8],
    dhiMonthly: [1.0, 1.2, 1.4, 1.6, 1.8, 1.9, 2.3, 2.1, 1.6, 1.3, 1.0, 0.9],
    tempMonthly: [13.6, 15.8, 19.3, 23.9, 29.1, 34.2, 35.8, 35.1, 31.7, 24.8, 17.8, 13.0]
  },
  "madrid": {
    name: "Madrid, Spain",
    country: "Spain",
    lat: 40.4168,
    lon: -3.7038,
    elevation: 667,
    tariff: 0.24,
    gridEmissionsFactor: 0.18,
    ghiMonthly: [2.2, 3.3, 4.8, 6.1, 7.2, 8.1, 8.3, 7.3, 5.5, 3.7, 2.4, 1.9],
    dniMonthly: [3.8, 4.9, 6.1, 6.8, 7.5, 8.6, 9.1, 8.2, 6.8, 5.0, 3.9, 3.3],
    dhiMonthly: [0.9, 1.2, 1.6, 1.9, 2.1, 2.0, 1.8, 1.7, 1.5, 1.2, 0.9, 0.8],
    tempMonthly: [6.3, 7.9, 11.2, 13.5, 17.8, 23.2, 26.8, 26.4, 21.6, 15.8, 10.1, 6.9]
  },
  "cairo": {
    name: "Cairo, Egypt",
    country: "Egypt",
    lat: 30.0444,
    lon: 31.2357,
    elevation: 74,
    tariff: 0.08,
    gridEmissionsFactor: 0.52,
    ghiMonthly: [3.4, 4.4, 5.7, 6.9, 7.6, 8.1, 7.9, 7.3, 6.3, 4.9, 3.7, 3.1],
    dniMonthly: [5.8, 6.7, 7.4, 8.1, 8.4, 8.9, 8.7, 8.3, 7.8, 6.8, 5.9, 5.4],
    dhiMonthly: [1.1, 1.3, 1.6, 1.8, 2.0, 1.9, 1.9, 1.8, 1.6, 1.3, 1.1, 1.0],
    tempMonthly: [14.0, 15.2, 18.0, 22.1, 26.0, 28.5, 29.5, 29.6, 27.5, 24.3, 19.8, 15.5]
  },
  "dubai": {
    name: "Dubai, UAE",
    country: "United Arab Emirates",
    lat: 25.2048,
    lon: 55.2708,
    elevation: 16,
    tariff: 0.11,
    gridEmissionsFactor: 0.49,
    ghiMonthly: [3.9, 4.8, 5.8, 6.7, 7.4, 7.6, 7.2, 6.9, 6.3, 5.3, 4.3, 3.6],
    dniMonthly: [5.5, 6.2, 6.8, 7.2, 7.6, 7.7, 7.0, 6.9, 6.9, 6.6, 5.9, 5.2],
    dhiMonthly: [1.3, 1.6, 1.9, 2.2, 2.4, 2.5, 2.6, 2.4, 2.0, 1.6, 1.3, 1.2],
    tempMonthly: [19.5, 20.8, 23.8, 28.1, 32.5, 34.8, 36.5, 36.7, 34.1, 30.5, 25.8, 21.6]
  },
  "new_delhi": {
    name: "New Delhi, India",
    country: "India",
    lat: 28.6139,
    lon: 77.2090,
    elevation: 216,
    tariff: 0.10,
    gridEmissionsFactor: 0.72,
    ghiMonthly: [3.6, 4.6, 5.8, 6.8, 7.1, 6.4, 5.1, 4.8, 5.2, 4.9, 4.0, 3.3],
    dniMonthly: [4.8, 5.9, 6.7, 7.3, 7.1, 5.8, 3.8, 3.6, 4.9, 5.8, 5.4, 4.6],
    dhiMonthly: [1.3, 1.6, 1.9, 2.2, 2.6, 2.7, 2.8, 2.6, 2.1, 1.6, 1.3, 1.2],
    tempMonthly: [14.2, 17.8, 23.5, 30.1, 33.9, 33.8, 31.0, 30.0, 29.2, 26.0, 20.4, 15.3]
  },
  "sydney": {
    name: "Sydney, Australia",
    country: "Australia",
    lat: -33.8688,
    lon: 151.2093,
    elevation: 58,
    tariff: 0.22,
    gridEmissionsFactor: 0.65,
    ghiMonthly: [6.8, 5.9, 4.8, 3.6, 2.7, 2.3, 2.6, 3.4, 4.6, 5.7, 6.4, 6.9],
    dniMonthly: [6.3, 5.4, 4.8, 4.3, 3.8, 3.6, 4.2, 5.0, 5.5, 5.8, 6.1, 6.5],
    dhiMonthly: [2.3, 2.2, 1.8, 1.4, 1.1, 0.9, 1.0, 1.2, 1.5, 1.9, 2.2, 2.3],
    tempMonthly: [23.5, 23.4, 22.1, 19.5, 16.6, 14.2, 13.4, 14.5, 17.0, 19.2, 20.8, 22.5]
  },
  "tokyo": {
    name: "Tokyo, Japan",
    country: "Japan",
    lat: 35.6762,
    lon: 139.6503,
    elevation: 40,
    tariff: 0.26,
    gridEmissionsFactor: 0.45,
    ghiMonthly: [2.6, 3.3, 4.1, 4.9, 5.2, 4.6, 4.9, 5.1, 3.8, 3.1, 2.6, 2.4],
    dniMonthly: [4.9, 5.1, 4.8, 4.7, 4.5, 3.2, 3.6, 4.3, 3.1, 3.4, 4.2, 4.8],
    dhiMonthly: [0.9, 1.2, 1.7, 2.1, 2.4, 2.5, 2.6, 2.4, 1.9, 1.4, 1.0, 0.8],
    tempMonthly: [5.4, 6.1, 9.4, 14.3, 18.8, 22.1, 25.8, 27.4, 23.8, 18.5, 13.0, 7.9]
  },
  "nairobi": {
    name: "Nairobi (Equatorial Highlands), Kenya",
    country: "Kenya",
    lat: -1.2921,
    lon: 36.8219,
    elevation: 1795,
    tariff: 0.18,
    gridEmissionsFactor: 0.12,
    ghiMonthly: [6.1, 6.6, 6.3, 5.5, 4.9, 4.7, 4.4, 4.8, 5.9, 5.8, 5.2, 5.6],
    dniMonthly: [6.8, 7.3, 6.5, 5.1, 4.5, 4.4, 3.9, 4.3, 6.2, 6.0, 4.9, 5.9],
    dhiMonthly: [1.9, 1.9, 2.1, 2.2, 2.1, 1.9, 1.8, 1.9, 1.8, 2.0, 2.1, 2.0],
    tempMonthly: [19.2, 20.1, 20.5, 19.8, 18.7, 17.5, 16.8, 17.2, 18.6, 19.8, 19.2, 18.8]
  },
  "santiago": {
    name: "Santiago (Atacama Region Approach), Chile",
    country: "Chile",
    lat: -33.4489,
    lon: -70.6693,
    elevation: 570,
    tariff: 0.19,
    gridEmissionsFactor: 0.31,
    ghiMonthly: [8.2, 7.3, 5.9, 4.2, 2.8, 2.2, 2.5, 3.4, 4.8, 6.4, 7.7, 8.4],
    dniMonthly: [9.3, 8.7, 7.5, 5.8, 4.1, 3.5, 3.9, 4.9, 6.2, 7.8, 8.9, 9.5],
    dhiMonthly: [1.7, 1.5, 1.3, 1.1, 0.9, 0.8, 0.9, 1.0, 1.3, 1.6, 1.7, 1.8],
    tempMonthly: [21.5, 20.8, 18.6, 14.9, 11.6, 9.2, 8.8, 10.2, 12.6, 15.5, 18.1, 20.3]
  },
  "london": {
    name: "London, UK",
    country: "United Kingdom",
    lat: 51.5074,
    lon: -0.1278,
    elevation: 35,
    tariff: 0.32,
    gridEmissionsFactor: 0.19,
    ghiMonthly: [0.9, 1.6, 2.8, 4.1, 5.1, 5.5, 5.3, 4.5, 3.2, 1.8, 1.1, 0.7],
    dniMonthly: [1.6, 2.4, 3.4, 4.4, 5.0, 5.3, 5.1, 4.5, 3.6, 2.4, 1.7, 1.3],
    dhiMonthly: [0.6, 0.9, 1.4, 1.9, 2.4, 2.6, 2.5, 2.1, 1.6, 1.0, 0.6, 0.5],
    tempMonthly: [5.2, 5.6, 8.0, 10.4, 13.8, 16.7, 19.0, 18.8, 15.9, 12.1, 8.3, 5.7]
  },
  "berlin": {
    name: "Berlin, Germany",
    country: "Germany",
    lat: 52.5200,
    lon: 13.4050,
    elevation: 34,
    tariff: 0.38,
    gridEmissionsFactor: 0.36,
    ghiMonthly: [0.8, 1.6, 2.9, 4.3, 5.4, 5.7, 5.5, 4.7, 3.2, 1.7, 0.9, 0.6],
    dniMonthly: [1.4, 2.4, 3.5, 4.7, 5.3, 5.5, 5.4, 4.8, 3.7, 2.3, 1.4, 1.0],
    dhiMonthly: [0.5, 0.9, 1.5, 2.0, 2.4, 2.6, 2.5, 2.1, 1.6, 1.0, 0.6, 0.4],
    tempMonthly: [1.0, 2.1, 5.6, 10.4, 15.1, 18.5, 20.3, 19.9, 15.3, 10.2, 5.4, 2.0]
  },
  "singapore": {
    name: "Singapore (Tropical Equator)",
    country: "Singapore",
    lat: 1.3521,
    lon: 103.8198,
    elevation: 15,
    tariff: 0.23,
    gridEmissionsFactor: 0.40,
    ghiMonthly: [4.6, 5.3, 5.2, 5.0, 4.8, 4.7, 4.6, 4.6, 4.6, 4.5, 4.1, 4.0],
    dniMonthly: [3.8, 4.8, 4.5, 4.2, 4.0, 3.9, 3.8, 3.7, 3.7, 3.6, 3.1, 3.0],
    dhiMonthly: [2.3, 2.4, 2.5, 2.5, 2.4, 2.4, 2.4, 2.4, 2.4, 2.4, 2.3, 2.2],
    tempMonthly: [26.5, 27.1, 27.6, 28.0, 28.3, 28.2, 27.9, 27.9, 27.6, 27.4, 26.8, 26.5]
  },
  "johannesburg": {
    name: "Johannesburg, South Africa",
    country: "South Africa",
    lat: -26.2041,
    lon: 28.0473,
    elevation: 1753,
    tariff: 0.16,
    gridEmissionsFactor: 0.89,
    ghiMonthly: [6.7, 6.1, 5.4, 4.6, 4.2, 3.9, 4.2, 5.0, 5.9, 6.3, 6.5, 6.8],
    dniMonthly: [6.4, 5.8, 5.5, 5.6, 6.2, 6.4, 6.7, 7.1, 7.0, 6.3, 5.9, 6.2],
    dhiMonthly: [2.3, 2.1, 1.8, 1.4, 1.1, 0.9, 1.0, 1.2, 1.6, 2.0, 2.3, 2.4],
    tempMonthly: [20.2, 19.8, 18.5, 15.6, 12.6, 9.8, 9.9, 12.8, 16.5, 18.2, 19.0, 19.9]
  },
  "sao_paulo": {
    name: "São Paulo, Brazil",
    country: "Brazil",
    lat: -23.5505,
    lon: -46.6333,
    elevation: 760,
    tariff: 0.17,
    gridEmissionsFactor: 0.10,
    ghiMonthly: [5.4, 5.5, 5.0, 4.2, 3.6, 3.3, 3.6, 4.2, 4.4, 4.8, 5.5, 5.3],
    dniMonthly: [4.6, 4.8, 4.6, 4.3, 4.1, 4.2, 4.5, 4.7, 4.1, 4.0, 4.7, 4.4],
    dhiMonthly: [2.5, 2.5, 2.2, 1.8, 1.5, 1.3, 1.4, 1.7, 2.0, 2.3, 2.5, 2.5],
    tempMonthly: [22.8, 23.2, 22.3, 20.4, 17.8, 16.6, 16.2, 17.5, 18.7, 20.1, 21.1, 22.1]
  }
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SOLAR_DATABASE };
} else {
  window.SOLAR_DATABASE = SOLAR_DATABASE;
}
