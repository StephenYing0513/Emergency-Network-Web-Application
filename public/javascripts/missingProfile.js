// Initialize socket connection
const socket = io();
const citizenUsername = window.citizenUsername;

// Add a navigation helper to the window object if it doesn't exist
if (!window.navigateInternal) {
    window.navigateInternal = function(url) {
        // Set isInternalNavigation flag if it exists
        if (typeof isInternalNavigation !== 'undefined') {
            isInternalNavigation = true;
        }
        
        // First try using a link click (which should trigger the click event listener)
        const link = document.createElement('a');
        link.href = url;
        link.style.display = 'none';
        document.body.appendChild(link);
        
        // Try using standard click event
        try {
            link.click();
            document.body.removeChild(link);
            return;
        } catch (e) {
            console.error("Link click failed:", e);
        }
        
        // Fall back to direct location change
        window.location.href = url;
    };
}

// DOM Elements
const editFeaturesBtn = document.getElementById('editFeaturesBtn');
const editButtonContainer = document.getElementById('editButtonContainer');
const editControlsContainer = document.getElementById('editControlsContainer');
const featuresViewMode = document.getElementById('featuresViewMode');
const featuresEditMode = document.getElementById('featuresEditMode');
const physicalFeaturesTextarea = document.getElementById('physicalFeaturesTextarea');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const saveEditBtn = document.getElementById('saveEditBtn');
const markAsFoundBtn = document.getElementById('markAsFoundBtn');

// Alert Modal Elements
const alertModal = document.getElementById('alertModal');
const alertTitle = document.getElementById('alertTitle');
const alertMessage = document.getElementById('alertMessage');
const closeAlertBtn = document.getElementById('closeAlertBtn');

// Sound Alert Modal Elements
const soundAlertModal = document.getElementById('soundAlertModal');
const soundAlertMessage = document.getElementById('soundAlertMessage');
const stopSoundBtn = document.getElementById('stopSoundBtn');

// Audio element for alert sound
let alertSound = new Audio('/sounds/alert.mp3');
alertSound.loop = true;

// Handle Edit Mode Toggle
editFeaturesBtn.addEventListener('click', () => {
    featuresViewMode.classList.add('hidden');
    featuresEditMode.classList.remove('hidden');
    // Hide edit button and show edit controls
    editButtonContainer.classList.add('hidden');
    editControlsContainer.classList.remove('hidden');
    physicalFeaturesTextarea.focus();
});

// Handle Cancel Edit
cancelEditBtn.addEventListener('click', () => {
    featuresViewMode.classList.remove('hidden');
    featuresEditMode.classList.add('hidden');
    // Show edit button and hide edit controls
    editButtonContainer.classList.remove('hidden');
    editControlsContainer.classList.add('hidden');
    // Reset the textarea to the original content
    physicalFeaturesTextarea.value = featuresViewMode.querySelector('p').textContent;
});

// Handle Save Edit
saveEditBtn.addEventListener('click', async () => {
    const newFeatures = physicalFeaturesTextarea.value.trim();
    
    if (!newFeatures) {
        showAlert('Error', 'Physical features cannot be empty');
        return;
    }
    
    try {
        const response = await axios.put(`/missing-citizen/${citizenUsername}/features`, {
            physicalFeatures: newFeatures
        });
        
        if (response.data.success) {
            // Update the view
            featuresViewMode.querySelector('p').textContent = newFeatures;
            featuresViewMode.classList.remove('hidden');
            featuresEditMode.classList.add('hidden');
            // Show edit button and hide edit controls
            editButtonContainer.classList.remove('hidden');
            editControlsContainer.classList.add('hidden');
            
            // Success popup removed
        } else {
            showAlert('Error', response.data.message || 'Failed to update physical features');
        }
    } catch (error) {
        console.error('Error updating physical features:', error);
        showAlert('Error', error.response?.data?.message || 'Failed to update physical features');
    }
});

// Handle Mark as Found & Delete - Removed confirmation
markAsFoundBtn.addEventListener('click', async () => {
    try {
        const response = await axios.delete(`/missing-citizen/${citizenUsername}`);
        
        if (response.data.success) {
            showAlert('Success', `${citizenUsername} has been marked as found`, () => {
                // Use our navigateInternal helper if available
                if (window.navigateInternal) {
                    window.navigateInternal('/missing-citizen');
                } else {
                    // Fall back to standard navigation
                    window.location.href = '/missing-citizen';
                }
            });
        } else {
            showAlert('Error', response.data.message || 'Failed to mark as found');
        }
    } catch (error) {
        console.error('Error marking as found:', error);
        
        // Handle authentication errors - redirect to login if unauthorized
        if (error.response && error.response.status === 401) {
            showAlert('Authentication Error', 'You need to be logged in to perform this action', () => {
                // Use our navigateInternal helper if available
                if (window.navigateInternal) {
                    window.navigateInternal('/login');
                } else {
                    // Fall back to standard navigation
                    window.location.href = '/login';
                }
            });
        } else {
            showAlert('Error', error.response?.data?.message || 'Failed to mark as found');
        }
    }
});

// Listen for sound alerts from the server
socket.on('play-sound', (data) => {
    if (data.username === window.currentUsername) {
        // Start playing the sound
        alertSound.play().catch(err => {
            console.error('Error playing sound:', err);
        });
        
        // Show the alert modal
        soundAlertModal.classList.remove('hidden');
        soundAlertModal.classList.add('flex');
        
        if (data.triggeredBy) {
            soundAlertMessage.textContent = `${data.triggeredBy} is looking for you!`;
        } else {
            soundAlertMessage.textContent = 'Someone is looking for you!';
        }
    }
});

// Stop sound when button is clicked
stopSoundBtn.addEventListener('click', () => {
    alertSound.pause();
    alertSound.currentTime = 0;
    soundAlertModal.classList.add('hidden');
    soundAlertModal.classList.remove('flex');
    
    // Notify the server that the sound was acknowledged
    socket.emit('sound-acknowledged', {
        username: window.currentUsername
    });
});

// Utility function to show alerts
function showAlert(title, message, callback) {
    alertTitle.textContent = title;
    alertMessage.textContent = message;
    alertModal.classList.remove('hidden');
    alertModal.classList.add('flex');
    
    // If callback provided, execute it when modal is closed
    if (typeof callback === 'function') {
        closeAlertBtn.onclick = () => {
            alertModal.classList.add('hidden');
            alertModal.classList.remove('flex');
            callback();
        };
    } else {
        closeAlertBtn.onclick = () => {
            alertModal.classList.add('hidden');
            alertModal.classList.remove('flex');
        };
    }
}

// Initialize the page on load
document.addEventListener('DOMContentLoaded', () => {
    // Join the socket room for this user to receive alerts
    socket.emit('join-room', {
        username: window.currentUsername
    });
});