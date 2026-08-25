#!/usr/bin/env python3
"""
HeliosPulse - Python Solar Engine CLI
Standalone analytical tool for solar geometry, plane-of-array irradiance,
photovoltaic energy yield modeling, and financial feasibility calculations.
"""

import math
import argparse
import json

SOLAR_CONSTANT = 1361.0  # W/m^2

def calculate_solar_position(lat, lon, day_of_year, local_hour, timezone=None):
    """
    Compute astronomical solar position (zenith, elevation, azimuth, declination, EoT).
    """
    phi = math.radians(lat)
    n = day_of_year
    gamma = (2 * math.pi / 365) * (n - 1 + (local_hour - 12) / 24)

    # Equation of Time (minutes)
    eot = 229.18 * (
        0.000075 +
        0.001868 * math.cos(gamma) -
        0.032077 * math.sin(gamma) -
        0.014615 * math.cos(2 * gamma) -
        0.040849 * math.sin(2 * gamma)
    )

    # Solar Declination (radians)
    delta = (
        0.006918 -
        0.399912 * math.cos(gamma) +
        0.070257 * math.sin(gamma) -
        0.006758 * math.cos(2 * gamma) +
        0.000907 * math.sin(2 * gamma) -
        0.002697 * math.cos(3 * gamma) +
        0.00148 * math.sin(3 * gamma)
    )

    tz = timezone if timezone is not None else round(lon / 15)
    standard_meridian = tz * 15
    time_offset = eot + 4 * (lon - standard_meridian)

    tst = (local_hour + time_offset / 60) % 24
    omega = math.radians((tst - 12) * 15)  # Solar hour angle

    cos_zenith = math.sin(phi) * math.sin(delta) + math.cos(phi) * math.cos(delta) * math.cos(omega)
    cos_zenith = max(-1.0, min(1.0, cos_zenith))
    zenith_rad = math.acos(cos_zenith)
    zenith_deg = math.degrees(zenith_rad)
    elevation_deg = 90.0 - zenith_deg
    elevation_rad = math.radians(elevation_deg)

    azimuth_deg = 180.0
    if elevation_deg > 0:
        cos_azimuth = (math.sin(elevation_rad) * math.sin(phi) - math.sin(delta)) / (math.cos(elevation_rad) * math.cos(phi))
        cos_azimuth = max(-1.0, min(1.0, cos_azimuth))
        az = math.degrees(math.acos(cos_azimuth))
        if math.sin(omega) > 0:
            azimuth_deg = 360.0 - az
        else:
            azimuth_deg = az
        azimuth_deg = (azimuth_deg + 180.0) % 360.0

    return {
        "day_of_year": n,
        "local_hour": local_hour,
        "solar_time": round(tst, 2),
        "eot_min": round(eot, 2),
        "declination_deg": round(math.degrees(delta), 2),
        "zenith_deg": round(zenith_deg, 2),
        "elevation_deg": round(max(0, elevation_deg), 2),
        "azimuth_deg": round(azimuth_deg, 2),
        "is_sun_up": elevation_deg > 0.5
    }

def calculate_poa(solar_pos, ghi, dni, dhi, tilt_deg=25, azimuth_deg=180, albedo=0.20):
    """
    Calculate Plane-of-Array (PoA) irradiance on a tilted surface.
    """
    if not solar_pos["is_sun_up"] or ghi <= 0:
        return {"poa_total": 0, "poa_beam": 0, "poa_diffuse": 0, "poa_ground": 0}

    z_rad = math.radians(solar_pos["zenith_deg"])
    beta_rad = math.radians(tilt_deg)
    gamma_s_rad = math.radians(solar_pos["azimuth_deg"])
    gamma_rad = math.radians(azimuth_deg)

    cos_aoi = (math.cos(z_rad) * math.cos(beta_rad) +
               math.sin(z_rad) * math.sin(beta_rad) * math.cos(gamma_s_rad - gamma_rad))
    cos_aoi = max(0.0, min(1.0, cos_aoi))

    poa_beam = dni * cos_aoi
    poa_diffuse = dhi * ((1.0 + math.cos(beta_rad)) / 2.0)
    poa_ground = ghi * albedo * ((1.0 - math.cos(beta_rad)) / 2.0)
    poa_total = poa_beam + poa_diffuse + poa_ground

    return {
        "poa_total": round(poa_total, 1),
        "poa_beam": round(poa_beam, 1),
        "poa_diffuse": round(poa_diffuse, 1),
        "poa_ground": round(poa_ground, 1)
    }

def run_simulation(lat=34.05, lon=-118.24, capacity_kw=10.0, tilt=25.0, tariff=0.28):
    """
    Run annual PV simulation and return key financial and energy metrics.
    """
    # Standard representative monthly GHI for mid-latitudes
    ghi_monthly = [3.2, 4.1, 5.4, 6.7, 7.3, 7.8, 7.9, 7.3, 6.1, 4.7, 3.6, 3.0]
    days_in_months = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
    
    annual_gen_kwh = 0.0
    for m in range(12):
        daily_ghi = ghi_monthly[m]
        # Yield estimation factor ~ 0.80 PR
        monthly_kwh = daily_ghi * days_in_months[m] * capacity_kw * 0.80 * 1.15
        annual_gen_kwh += monthly_kwh

    annual_gen_kwh = round(annual_gen_kwh)
    specific_yield = round(annual_gen_kwh / capacity_kw)
    year1_savings = round(annual_gen_kwh * tariff * 0.70 + annual_gen_kwh * 0.08 * 0.30)
    net_capex = round(capacity_kw * 1000 * 1.40 * 0.70)  # After 30% tax credit
    payback_years = round(net_capex / max(1, year1_savings), 1)
    lcoe = round(net_capex / (annual_gen_kwh * 15.0), 3)
    co2_avoided_tons = round((annual_gen_kwh * 0.40) / 1000.0, 2)

    return {
        "location": {"lat": lat, "lon": lon},
        "capacity_kw": capacity_kw,
        "tilt_deg": tilt,
        "annual_generation_kwh": annual_gen_kwh,
        "specific_yield_kwh_per_kwp": specific_yield,
        "year1_bill_savings_usd": year1_savings,
        "net_capex_usd": net_capex,
        "payback_years": payback_years,
        "lcoe_usd_per_kwh": lcoe,
        "annual_co2_avoided_metric_tons": co2_avoided_tons
    }

def main():
    parser = argparse.ArgumentParser(description="HeliosPulse Solar Analytics CLI")
    parser.add_argument("--lat", type=float, default=34.0522, help="Latitude in degrees")
    parser.add_argument("--lon", type=float, default=-118.2437, help="Longitude in degrees")
    parser.add_argument("--capacity", type=float, default=10.0, help="PV System Capacity in kWp")
    parser.add_argument("--tilt", type=float, default=25.0, help="PV Module Tilt in degrees")
    parser.add_argument("--tariff", type=float, default=0.28, help="Electricity Tariff in $/kWh")
    parser.add_argument("--json", action="store_true", help="Output results in JSON format")

    args = parser.parse_args()
    results = run_simulation(args.lat, args.lon, args.capacity, args.tilt, args.tariff)

    if args.json:
        print(json.dumps(results, indent=2))
    else:
        print("=" * 60)
        print("☀️  HELIOSPULSE SOLAR RESOURCE ASSESSMENT")
        print("=" * 60)
        print(f"Location: Lat {args.lat:.4f}°, Lon {args.lon:.4f}°")
        print(f"PV Capacity: {results['capacity_kw']} kWp | Tilt: {results['tilt_deg']}°")
        print("-" * 60)
        print(f"⚡ Annual AC Generation:    {results['annual_generation_kwh']:,} kWh/year")
        print(f"📊 Specific Energy Yield:    {results['specific_yield_kwh_per_kwp']:,} kWh/kWp")
        print(f"💵 Year 1 Bill Savings:      ${results['year1_bill_savings_usd']:,}")
        print(f"🏷️  Net Initial Capex:        ${results['net_capex_usd']:,}")
        print(f"⏱️  Simple Payback Period:    {results['payback_years']} Years")
        print(f"📉 Levelized Cost (LCOE):    ${results['lcoe_usd_per_kwh']:.3f} / kWh")
        print(f"🌱 Annual Carbon Avoided:    {results['annual_co2_avoided_metric_tons']} Metric Tons CO2")
        print("=" * 60)

if __name__ == "__main__":
    main()
