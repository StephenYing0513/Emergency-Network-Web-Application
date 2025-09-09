class FormManager {
  showCreateForm(map, marker, onSave, onCancel) {
    return this.createSafeSpotForm(false, map, null, marker, onSave, onCancel);
  }

  showEditForm(map, safeSpot, marker, onSave, onCancel) {
    return this.createSafeSpotForm(true, map, safeSpot, marker, onSave, onCancel);
  }

  createSafeSpotForm(isEdit, map, safeSpot, marker, onSave, onCancel) {
    this.clearExistingPopups();
    
    const coordinates = marker.getLngLat();
    const defaultValues = this.getDefaultValues(isEdit, safeSpot);
    const formConfig = this.getFormConfig(isEdit);
    
    // Create a popup with the form
    const popup = this.createPopup(map, coordinates);
    
    // Set HTML content for the popup
    popup.setHTML(this.generateFormHTML(formConfig, defaultValues));
    
    // Set up event handlers
    this.setupEventHandlers(isEdit, formConfig.formId, formConfig.cancelBtnId, safeSpot, marker, popup, onSave, onCancel);
    
    return popup;
  }

  clearExistingPopups() {
    const existingPopups = document.getElementsByClassName('mapboxgl-popup');
    if (existingPopups.length) {
      Array.from(existingPopups).forEach(popup => popup.remove());
    }
  }

  getDefaultValues(isEdit, safeSpot) {
    if (isEdit) {
      return {
        name: safeSpot.name,
        maxCapacity: safeSpot.capacity.max,
        currentOccupancy: safeSpot.capacity.current,
        medicalSupport: safeSpot.resources.medicalSupport,
        foodSupplies: safeSpot.resources.foodSupplies,
        waterSupplies: safeSpot.resources.waterSupplies,
        shelterBedding: safeSpot.resources.shelterBedding
      };
    } else {
      return {
        name: '',
        maxCapacity: '',
        currentOccupancy: '0',
        medicalSupport: false,
        foodSupplies: false,
        waterSupplies: false,
        shelterBedding: false
      };
    }
  }

  getFormConfig(isEdit) {
    return {
      formTitle: isEdit ? 'Edit Safe Spot' : 'Add New Safe Spot',
      submitButtonText: isEdit ? 'Save Changes' : 'Save',
      formId: isEdit ? 'editSafeSpotForm' : 'newSafeSpotForm',
      cancelBtnId: isEdit ? 'cancelEditSafeSpot' : 'cancelSafeSpot'
    };
  }

  createPopup(map, coordinates) {
    const popup = new mapboxgl.Popup({ 
      offset: 25, 
      closeOnClick: false,
      maxWidth: '350px',
      closeButton: true
    }).setLngLat(coordinates);
    
    popup.addTo(map);
    return popup;
  }

  generateFormHTML(formConfig, defaultValues) {
    return `
      <div class="p-4">
        <h3 class="font-bold text-xl mb-4">${formConfig.formTitle}</h3>
        <form id="${formConfig.formId}" class="space-y-4">
          ${this.generateBasicInputsHTML(defaultValues)}
          ${this.generateResourcesCheckboxesHTML(defaultValues)}
          <div class="flex justify-between pt-2">
            <button type="button" id="${formConfig.cancelBtnId}" class="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded font-medium">Cancel</button>
            <button type="submit" class="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded font-medium">${formConfig.submitButtonText}</button>
          </div>
        </form>
      </div>
    `;
  }

  generateBasicInputsHTML(defaultValues) {
    return `
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Safe Spot Name:</label>
        <input type="text" id="spotName" class="w-full px-3 py-2 border rounded shadow-sm focus:ring-indigo-500 focus:border-indigo-500" required value="${defaultValues.name}">
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Maximum Capacity:</label>
        <input type="number" id="maxCapacity" class="w-full px-3 py-2 border rounded shadow-sm focus:ring-indigo-500 focus:border-indigo-500" required min="1" value="${defaultValues.maxCapacity}">
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Current Occupancy:</label>
        <input type="number" id="currentOccupancy" class="w-full px-3 py-2 border rounded shadow-sm focus:ring-indigo-500 focus:border-indigo-500" required min="0" value="${defaultValues.currentOccupancy}">
      </div>
    `;
  }

  generateResourcesCheckboxesHTML(defaultValues) {
    return `
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-2">Resources:</label>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
          <label class="inline-flex items-center">
            <input type="checkbox" id="medicalSupport" class="rounded text-indigo-600 focus:ring-indigo-500 h-5 w-5" ${defaultValues.medicalSupport ? 'checked' : ''}>
            <span class="ml-2">Medical Support</span>
          </label>
          <label class="inline-flex items-center">
            <input type="checkbox" id="foodSupplies" class="rounded text-indigo-600 focus:ring-indigo-500 h-5 w-5" ${defaultValues.foodSupplies ? 'checked' : ''}>
            <span class="ml-2">Food Supplies</span>
          </label>
          <label class="inline-flex items-center">
            <input type="checkbox" id="waterSupplies" class="rounded text-indigo-600 focus:ring-indigo-500 h-5 w-5" ${defaultValues.waterSupplies ? 'checked' : ''}>
            <span class="ml-2">Water Supplies</span>
          </label>
          <label class="inline-flex items-center">
            <input type="checkbox" id="shelterBedding" class="rounded text-indigo-600 focus:ring-indigo-500 h-5 w-5" ${defaultValues.shelterBedding ? 'checked' : ''}>
            <span class="ml-2">Shelter/Bedding</span>
          </label>
        </div>
      </div>
    `;
  }

  setupEventHandlers(isEdit, formId, cancelBtnId, safeSpot, marker, popup, onSave, onCancel) {
    // Handle form submission
    document.getElementById(formId).addEventListener('submit', (event) => {
      event.preventDefault();
      
      const formData = this.collectFormData();
      
      // Validate input
      if (!this.validateFormData(formData)) {
        return;
      }
      
      // For new safe spots, get the coordinates
      if (!isEdit) {
        const finalCoordinates = marker.getLngLat();
        formData.coordinates = [finalCoordinates.lng, finalCoordinates.lat];
      }
      
      if (isEdit) {
        onSave(safeSpot.id, formData, marker, popup);
      } else {
        onSave(formData, popup);
      }
    });
    
    // Handle cancel button click
    document.getElementById(cancelBtnId).addEventListener('click', () => {
      popup.remove();
      onCancel();
    });
    
    // Handle popup close button click
    popup.on('close', () => {
      onCancel();
    });
  }

  collectFormData() {
    return {
      name: document.getElementById('spotName').value,
      maxCapacity: parseInt(document.getElementById('maxCapacity').value),
      currentOccupancy: parseInt(document.getElementById('currentOccupancy').value),
      resources: {
        medicalSupport: document.getElementById('medicalSupport').checked,
        foodSupplies: document.getElementById('foodSupplies').checked,
        waterSupplies: document.getElementById('waterSupplies').checked,
        shelterBedding: document.getElementById('shelterBedding').checked
      }
    };
  }

  validateFormData(formData) {
    if (formData.currentOccupancy > formData.maxCapacity) {
      alert('Error: Current occupancy cannot exceed maximum capacity');
      return false;
    }
    return true;
  }
}

export default FormManager;