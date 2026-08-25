/**
 * HeliosPulse - Main Application Controller & UI State Engine
 */

document.addEventListener('DOMContentLoaded', () => {
  // Global State
  const state = {
    selectedPresetKey: 'los_angeles',
    location: {
      name: "Los Angeles, USA",
      country: "United States",
      lat: 34.0522,
      lon: -118.2437,
      elevation: 89,
      tariff: 0.28,
      gridEmissionsFactor: 0.23,
      ghiMonthly: [...SOLAR_DATABASE.los_angeles.ghiMonthly],
      dniMonthly: [...SOLAR_DATABASE.los_angeles.dniMonthly],
      dhiMonthly: [...SOLAR_DATABASE.los_angeles.dhiMonthly],
      tempMonthly: [...SOLAR_DATABASE.los_angeles.tempMonthly]
    },
    system: {
      targetCapacityKW: 10.0,
      moduleTypeKey: 'mono_perc',
      customWattage: 450,
      dcAcRatio: 1.20,
      surfaceTilt: 25.0,
      surfaceAzimuth: 180.0, // South
      trackingType: 'fixed', // 'fixed', 'single_axis', 'dual_axis'
      albedo: 0.20
    },
    battery: {
      includeBattery: true,
      dailyConsumptionKWh: 30.0,
      nightFraction: 0.60,
      autonomyDays: 1.0,
      batteryType: 'lifepo4'
    },
    financial: {
      costPerWattUSD: 1.40,
      incentivePercent: 30.0,
      annualOMPercent: 1.2,
      discountRate: 0.06,
      tariffInflationRate: 0.035,
      selfConsumptionRate: 0.70,
      feedInTariff: 0.08
    },
    losses: { ...PVSimulation.DEFAULT_LOSSES },
    simResults: null,
    finResults: null,
    batteryResults: null,
    currentSimMonth: 5, // June (0-indexed)
    currentSunHour: 12.0
  };

  // Initialize UI components
  initLocationSelector();
  initEventListeners();
  initMapComponent();
  runCompleteSimulation();

  /**
   * Populate location dropdown with global database presets
   */
  function initLocationSelector() {
    const selector = document.getElementById('location-preset-select');
    if (!selector) return;

    selector.innerHTML = '';
    Object.keys(SOLAR_DATABASE).forEach(key => {
      const loc = SOLAR_DATABASE[key];
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = `${loc.name} (${loc.lat.toFixed(2)}°, ${loc.lon.toFixed(2)}°)`;
      if (key === state.selectedPresetKey) {
        opt.selected = true;
      }
      selector.appendChild(opt);
    });

    selector.addEventListener('change', (e) => {
      loadLocationPreset(e.target.value);
    });
  }

  /**
   * Load specific location preset
   */
  function loadLocationPreset(presetKey) {
    const loc = SOLAR_DATABASE[presetKey];
    if (!loc) return;

    state.selectedPresetKey = presetKey;
    state.location = {
      name: loc.name,
      country: loc.country,
      lat: loc.lat,
      lon: loc.lon,
      elevation: loc.elevation,
      tariff: loc.tariff,
      gridEmissionsFactor: loc.gridEmissionsFactor,
      ghiMonthly: [...loc.ghiMonthly],
      dniMonthly: [...loc.dniMonthly],
      dhiMonthly: [...loc.dhiMonthly],
      tempMonthly: [...loc.tempMonthly]
    };

    // Auto-update optimal tilt and azimuth for location
    const optTilt = Math.round(SolarMath.getOptimalTiltAngle(loc.lat));
    const optAz = SolarMath.getOptimalAzimuth(loc.lat);
    state.system.surfaceTilt = optTilt;
    state.system.surfaceAzimuth = optAz;

    // Update Input UI elements
    updateInputFieldsFromState();
    
    // Pan Map
    SolarMap.setMarkerPosition(loc.lat, loc.lon, 6);

    runCompleteSimulation();
  }

  /**
   * Handle Custom Coordinates Selected from Map or Inputs
   */
  function handleCustomCoordinates(lat, lon) {
    state.selectedPresetKey = 'custom';
    const optTilt = Math.round(SolarMath.getOptimalTiltAngle(lat));
    const optAz = SolarMath.getOptimalAzimuth(lat);

    // Find nearest database location or synthesize climate
    let synthesizedGHI = [];
    let synthesizedDNI = [];
    let synthesizedDHI = [];
    let synthesizedTemp = [];

    const absLat = Math.abs(lat);
    const baseGHI = Math.max(2.5, 7.5 - (absLat / 90) * 4.5);

    for (let m = 1; m <= 12; m++) {
      const repDay = SolarMath.getRepresentativeDay(m);
      const noonPos = SolarMath.calculateSolarPosition(lat, lon, repDay, 12);
      const clearSky = SolarMath.estimateClearSkyIrradiance(noonPos.zenithDeg, noonPos.elevationDeg);
      
      const seasonalFactor = Math.max(0.2, Math.sin(noonPos.elevationDeg * Math.PI / 180));
      const mGHI = Math.round((baseGHI * seasonalFactor + (clearSky.ghi / 250)) * 10) / 10;
      synthesizedGHI.push(mGHI);
      synthesizedDNI.push(Math.round(mGHI * 1.15 * 10) / 10);
      synthesizedDHI.push(Math.round(mGHI * 0.3 * 10) / 10);
      
      // Seasonal temp estimation
      const baseTemp = 28 - (absLat * 0.45);
      const tempDelta = (lat >= 0 ? 1 : -1) * 10 * Math.sin((m - 3) * Math.PI / 6);
      synthesizedTemp.push(Math.round((baseTemp + tempDelta) * 10) / 10);
    }

    state.location = {
      name: `Custom Location (${lat.toFixed(3)}°, ${lon.toFixed(3)}°)`,
      country: "Custom",
      lat: Math.round(lat * 10000) / 10000,
      lon: Math.round(lon * 10000) / 10000,
      elevation: 100,
      tariff: state.location.tariff || 0.18,
      gridEmissionsFactor: 0.40,
      ghiMonthly: synthesizedGHI,
      dniMonthly: synthesizedDNI,
      dhiMonthly: synthesizedDHI,
      tempMonthly: synthesizedTemp
    };

    state.system.surfaceTilt = optTilt;
    state.system.surfaceAzimuth = optAz;

    updateInputFieldsFromState();
    runCompleteSimulation();
  }

  /**
   * Initialize Leaflet Map
   */
  function initMapComponent() {
    SolarMap.initMap(
      'solar-map',
      state.location.lat,
      state.location.lon,
      (newLat, newLon) => {
        handleCustomCoordinates(newLat, newLon);
      }
    );
  }

  /**
   * Sync Form Controls to State and Attach Listeners
   */
  function initEventListeners() {
    // Tab switching
    document.querySelectorAll('.nav-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));

        tab.classList.add('active');
        const target = tab.getAttribute('data-tab');
        const content = document.getElementById(target);
        if (content) {
          content.classList.remove('hidden');
        }

        if (target === 'tab-solar-resource') {
          SolarMap.resizeMap();
        }
      });
    });

    // Capacity Slider / Number
    bindInput('input-capacity-kw', val => { state.system.targetCapacityKW = parseFloat(val); });
    bindInput('input-tilt-deg', val => { state.system.surfaceTilt = parseFloat(val); });
    bindInput('input-azimuth-deg', val => { state.system.surfaceAzimuth = parseFloat(val); });
    bindInput('select-module-type', val => { state.system.moduleTypeKey = val; });
    bindInput('select-tracking-type', val => { state.system.trackingType = val; });
    bindInput('input-albedo', val => { state.system.albedo = parseFloat(val); });

    // Battery inputs
    bindInput('checkbox-include-battery', (val, el) => { state.battery.includeBattery = el.checked; });
    bindInput('input-daily-demand-kwh', val => { state.battery.dailyConsumptionKWh = parseFloat(val); });
    bindInput('input-autonomy-days', val => { state.battery.autonomyDays = parseFloat(val); });
    bindInput('select-battery-type', val => { state.battery.batteryType = val; });

    // Financial inputs
    bindInput('input-tariff-rate', val => { state.location.tariff = parseFloat(val); });
    bindInput('input-cost-per-watt', val => { state.financial.costPerWattUSD = parseFloat(val); });
    bindInput('input-incentive-pct', val => { state.financial.incentivePercent = parseFloat(val); });
    bindInput('input-discount-rate', val => { state.financial.discountRate = parseFloat(val) / 100; });
    bindInput('input-self-consumption-pct', val => { state.financial.selfConsumptionRate = parseFloat(val) / 100; });

    // Diurnal & Sun Path Controls
    const monthSlider = document.getElementById('input-sim-month');
    if (monthSlider) {
      monthSlider.addEventListener('input', (e) => {
        state.currentSimMonth = parseInt(e.target.value);
        const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
        document.getElementById('display-sim-month').textContent = monthNames[state.currentSimMonth];
        updateHourlyVisuals();
      });
    }

    const hourSlider = document.getElementById('input-sim-hour');
    if (hourSlider) {
      hourSlider.addEventListener('input', (e) => {
        state.currentSunHour = parseFloat(e.target.value);
        const hr = Math.floor(state.currentSunHour);
        const min = Math.round((state.currentSunHour - hr) * 60);
        document.getElementById('display-sim-hour').textContent = `${String(hr).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
        updateSunPathVisuals();
      });
    }

    // Auto-optimize Tilt Button
    const btnOptTilt = document.getElementById('btn-optimize-tilt');
    if (btnOptTilt) {
      btnOptTilt.addEventListener('click', () => {
        const optTilt = Math.round(SolarMath.getOptimalTiltAngle(state.location.lat));
        const optAz = SolarMath.getOptimalAzimuth(state.location.lat);
        state.system.surfaceTilt = optTilt;
        state.system.surfaceAzimuth = optAz;
        updateInputFieldsFromState();
        runCompleteSimulation();
      });
    }

    // Print / Export Report Button
    const btnExport = document.getElementById('btn-export-report');
    if (btnExport) {
      btnExport.addEventListener('click', () => {
        window.print();
      });
    }

    // Live API Fetch Button
    const btnLiveApi = document.getElementById('btn-fetch-live-api');
    if (btnLiveApi) {
      btnLiveApi.addEventListener('click', fetchLiveOpenMeteoData);
    }
  }

  function bindInput(id, updateFn) {
    const el = document.getElementById(id);
    if (!el) return;
    const eventType = el.type === 'checkbox' ? 'change' : 'input';
    el.addEventListener(eventType, (e) => {
      updateFn(e.target.value, e.target);
      runCompleteSimulation();
    });
  }

  function updateInputFieldsFromState() {
    setVal('input-lat', state.location.lat);
    setVal('input-lon', state.location.lon);
    setVal('input-capacity-kw', state.system.targetCapacityKW);
    setVal('input-tilt-deg', state.system.surfaceTilt);
    setVal('input-azimuth-deg', state.system.surfaceAzimuth);
    setVal('select-module-type', state.system.moduleTypeKey);
    setVal('select-tracking-type', state.system.trackingType);
    setVal('input-tariff-rate', state.location.tariff);
    setVal('input-cost-per-watt', state.financial.costPerWattUSD);
    setVal('input-incentive-pct', state.financial.incentivePercent);
  }

  function setVal(id, val) {
    const el = document.getElementById(id);
    if (el) el.value = val;
  }

  /**
   * Fetch Real-time Solar Irradiance from Open-Meteo Solar API
   */
  async function fetchLiveOpenMeteoData() {
    const btn = document.getElementById('btn-fetch-live-api');
    const statusSpan = document.getElementById('api-status-msg');
    if (btn) btn.disabled = true;
    if (statusSpan) statusSpan.textContent = "Fetching live satellite solar data...";

    try {
      const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${state.location.lat}&longitude=${state.location.lon}&start_date=2023-01-01&end_date=2023-12-31&daily=shortwave_radiation_sum,temperature_2m_mean&timezone=auto`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("API request failed");
      const data = await res.json();

      if (data.daily && data.daily.shortwave_radiation_sum) {
        // Aggregate 365 daily values (MJ/m2) to 12 monthly kWh/m2/day
        // 1 MJ/m2 = 0.27778 kWh/m2
        const rads = data.daily.shortwave_radiation_sum;
        const temps = data.daily.temperature_2m_mean;
        const daysInMonths = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

        let curDay = 0;
        let newGHI = [];
        let newTemp = [];

        for (let m = 0; m < 12; m++) {
          const days = daysInMonths[m];
          let monthRadSum = 0;
          let monthTempSum = 0;
          for (let d = 0; d < days; d++) {
            monthRadSum += (rads[curDay] || 0) * 0.27778; // Convert MJ/m2 to kWh/m2
            monthTempSum += (temps[curDay] || 20);
            curDay++;
          }
          newGHI.push(Math.round((monthRadSum / days) * 10) / 10);
          newTemp.push(Math.round((monthTempSum / days) * 10) / 10);
        }

        state.location.ghiMonthly = newGHI;
        state.location.tempMonthly = newTemp;
        // Synthesize DNI/DHI proportionally
        state.location.dniMonthly = newGHI.map(g => Math.round(g * 1.18 * 10) / 10);
        state.location.dhiMonthly = newGHI.map(g => Math.round(g * 0.28 * 10) / 10);

        if (statusSpan) statusSpan.textContent = "Live solar data updated successfully!";
        runCompleteSimulation();
      }
    } catch (err) {
      console.error(err);
      if (statusSpan) statusSpan.textContent = "Could not fetch live API. Using built-in high accuracy model.";
    } finally {
      if (btn) btn.disabled = false;
      setTimeout(() => { if (statusSpan) statusSpan.textContent = ""; }, 4000);
    }
  }

  /**
   * Run Complete Physics Simulation & Financial Model
   */
  function runCompleteSimulation() {
    // 1. PV Sizing
    const sized = PVSimulation.sizeSystem({
      targetCapacityKW: state.system.targetCapacityKW,
      moduleTypeKey: state.system.moduleTypeKey,
      customWattage: state.system.customWattage,
      dcAcRatio: state.system.dcAcRatio
    });

    // 2. Battery Sizing
    let battery = null;
    let batteryCost = 0;
    if (state.battery.includeBattery) {
      battery = PVSimulation.sizeBatteryStorage({
        dailyConsumptionKWh: state.battery.dailyConsumptionKWh,
        nightFraction: state.battery.nightFraction,
        autonomyDays: state.battery.autonomyDays,
        batteryType: state.battery.batteryType
      });
      batteryCost = battery.estimatedCostUSD;
    }
    state.batteryResults = battery;

    // 3. PV Yield Simulation
    const simResults = PVSimulation.simulateSystem({
      locationData: state.location,
      systemConfig: sized,
      surfaceTilt: state.system.surfaceTilt,
      surfaceAzimuth: state.system.surfaceAzimuth,
      trackingType: state.system.trackingType,
      albedo: state.system.albedo,
      lossConfig: state.losses
    });
    state.simResults = simResults;

    // 4. Financial Viability
    const finResults = SolarFinancial.calculateFinancials({
      totalCapacityKW: sized.totalCapacityKW,
      annualGenerationKWh: simResults.annualGenerationKWh,
      electricityTariff: state.location.tariff,
      feedInTariff: state.financial.feedInTariff,
      selfConsumptionRate: state.financial.selfConsumptionRate,
      costPerWattUSD: state.financial.costPerWattUSD,
      batteryCostUSD: batteryCost,
      incentivePercent: state.financial.incentivePercent,
      annualOMPercent: state.financial.annualOMPercent,
      discountRate: state.financial.discountRate,
      tariffInflationRate: state.financial.tariffInflationRate,
      gridEmissionsFactor: state.location.gridEmissionsFactor
    });
    state.finResults = finResults;

    // 5. Update KPI Cards & UI
    updateKPICards(simResults, finResults, sized, battery);
    updateMonthlyChartsAndTables(simResults);
    updateHourlyVisuals();
    updateFinancialVisuals(finResults);
    updateComparisonVisuals(sized);
    updateReportView(simResults, finResults, sized, battery);
  }

  /**
   * Update KPI Summary Metric Cards
   */
  function updateKPICards(sim, fin, sized, battery) {
    setEl('kpi-annual-generation', `${sim.annualGenerationKWh.toLocaleString()} kWh`);
    setEl('kpi-specific-yield', `${sim.specificYield} kWh/kWp`);
    setEl('kpi-performance-ratio', `${sim.overallPR}%`);
    setEl('kpi-capacity-factor', `${sim.capacityFactor}%`);
    setEl('kpi-year1-savings', `$${fin.year1SavingsUSD.toLocaleString()}`);
    setEl('kpi-lcoe', `$${fin.lcoeUSD.toFixed(3)} / kWh`);
    setEl('kpi-payback-period', typeof fin.simplePaybackYear === 'number' ? `${fin.simplePaybackYear} Yrs` : fin.simplePaybackYear);
    setEl('kpi-npv', `$${fin.npvUSD.toLocaleString()}`);
    setEl('kpi-co2-avoided', `${fin.environmental.annualCO2AvoidedTons} tCO₂`);
    setEl('kpi-trees-planted', `${fin.environmental.equivalentTreesPlanted.toLocaleString()}`);

    // System summary panel
    setEl('summary-capacity', `${sized.totalCapacityKW} kWp`);
    setEl('summary-modules', `${sized.moduleCount} × ${sized.moduleWattage}W (${sized.moduleType.name})`);
    setEl('summary-inverter', `${sized.inverterCapacityKWac} kWac (DC/AC: ${sized.dcAcRatio})`);
    setEl('summary-area', `${sized.requiredAreaM2} m²`);
    setEl('summary-location-title', state.location.name);

    if (battery) {
      setEl('summary-battery', `${battery.nominalCapacityKWh} kWh (${battery.batterySpec.name})`);
    } else {
      setEl('summary-battery', 'None (Grid-tied only)');
    }
  }

  /**
   * Update 12-Month Charts and Detailed Table
   */
  function updateMonthlyChartsAndTables(sim) {
    SolarCharts.renderMonthlyChart('chart-monthly-generation', sim.monthlyResults);

    const tbody = document.getElementById('table-monthly-body');
    if (!tbody) return;

    tbody.innerHTML = '';
    sim.monthlyResults.forEach(row => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td class="font-medium">${row.month}</td>
        <td>${row.avgGhiDaily.toFixed(2)}</td>
        <td>${row.avgPoaDaily.toFixed(2)}</td>
        <td>${row.monthPoAKWhM2}</td>
        <td class="text-amber-400 font-bold">${row.monthGenerationKWh.toLocaleString()}</td>
        <td>${row.avgDailyGenKWh.toFixed(1)}</td>
        <td><span class="badge ${row.performanceRatio >= 78 ? 'badge-success' : 'badge-warning'}">${row.performanceRatio}%</span></td>
      `;
      tbody.appendChild(tr);
    });
  }

  /**
   * Update Hourly Irradiance Chart for Selected Month
   */
  function updateHourlyVisuals() {
    if (!state.simResults) return;
    const monthIdx = state.currentSimMonth;
    const hourlyData = state.simResults.hourlyProfilesByMonth[monthIdx];
    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    
    SolarCharts.renderHourlyChart('chart-hourly-profile', hourlyData, monthNames[monthIdx]);
    updateSunPathVisuals();
  }

  /**
   * Update 2D Sun Path Diagram
   */
  function updateSunPathVisuals() {
    const repDay = SolarMath.getRepresentativeDay(state.currentSimMonth + 1);
    SolarCharts.drawSunPathDiagram('canvas-sunpath', state.location.lat, state.location.lon, repDay, state.currentSunHour);

    // Update real-time instantaneous solar stats
    const livePos = SolarMath.calculateSolarPosition(state.location.lat, state.location.lon, repDay, state.currentSunHour);
    setEl('sun-pos-elevation', `${livePos.elevationDeg.toFixed(1)}°`);
    setEl('sun-pos-azimuth', `${livePos.azimuthDeg.toFixed(1)}°`);
    setEl('sun-pos-zenith', `${livePos.zenithDeg.toFixed(1)}°`);
    setEl('sun-pos-declination', `${livePos.declinationDeg.toFixed(1)}°`);
    setEl('sun-pos-eot', `${livePos.equationOfTime.toFixed(1)} min`);
    setEl('sun-pos-airmass', livePos.airMass > 0 ? livePos.airMass.toFixed(2) : 'N/A');
  }

  /**
   * Update Financial Visuals & 25-Year Cashflow Table
   */
  function updateFinancialVisuals(fin) {
    SolarCharts.renderCashflowChart('chart-cashflow-trajectory', fin.yearlyCashflows, fin.netInitialInvestment);

    const tbody = document.getElementById('table-cashflow-body');
    if (!tbody) return;

    tbody.innerHTML = '';
    // Show selective sample years (Year 1, 2, 3, 5, 10, 12, 15, 20, 25)
    const keyYears = [1, 2, 3, 5, 10, 12, 15, 20, 25];
    fin.yearlyCashflows.filter(y => keyYears.includes(y.year)).forEach(row => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td class="font-bold">Year ${row.year}</td>
        <td>${row.generationKWh.toLocaleString()}</td>
        <td>$${row.tariffUSD.toFixed(3)}</td>
        <td class="text-emerald-400 font-semibold">$${row.grossSavingsUSD.toLocaleString()}</td>
        <td class="text-rose-400">$${row.omCostUSD.toLocaleString()}</td>
        <td class="font-semibold">$${row.netCashflowUSD.toLocaleString()}</td>
        <td class="${row.cumulativeCashflowUSD >= 0 ? 'text-emerald-400 font-bold' : 'text-slate-400'}">$${row.cumulativeCashflowUSD.toLocaleString()}</td>
        <td class="text-indigo-300">$${row.discountedCumulativeUSD.toLocaleString()}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  /**
   * Update Scenario & Technology Comparison
   */
  function updateComparisonVisuals(sized) {
    // Simulate 4 comparison configurations:
    // 1. Fixed Tilt
    // 2. Single-Axis Tracker
    // 3. Dual-Axis Tracker
    // 4. TOPCon Bifacial on Tracker

    const optTilt = SolarMath.getOptimalTiltAngle(state.location.lat);
    const optAz = SolarMath.getOptimalAzimuth(state.location.lat);

    const simFixed = PVSimulation.simulateSystem({
      locationData: state.location,
      systemConfig: sized,
      surfaceTilt: optTilt,
      surfaceAzimuth: optAz,
      trackingType: 'fixed',
      albedo: state.system.albedo,
      lossConfig: state.losses
    });

    const sim1Axis = PVSimulation.simulateSystem({
      locationData: state.location,
      systemConfig: sized,
      surfaceTilt: optTilt,
      surfaceAzimuth: optAz,
      trackingType: 'single_axis',
      albedo: state.system.albedo,
      lossConfig: state.losses
    });

    const sim2Axis = PVSimulation.simulateSystem({
      locationData: state.location,
      systemConfig: sized,
      surfaceTilt: optTilt,
      surfaceAzimuth: optAz,
      trackingType: 'dual_axis',
      albedo: state.system.albedo,
      lossConfig: state.losses
    });

    // TOPCon Bifacial
    const bifacialSized = PVSimulation.sizeSystem({
      targetCapacityKW: sized.totalCapacityKW,
      moduleTypeKey: 'topcon_bifacial',
      dcAcRatio: sized.dcAcRatio
    });
    const simBifacial1Axis = PVSimulation.simulateSystem({
      locationData: state.location,
      systemConfig: bifacialSized,
      surfaceTilt: optTilt,
      surfaceAzimuth: optAz,
      trackingType: 'single_axis',
      albedo: 0.25,
      lossConfig: state.losses
    });

    const comparisonData = [
      { label: 'Fixed Optimal Tilt', annualGenKWh: simFixed.annualGenerationKWh, specificYield: simFixed.specificYield, pr: simFixed.overallPR },
      { label: '1-Axis Horizontal Tracker', annualGenKWh: sim1Axis.annualGenerationKWh, specificYield: sim1Axis.specificYield, pr: sim1Axis.overallPR },
      { label: 'Dual-Axis Full Tracker', annualGenKWh: sim2Axis.annualGenerationKWh, specificYield: sim2Axis.specificYield, pr: sim2Axis.overallPR },
      { label: 'TOPCon Bifacial + 1-Axis', annualGenKWh: simBifacial1Axis.annualGenerationKWh, specificYield: simBifacial1Axis.specificYield, pr: simBifacial1Axis.overallPR }
    ];

    SolarCharts.renderComparisonChart('chart-comparison-scenarios', comparisonData);

    const tbody = document.getElementById('table-comparison-body');
    if (!tbody) return;
    tbody.innerHTML = '';
    const baseGen = simFixed.annualGenerationKWh;
    comparisonData.forEach(item => {
      const gainPct = baseGen > 0 ? ((item.annualGenKWh - baseGen) / baseGen * 100).toFixed(1) : 0;
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td class="font-bold">${item.label}</td>
        <td class="text-amber-400 font-bold">${item.annualGenKWh.toLocaleString()} kWh</td>
        <td>${item.specificYield} kWh/kWp</td>
        <td>${item.pr}%</td>
        <td><span class="badge ${parseFloat(gainPct) > 0 ? 'badge-success' : 'badge-neutral'}">${parseFloat(gainPct) > 0 ? '+' : ''}${gainPct}%</span></td>
      `;
      tbody.appendChild(tr);
    });
  }

  /**
   * Update Report Tab View
   */
  function updateReportView(sim, fin, sized, battery) {
    setEl('report-proj-location', state.location.name);
    setEl('report-proj-capacity', `${sized.totalCapacityKW} kWp DC / ${sized.inverterCapacityKWac} kWac`);
    setEl('report-proj-yield', `${sim.annualGenerationKWh.toLocaleString()} kWh/year`);
    setEl('report-proj-lcoe', `$${fin.lcoeUSD.toFixed(3)} / kWh`);
    setEl('report-proj-payback', `${fin.simplePaybackYear} Years`);
    setEl('report-proj-npv', `$${fin.npvUSD.toLocaleString()}`);
    setEl('report-proj-capex', `$${fin.grossSystemCapex.toLocaleString()} (Net: $${fin.netInitialInvestment.toLocaleString()})`);
    setEl('report-proj-co2', `${fin.environmental.annualCO2AvoidedTons} tCO₂/yr (${fin.environmental.lifetimeCO2AvoidedTons} tCO₂ 25-yr)`);
    setEl('report-proj-trees', `${fin.environmental.equivalentTreesPlanted.toLocaleString()} Trees`);
  }

  function setEl(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }
});
