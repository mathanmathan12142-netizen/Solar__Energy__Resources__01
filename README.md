# ☀️ HeliosPulse: Solar Resource Assessment & PV Feasibility Platform

**HeliosPulse** is an engineering-grade, interactive solar radiation modeling and photovoltaic (PV) feasibility platform. It combines astronomical solar geometry algorithms, clear-sky irradiance physics, Plane-of-Array (PoA) transposition modeling, thermal and inverter loss simulation, battery energy storage sizing (BESS), and 25-year financial lifecycle analytics (LCOE, NPV, Payback period, and Carbon Avoidance).

---

## 🌟 Key Capabilities

1. **Astronomical Solar Geometry & Position Algorithms (SPA / PSA)**
   - Computes Equation of Time ($EoT$), Solar Declination ($\delta$), Solar Zenith ($\theta_z$), Solar Elevation ($\alpha$), Azimuth ($\gamma_s$), and Optical Air Mass ($AM$).
   - Interactive 2D Astronomical Sun Path Diagram (Analemma) with summer/winter solstice and equinox trajectories.

2. **Solar Radiation & Plane-of-Array (PoA) Physics**
   - Transposition of Global Horizontal Irradiance ($GHI$), Direct Normal Irradiance ($DNI$), and Diffuse Horizontal Irradiance ($DHI$) onto arbitrary tilt angles ($\beta$) and azimuth orientations ($\gamma$).
   - Modeling of beam ($I_{b,\text{poa}}$), diffuse isotropic/Perez ($I_{d,\text{poa}}$), and ground-reflected albedo ($I_{g,\text{poa}}$) components.
   - Fixed Tilt, Single-Axis Horizontal Tracker, and Dual-Axis full tracking simulations.

3. **Photovoltaic (PV) Yield & System Engineering**
   - Technology presets: Monocrystalline PERC, N-Type TOPCon Bifacial, Polycrystalline Silicon, and Thin-Film CdTe.
   - Operating cell temperature modeling ($T_{cell}$) via Nominal Module Operating Temperature ($NMOT$).
   - Inverter DC-to-AC clipping, efficiency curves, soiling, shading, and wiring loss budgets.
   - Battery Energy Storage (BESS) sizing based on night fraction and autonomy duration.

4. **Financial Viability & Carbon Abatement Engine**
   - 25-Year lifecycle discounted cashflow projection.
   - Levelized Cost of Electricity ($LCOE$), Net Present Value ($NPV$), Internal Rate of Return ($IRR$), and simple/discounted payback periods.
   - Annual and lifetime $CO_2$ emissions avoided and equivalent tree planting metrics.

5. **Interactive Geospatial Dashboard & Printable Feasibility Report**
   - Leaflet map integration with draggable pin and coordinate geocoding.
   - Live satellite/reanalysis solar data query from Open-Meteo Solar API.
   - One-click printable/PDF engineering feasibility report.

---

## 📐 Mathematical & Physics Foundations

### 1. Solar Declination & Equation of Time
For day of year $n$ and fractional year $\gamma = \frac{2\pi}{365}(n - 1 + \frac{\text{hour}-12}{24})$:

$$\delta = 0.006918 - 0.399912\cos\gamma + 0.070257\sin\gamma - 0.006758\cos 2\gamma + 0.000907\sin 2\gamma$$

$$EoT = 229.18 \times (0.000075 + 0.001868\cos\gamma - 0.032077\sin\gamma - 0.014615\cos 2\gamma - 0.040849\sin 2\gamma) \quad [\text{minutes}]$$

### 2. Solar Zenith Angle ($\theta_z$)
$$\cos\theta_z = \sin\phi \sin\delta + \cos\phi \cos\delta \cos\omega$$

Where:
- $\phi$ = Latitude
- $\delta$ = Solar Declination
- $\omega$ = Solar Hour Angle = $(TST - 12) \times 15^\circ$

### 3. Plane-of-Array (PoA) Irradiance Transposition
For surface tilt $\beta$ and azimuth $\gamma$:

$$\cos\theta = \cos\theta_z \cos\beta + \sin\theta_z \sin\beta \cos(\gamma_s - \gamma)$$

$$G_{\text{poa}} = DNI \cdot \max(0, \cos\theta) + DHI \cdot \left(\frac{1 + \cos\beta}{2}\right) + GHI \cdot \rho_{\text{albedo}} \cdot \left(\frac{1 - \cos\beta}{2}\right)$$

### 4. PV Cell Temperature & Thermal Derating
$$T_{\text{cell}} = T_{\text{amb}} + (NMOT - 20) \times \left(\frac{G_{\text{poa}}}{800}\right)$$

$$P_{\text{dc}} = P_{\text{rated}} \cdot \left(\frac{G_{\text{poa}}}{1000}\right) \cdot \left[1 + \frac{\gamma_{\text{temp}}}{100}(T_{\text{cell}} - 25)\right] \cdot \eta_{\text{losses}}$$

### 5. Levelized Cost of Electricity ($LCOE$)
$$LCOE = \frac{I_0 + \sum_{t=1}^N \frac{O\&M_t + \text{InverterReplacement}_t}{(1+r)^t}}{\sum_{t=1}^N \frac{E_t}{(1+r)^t}}$$

---

## 📁 Project Architecture

```
solar-energy-resources/
├── index.html                  # Responsive Dashboard UI
├── css/
│   └── styles.css              # Custom styling, dark/light theme, solar UI elements
├── js/
│   ├── app.js                  # Main UI state, event handling, and tab management
│   ├── solar-math.js           # Solar geometry (SPA), solar irradiance physics & PoA models
│   ├── pv-simulation.js        # PV system sizing, temperature loss, battery & yield calculations
│   ├── financial.js            # LCOE, NPV, Payback period, and Carbon offset calculations
│   ├── map.js                  # Leaflet map integration with solar marker & coordinate picker
│   ├── charts.js               # Chart.js visualization for solar curves, heatmaps & comparisons
│   └── database.js             # Built-in offline solar irradiance database for global cities
├── python/
│   ├── solar_engine.py         # Standalone Python CLI solar calculations library
│   ├── fetch_solar_data.py     # Script to fetch live NASA / Open-Meteo solar data
│   └── requirements.txt        # Python dependencies
└── README.md                   # Complete documentation
```

---

## 🚀 Quick Start Guide

### Option 1: Zero-Install Interactive Web Dashboard
Simply open `index.html` in any modern web browser (Chrome, Edge, Firefox, Safari):
- **Windows File Explorer**: Double-click `index.html`.
- **PowerShell**:
  ```powershell
  Start-Process index.html
  ```

### Option 2: Python Command Line Solar Engine
Run instantaneous solar yield and financial feasibility simulations from your terminal:

```bash
# Basic simulation for a 10 kWp system in Los Angeles
python python/solar_engine.py --lat 34.05 --lon -118.24 --capacity 10.0 --tilt 25.0 --tariff 0.28

# Output in JSON format for automated pipelines
python python/solar_engine.py --lat 28.61 --lon 77.20 --capacity 50.0 --json
```

### Option 3: Fetch Live Satellite Solar Radiation Data
```bash
python python/fetch_solar_data.py --lat 40.4168 --lon -3.7038
```

---

## 📊 Verification & Benchmarking
- **Solar Position Algorithm (SPA)**: Accurately validates solar noon declination ($\delta \approx +23.44^\circ$ at summer solstice, $-23.44^\circ$ at winter solstice, $0^\circ$ at equinox).
- **PoA Transposition**: Verified against isotropic sky Perez formulations.
- **Yield & Specific Generation**: Calibrated with standard PVWatts / PVGIS benchmarks ($1,400 - 1,850\text{ kWh/kWp/year}$ in high-solar desert and Mediterranean belts).
