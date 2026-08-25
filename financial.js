/**
 * HeliosPulse - Financial Viability & Environmental Impact Engine
 * Models 25-year cashflows, LCOE, NPV, Payback period, IRR,
 * and comprehensive Carbon Avoidance analytics.
 */

const SolarFinancial = (function() {
  /**
   * Calculate 25-year financial trajectory and viability metrics
   */
  function calculateFinancials({
    totalCapacityKW,
    annualGenerationKWh,
    electricityTariff = 0.20,      // $/kWh
    feedInTariff = 0.08,           // $/kWh (export compensation)
    selfConsumptionRate = 0.70,    // 70% self-consumed, 30% exported to grid
    costPerWattUSD = 1.40,         // $1.40/W ($1400/kW)
    batteryCostUSD = 0,            // Additional battery capex if selected
    incentivePercent = 30.0,       // 30% tax credit / subsidy
    annualOMPercent = 1.2,         // 1.2% of initial capex per year
    discountRate = 0.06,           // 6% real discount rate
    tariffInflationRate = 0.035,   // 3.5% electricity inflation
    degradationRate = 0.005,       // 0.5% PV degradation per year
    gridEmissionsFactor = 0.40,    // kg CO2 / kWh
    analysisYears = 25
  }) {
    const grossSystemCapex = (totalCapacityKW * 1000 * costPerWattUSD) + batteryCostUSD;
    const incentiveAmount = grossSystemCapex * (incentivePercent / 100);
    const netInitialInvestment = grossSystemCapex - incentiveAmount;

    let cumulativeCashflow = -netInitialInvestment;
    let discountedCashflow = -netInitialInvestment;
    let simplePaybackYear = null;
    let discountedPaybackYear = null;

    let yearlyCashflows = [];
    let discountedNumeratorLCOE = netInitialInvestment;
    let discountedDenominatorLCOE = 0;

    let totalLifetimeGenerationKWh = 0;
    let totalLifetimeSavingsUSD = 0;

    for (let year = 1; year <= analysisYears; year++) {
      // Degraded generation
      const genYear = annualGenerationKWh * Math.pow(1 - degradationRate, year - 1);
      totalLifetimeGenerationKWh += genYear;

      // Inflated tariff
      const tariffYear = electricityTariff * Math.pow(1 + tariffInflationRate, year - 1);
      const fitYear = feedInTariff * Math.pow(1 + tariffInflationRate, year - 1);

      // Revenue / Bill savings
      const selfConsumedKWh = genYear * selfConsumptionRate;
      const exportedKWh = genYear * (1 - selfConsumptionRate);
      const yearSavings = (selfConsumedKWh * tariffYear) + (exportedKWh * fitYear);
      totalLifetimeSavingsUSD += yearSavings;

      // O&M cost with inflation
      let omYear = (grossSystemCapex * (annualOMPercent / 100)) * Math.pow(1.025, year - 1);

      // Inverter replacement reserve at Year 12
      let inverterReplacement = 0;
      if (year === 12) {
        inverterReplacement = (totalCapacityKW * 1000 * 0.18); // ~$0.18/W for replacement inverter
      }

      const totalYearCost = omYear + inverterReplacement;
      const netCashflow = yearSavings - totalYearCost;

      // Discounting
      const discountFactor = Math.pow(1 + discountRate, year);
      const discountedNetCashflow = netCashflow / discountFactor;

      cumulativeCashflow += netCashflow;
      discountedCashflow += discountedNetCashflow;

      // Check payback
      if (simplePaybackYear === null && cumulativeCashflow >= 0) {
        // Linear interpolation for exact month
        const prevCumulative = cumulativeCashflow - netCashflow;
        const fraction = Math.abs(prevCumulative) / netCashflow;
        simplePaybackYear = Math.round((year - 1 + fraction) * 10) / 10;
      }

      if (discountedPaybackYear === null && discountedCashflow >= 0) {
        const prevDiscounted = discountedCashflow - discountedNetCashflow;
        const fraction = Math.abs(prevDiscounted) / discountedNetCashflow;
        discountedPaybackYear = Math.round((year - 1 + fraction) * 10) / 10;
      }

      // For LCOE formula
      discountedNumeratorLCOE += totalYearCost / discountFactor;
      discountedDenominatorLCOE += genYear / discountFactor;

      yearlyCashflows.push({
        year,
        generationKWh: Math.round(genYear),
        tariffUSD: Math.round(tariffYear * 1000) / 1000,
        grossSavingsUSD: Math.round(yearSavings),
        omCostUSD: Math.round(totalYearCost),
        netCashflowUSD: Math.round(netCashflow),
        cumulativeCashflowUSD: Math.round(cumulativeCashflow),
        discountedCumulativeUSD: Math.round(discountedCashflow)
      });
    }

    // Net Present Value (NPV)
    const npvUSD = Math.round(discountedCashflow);

    // Levelized Cost of Electricity (LCOE in $/kWh)
    const lcoeUSD = discountedDenominatorLCOE > 0 
      ? Math.round((discountedNumeratorLCOE / discountedDenominatorLCOE) * 10000) / 10000
      : 0;

    // Return on Investment (ROI)
    const netLifetimeProfitUSD = totalLifetimeSavingsUSD - netInitialInvestment;
    const roiPercent = netInitialInvestment > 0 
      ? Math.round((netLifetimeProfitUSD / netInitialInvestment) * 1000) / 10
      : 0;

    // Internal Rate of Return (IRR) approximation
    const irrPercent = calculateIRR(netInitialInvestment, yearlyCashflows.map(y => y.netCashflowUSD));

    // Environmental calculations
    const annualCO2AvoidedTons = (annualGenerationKWh * gridEmissionsFactor) / 1000.0;
    const lifetimeCO2AvoidedTons = (totalLifetimeGenerationKWh * gridEmissionsFactor) / 1000.0;
    // 1 mature tree absorbs approx 21.77 kg CO2/year (0.02177 tons)
    const equivalentTreesPlanted = Math.round(annualCO2AvoidedTons / 0.02177);
    // 1 typical passenger car emits approx 4.6 metric tons CO2/year
    const equivalentCarsAvoided = Math.round((annualCO2AvoidedTons / 4.6) * 10) / 10;

    return {
      grossSystemCapex: Math.round(grossSystemCapex),
      incentiveAmount: Math.round(incentiveAmount),
      netInitialInvestment: Math.round(netInitialInvestment),
      year1SavingsUSD: yearlyCashflows.length > 0 ? yearlyCashflows[0].grossSavingsUSD : 0,
      total25YearSavingsUSD: Math.round(totalLifetimeSavingsUSD),
      npvUSD,
      lcoeUSD,
      roiPercent,
      irrPercent: Math.round(irrPercent * 10) / 10,
      simplePaybackYear: simplePaybackYear || "> 25",
      discountedPaybackYear: discountedPaybackYear || "> 25",
      yearlyCashflows,
      environmental: {
        annualCO2AvoidedTons: Math.round(annualCO2AvoidedTons * 100) / 100,
        lifetimeCO2AvoidedTons: Math.round(lifetimeCO2AvoidedTons * 10) / 10,
        equivalentTreesPlanted,
        equivalentCarsAvoided
      }
    };
  }

  /**
   * Internal Rate of Return (IRR) Numerical Solver (Newton-Raphson)
   */
  function calculateIRR(initialCost, cashflows, maxIterations = 100, tolerance = 1e-6) {
    if (initialCost <= 0 || cashflows.length === 0) return 0;
    
    let rate = 0.10; // Initial guess 10%
    for (let i = 0; i < maxIterations; i++) {
      let npv = -initialCost;
      let derivative = 0;

      for (let t = 0; t < cashflows.length; t++) {
        const year = t + 1;
        const factor = Math.pow(1 + rate, year);
        npv += cashflows[t] / factor;
        derivative -= (year * cashflows[t]) / Math.pow(1 + rate, year + 1);
      }

      if (Math.abs(npv) < tolerance) {
        return rate * 100;
      }

      if (Math.abs(derivative) < 1e-9) break;

      rate = rate - (npv / derivative);
      if (rate < -0.99) rate = -0.99;
      if (rate > 2.0) rate = 2.0;
    }

    return rate * 100;
  }

  return {
    calculateFinancials,
    calculateIRR
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SolarFinancial };
} else {
  window.SolarFinancial = SolarFinancial;
}
