import MarkerManager from './markerManager.js';
import SafeSpotService from './safeSpotService.js';

class FindSafeSpot {
  constructor() {
    mapboxgl.accessToken = 'pk.eyJ1IjoiY2F0aHlzaHUiLCJhIjoiY205NmxrNDlsMWt0ZDJxcHN0YmtlaHRhMSJ9.iSzESYs_jHItmiz1w3cWkg';
    
    // Initialize variables
    this.map = null;
    this.markerManager = null;
    this.userLocation = null;
    this.userMarker = null;
    this.safeSpots = [];
    this.selectedSafeSpot = null;
    this.routeLayer = null;
    
    // Initialize UI elements
    this.filterButton = document.getElementById('filterButton');
    this.filterPanel = document.getElementById('filterPanel');
    this.closeFilterPanel = document.getElementById('closeFilterPanel');
    this.filterForm = document.getElementById('filterForm');
    this.distanceSlider = document.getElementById('maxDistance');
    this.distanceValue = document.getElementById('distanceValue');
    this.routePanel = document.getElementById('routePanel');
    this.closeRoutePanel = document.getElementById('closeRoutePanel');
    this.routeList = document.getElementById('routeList');
    this.navigationPanel = document.getElementById('navigationPanel');
    this.backToRouteList = document.getElementById('backToRouteList');
    this.navigationTitle = document.getElementById('navigationTitle');
    this.routeDetails = document.getElementById('routeDetails');
    this.startNavigation = document.getElementById('startNavigation');
    
    this.initializeMap();
    this.setupEventListeners();
    this.fixRouteListScrolling();

    if (this.filterPanel) {
      this.filterPanel.classList.remove('hidden');
    }
    if (this.routePanel) {
      this.routePanel.classList.add('hidden');
    }
  }
  
  initializeMap() {
    this.map = new mapboxgl.Map({
      container: 'map',
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [-97.0, 38.0], // Default to US coordinates
      zoom: 4
    });
    
    // Initialize marker manager
    this.map.on('load', () => {
      this.markerManager = new MarkerManager(this.map);
      this.enhanceMapboxPopups();
      this.setupMapControls();
      this.getUserLocation();
    });
  }
  
  setupEventListeners() {
    this.filterButton.addEventListener('click', () => {
      this.clearRoute();
      if (this.markerManager) {
        this.markerManager.closeAllPopups();
      }
      
      this.filterPanel.classList.toggle('hidden');
      this.routePanel.classList.add('hidden');
      this.navigationPanel.classList.add('hidden');
      
      // Reset selected safe spot
      this.selectedSafeSpot = null;
      
      // If showing the filter panel, center on user location
      if (!this.filterPanel.classList.contains('hidden') && this.userLocation) {
        this.map.flyTo({
          center: this.userLocation,
          zoom: 13,
          essential: true
        });
      }
    });
    
    this.closeFilterPanel.addEventListener('click', () => {
      this.filterPanel.classList.add('hidden');
    });
    
    // Distance slider
    this.distanceSlider.addEventListener('input', () => {
      this.distanceValue.textContent = `${this.distanceSlider.value} miles`;
    });
    
    // Filter form submission
    this.filterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      this.filterPanel.classList.add('hidden');
      this.fetchSafeSpots();
    });
    
    // Route panel close button
    this.closeRoutePanel.addEventListener('click', () => {
      this.routePanel.classList.add('hidden');
      this.clearRoute();
      this.selectedSafeSpot = null;
    });
    
    // Back to route list button
    this.backToRouteList.addEventListener('click', () => {
      this.navigationPanel.classList.add('hidden');
      this.routePanel.classList.remove('hidden');
    });
    
    // Start navigation button
    this.startNavigation.addEventListener('click', () => {
      if (this.selectedSafeSpot) {
        this.startNavigationToSafeSpot(this.selectedSafeSpot);
      }
    });
  }
  
  getUserLocation() {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          this.userLocation = [position.coords.longitude, position.coords.latitude];
          
          // Center map on user location
          this.map.flyTo({
            center: this.userLocation,
            zoom: 14,
            essential: true
          });
          
          if (this.userMarker) {
            this.userMarker.remove();
          }
          this.userMarker = this.markerManager.addUserMarker(this.userLocation);
          this.showFilterPanel();
        },
        (error) => {
          console.error('Error getting user location:', error);
          this.showLocationError();
        }
      );
    } else {
      this.showLocationError();
    }
  }
  
  showLocationError() {
    // Create a notification to inform the user
    const notification = document.createElement('div');
    notification.className = 'absolute top-20 left-0 right-0 mx-auto w-5/6 max-w-md bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded z-50';
    notification.innerHTML = `
      <div class="flex">
        <div class="py-1"><svg class="fill-current h-6 w-6 text-red-500 mr-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M2.93 17.07A10 10 0 1 1 17.07 2.93 10 10 0 0 1 2.93 17.07zm12.73-1.41A8 8 0 1 0 4.34 4.34a8 8 0 0 0 11.32 11.32zM9 11V9h2v6H9v-4zm0-6h2v2H9V5z"/></svg></div>
        <div>
          <p class="font-bold">Location Access Required</p>
          <p class="text-sm">Please enable location services to find nearby safe spots.</p>
        </div>
      </div>
    `;
    document.body.appendChild(notification);
    
    setTimeout(() => {
      notification.remove();
    }, 5000);
  }

  showFilterPanel() {
    this.clearRoute();

    // Make sure the filter panel is visible
    this.filterPanel.classList.remove('hidden');
    
    // Hide other panels
    this.routePanel.classList.add('hidden');
    this.navigationPanel.classList.add('hidden');
    
    this.distanceValue.textContent = `${this.distanceSlider.value} miles`;
    if (this.userLocation) {
      this.map.flyTo({
        center: this.userLocation,
        zoom: 13,
        essential: true
      });
    }
  }

  selectListItem(safeSpotId) {
    if (this.markerManager) {
      this.markerManager.closeAllPopups();
    }
    document.querySelectorAll('.route-item .go-button').forEach(btn => {
      btn.classList.add('hidden');
    });
    
    document.querySelectorAll('.route-item').forEach(item => {
      item.classList.remove('bg-indigo-50', 'selected');
    });
    
    // Find the selected item
    const selectedItem = document.querySelector(`.route-item[data-id="${safeSpotId}"]`);
    if (selectedItem) {
      selectedItem.classList.add('bg-indigo-50', 'selected');
      const goButton = selectedItem.querySelector('.go-button');
      if (goButton) {
        goButton.classList.remove('hidden');
      }
      
      // Find the safeSpot object
      const safeSpot = this.safeSpots.find(spot => spot.id === safeSpotId);
      if (safeSpot) {
        this.selectedSafeSpot = safeSpot;
        this.drawRoute(this.userLocation, safeSpot.location.coordinates);
        
        // Wait a short moment for the route to be drawn before fitting bounds
        setTimeout(() => {
          if (this.currentRouteCoordinates && this.currentRouteCoordinates.length > 0) {
            // Use the helper method to fit the bounds to show the entire route
            this.fitRouteBounds(this.currentRouteCoordinates);
          } else {
            // If no route coordinates available, create a simple bounds with just the two points
            const bounds = new mapboxgl.LngLatBounds()
              .extend(this.userLocation)
              .extend(safeSpot.location.coordinates);
              
            this.fitRouteBounds([this.userLocation, safeSpot.location.coordinates]);
          }
        }, 200);
      }
    }
  }

  async fetchSafeSpots() {
    if (!this.userLocation) {
      console.error("User location not available");
      return;
    }
    
    this.markerManager.clearMarkers();
    this.clearRoute();
    
    this.selectedSafeSpot = null;
    this.currentRouteCoordinates = null;
    
    const maxDistance = this.distanceSlider.value * 1609.34;
    const hasAvailableCapacity = document.getElementById('hasAvailableCapacity').checked;
    const medicalSupport = document.getElementById('medicalSupport').checked;
    const foodSupplies = document.getElementById('foodSupplies').checked;
    const waterSupplies = document.getElementById('waterSupplies').checked;
    const shelterBedding = document.getElementById('shelterBedding').checked;
    
    try {
      const params = new URLSearchParams({
        lat: this.userLocation[1],
        lng: this.userLocation[0],
        maxDistance
      });
      
      this.showLoading(true);
      console.log(`Fetching safe spots from: /safe-spots/nearby?${params.toString()}`);
      
      // Fetch safe spots
      const response = await axios.get(`/safe-spots/nearby?${params.toString()}`);
      
      // Hide loading indicator
      this.showLoading(false);
      console.log("API response:", response.data);
      
      if (response.data.success) {
        const allSafeSpots = response.data.safeSpots;
        console.log(`Received ${allSafeSpots.length} safe spots from API`);
        
        const filteredSpots = allSafeSpots.filter(spot => {
          if (medicalSupport && !spot.resources.medicalSupport) return false;
          if (foodSupplies && !spot.resources.foodSupplies) return false;
          if (waterSupplies && !spot.resources.waterSupplies) return false;
          if (shelterBedding && !spot.resources.shelterBedding) return false;
          if (hasAvailableCapacity && spot.currentOccupancy >= spot.maxCapacity) return false;
          
          return true;
        });
        
        console.log(`After filtering: ${filteredSpots.length} spots match criteria`);
        
        // Calculate distances and travel times
        this.safeSpots = filteredSpots.map(spot => {
          const distanceInMeters = this.markerManager.calculateDistance(
            this.userLocation[1], this.userLocation[0],
            spot.location.coordinates[1], spot.location.coordinates[0]
          );
          
          const distanceInMiles = distanceInMeters * 0.000621371;
          
          const walkingSpeedMilesPerHour = 3.1;
          const estimatedTravelTimeMinutes = Math.round((distanceInMiles / walkingSpeedMilesPerHour) * 60);
          
          return {
            id: spot.id,
            name: spot.name,
            address: spot.address,
            city: spot.city,
            state: spot.state,
            location: spot.location,
            createdBy: spot.createdBy,
            maxCapacity: spot.maxCapacity,
            currentOccupancy: spot.currentOccupancy,
            resources: spot.resources,
            distance: distanceInMiles.toFixed(2),
            travelTimeMinutes: estimatedTravelTimeMinutes
          };
        });
        
        // Sort by distance
        this.safeSpots.sort((a, b) => parseFloat(a.distance) - parseFloat(b.distance));
        console.log(`Adding ${this.safeSpots.length} markers to map`);
        
        // Add markers to the map
        this.safeSpots.forEach(safeSpot => {
          const marker = this.markerManager.addSafeSpotMarker({
            id: safeSpot.id,
            name: safeSpot.name,
            coordinates: safeSpot.location.coordinates,
            capacity: {
              max: safeSpot.maxCapacity,
              current: safeSpot.currentOccupancy
            },
            resources: safeSpot.resources
          });
          
          // Add click event to marker
          marker.getElement().addEventListener('click', () => {
            this.selectSafeSpot(safeSpot);
          });
        });
        
        // Show route panel with list of safe spots
        console.log("Calling showRoutePanel to display results");
        this.showRoutePanel();
      } else {
        console.error('Error fetching safe spots:', response.data.message);
        this.showErrorNotification("Could not find safe spots. Please try again.");
      }
    } catch (error) {
      console.error('Error fetching safe spots:', error);
      this.showLoading(false);
      this.showErrorNotification("An error occurred while searching for safe spots.");
    }
  }

  clearRoute() {
    if (this.map.getLayer('route')) {
      this.map.removeLayer('route');
    }
    if (this.map.getSource('route')) {
      this.map.removeSource('route');
    }
    
    this.currentRouteCoordinates = null;
  }
  
  showLoading(isLoading) {
    const existingIndicator = document.getElementById('loadingIndicator');
    if (existingIndicator) {
      existingIndicator.remove();
    }
    
    if (isLoading) {
      const loadingIndicator = document.createElement('div');
      loadingIndicator.id = 'loadingIndicator';
      loadingIndicator.className = 'absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-white bg-opacity-80 p-4 rounded-lg shadow-lg z-50 flex items-center';
      loadingIndicator.innerHTML = `
        <svg class="animate-spin -ml-1 mr-3 h-5 w-5 text-indigo-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <span>Finding safe spots...</span>
      `;
      document.body.appendChild(loadingIndicator);
    }
  }

  showErrorNotification(message) {
    // Create a notification to inform the user
    const notification = document.createElement('div');
    notification.className = 'absolute top-20 left-0 right-0 mx-auto w-5/6 max-w-md bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded z-50';
    notification.innerHTML = `
      <div class="flex">
        <div class="py-1"><svg class="fill-current h-6 w-6 text-red-500 mr-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M2.93 17.07A10 10 0 1 1 17.07 2.93 10 10 0 0 1 2.93 17.07zm12.73-1.41A8 8 0 1 0 4.34 4.34a8 8 0 0 0 11.32 11.32zM9 11V9h2v6H9v-4zm0-6h2v2H9V5z"/></svg></div>
        <div>
          <p class="font-bold">Error</p>
          <p class="text-sm">${message}</p>
        </div>
      </div>
    `;
    document.body.appendChild(notification);
    
    // Remove notification after 5 seconds
    setTimeout(() => {
      notification.remove();
    }, 5000);
  }
  
  showRoutePanel() {
    this.routeList.innerHTML = '';
    
    if (this.safeSpots.length === 0) {
      this.routeList.innerHTML = `
        <div class="p-4 text-center text-gray-500">
          <p>No safe spots found matching your criteria.</p>
          <p class="mt-2 text-sm">Try adjusting your filters or increasing the distance.</p>
        </div>
      `;
    } else {
      console.log(`Creating route items for ${this.safeSpots.length} safe spots`);
      
      // Create route items
      this.safeSpots.forEach(safeSpot => {
        const routeItem = document.createElement('div');
        routeItem.className = 'route-item p-4 border-b border-gray-200 hover:bg-gray-50 transition-colors duration-150';
        routeItem.dataset.id = safeSpot.id;
        
        // Create resource indicators
        const resourceIcons = [];
        if (safeSpot.resources.medicalSupport) resourceIcons.push('🏥');
        if (safeSpot.resources.foodSupplies) resourceIcons.push('🍲');
        if (safeSpot.resources.waterSupplies) resourceIcons.push('💧');
        if (safeSpot.resources.shelterBedding) resourceIcons.push('🛏️');
        
        const resourcesHtml = resourceIcons.length > 0 
          ? `<div class="flex space-x-1 mt-1">${resourceIcons.join('')}</div>` 
          : '';
        
        const capacityText = safeSpot.currentOccupancy < safeSpot.maxCapacity 
          ? `<span class="text-green-500">${safeSpot.currentOccupancy}/${safeSpot.maxCapacity}</span>` 
          : `<span class="text-red-500">${safeSpot.currentOccupancy}/${safeSpot.maxCapacity}</span>`;
        
        routeItem.innerHTML = `
          <div class="flex justify-between items-start w-full">
            <div class="flex-grow pr-2">
              <h4 class="font-medium text-lg">${safeSpot.name}</h4>
              <div class="flex items-center mt-1 text-sm">
                <span class="mr-3">${safeSpot.distance} miles</span>
                <span>${safeSpot.travelTimeMinutes} min</span>
              </div>
              ${resourcesHtml}
            </div>
            <div class="text-right min-w-[80px]">
              <div class="text-sm mt-1">Capacity: ${capacityText}</div>
            </div>
          </div>
          <div class="mt-3 flex justify-end">
            <button class="go-button hidden bg-indigo-500 text-white px-4 py-1 rounded text-sm hover:bg-indigo-600 transition-colors">Go</button>
          </div>
        `;
        
        routeItem.addEventListener('click', () => {
          this.selectListItem(safeSpot.id);
        });
  
        const goButton = routeItem.querySelector('.go-button');
        if (goButton) {
          goButton.addEventListener('click', (e) => {
            e.stopPropagation(); // Prevent the row click event
            this.showNavigationPanel(safeSpot);
          });
        }
        
        this.routeList.appendChild(routeItem);
      });
    }
    
    // Show the route panel
    this.navigationPanel.classList.add('hidden');
    this.routePanel.classList.remove('hidden');
  }

  selectSafeSpot(safeSpot) {
    this.selectedSafeSpot = safeSpot;
    this.selectListItem(safeSpot.id);
  }

  fixRouteListScrolling() {
    const filterPanel = document.getElementById('filterPanel');
    const routePanel = document.getElementById('routePanel');
    const navigationPanel = document.getElementById('navigationPanel');
    
    if (filterPanel && routePanel && navigationPanel) {
      // Set a fixed height for all panels (directly with inline style)
      const panelHeight = '400px';
      
      filterPanel.style.maxHeight = panelHeight;
      routePanel.style.maxHeight = panelHeight;
      navigationPanel.style.maxHeight = panelHeight;
      
      // Make sure the route list has overflow enabled
      const routeList = document.getElementById('routeList');
      if (routeList) {
        routeList.style.overflowY = 'auto';
        routeList.style.flexGrow = '1';
      }
      
      const style = document.createElement('style');
      style.textContent = `
        .hidden {
          display: none !important;
        }
      `;
      document.head.appendChild(style);
    }
  }
  
  async drawRoute(start, end) {
    if (!start || !end) return;
    
    try {
      // Remove existing route layer
      if (this.map.getLayer('route')) {
        this.map.removeLayer('route');
      }
      if (this.map.getSource('route')) {
        this.map.removeSource('route');
      }
      
      const query = `${start[0]},${start[1]};${end[0]},${end[1]}`;
      const url = `https://api.mapbox.com/directions/v5/mapbox/walking/${query}?geometries=geojson&access_token=${mapboxgl.accessToken}`;
      
      const response = await fetch(url);
      const data = await response.json();
      
      if (data.routes && data.routes.length > 0) {
        const route = data.routes[0];
        
        // Store the route coordinates for potential use in bounds calculations
        this.currentRouteCoordinates = route.geometry.coordinates;
        
        this.map.addSource('route', {
          type: 'geojson',
          data: {
            type: 'Feature',
            properties: {},
            geometry: route.geometry
          }
        });
        
        this.map.addLayer({
          id: 'route',
          type: 'line',
          source: 'route',
          layout: {
            'line-join': 'round',
            'line-cap': 'round'
          },
          paint: {
            'line-color': '#4B69FA',
            'line-width': 6,
            'line-opacity': 0.75
          }
        });
        
        return route.geometry.coordinates;
      }
    } catch (error) {
      console.error('Error drawing route:', error);
    }
    
    return null;
  }

  fitRouteBounds(coordinates) {
    if (!coordinates || coordinates.length === 0) return;
    
    const bounds = new mapboxgl.LngLatBounds();
    
    coordinates.forEach(coord => {
      bounds.extend(coord);
    });
    
    const routePanel = document.getElementById('routePanel');
    const navigationPanel = document.getElementById('navigationPanel');
    
    let visiblePanel = null;
    if (routePanel && !routePanel.classList.contains('hidden')) {
      visiblePanel = routePanel;
    } else if (navigationPanel && !navigationPanel.classList.contains('hidden')) {
      visiblePanel = navigationPanel;
    }
    
    const panelHeight = visiblePanel ? visiblePanel.offsetHeight : 400;
    
    // Calculate bottom padding to account for both the panel and bottom navigation bar
    const bottomPadding = panelHeight + 80; // 80px accounts for the bottom navigation bar and some extra space
    
    // Fit the map to these bounds with appropriate padding
    this.map.fitBounds(bounds, {
      padding: {
        top: 100,            // Top padding to account for header
        bottom: bottomPadding, // Bottom padding to account for the panel and navigation
        left: 50,            // Left padding
        right: 50             // Right padding
      },
      maxZoom: 15,          // Limit zoom level for better context
      duration: 1000        // Smooth animation duration
    });
  }
  
  showNavigationPanel(safeSpot) {
    // Update navigation panel title
    this.navigationTitle.textContent = `Route to ${safeSpot.name}`;
    
    // Create resource list
    const resources = [];
    if (safeSpot.resources.medicalSupport) resources.push('Medical Support');
    if (safeSpot.resources.foodSupplies) resources.push('Food Supplies');
    if (safeSpot.resources.waterSupplies) resources.push('Water Supplies');
    if (safeSpot.resources.shelterBedding) resources.push('Shelter/Bedding');
    
    const resourcesList = resources.length > 0 
      ? `<ul class="mt-2 text-sm">
          ${resources.map(resource => `<li class="flex items-center"><span class="text-green-500 mr-1">✓</span> ${resource}</li>`).join('')}
        </ul>` 
      : '<p class="mt-2 text-sm text-gray-500">No specific resources listed</p>';
    
    // Update route details
    this.routeDetails.innerHTML = `
      <div class="bg-gray-50 p-3 rounded-lg">
        <div class="text-lg mb-1">${safeSpot.name}</div>
        <div class="text-sm flex items-center">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 mr-1 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Estimated travel time: ${safeSpot.travelTimeMinutes} minutes</span>
        </div>
        <div class="text-sm flex items-center">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 mr-1 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <span>Distance: ${safeSpot.distance} miles</span>
        </div>
        <div class="text-sm flex items-center">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 mr-1 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
          </svg>
          <span>Capacity: ${safeSpot.currentOccupancy}/${safeSpot.maxCapacity}</span>
        </div>
        <div class="mt-3">
          <div class="font-medium">Available Resources:</div>
          ${resourcesList}
        </div>
      </div>
    `;
    
    // Show navigation panel
    this.routePanel.classList.add('hidden');
    this.navigationPanel.classList.remove('hidden');
    
    // Refit the map bounds to show the entire route
    setTimeout(() => {
      if (this.currentRouteCoordinates && this.currentRouteCoordinates.length > 0) {
        this.fitRouteBounds(this.currentRouteCoordinates);
      }
    }, 200);
  }
  
  startNavigationToSafeSpot(safeSpot) {
    // For now, just create a simple notification that navigation would start
    // In a real app, this would integrate with the device's navigation system
    const notification = document.createElement('div');
    notification.className = 'absolute top-20 left-0 right-0 mx-auto w-5/6 max-w-md bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded z-50';
    notification.innerHTML = `
      <div class="flex">
        <div class="py-1"><svg class="fill-current h-6 w-6 text-green-500 mr-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M10 0a10 10 0 110 20 10 10 0 010-20zm0 2a8 8 0 100 16 8 8 0 000-16zm2 8a2 2 0 11-4 0 2 2 0 014 0z"/></svg></div>
        <div>
          <p class="font-bold">Navigation Started</p>
          <p class="text-sm">Navigating to ${safeSpot.name} (${safeSpot.distance} km away)</p>
        </div>
      </div>
    `;
    document.body.appendChild(notification);
    
    // Remove notification after 5 seconds
    setTimeout(() => {
      notification.remove();
    }, 5000);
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
    
    document.head.appendChild(style);
  }
}

// Initialize the FindSafeSpot app when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  window.findSafeSpotApp = new FindSafeSpot();
});

export default FindSafeSpot;