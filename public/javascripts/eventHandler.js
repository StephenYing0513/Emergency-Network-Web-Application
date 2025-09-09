// EventHandler - Manages all event handling and form interactions
import SafeSpotService from './safeSpotService.js';
class EventHandler {
  constructor(map, markerManager, formManager) {
    this.map = map;
    this.markerManager = markerManager;
    this.formManager = formManager;
    this.socket = io();
    
    // Initialize event handlers
    this.initSocketListeners();
  }

  // Initialize socket event listeners
  initSocketListeners() {
    this.socket.on('safespot_update', (data) => {
      console.log('Received safespot update:', data);
      
      if (data.action === 'create') {
        this.handleSafeSpotCreate(data.safeSpot);
      } 
      else if (data.action === 'update') {
        this.handleSafeSpotUpdate(data.safeSpot);
      }
    });
  }

  // Handle socket event for new safe spot created by another user
  handleSafeSpotCreate(safeSpotData) {
    const safeSpot = SafeSpotService.formatSafeSpotData(safeSpotData);
    
    // Only add if not already on the map
    if (!this.markerManager.getMarker(safeSpot.id)) {
      const marker = this.markerManager.addSafeSpotMarker(safeSpot);
      this.setupMarkerClickHandler(marker, safeSpot);
    }
  }

  // Handle socket event for updated safe spot by another user
  handleSafeSpotUpdate(safeSpotData) {
    const safeSpot = SafeSpotService.formatSafeSpotData(safeSpotData);
    
    if (this.markerManager.getMarker(safeSpot.id)) {
      const marker = this.markerManager.updateMarker(safeSpot.id, safeSpot);
      this.setupMarkerClickHandler(marker, safeSpot);
    }
  }

  // Set up map click event to create a new safe spot
  setupMapClickHandler() {
    this.map.on('click', (event) => {
      // Only handle if we're on the manage page
      if (!window.location.pathname.includes('/safe-spots/management')) {
        return;
      }
      
      this.handleMapClick(event);
    });
  }

  handleMapClick(event) {
    event.preventDefault();

    const coordinates = event.lngLat;

    // Check if we clicked on an existing marker
    const isMarkerClick = event.originalEvent.target.className === 'marker' || 
                          event.originalEvent.target.closest('.marker');
    if (isMarkerClick) {
      return;
    }

    const isNearExistingSpot = this.markerManager.isNearExistingMarker(coordinates, 300);
    if (isNearExistingSpot) {
      alert("There is already a safe spot nearby. Please select a different location.");
      return;
    }

    this.markerManager.closeAllPopups();
    const tempMarker = this.markerManager.createTempMarker(coordinates);
    
    // Show the form for creating a new safe spot
    this.formManager.showCreateForm(
      this.map,
      tempMarker,
      this.handleSaveNewSafeSpot.bind(this),
      this.handleCancelNewSafeSpot.bind(this)
    );
  }

  setupMarkerClickHandler(marker, safeSpot) {
    marker.getPopup().on('open', () => {
      document.getElementById(`edit-${safeSpot.id}`)?.addEventListener('click', () => {
        this.handleEditSafeSpot(safeSpot, marker);
      });
    });
    
    // Handle marker click event
    marker.getElement().addEventListener('click', () => {
      this.markerManager.removeTempMarker();
      
      const existingPopups = document.getElementsByClassName('mapboxgl-popup');
      if (existingPopups.length) {
        Array.from(existingPopups).forEach(popupElement => {
          // Only remove popups that aren't this marker's popup
          if (!popupElement.contains(document.querySelector(`#edit-${safeSpot.id}`))) {
            popupElement.remove();
          }
        });
      }
    });
  }

  handleEditSafeSpot(safeSpot, marker) {
    this.formManager.showEditForm(
      this.map,
      safeSpot,
      marker,
      this.handleUpdateSafeSpot.bind(this),
      () => {} // No special action on cancel
    );
  }

  
  async handleSaveNewSafeSpot(formData, popup) {
    const result = await SafeSpotService.createSafeSpot(formData);
    
    if (result.success) {
      // Add the new safe spot to the map
      const marker = this.markerManager.addSafeSpotMarker(result.safeSpot);
      this.setupMarkerClickHandler(marker, result.safeSpot);
      this.markerManager.removeTempMarker();
      popup.remove();
      
      alert('Safe spot created successfully!');
    } else {
      alert('Error: ' + result.message);
    }
  }

  handleCancelNewSafeSpot() {
    this.markerManager.removeTempMarker();
  }

  async handleUpdateSafeSpot(spotId, formData, marker, popup) {
    const result = await SafeSpotService.updateSafeSpot(spotId, formData);
    
    if (result.success) {
      // Update the marker on the map
      const newMarker = this.markerManager.updateMarker(spotId, result.safeSpot);
      this.setupMarkerClickHandler(newMarker, result.safeSpot);
      popup.remove();
      
      alert('Safe spot updated successfully!');
    } else {
      alert('Error: ' + result.message);
    }
  }
}

export default EventHandler;