document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('createReportForm');
  if (!form) return; // Early return if form not found
  
  // DOM elements
  const elements = {
    uploadButton: document.getElementById('uploadButton'),
    imageInput: document.getElementById('imageInput'),
    previewContainer: document.getElementById('imagePreviewContainer'),
    previewGrid: document.getElementById('previewGrid'),
    feedbackMessage: document.getElementById('feedbackMessage')
  };
  
  // Initialize event listeners
  initializeImageUpload(elements);
  initializeFormSubmission(form, elements);
});

// Initialize image upload and preview functionality
function initializeImageUpload(elements) {
  const { uploadButton, imageInput, previewContainer, previewGrid } = elements;
  
  if (!uploadButton || !imageInput) return;
  
  // Handle upload button click
  uploadButton.addEventListener('click', () => imageInput.click());
  
  // Handle image selection
  imageInput.addEventListener('change', (event) => handleImageSelection(event, previewContainer, previewGrid));
}

// Handle selected images and create previews
function handleImageSelection(event, previewContainer, previewGrid) {
  const files = event.target.files;
  
  if (!files.length) {
    previewContainer.classList.add('hidden');
    return;
  }
  
  // Show container and clear previous previews
  previewContainer.classList.remove('hidden');
  previewGrid.innerHTML = '';
  
  // Create previews for each file (up to 6)
  const maxFilesToShow = Math.min(files.length, 6);
  let validationError = null;
  
  for (let i = 0; i < maxFilesToShow; i++) {
    const file = files[i];
    const error = validateImage(file);
    
    if (error) {
      validationError = error;
      continue;
    }
    
    createImagePreview(file, previewGrid);
  }
  
  // Show count if there are more files than previews
  if (files.length > 6) {
    addExtraImagesCount(previewGrid, files.length - 6);
  }
  
  // Show validation error if any
  if (validationError) {
    showError('image', validationError);
  }
}

// Validate image file type and size
function validateImage(file) {
  const validTypes = ['image/jpeg', 'image/png', 'image/gif'];
  
  if (!validTypes.includes(file.type)) {
    return 'Only JPG, PNG and GIF images are allowed';
  }
  
  if (file.size > 5 * 1024 * 1024) {
    return 'Image size must be less than 5MB';
  }
  
  return null;
}

// Create image preview element
function createImagePreview(file, previewGrid) {
  const reader = new FileReader();
  
  reader.onload = (e) => {
    const previewItem = document.createElement('div');
    previewItem.className = 'aspect-square rounded-md overflow-hidden bg-gray-100';
    
    const img = document.createElement('img');
    img.src = e.target.result;
    img.className = 'w-full h-full object-cover';
    img.alt = 'Image preview';
    
    previewItem.appendChild(img);
    previewGrid.appendChild(previewItem);
  };
  
  reader.readAsDataURL(file);
}

// Add indicator for additional images
function addExtraImagesCount(previewGrid, count) {
  const countElem = document.createElement('div');
  countElem.className = 'text-center mt-2 text-sm text-gray-600';
  countElem.textContent = `+${count} more images`;
  previewGrid.appendChild(countElem);
}

// Initialize form submission handling
function initializeFormSubmission(form, elements) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAllErrors();
    
    if (!validateForm()) return;
    
    await submitForm(form, elements.feedbackMessage);
  });
}

// Validate form fields
function validateForm() {
  let isValid = true;
  
  // Validate title
  const title = document.getElementById('title').value;
  if (!title) {
    showError('title', 'Title is required');
    isValid = false;
  }
  
  // Validate description
  const description = document.getElementById('description').value;
  if (!description) {
    showError('description', 'Description is required');
    isValid = false;
  }
  
  return isValid;
}

// Submit form data
async function submitForm(form, feedbackElement) {
  const formData = new FormData(form);
  
  try {
    const response = await axios.post('/emergency-reports', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    
    emitSocketEvent(response.data.report);
    window.location.href = '/emergency-reports';
  } catch (error) {
    handleSubmissionError(error, feedbackElement);
  }
}

// Emit socket event for real-time updates
function emitSocketEvent(report) {
  if (!window.io) return;
  
  const socket = io();
  socket.emit('newEmergencyReport', report);
}

// Handle form submission errors
function handleSubmissionError(error, feedbackElement) {
  console.error(error);
  
  if (!error.response || !error.response.data) {
    showGenericError(feedbackElement);
    return;
  }
  
  const errorMessage = error.response.data.message;
  if (!errorMessage) {
    showGenericError(feedbackElement);
    return;
  }
  
  // Map error to specific field
  if (errorMessage.includes('title')) {
    showError('title', errorMessage);
  } else if (errorMessage.includes('description')) {
    showError('description', errorMessage);
  } else if (errorMessage.includes('severity')) {
    showError('severity', errorMessage);
  } else if (errorMessage.includes('Image') || errorMessage.includes('image')) {
    showError('image', errorMessage);
  } else {
    showFeedbackMessage(feedbackElement, errorMessage, 'error');
  }
}

// Show generic error message
function showGenericError(feedbackElement) {
  showFeedbackMessage(
    feedbackElement, 
    'Error submitting report. Please try again.', 
    'error'
  );
}

// Show field-specific error
function showError(fieldId, message) {
  const errorElement = document.getElementById(`${fieldId}-error`);
  if (!errorElement) return;
  
  errorElement.textContent = message;
  errorElement.classList.remove('hidden');
}

// Hide field-specific error
function hideError(fieldId) {
  const errorElement = document.getElementById(`${fieldId}-error`);
  if (!errorElement) return;
  
  errorElement.classList.add('hidden');
}

// Hide all error messages
function hideAllErrors() {
  const errorElements = document.querySelectorAll('[id$="-error"]');
  errorElements.forEach(element => element.classList.add('hidden'));
  
  const feedback = document.getElementById('feedbackMessage');
  if (feedback) {
    feedback.classList.add('hidden');
  }
}

// Show feedback message
function showFeedbackMessage(element, message, type) {
  if (!element) return;
  
  element.innerText = message;
  element.classList.remove('hidden');
  
  // Set appropriate styling
  if (type === 'error') {
    element.classList.remove('bg-green-100', 'text-green-700');
    element.classList.add('bg-red-100', 'text-red-500');
  } else {
    element.classList.remove('bg-red-100', 'text-red-500');
    element.classList.add('bg-green-100', 'text-green-700');
  }
}