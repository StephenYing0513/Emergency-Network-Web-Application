import MarkerManager from './markerManager.js';
import SafeSpotService from './safeSpotService.js';
import FormManager from './formManager.js';
import EventHandler from './eventHandler.js';

class SafeSpot {
  constructor() {
    mapboxgl.accessToken = 'pk.eyJ1IjoiY2F0aHlzaHUiLCJhIjoiY205NmxrNDlsMWt0ZDJxcHN0YmtlaHRhMSJ9.iSzESYs_jHItmiz1w3cWkg';
    
    // Initialize the map
    this.map = new mapboxgl.Map({
      container: 'map',
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [-97.0, 38.0], // Default to US coordinates
      zoom: 4
    });
    
    // Initialize components after map loads
    this.map.on('load', () => this.initializeComponents());
  }

  initializeComponents() {
    this.markerManager = new MarkerManager(this.map);
    this.formManager = new FormManager();
    this.eventHandler = new EventHandler(this.map, this.markerManager, this.formManager);
    
    this.enhanceMapboxPopups();
    this.loadSafeSpots();
    
    this.getUserLocation();
    
    this.setupMapControls();
    
    if (window.location.pathname.includes('/safe-spots/management')) {
      // Setup the info panel before setting up map click handler
      this.setupInfoPanel();
      this.eventHandler.setupMapClickHandler();
    }
  }

  setupInfoPanel() {
    const infoPanel = document.querySelector('.absolute.top-20.left-5.bg-white');
    if (infoPanel) {
      const mapContainer = document.getElementById('map');
      if (mapContainer) {
        const hideInfoPanel = () => {
          infoPanel.classList.add('transition-opacity', 'duration-500', 'ease-in-out');
          infoPanel.classList.add('opacity-0');
          
          setTimeout(() => {
            infoPanel.classList.add('hidden');
          }, 500);
          mapContainer.removeEventListener('click', hideInfoPanel);
        };
        
        mapContainer.addEventListener('click', hideInfoPanel);
      }
    }
  }

  async loadSafeSpots() {
    const safeSpots = await SafeSpotService.loadSafeSpots();
    
    // Add each safe spot to the map
    safeSpots.forEach(safeSpot => {
      const marker = this.markerManager.addSafeSpotMarker(safeSpot);
      this.eventHandler.setupMarkerClickHandler(marker, safeSpot);
    });
  }

  getUserLocation() {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const userLocation = [position.coords.longitude, position.coords.latitude];
          
          // Center map on user location
          this.map.flyTo({
            center: userLocation,
            zoom: 14,
            essential: true
          });
          
          // Add user marker
          this.markerManager.addUserMarker(userLocation);
        },
        (error) => {
          console.error('Error getting user location:', error);
        }
      );
    }
  }

  setupMapControls() {
    this.map.addControl(
      new mapboxgl.GeolocateControl({
        positionOptions: {
          enableHighAccuracy: true
        },
        trackUserLocation: true,
        showUserHeading: true
      })
    );
    
    this.map.addControl(new mapboxgl.NavigationControl());
  }

  enhanceMapboxPopups() {
    // Create a style element
    const style = document.createElement('style');
    style.textContent = `
      /* Make Mapbox close button larger and more visible */
      .mapboxgl-popup-close-button {
        font-size: 24px !important;
        padding: 8px !important;
        color: #6B7280 !important;
      }
      .mapboxgl-popup-close-button:hover {
        color: #1F2937 !important;
        background: transparent !important;
      }
      /* Improve popup content styling */
      .mapboxgl-popup-content {
        padding: 0 !important;
        border-radius: 8px !important;
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06) !important;
      }
    `;
    
    // Append to document head
    document.head.appendChild(style);
    
    // Set an observer to watch for new popups and enhance them
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.addedNodes && mutation.addedNodes.length > 0) {
          for (let i = 0; i < mutation.addedNodes.length; i++) {
            const node = mutation.addedNodes[i];
            if (node.classList && node.classList.contains('mapboxgl-popup')) {
              const closeButton = node.querySelector('.mapboxgl-popup-close-button');
              if (closeButton) {
                closeButton.setAttribute('aria-label', 'Close');
                closeButton.style.fontSize = '24px';
                closeButton.style.padding = '8px';
              }
            }
          }
        }
      });
    });
    
    observer.observe(document.body, { childList: true, subtree: true });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.safeSpotApp = new SafeSpot();
});

export default SafeSpot;