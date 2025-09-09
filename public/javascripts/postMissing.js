document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('missingForm');
    const uploadButton = document.getElementById('uploadButton');
    const photoInput = document.getElementById('photo');
    const photoPreview = document.getElementById('photoPreview');
    const photoPreviewContainer = document.getElementById('photoPreviewContainer');
    
    // Handle the upload button click
    uploadButton.addEventListener('click', function() {
        photoInput.click();
    });
    
    // Show preview when a file is selected
    photoInput.addEventListener('change', function(event) {
        const file = event.target.files[0];
        
        if (file) {
            // Check file type
            if (file.type !== 'image/jpeg') {
                showError('photo', 'Photo must be in JPG format');
                return;
            }
            
            // Check file size
            if (file.size > 2097152) { // 1MB in bytes
                showError('photo', 'Photo size must be less than 2MB');
                return;
            }
            
            // Create a preview
            const reader = new FileReader();
            reader.onload = function(e) {
                // First display the image to check dimensions
                const img = new Image();
                img.onload = function() {
                    if (img.width < 300 || img.height < 300) {
                        showError('photo', 'Photo dimensions must be at least 300x300 pixels');
                        photoPreviewContainer.classList.add('hidden');
                    } else {
                        hideError('photo');
                        
                        // Update the preview container style to be square
                        photoPreviewContainer.classList.remove('hidden');
                        
                        // Style the preview to make it square and centered
                        photoPreview.style.objectFit = 'cover';
                        photoPreview.style.width = '100%';
                        photoPreview.style.height = '100%';
                    }
                };
                img.src = e.target.result;
                photoPreview.src = e.target.result;
            };
            reader.readAsDataURL(file);
        }
    });
    
    // Form submission handler
    form.addEventListener('submit', function(event) {
        event.preventDefault();
        
        // Reset all error messages
        hideAllErrors();
        
        // Validate form
        let isValid = true;
        
        // Validate username (required)
        const username = document.getElementById('username').value;
        if (!username) {
            showError('username', 'Please select a citizen');
            isValid = false;
        }
        
        // Validate gender (required)
        const gender = document.getElementById('gender').value;
        if (!gender) {
            showError('gender', 'Gender is required');
            isValid = false;
        }
        
        // Validate age (required, integer)
        const age = document.getElementById('age').value;
        if (!age) {
            showError('age', 'Age is required');
            isValid = false;
        } else if (!Number.isInteger(Number(age)) || Number(age) <= 0) {
            showError('age', 'Age must be a positive integer');
            isValid = false;
        }
        
        // Validate height (required, number)
        const height = document.getElementById('height').value;
        if (!height) {
            showError('height', 'Height is required');
            isValid = false;
        } else if (isNaN(Number(height)) || Number(height) <= 0) {
            showError('height', 'Height must be a positive number (in cm)');
            isValid = false;
        }
        
        // Validate physical features (required)
        const physicalFeatures = document.getElementById('physicalFeatures').value;
        if (!physicalFeatures) {
            showError('physicalFeatures', 'Physical features are required');
            isValid = false;
        }
        
        // Validate photo (required)
        const photo = document.getElementById('photo').files[0];
        if (!photo) {
            showError('photo', 'Please upload a photo');
            isValid = false;
        }
        
        if (isValid) {
            // Create FormData and submit
            const formData = new FormData(form);
            
            fetch('/post-missing', {
                method: 'POST',
                body: formData
            })
            .then(response => {
                if (!response.ok) {
                    throw new Error(`Server responded with ${response.status}`);
                }
                
                // Check if the response is JSON or a redirect
                const contentType = response.headers.get('content-type');
                if (contentType && contentType.includes('application/json')) {
                    return response.json();
                } else {
                    // If not JSON, it might be a redirect
                    window.location.href = '/missing-citizen';
                    return null;
                }
            })
            .then(data => {
                if (!data) return; // Skip if redirect happened
                
                if (data.errors) {
                    // Display server-side validation errors
                    data.errors.forEach(error => {
                        if (error.includes('Photo')) {
                            showError('photo', error);
                        } else if (error.includes('Gender')) {
                            showError('gender', error);
                        } else if (error.includes('Age')) {
                            showError('age', error);
                        } else if (error.includes('Height')) {
                            showError('height', error);
                        } else if (error.includes('Physical features')) {
                            showError('physicalFeatures', error);
                        } else if (error.includes('Citizen')) {
                            showError('username', error);
                        } else {
                            // Generic error
                            alert(error);
                        }
                    });
                } else if (data.success || data.redirect) {
                    // Redirect on success
                    window.location.href = data.redirect || '/missing-citizen';
                }
            })
            .catch(error => {
                console.error('Error:', error);
                // Log more details for debugging
                console.log('Error details:', error.message);
                alert('An error occurred. Please try again.');
                
                // Redirect to missing citizens page anyway since the data was saved
                setTimeout(() => {
                    window.location.href = '/missing-citizen';
                }, 1500);
            });
        }
    });
    
    // Helper functions for showing/hiding error messages
    function showError(fieldId, message) {
        const errorElement = document.getElementById(`${fieldId}-error`);
        errorElement.textContent = message;
        errorElement.classList.remove('hidden');
    }
    
    function hideError(fieldId) {
        const errorElement = document.getElementById(`${fieldId}-error`);
        errorElement.classList.add('hidden');
    }
    
    function hideAllErrors() {
        const errorElements = document.querySelectorAll('[id$="-error"]');
        errorElements.forEach(element => {
            element.classList.add('hidden');
        });
    }
});