/**
 * HeliosPulse - Interactive Charts & Sun Path Visualizer
 * Powered by Chart.js and HTML5 Canvas Sun Path Diagram
 */

const SolarCharts = (function() {
  let monthlyChartInstance = null;
  let hourlyChartInstance = null;
  let cashflowChartInstance = null;
  let comparisonChartInstance = null;

  /**
   * Render or update the 12-month generation & irradiance chart
   */
  function renderMonthlyChart(canvasId, monthlyResults) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;

    const labels = monthlyResults.map(m => m.month);
    const genData = monthlyResults.map(m => m.monthGenerationKWh);
    const poaData = monthlyResults.map(m => m.monthPoAKWhM2);

    if (monthlyChartInstance) {
      monthlyChartInstance.destroy();
    }

    monthlyChartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Solar AC Generation (kWh)',
            data: genData,
            backgroundColor: 'rgba(245, 158, 11, 0.75)',
            borderColor: 'rgba(245, 158, 11, 1)',
            borderWidth: 1.5,
            borderRadius: 6,
            yAxisID: 'y'
          },
          {
            label: 'Plane of Array Irradiance (kWh/m²)',
            data: poaData,
            type: 'line',
            borderColor: '#38bdf8',
            backgroundColor: 'rgba(56, 189, 248, 0.15)',
            borderWidth: 2.5,
            pointBackgroundColor: '#0284c7',
            pointRadius: 4,
            tension: 0.35,
            yAxisID: 'y1'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'index',
          intersect: false
        },
        plugins: {
          legend: {
            position: 'top',
            labels: { color: '#94a3b8', font: { family: 'Inter', size: 12 } }
          },
          tooltip: {
            padding: 12,
            backgroundColor: 'rgba(15, 23, 42, 0.95)',
            titleColor: '#f8fafc',
            bodyColor: '#cbd5e1'
          }
        },
        scales: {
          x: {
            grid: { color: 'rgba(148, 163, 184, 0.1)' },
            ticks: { color: '#94a3b8' }
          },
          y: {
            type: 'linear',
            position: 'left',
            grid: { color: 'rgba(148, 163, 184, 0.1)' },
            ticks: { color: '#94a3b8' },
            title: { display: true, text: 'Energy (kWh)', color: '#f59e0b' }
          },
          y1: {
            type: 'linear',
            position: 'right',
            grid: { drawOnChartArea: false },
            ticks: { color: '#38bdf8' },
            title: { display: true, text: 'PoA Irradiance (kWh/m²)', color: '#38bdf8' }
          }
        }
      }
    });
  }

  /**
   * Render or update 24-hour diurnal profile for a selected month
   */
  function renderHourlyChart(canvasId, hourlyDetails, monthName) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;

    const labels = hourlyDetails.map(h => `${h.hour}:00`);
    const poaData = hourlyDetails.map(h => h.poa);
    const ghiData = hourlyDetails.map(h => h.ghi);
    const acData = hourlyDetails.map(h => h.acPowerKW);

    if (hourlyChartInstance) {
      hourlyChartInstance.destroy();
    }

    hourlyChartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'PoA Irradiance (W/m²)',
            data: poaData,
            borderColor: '#f59e0b',
            backgroundColor: 'rgba(245, 158, 11, 0.15)',
            borderWidth: 2.5,
            fill: true,
            tension: 0.35,
            yAxisID: 'y'
          },
          {
            label: 'GHI (W/m²)',
            data: ghiData,
            borderColor: '#94a3b8',
            borderDash: [5, 5],
            borderWidth: 1.8,
            pointRadius: 0,
            fill: false,
            tension: 0.35,
            yAxisID: 'y'
          },
          {
            label: 'AC Power Output (kW)',
            data: acData,
            borderColor: '#10b981',
            backgroundColor: 'rgba(16, 185, 129, 0.2)',
            borderWidth: 2.5,
            pointRadius: 3,
            fill: true,
            tension: 0.35,
            yAxisID: 'y1'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
            labels: { color: '#94a3b8', font: { family: 'Inter', size: 12 } }
          },
          title: {
            display: true,
            text: `Representative Diurnal Profile - ${monthName}`,
            color: '#f8fafc',
            font: { size: 14, weight: 'bold' }
          }
        },
        scales: {
          x: {
            grid: { color: 'rgba(148, 163, 184, 0.1)' },
            ticks: { color: '#94a3b8' }
          },
          y: {
            type: 'linear',
            position: 'left',
            grid: { color: 'rgba(148, 163, 184, 0.1)' },
            ticks: { color: '#94a3b8' },
            title: { display: true, text: 'Irradiance (W/m²)', color: '#f59e0b' }
          },
          y1: {
            type: 'linear',
            position: 'right',
            grid: { drawOnChartArea: false },
            ticks: { color: '#10b981' },
            title: { display: true, text: 'AC Power (kW)', color: '#10b981' }
          }
        }
      }
    });
  }

  /**
   * Render 25-Year Cumulative Cashflow Chart
   */
  function renderCashflowChart(canvasId, yearlyCashflows, netInvestment) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;

    const labels = ["Yr 0", ...yearlyCashflows.map(y => `Yr ${y.year}`)];
    const cumulative = [-netInvestment, ...yearlyCashflows.map(y => y.cumulativeCashflowUSD)];
    const discounted = [-netInvestment, ...yearlyCashflows.map(y => y.discountedCumulativeUSD)];

    if (cashflowChartInstance) {
      cashflowChartInstance.destroy();
    }

    cashflowChartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Cumulative Net Cashflow ($)',
            data: cumulative,
            borderColor: '#10b981',
            backgroundColor: 'rgba(16, 185, 129, 0.12)',
            borderWidth: 2.5,
            fill: true,
            tension: 0.25
          },
          {
            label: 'Discounted Cumulative Cashflow (NPV $)',
            data: discounted,
            borderColor: '#6366f1',
            borderDash: [4, 4],
            borderWidth: 2,
            pointRadius: 2,
            fill: false,
            tension: 0.25
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
            labels: { color: '#94a3b8', font: { family: 'Inter', size: 12 } }
          }
        },
        scales: {
          x: {
            grid: { color: 'rgba(148, 163, 184, 0.1)' },
            ticks: { color: '#94a3b8' }
          },
          y: {
            grid: { color: 'rgba(148, 163, 184, 0.15)' },
            ticks: {
              color: '#94a3b8',
              callback: val => `$${val.toLocaleString()}`
            },
            title: { display: true, text: 'Net Cashflow ($ USD)', color: '#94a3b8' }
          }
        }
      }
    });
  }

  /**
   * Render System Technology & Tracking Comparison Chart
   */
  function renderComparisonChart(canvasId, comparisonData) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;

    if (comparisonChartInstance) {
      comparisonChartInstance.destroy();
    }

    comparisonChartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: comparisonData.map(c => c.label),
        datasets: [
          {
            label: 'Annual Generation (kWh)',
            data: comparisonData.map(c => c.annualGenKWh),
            backgroundColor: [
              'rgba(245, 158, 11, 0.8)',
              'rgba(16, 185, 129, 0.8)',
              'rgba(56, 189, 248, 0.8)',
              'rgba(168, 85, 247, 0.8)'
            ],
            borderColor: ['#f59e0b', '#10b981', '#38bdf8', '#a855f7'],
            borderWidth: 1.5,
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              afterLabel: function(context) {
                const item = comparisonData[context.dataIndex];
                return `Specific Yield: ${item.specificYield} kWh/kWp\nPR: ${item.pr}%`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: { color: 'rgba(148, 163, 184, 0.1)' },
            ticks: { color: '#94a3b8' }
          },
          y: {
            grid: { color: 'rgba(148, 163, 184, 0.1)' },
            ticks: { color: '#94a3b8' },
            title: { display: true, text: 'Annual Energy (kWh)', color: '#94a3b8' }
          }
        }
      }
    });
  }

  /**
   * Draw high precision 2D Sun Path Diagram on Canvas
   * Plots Solar Altitude (0° to 90°) vs Solar Azimuth (0° to 360°)
   * With Solstice curves, Equinox curve, and live Sun Position
   */
  function drawSunPathDiagram(canvasId, lat, lon, currentDayOfYear = 172, currentHour = 12) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    // Reset canvas
    ctx.clearRect(0, 0, w, h);

    const padding = { top: 30, right: 35, bottom: 40, left: 45 };
    const plotW = w - padding.left - padding.right;
    const plotH = h - padding.top - padding.bottom;

    // Coordinate conversion helpers
    // Azimuth: 0° (North) -> 180° (South) -> 360° (North)
    function getX(azimuthDeg) {
      return padding.left + (azimuthDeg / 360) * plotW;
    }
    // Elevation: 0° (Horizon) at bottom, 90° (Zenith) at top
    function getY(elevationDeg) {
      return padding.top + plotH - (Math.max(0, elevationDeg) / 90) * plotH;
    }

    // 1. Draw Grid lines
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.15)';
    ctx.fillStyle = '#64748b';
    ctx.font = '11px Inter, sans-serif';

    // Elevation horizontal lines (every 15°)
    for (let el = 0; el <= 90; el += 15) {
      const y = getY(el);
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(w - padding.right, y);
      ctx.stroke();

      ctx.textAlign = 'right';
      ctx.fillText(`${el}°`, padding.left - 6, y + 4);
    }

    // Azimuth vertical lines (every 45°)
    const cardinalDirections = {
      0: 'N (0°)',
      45: 'NE (45°)',
      90: 'E (90°)',
      135: 'SE (135°)',
      180: 'S (180°)',
      225: 'SW (225°)',
      270: 'W (270°)',
      315: 'NW (315°)',
      360: 'N (360°)'
    };

    for (let az = 0; az <= 360; az += 45) {
      const x = getX(az);
      ctx.beginPath();
      ctx.moveTo(x, padding.top);
      ctx.lineTo(x, h - padding.bottom);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillText(cardinalDirections[az] || `${az}°`, x, h - padding.bottom + 18);
    }

    // 2. Draw Sun Trajectory Curves
    const keyDays = [
      { doy: 172, label: 'Summer Solstice (Jun 21)', color: '#f59e0b', width: 2.2 },
      { doy: 80,  label: 'Equinox (Mar 21 / Sep 21)', color: '#10b981', width: 1.8 },
      { doy: 355, label: 'Winter Solstice (Dec 21)', color: '#38bdf8', width: 2.2 }
    ];

    keyDays.forEach(trajectory => {
      ctx.strokeStyle = trajectory.color;
      ctx.lineWidth = trajectory.width;
      ctx.beginPath();
      let started = false;

      // Sample every 5 minutes (0.083 hour step)
      for (let hr = 4.0; hr <= 20.0; hr += 0.083) {
        const pos = SolarMath.calculateSolarPosition(lat, lon, trajectory.doy, hr);
        if (pos.elevationDeg > 0) {
          const x = getX(pos.azimuthDeg);
          const y = getY(pos.elevationDeg);
          if (!started) {
            ctx.moveTo(x, y);
            started = true;
          } else {
            ctx.lineTo(x, y);
          }
        }
      }
      ctx.stroke();
    });

    // 3. Draw Hour Analemma lines (8:00, 10:00, 12:00, 14:00, 16:00)
    const hourTicks = [8, 10, 12, 14, 16, 18];
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1.2;

    hourTicks.forEach(hr => {
      ctx.beginPath();
      let started = false;
      for (let doy = 1; doy <= 365; doy += 5) {
        const pos = SolarMath.calculateSolarPosition(lat, lon, doy, hr);
        if (pos.elevationDeg > 0) {
          const x = getX(pos.azimuthDeg);
          const y = getY(pos.elevationDeg);
          if (!started) {
            ctx.moveTo(x, y);
            started = true;
          } else {
            ctx.lineTo(x, y);
          }
        }
      }
      ctx.stroke();
    });
    ctx.setLineDash([]); // Reset dash

    // 4. Draw Current Selected Sun Position Marker
    const currentPos = SolarMath.calculateSolarPosition(lat, lon, currentDayOfYear, currentHour);
    if (currentPos.elevationDeg > 0) {
      const sunX = getX(currentPos.azimuthDeg);
      const sunY = getY(currentPos.elevationDeg);

      // Glowing Sun Disc
      const glow = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, 16);
      glow.addColorStop(0, '#fef08a');
      glow.addColorStop(0.5, 'rgba(234, 179, 8, 0.6)');
      glow.addColorStop(1, 'rgba(234, 179, 8, 0)');

      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 16, 0, 2 * Math.PI);
      ctx.fill();

      // Solid Center
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.arc(sunX, sunY, 6, 0, 2 * Math.PI);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Tooltip Text
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 11px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(
        `El: ${Math.round(currentPos.elevationDeg)}°, Az: ${Math.round(currentPos.azimuthDeg)}°`,
        sunX + 12,
        sunY - 6
      );
    }

    // 5. Draw Legend at Top Right
    const legendX = w - padding.right - 210;
    const legendY = padding.top - 14;
    keyDays.forEach((k, i) => {
      ctx.strokeStyle = k.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(legendX + i * 75, legendY);
      ctx.lineTo(legendX + i * 75 + 16, legendY);
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px Inter, sans-serif';
      ctx.textAlign = 'left';
      const shortLabels = ['Jun 21', 'Equinox', 'Dec 21'];
      ctx.fillText(shortLabels[i], legendX + i * 75 + 20, legendY + 3);
    });
  }

  return {
    renderMonthlyChart,
    renderHourlyChart,
    renderCashflowChart,
    renderComparisonChart,
    drawSunPathDiagram
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SolarCharts };
} else {
  window.SolarCharts = SolarCharts;
}
