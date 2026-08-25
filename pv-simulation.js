/**
 * HeliosPulse - Photovoltaic (PV) Simulation & Sizing Engine
 * Models PV module physics, temperature derating, inverter clipping,
 * bifacial gains, system loss budgeting, and battery storage sizing.
 */

const PVSimulation = (function() {
  // Photovoltaic technology presets
  const PV_MODULE_TYPES = {
    "mono_perc": {
      name: "Monocrystalline PERC",
      efficiency: 0.215, // 21.5%
      tempCoeffPower: -0.35, // % / °C
      nmot: 45.0, // Nominal Module Operating Temp (°C)
      bifaciality: 0.0,
      standardWattage: 450, // Watts
      areaPerModule: 2.1, // m²
      degradationYear1: 2.0, // %
      degradationAnnual: 0.55 // % / yr
    },
    "topcon_bifacial": {
      name: "N-Type TOPCon Bifacial",
      efficiency: 0.228, // 22.8%
      tempCoeffPower: -0.30, // % / °C
      nmot: 43.0,
      bifaciality: 0.80, // 80% rear-side yield
      standardWattage: 580,
      areaPerModule: 2.55,
      degradationYear1: 1.0,
      degradationAnnual: 0.40
    },
    "poly_si": {
      name: "Polycrystalline Silicon",
      efficiency: 0.175, // 17.5%
      tempCoeffPower: -0.40,
      nmot: 46.0,
      bifaciality: 0.0,
      standardWattage: 330,
      areaPerModule: 1.95,
      degradationYear1: 2.5,
      degradationAnnual: 0.70
    },
    "thin_film": {
      name: "Thin-Film (CdTe / CIGS)",
      efficiency: 0.180,
      tempCoeffPower: -0.23, // Superior hot-climate temp coefficient
      nmot: 44.0,
      bifaciality: 0.0,
      standardWattage: 440,
      areaPerModule: 2.45,
      degradationYear1: 1.5,
      degradationAnnual: 0.50
    }
  };

  // Typical system loss defaults
  const DEFAULT_LOSSES = {
    soiling: 2.5,     // %
    shading: 1.5,     // %
    dcWiring: 1.8,    // %
    mismatch: 1.2,    // %
    acWiring: 1.0,    // %
    inverterNominalEff: 98.0 // % (Inverter peak efficiency)
  };

  /**
   * Calculate cell temperature under operating conditions
   * T_cell = T_amb + (NMOT - 20) * (G_poa / 800)
   */
  function calculateCellTemperature(ambientTempC, poaIrradiance, nmot) {
    if (poaIrradiance <= 0) return ambientTempC;
    return ambientTempC + (nmot - 20) * (poaIrradiance / 800);
  }

  /**
   * Calculate temperature derate factor:
   * Factor = 1 + (tempCoeff / 100) * (T_cell - 25)
   */
  function calculateTemperatureDerate(cellTempC, tempCoeffPower) {
    const deltaT = cellTempC - 25.0; // Reference STC temp is 25°C
    const derate = 1.0 + (tempCoeffPower / 100.0) * deltaT;
    return Math.max(0.2, derate);
  }

  /**
   * Calculate sizing parameters for a PV system
   */
  function sizeSystem({
    targetCapacityKW = 10,
    moduleTypeKey = "mono_perc",
    customWattage = null,
    dcAcRatio = 1.20,
    availableAreaM2 = null
  }) {
    const moduleType = PV_MODULE_TYPES[moduleTypeKey] || PV_MODULE_TYPES.mono_perc;
    const wattage = customWattage || moduleType.standardWattage;

    let totalCapacityKW = targetCapacityKW;
    let moduleCount = 0;
    let requiredAreaM2 = 0;

    if (availableAreaM2 !== null && availableAreaM2 > 0) {
      // Area-constrained sizing
      moduleCount = Math.floor(availableAreaM2 / moduleType.areaPerModule);
      totalCapacityKW = (moduleCount * wattage) / 1000;
      requiredAreaM2 = moduleCount * moduleType.areaPerModule;
    } else {
      // Capacity-constrained sizing
      moduleCount = Math.ceil((targetCapacityKW * 1000) / wattage);
      totalCapacityKW = (moduleCount * wattage) / 1000;
      requiredAreaM2 = moduleCount * moduleType.areaPerModule;
    }

    const inverterCapacityKWac = Math.round((totalCapacityKW / dcAcRatio) * 10) / 10;

    return {
      moduleType,
      moduleCount,
      moduleWattage: wattage,
      totalCapacityKW: Math.round(totalCapacityKW * 100) / 100,
      inverterCapacityKWac,
      requiredAreaM2: Math.round(requiredAreaM2 * 10) / 10,
      dcAcRatio
    };
  }

  /**
   * Run full 12-month and 8760 hourly simulation
   */
  function simulateSystem({
    locationData,
    systemConfig,
    surfaceTilt,
    surfaceAzimuth,
    trackingType = "fixed",
    albedo = 0.20,
    lossConfig = DEFAULT_LOSSES
  }) {
    const { totalCapacityKW, inverterCapacityKWac, moduleType } = systemConfig;
    const daysInMonths = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    // Base combined non-inverter losses
    const dcLossFactor = (1 - lossConfig.soiling / 100) *
                         (1 - lossConfig.shading / 100) *
                         (1 - lossConfig.dcWiring / 100) *
                         (1 - lossConfig.mismatch / 100);
    const acLossFactor = (1 - lossConfig.acWiring / 100);
    const inverterPeakEff = lossConfig.inverterNominalEff / 100;

    let monthlyResults = [];
    let annualGenerationKWh = 0;
    let annualPoAIrradianceKWhM2 = 0;
    let annualGHIKWhM2 = 0;

    // Typical hourly profile templates for representative day in each month
    let hourlyProfilesByMonth = [];

    for (let m = 0; m < 12; m++) {
      const repDay = SolarMath.getRepresentativeDay(m + 1);
      const days = daysInMonths[m];
      const dailyGHI = locationData.ghiMonthly[m]; // kWh/m2/day
      const dailyDNI = locationData.dniMonthly[m]; // kWh/m2/day
      const dailyDHI = locationData.dhiMonthly[m]; // kWh/m2/day
      const ambTemp = locationData.tempMonthly[m]; // °C

      let monthDailyPoA = 0;
      let monthDailyGenerationKWh = 0;
      let hourlyDetails = [];

      // 24-hour simulation for representative day
      for (let h = 0; h < 24; h++) {
        const hourTime = h + 0.5; // Mid-hour timestamp (e.g. 12:30 for hour 12)
        const solarPos = SolarMath.calculateSolarPosition(
          locationData.lat,
          locationData.lon,
          repDay,
          hourTime
        );

        let hourlyGHI = 0;
        let hourlyDNI = 0;
        let hourlyDHI = 0;

        if (solarPos.isSunUp) {
          // Approximate solar diurnal bell curve (Gaussian/sine distribution)
          const cosZ = Math.cos(solarPos.zenithDeg * Math.PI / 180);
          const weight = Math.max(0, cosZ);
          // Scale so the day integrates to dailyGHI
          // Daylength estimation:
          const dayLengthHours = 24 - 2 * Math.acos(Math.max(-1, Math.min(1, -Math.tan(locationData.lat * Math.PI / 180) * Math.tan(solarPos.declinationRad)))) * (180 / Math.PI) / 15;
          const peakScale = Math.PI / (2 * Math.max(1, dayLengthHours));
          
          hourlyGHI = (dailyGHI * 1000) * peakScale * weight;
          hourlyDNI = (dailyDNI * 1000) * (weight > 0 ? Math.pow(weight, 0.7) : 0);
          hourlyDHI = (dailyDHI * 1000) * peakScale * weight;
        }

        const poa = SolarMath.calculatePoAIrradiance(
          solarPos,
          hourlyGHI,
          hourlyDNI,
          hourlyDHI,
          surfaceTilt,
          surfaceAzimuth,
          albedo,
          trackingType
        );

        let effectivePoA = poa.poaTotal;
        // Apply bifacial gain if applicable
        if (moduleType.bifaciality > 0) {
          const rearGain = moduleType.bifaciality * albedo * 0.75; // ground clearance factor
          effectivePoA *= (1 + rearGain);
        }

        // Cell temperature & thermal loss
        const cellTemp = calculateCellTemperature(ambTemp, effectivePoA, moduleType.nmot);
        const tempDerate = calculateTemperatureDerate(cellTemp, moduleType.tempCoeffPower);

        // Raw DC Power Output (kW)
        // P_dc = Capacity_kW * (PoA / 1000) * TempDerate * DC_losses
        let rawDCPowerKW = 0;
        if (effectivePoA > 0) {
          rawDCPowerKW = totalCapacityKW * (effectivePoA / 1000.0) * tempDerate * dcLossFactor;
        }

        // Inverter clipping & efficiency curve
        let acPowerKW = 0;
        if (rawDCPowerKW > 0) {
          const loadingRatio = rawDCPowerKW / inverterCapacityKWac;
          // Inverter efficiency curve approximation (drops slightly at low loading <15%)
          let invEff = inverterPeakEff;
          if (loadingRatio < 0.15) {
            invEff = inverterPeakEff * (0.85 + loadingRatio);
          }
          // Inverter AC output capped at inverter rated AC capacity
          acPowerKW = Math.min(inverterCapacityKWac, rawDCPowerKW * invEff) * acLossFactor;
        }

        hourlyDetails.push({
          hour: h,
          solarElevation: Math.round(solarPos.elevationDeg * 10) / 10,
          solarAzimuth: Math.round(solarPos.azimuthDeg * 10) / 10,
          ghi: Math.round(hourlyGHI),
          dni: Math.round(hourlyDNI),
          dhi: Math.round(hourlyDHI),
          poa: Math.round(effectivePoA),
          cellTemp: Math.round(cellTemp * 10) / 10,
          dcPowerKW: Math.round(rawDCPowerKW * 100) / 100,
          acPowerKW: Math.round(acPowerKW * 100) / 100
        });

        monthDailyPoA += effectivePoA / 1000.0; // kWh/m2/day
        monthDailyGenerationKWh += acPowerKW; // 1-hour integral in kWh
      }

      hourlyProfilesByMonth.push(hourlyDetails);

      const monthGenerationKWh = monthDailyGenerationKWh * days;
      const monthGHIKWhM2 = dailyGHI * days;
      const monthPoAKWhM2 = monthDailyPoA * days;

      annualGenerationKWh += monthGenerationKWh;
      annualGHIKWhM2 += monthGHIKWhM2;
      annualPoAIrradianceKWhM2 += monthPoAKWhM2;

      // Monthly Performance Ratio (PR) = Actual AC Yield / (PoA Irradiance * System Rated DC Capacity / 1000)
      const nominalIdealYield = (monthPoAKWhM2 * totalCapacityKW);
      const prMonth = nominalIdealYield > 0 ? (monthGenerationKWh / nominalIdealYield) : 0;

      monthlyResults.push({
        month: monthNames[m],
        monthIndex: m,
        days,
        avgGhiDaily: Math.round(dailyGHI * 100) / 100,
        avgPoaDaily: Math.round(monthDailyPoA * 100) / 100,
        monthPoAKWhM2: Math.round(monthPoAKWhM2),
        monthGenerationKWh: Math.round(monthGenerationKWh),
        avgDailyGenKWh: Math.round((monthGenerationKWh / days) * 10) / 10,
        performanceRatio: Math.round(prMonth * 1000) / 10 // %
      });
    }

    const specificYield = Math.round(annualGenerationKWh / totalCapacityKW); // kWh/kWp/year
    const annualIdealYield = annualPoAIrradianceKWhM2 * totalCapacityKW;
    const overallPR = annualIdealYield > 0 ? (annualGenerationKWh / annualIdealYield) * 100 : 0;

    return {
      systemConfig,
      monthlyResults,
      hourlyProfilesByMonth,
      annualGenerationKWh: Math.round(annualGenerationKWh),
      annualGHIKWhM2: Math.round(annualGHIKWhM2),
      annualPoAIrradianceKWhM2: Math.round(annualPoAIrradianceKWhM2),
      specificYield, // kWh/kWp
      overallPR: Math.round(overallPR * 10) / 10, // %
      capacityFactor: Math.round((annualGenerationKWh / (totalCapacityKW * 8760)) * 1000) / 10 // %
    };
  }

  /**
   * Sizing Battery Energy Storage System (BESS)
   */
  function sizeBatteryStorage({
    dailyConsumptionKWh = 30,
    nightFraction = 0.60,
    autonomyDays = 1.0,
    batteryType = "lifepo4", // "lifepo4" (Lithium) or "lead_acid"
    nominalVoltage = 48
  }) {
    // Battery chemistry parameters
    const specs = {
      "lifepo4": {
        name: "Lithium Iron Phosphate (LiFePO4)",
        usableDoD: 0.85, // 85% Depth of Discharge
        roundTripEfficiency: 0.92,
        cycleLife: 6000,
        costPerKWh: 320 // $/kWh
      },
      "nmc": {
        name: "Lithium Nickel Manganese Cobalt (NMC)",
        usableDoD: 0.80,
        roundTripEfficiency: 0.90,
        cycleLife: 4000,
        costPerKWh: 350
      },
      "lead_acid": {
        name: "Deep Cycle AGM Lead-Acid",
        usableDoD: 0.50, // 50% max recommended DoD for longevity
        roundTripEfficiency: 0.80,
        cycleLife: 1200,
        costPerKWh: 180
      }
    };

    const batterySpec = specs[batteryType] || specs.lifepo4;
    const requiredEnergyPerDay = dailyConsumptionKWh * nightFraction;
    const totalRequiredStorageKWh = requiredEnergyPerDay * autonomyDays;

    // Nominal capacity accounting for DoD and roundtrip losses
    const nominalCapacityKWh = totalRequiredStorageKWh / (batterySpec.usableDoD * batterySpec.roundTripEfficiency);
    const capacityAh = (nominalCapacityKWh * 1000) / nominalVoltage;
    const estimatedCostUSD = nominalCapacityKWh * batterySpec.costPerKWh;

    return {
      batterySpec,
      autonomyDays,
      dailyNightDemandKWh: Math.round(requiredEnergyPerDay * 10) / 10,
      nominalCapacityKWh: Math.round(nominalCapacityKWh * 10) / 10,
      usableCapacityKWh: Math.round((nominalCapacityKWh * batterySpec.usableDoD) * 10) / 10,
      capacityAh: Math.round(capacityAh),
      nominalVoltage,
      estimatedCostUSD: Math.round(estimatedCostUSD)
    };
  }

  return {
    PV_MODULE_TYPES,
    DEFAULT_LOSSES,
    calculateCellTemperature,
    calculateTemperatureDerate,
    sizeSystem,
    simulateSystem,
    sizeBatteryStorage
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { PVSimulation };
} else {
  window.PVSimulation = PVSimulation;
}
