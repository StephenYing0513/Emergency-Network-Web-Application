/**
 * AlertSound.js - Global script for handling sound alerts for missing citizens
 * This script should be included in all pages to enable sound alert functionality
 */
document.addEventListener('DOMContentLoaded', () => {
    // Initialize socket connection (using the existing socket.io connection)
    const socket = io();
    
    // Only proceed if we have a current username
    if (!window.currentUsername) {
        console.log('No current username available, alert functionality disabled');
        return;
    }
    
    // Join the user's personal room for targeted alerts
    socket.emit('join-room', {
        username: window.currentUsername
    });
    
    // Create alert modal if it doesn't exist
    if (!document.getElementById('soundAlertModal')) {
        const soundAlertModal = document.createElement('div');
        soundAlertModal.id = 'soundAlertModal';
        soundAlertModal.className = 'fixed inset-0 bg-red-500 bg-opacity-90 hidden items-center justify-center z-50';
        soundAlertModal.innerHTML = `
            <div class="bg-white rounded-lg max-w-md w-full p-6">
                <div class="text-center">
                    <h3 class="text-xl font-bold text-red-600 mb-2">ALERT!</h3>
                    <p id="soundAlertMessage" class="text-gray-800 text-lg">Someone is looking for you!</p>
                </div>
                <div class="mt-8 flex justify-center">
                    <button id="stopSoundBtn" class="bg-red-500 hover:bg-red-600 text-white font-bold py-3 px-8 rounded-lg transition-colors text-lg">
                        STOP SOUND
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(soundAlertModal);
    }
    
    // Create notification div for status messages
    const notificationContainer = document.createElement('div');
    notificationContainer.id = 'notification-container';
    notificationContainer.className = 'fixed top-16 right-4 z-50';
    document.body.appendChild(notificationContainer);
    
    // Create audio element if it doesn't exist
    let alertSound = new Audio('/sounds/alert.mp3');
    alertSound.loop = true;
    
    // Handle alert buttons (only on missing citizens page)
    if (window.location.pathname.includes('missing-citizen')) {
        document.body.addEventListener('click', (event) => {
            // Check if the clicked element is an alert button
            if (event.target.classList.contains('alert-button') || 
                event.target.closest('.alert-button')) {
                
                const button = event.target.classList.contains('alert-button') ? 
                    event.target : event.target.closest('.alert-button');
                
                const username = button.dataset.username;
                if (!username) return;
                
                // Prevent default anchor behavior
                event.preventDefault();
                
                // Flag as internal navigation to prevent logout
                if (typeof isInternalNavigation !== 'undefined') {
                    isInternalNavigation = true;
                }
                
                // Show loading state on the button
                const originalButtonContent = button.innerHTML;
                button.innerHTML = `
                    <svg class="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                `;
                
                // Send alert request
                axios.get(`/alert-found/${username}`, {
                    headers: {
                        'Accept': 'application/json'
                    }
                })
                .then(response => {
                    // Restore original button content
                    button.innerHTML = originalButtonContent;
                    
                    if (response.data.success) {
                        // Show success message in modal
                        showAlertMessage('Success', 'Sound alert sent successfully!');
                    } else {
                        // Show error message in modal
                        showAlertMessage('Alert Failed', response.data.message || 'Failed to send alert');
                    }
                })
                .catch(error => {
                    // Restore original button content
                    button.innerHTML = originalButtonContent;
                    
                    console.error("Error sending alert:", error);
                    console.log("Response:", error.response);
                    
                    // Get appropriate error message
                    let errorMessage = 'Error sending alert';
                    
                    if (error.response) {
                        // The request was made and the server responded with a status code
                        // that falls out of the range of 2xx
                        errorMessage = error.response.data?.message || errorMessage;
                    } else if (error.request) {
                        // The request was made but no response was received
                        errorMessage = 'No response from server';
                    } else {
                        // Something happened in setting up the request that triggered an Error
                        errorMessage = error.message;
                    }
                    
                    // Show error message in modal
                    showAlertMessage('Alert Failed', errorMessage);
                });
            }
        });
    }
    
    // Listen for sound alerts from the server
    socket.on('play-sound', (data) => {
        if (data.username === window.currentUsername) {
            console.log('Received sound alert for current user');
            
            // Start playing the sound
            alertSound.play().catch(err => {
                console.error('Error playing sound:', err);
            });
            
            // Show the alert modal
            const soundAlertModal = document.getElementById('soundAlertModal');
            soundAlertModal.classList.remove('hidden');
            soundAlertModal.classList.add('flex');
            
            const soundAlertMessage = document.getElementById('soundAlertMessage');
            if (data.triggeredBy) {
                soundAlertMessage.textContent = `${data.triggeredBy} is looking for you!`;
            } else {
                soundAlertMessage.textContent = 'Someone is looking for you!';
            }
        }
    });
    
    // Stop sound when button is clicked
    document.body.addEventListener('click', (event) => {
        if (event.target.id === 'stopSoundBtn') {
            alertSound.pause();
            alertSound.currentTime = 0;
            const soundAlertModal = document.getElementById('soundAlertModal');
            soundAlertModal.classList.add('hidden');
            soundAlertModal.classList.remove('flex');
            
            // Notify the server that the sound was acknowledged
            socket.emit('sound-acknowledged', {
                username: window.currentUsername
            });
        }
    });
    
    // Listen for sound acknowledgements
    socket.on('sound-acknowledged-notification', (data) => {
        // Only show this to admins or relevant people
        if (window.location.pathname.includes('missing-citizen')) {
            showNotification(`${data.username} acknowledged the alert`, 'info');
        }
    });
    
    // Utility function to show notifications
    function showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `p-4 rounded-lg shadow-lg mb-2 transition-opacity duration-300 ${
            type === 'success' ? 'bg-green-500 text-white' : 
            type === 'error' ? 'bg-red-500 text-white' : 
            'bg-blue-500 text-white'
        }`;
        notification.textContent = message;
        
        // Add to container
        const container = document.getElementById('notification-container');
        container.appendChild(notification);
        
        // Remove after 3 seconds
        setTimeout(() => {
            notification.style.opacity = '0';
            setTimeout(() => {
                if (notification.parentNode === container) {
                    container.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }
    
    // Utility function to show alert message in modal
    function showAlertMessage(title, message) {
        const modal = document.getElementById('alertMessageModal');
        const titleElement = document.getElementById('alertMessageTitle');
        const messageElement = document.getElementById('alertMessageText');
        const closeButton = document.getElementById('closeAlertMessageBtn');
        
        titleElement.textContent = title;
        messageElement.textContent = message;
        
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        
        // Add event listener to close button
        const closeModal = () => {
            modal.classList.add('hidden');
            modal.classList.remove('flex');
            closeButton.removeEventListener('click', closeModal);
        };
        
        // Remove any existing listeners and add a new one
        closeButton.removeEventListener('click', closeModal);
        closeButton.addEventListener('click', closeModal);
        
        // Set internal navigation flag to prevent logout
        if (typeof isInternalNavigation !== 'undefined') {
            isInternalNavigation = true;
        }
    }
});