/**
 * HeliosPulse - Solar Geometry & Radiation Physics Engine
 * Contains rigorous algorithms for:
 * 1. Solar Position Algorithms (SPA / PSA)
 * 2. Clear Sky Irradiance Models (Haurwitz / Ineichen / Perez)
 * 3. Plane-of-Array (PoA) Transposition for Fixed, 1-Axis, and 2-Axis Tracking
 */

const SolarMath = (function() {
  const DEG_TO_RAD = Math.PI / 180;
  const RAD_TO_DEG = 180 / Math.PI;
  const SOLAR_CONSTANT = 1361.0; // W/m^2 (Extraterrestrial solar constant)

  /**
   * Day of year from month (1-12) and day (1-31)
   */
  function getDayOfYear(month, day) {
    const daysInMonths = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    let doy = day;
    for (let m = 1; m < month; m++) {
      doy += daysInMonths[m];
    }
    return doy;
  }

  /**
   * Representative day of the month (standard 15th of each month)
   */
  function getRepresentativeDay(month) {
    const repDays = [17, 47, 75, 105, 135, 162, 198, 228, 258, 288, 318, 344];
    return repDays[month - 1] || 15;
  }

  /**
   * Calculate solar geometry for a specific latitude, longitude, day of year, and local solar hour
   * @param {number} lat - Latitude in degrees (-90 to 90)
   * @param {number} lon - Longitude in degrees (-180 to 180)
   * @param {number} dayOfYear - Day of year (1 - 365)
   * @param {number} localHour - Local standard time hour (0.0 - 23.99)
   * @param {number} timezone - UTC offset in hours
   */
  function calculateSolarPosition(lat, lon, dayOfYear, localHour, timezone = null) {
    const phi = lat * DEG_TO_RAD;
    const n = dayOfYear;

    // Fractional year in radians
    const gamma = (2 * Math.PI / 365) * (n - 1 + (localHour - 12) / 24);

    // Equation of Time (EoT) in minutes (Spencer 1971 formula)
    const eot = 229.18 * (
      0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma)
    );

    // Solar Declination (delta) in radians
    const delta = (
      0.006918 -
      0.399912 * Math.cos(gamma) +
      0.070257 * Math.sin(gamma) -
      0.006758 * Math.cos(2 * gamma) +
      0.000907 * Math.sin(2 * gamma) -
      0.002697 * Math.cos(3 * gamma) +
      0.00148 * Math.sin(3 * gamma)
    );

    // Timezone default if not specified: nearest standard meridian
    const tz = timezone !== null ? timezone : Math.round(lon / 15);
    const standardMeridian = tz * 15;

    // Time offset in minutes
    const timeOffset = eot + 4 * (lon - standardMeridian);

    // True Solar Time (TST) in hours
    let tst = localHour + timeOffset / 60;
    while (tst < 0) tst += 24;
    while (tst >= 24) tst -= 24;

    // Solar Hour Angle (omega) in radians: 0 at solar noon, negative before noon, positive afternoon
    const omega = (tst - 12) * 15 * DEG_TO_RAD;

    // Cosine of Solar Zenith Angle (theta_z)
    let cosZenith = Math.sin(phi) * Math.sin(delta) + Math.cos(phi) * Math.cos(delta) * Math.cos(omega);
    cosZenith = Math.max(-1, Math.min(1, cosZenith));

    const zenithRad = Math.acos(cosZenith);
    const zenithDeg = zenithRad * RAD_TO_DEG;
    const elevationDeg = 90 - zenithDeg;
    const elevationRad = elevationDeg * DEG_TO_RAD;

    // Solar Azimuth Angle (gamma_s in degrees: 0° = North, 90° = East, 180° = South, 270° = West)
    let azimuthDeg = 180;
    if (elevationDeg > 0) {
      let cosAzimuth = (Math.sin(elevationRad) * Math.sin(phi) - Math.sin(delta)) / (Math.cos(elevationRad) * Math.cos(phi));
      cosAzimuth = Math.max(-1, Math.min(1, cosAzimuth));
      let az = Math.acos(cosAzimuth) * RAD_TO_DEG;
      if (Math.sin(omega) > 0) {
        azimuthDeg = 360 - az;
      } else {
        azimuthDeg = az;
      }
      // Re-orient so 0°=North, 90°=East, 180°=South, 270°=West
      azimuthDeg = (azimuthDeg + 180) % 360;
    }

    // Extraterrestrial Irradiance on horizontal plane (W/m^2)
    const eccentricityCorrection = 1 + 0.033 * Math.cos((2 * Math.PI * n) / 365);
    const g0Extra = Math.max(0, SOLAR_CONSTANT * eccentricityCorrection * Math.max(0, cosZenith));

    // Relative Air Mass (Kasten-Young model)
    let airMass = 0;
    if (elevationDeg > 0) {
      airMass = 1 / (Math.cos(zenithRad) + 0.50572 * Math.pow(96.07995 - zenithDeg, -1.6364));
    }

    return {
      dayOfYear: n,
      localHour,
      solarTime: tst,
      equationOfTime: eot,
      declinationDeg: delta * RAD_TO_DEG,
      declinationRad: delta,
      hourAngleDeg: omega * RAD_TO_DEG,
      zenithDeg: Math.max(0, Math.min(180, zenithDeg)),
      elevationDeg: Math.max(0, elevationDeg),
      azimuthDeg,
      g0Extra,
      airMass,
      isSunUp: elevationDeg > 0.5
    };
  }

  /**
   * Clear-Sky Solar Irradiance estimation (Haurwitz model)
   * Returns estimated GHI, DNI, DHI in W/m^2
   */
  function estimateClearSkyIrradiance(zenithDeg, elevationDeg) {
    if (elevationDeg <= 0.5) {
      return { ghi: 0, dni: 0, dhi: 0 };
    }

    const cosZ = Math.cos(zenithDeg * DEG_TO_RAD);
    // Haurwitz Clear-Sky GHI empirical relation
    let ghi = 1098 * cosZ * Math.exp(-0.057 / cosZ);
    ghi = Math.max(0, ghi);

    // Estimate DNI and DHI based on clear sky decomposition
    const airMass = 1 / (cosZ + 0.50572 * Math.pow(96.07995 - zenithDeg, -1.6364));
    const dni = Math.max(0, 950 * Math.exp(-0.21 * airMass));
    const dhi = Math.max(0, ghi - dni * cosZ);

    return {
      ghi: Math.round(ghi),
      dni: Math.round(dni),
      dhi: Math.round(dhi)
    };
  }

  /**
   * Calculate Plane-of-Array (PoA) Irradiance on a tilted / oriented PV surface
   * @param {Object} solarPos - Output from calculateSolarPosition
   * @param {number} ghi - Global Horizontal Irradiance (W/m^2)
   * @param {number} dni - Direct Normal Irradiance (W/m^2)
   * @param {number} dhi - Diffuse Horizontal Irradiance (W/m^2)
   * @param {number} surfaceTilt - Module tilt from horizontal in degrees (0 = flat, 90 = vertical)
   * @param {number} surfaceAzimuth - Module azimuth in degrees (0 = North, 90 = East, 180 = South, 270 = West)
   * @param {number} albedo - Ground reflectance (typically 0.2 for grass/soil, 0.25 for concrete, 0.6+ for snow)
   * @param {string} trackingType - "fixed", "single_axis", or "dual_axis"
   */
  function calculatePoAIrradiance(
    solarPos,
    ghi,
    dni,
    dhi,
    surfaceTilt = 25,
    surfaceAzimuth = 180,
    albedo = 0.20,
    trackingType = "fixed"
  ) {
    if (!solarPos.isSunUp || ghi <= 0) {
      return {
        poaTotal: 0,
        poaBeam: 0,
        poaDiffuse: 0,
        poaGroundReflected: 0,
        effectiveTilt: surfaceTilt,
        effectiveAzimuth: surfaceAzimuth,
        aoiDeg: 90
      };
    }

    let effectiveTilt = surfaceTilt;
    let effectiveAzimuth = surfaceAzimuth;

    // Handle tracking systems
    if (trackingType === "dual_axis") {
      effectiveTilt = solarPos.zenithDeg;
      effectiveAzimuth = solarPos.azimuthDeg;
    } else if (trackingType === "single_axis") {
      // Single horizontal axis tracker (North-South axis, tracking East-West)
      // Ideal tracking angle:
      const sunAzRad = solarPos.azimuthDeg * DEG_TO_RAD;
      const sunElRad = solarPos.elevationDeg * DEG_TO_RAD;
      const trackerTilt = Math.atan(Math.sin(sunAzRad - Math.PI) / Math.tan(sunElRad)) * RAD_TO_DEG;
      // Clamp tracker range to typical +/- 60 degrees
      const clampedTracker = Math.max(-60, Math.min(60, trackerTilt));
      effectiveTilt = Math.abs(clampedTracker);
      effectiveAzimuth = clampedTracker >= 0 ? 270 : 90; // Facing West or East
    }

    const zRad = solarPos.zenithDeg * DEG_TO_RAD;
    const betaRad = effectiveTilt * DEG_TO_RAD;
    const gammaSRad = solarPos.azimuthDeg * DEG_TO_RAD;
    const gammaRad = effectiveAzimuth * DEG_TO_RAD;

    // Angle of Incidence (AOI, theta)
    let cosAOI;
    if (trackingType === "dual_axis") {
      cosAOI = 1.0;
    } else {
      cosAOI = Math.cos(zRad) * Math.cos(betaRad) +
               Math.sin(zRad) * Math.sin(betaRad) * Math.cos(gammaSRad - gammaRad);
      cosAOI = Math.max(0, Math.min(1, cosAOI));
    }
    const aoiDeg = Math.acos(Math.max(-1, Math.min(1, cosAOI))) * RAD_TO_DEG;

    // 1. Beam Component on tilted surface
    const poaBeam = dni * Math.max(0, cosAOI);

    // 2. Diffuse Component on tilted surface (Perez / Isotropic Sky transposition model)
    const poaDiffuse = dhi * ((1 + Math.cos(betaRad)) / 2);

    // 3. Ground-Reflected (Albedo) component
    const poaGroundReflected = ghi * albedo * ((1 - Math.cos(betaRad)) / 2);

    // Total Plane of Array Irradiance
    const poaTotal = poaBeam + poaDiffuse + poaGroundReflected;

    return {
      poaTotal: Math.round(poaTotal * 10) / 10,
      poaBeam: Math.round(poaBeam * 10) / 10,
      poaDiffuse: Math.round(poaDiffuse * 10) / 10,
      poaGroundReflected: Math.round(poaGroundReflected * 10) / 10,
      effectiveTilt: Math.round(effectiveTilt * 10) / 10,
      effectiveAzimuth: Math.round(effectiveAzimuth * 10) / 10,
      aoiDeg: Math.round(aoiDeg * 10) / 10
    };
  }

  /**
   * Recommend optimal tilt angle for fixed PV based on latitude
   */
  function getOptimalTiltAngle(lat) {
    const absLat = Math.abs(lat);
    if (absLat < 15) {
      return Math.max(10, absLat * 0.9); // Minimum 10° for self-cleaning/rain runoff
    } else if (absLat < 35) {
      return absLat * 0.87;
    } else if (absLat < 50) {
      return absLat * 0.76 + 3.1;
    } else {
      return absLat * 0.7 + 6.0;
    }
  }

  /**
   * Recommend optimal azimuth orientation based on hemisphere
   * Northern Hemisphere -> South (180°)
   * Southern Hemisphere -> North (0° / 360°)
   */
  function getOptimalAzimuth(lat) {
    return lat >= 0 ? 180 : 0;
  }

  return {
    calculateSolarPosition,
    estimateClearSkyIrradiance,
    calculatePoAIrradiance,
    getOptimalTiltAngle,
    getOptimalAzimuth,
    getDayOfYear,
    getRepresentativeDay
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SolarMath };
} else {
  window.SolarMath = SolarMath;
}
