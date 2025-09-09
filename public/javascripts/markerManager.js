// MarkerManager - Handles all marker-related operations on the map
class MarkerManager {
  constructor(map) {
    this.map = map;
    this.markers = new Map(); // Store all markers with ID as key
    this.tempMarker = null;   // Temporary marker for creating new spots
  }

  addUserMarker(coordinates) {
    const userMarkerElement = document.createElement('div');
    userMarkerElement.className = 'user-marker';
    
    return new mapboxgl.Marker(userMarkerElement)
      .setLngLat(coordinates)
      .addTo(this.map);
  }

  addSafeSpotMarker(safeSpot) {
    // Create marker element
    const el = document.createElement('div');
    el.className = 'marker';
    
    // Create popup with spot details
    const popup = new mapboxgl.Popup({ 
      offset: 25,
      closeButton: true,
      closeOnClick: false
    })
      .setHTML(`
        <div class="p-4">
          <h3 class="font-bold text-lg mb-2">${safeSpot.name}</h3>
          <p class="mb-3">Capacity: ${safeSpot.capacity.current}/${safeSpot.capacity.max}</p>
          <p class="font-medium mb-2">Available Resources:</p>
          <ul class="text-sm mb-4">
            ${safeSpot.resources.medicalSupport ? '<li class="flex items-center"><span class="text-green-500 mr-1">✓</span> Medical Support</li>' : ''}
            ${safeSpot.resources.foodSupplies ? '<li class="flex items-center"><span class="text-green-500 mr-1">✓</span> Food Supplies</li>' : ''}
            ${safeSpot.resources.waterSupplies ? '<li class="flex items-center"><span class="text-green-500 mr-1">✓</span> Water Supplies</li>' : ''}
            ${safeSpot.resources.shelterBedding ? '<li class="flex items-center"><span class="text-green-500 mr-1">✓</span> Shelter/Bedding</li>' : ''}
          </ul>
          <div class="flex justify-end mt-3">
            <button id="edit-${safeSpot.id}" class="px-4 py-2 bg-indigo-500 text-white rounded text-sm font-medium">Edit</button>
          </div>
        </div>
      `);
    
    // Add marker to the map
    const marker = new mapboxgl.Marker(el)
      .setLngLat(safeSpot.coordinates)
      .setPopup(popup)
      .addTo(this.map);
    
    // Store in our collection
    this.markers.set(safeSpot.id, marker);
    return marker;
  }

  // Create a temporary marker for new safe spot creation
  createTempMarker(coordinates) {
    // Remove any existing temp marker
    if (this.tempMarker) {
      this.tempMarker.remove();
    }
    
    // Create a new temporary marker
    this.tempMarker = new mapboxgl.Marker({
      color: "#FF0000",
      draggable: true
    })
      .setLngLat(coordinates)
      .addTo(this.map);
    
    return this.tempMarker;
  }

  removeTempMarker() {
    if (this.tempMarker) {
      this.tempMarker.remove();
      this.tempMarker = null;
    }
  }

  updateMarker(id, safeSpot) {
    // Remove the old marker
    if (this.markers.has(id)) {
      this.markers.get(id).remove();
      this.markers.delete(id);
    }
    
    // Add the updated marker
    return this.addSafeSpotMarker(safeSpot);
  }

  removeMarker(id) {
    if (this.markers.has(id)) {
      this.markers.get(id).remove();
      this.markers.delete(id);
      return true;
    }
    return false;
  }

  clearMarkers() {
    this.markers.forEach(marker => marker.remove());
    this.markers.clear();
  }

  getMarker(id) {
    return this.markers.get(id);
  }

  isNearExistingMarker(coordinates, maxDistanceMeters) {
    let isNear = false;
    
    this.markers.forEach((marker) => {
      const markerLngLat = marker.getLngLat();
      
      // Calculate distance between points using the Haversine formula
      const distance = this.calculateDistance(
        coordinates.lat, coordinates.lng,
        markerLngLat.lat, markerLngLat.lng
      );
      
      // Check if the distance is less than maxDistanceMeters
      if (distance < maxDistanceMeters) {
        isNear = true;
      }
    });
    
    return isNear;
  }

  calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371000; // Earth's radius in meters
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c;
    
    return distance;
  }

  closeAllPopups() {
    const existingPopups = document.getElementsByClassName('mapboxgl-popup');
    if (existingPopups.length) {
      Array.from(existingPopups).forEach(popup => popup.remove());
    }
  }
}

export default MarkerManager;