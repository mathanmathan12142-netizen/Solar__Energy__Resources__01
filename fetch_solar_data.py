#!/usr/bin/env python3
"""
Utility script to fetch solar irradiance (GHI, DNI, DHI) and weather
from Open-Meteo or NASA POWER APIs for any coordinates.
"""

import sys
import json
import argparse
try:
    import urllib.request
    import urllib.parse
except ImportError:
    pass

def fetch_open_meteo_solar(lat, lon):
    url = f"https://archive-api.open-meteo.com/v1/archive?latitude={lat}&longitude={lon}&start_date=2023-01-01&end_date=2023-12-31&daily=shortwave_radiation_sum,temperature_2m_mean&timezone=auto"
    print(f"Fetching solar resource data for Lat: {lat}, Lon: {lon} from Open-Meteo...")
    
    req = urllib.request.Request(url, headers={'User-Agent': 'HeliosPulse-SolarEngine/1.0'})
    with urllib.request.urlopen(req) as response:
        if response.status == 200:
            data = json.loads(response.read().decode())
            rads = data.get("daily", {}).get("shortwave_radiation_sum", [])
            temps = data.get("daily", {}).get("temperature_2m_mean", [])
            
            days_in_months = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
            month_names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
            
            cur_day = 0
            monthly_summary = []
            for m in range(12):
                days = days_in_months[m]
                m_rad = sum(rads[cur_day:cur_day+days]) * 0.27778  # MJ/m2 to kWh/m2
                m_temp = sum(temps[cur_day:cur_day+days]) / days if days > 0 else 20
                cur_day += days
                monthly_summary.append({
                    "month": month_names[m],
                    "ghi_kwh_m2_day": round(m_rad / days, 2),
                    "temp_c": round(m_temp, 1)
                })
            
            print("\nMonthly Solar Resource Summary:")
            print("-" * 40)
            print(f"{'Month':<8} {'GHI (kWh/m2/day)':<20} {'Temp (°C)':<10}")
            print("-" * 40)
            for item in monthly_summary:
                print(f"{item['month']:<8} {item['ghi_kwh_m2_day']:<20} {item['temp_c']:<10}")
            print("-" * 40)
            return monthly_summary
        else:
            print(f"Error fetching data: HTTP {response.status}")

def main():
    parser = argparse.ArgumentParser(description="Fetch solar irradiance data")
    parser.add_argument("--lat", type=float, default=34.0522, help="Latitude")
    parser.add_argument("--lon", type=float, default=-118.2437, help="Longitude")
    args = parser.parse_args()
    fetch_open_meteo_solar(args.lat, args.lon)

if __name__ == "__main__":
    main()
