/**
 * HeliosPulse - Leaflet Interactive Solar Map Engine
 * Handles geolocation, coordinates selection, and map markers.
 */

const SolarMap = (function() {
  let mapInstance = null;
  let currentMarker = null;
  let onLocationChangeCallback = null;

  /**
   * Initialize Leaflet map
   */
  function initMap(containerId, initialLat = 34.0522, initialLon = -118.2437, onLocationChange = null) {
    onLocationChangeCallback = onLocationChange;
    const container = document.getElementById(containerId);
    if (!container) return;

    // Check if Leaflet is loaded
    if (typeof L === 'undefined') {
      console.warn("Leaflet library not found.");
      return;
    }

    if (mapInstance) {
      mapInstance.remove();
    }

    mapInstance = L.map(containerId, {
      center: [initialLat, initialLon],
      zoom: 5,
      zoomControl: true
    });

    // Dark/Clean CartoDB Tile Layer
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 19
    }).addTo(mapInstance);

    // Custom Solar Pulse Marker
    const solarIcon = L.divIcon({
      className: 'custom-solar-marker',
      html: `<div class="solar-pulse-marker"><div class="pulse-ring"></div><div class="marker-core">☀️</div></div>`,
      iconSize: [36, 36],
      iconAnchor: [18, 18]
    });

    currentMarker = L.marker([initialLat, initialLon], {
      icon: solarIcon,
      draggable: true
    }).addTo(mapInstance);

    // On Marker Drag
    currentMarker.on('dragend', function(e) {
      const pos = e.target.getLatLng();
      if (onLocationChangeCallback) {
        onLocationChangeCallback(pos.lat, pos.lng);
      }
    });

    // On Map Click
    mapInstance.on('click', function(e) {
      const lat = e.latlng.lat;
      const lon = e.latlng.lng;
      setMarkerPosition(lat, lon);
      if (onLocationChangeCallback) {
        onLocationChangeCallback(lat, lon);
      }
    });

    // Invalidate size on container resize
    setTimeout(() => {
      mapInstance.invalidateSize();
    }, 250);
  }

  /**
   * Set Marker Position and Pan Map
   */
  function setMarkerPosition(lat, lon, zoom = null) {
    if (!mapInstance || !currentMarker) return;
    currentMarker.setLatLng([lat, lon]);
    if (zoom) {
      mapInstance.flyTo([lat, lon], zoom, { duration: 1.2 });
    } else {
      mapInstance.panTo([lat, lon]);
    }
  }

  function resizeMap() {
    if (mapInstance) {
      mapInstance.invalidateSize();
    }
  }

  return {
    initMap,
    setMarkerPosition,
    resizeMap
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SolarMap };
} else {
  window.SolarMap = SolarMap;
}
