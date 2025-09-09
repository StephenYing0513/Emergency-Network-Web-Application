/**
 * AccountStatusHandler.js - Global script for handling account status changes
 * This script should be included in all pages to enable account status monitoring
 */
document.addEventListener('DOMContentLoaded', () => {
    // Initialize socket connection (using the existing socket.io connection)
    const socket = io();
    
    // Only proceed if we have a current username
    if (!window.currentUsername) {
        console.log('No current username available, account status monitoring disabled');
        return;
    }
    
    // Join the user's personal room for targeted notifications
    socket.emit('join-room', {
        username: window.currentUsername
    });
    
    // Create account deactivated modal if it doesn't exist
    if (!document.getElementById('accountDeactivatedModal')) {
        const accountDeactivatedModal = document.createElement('div');
        accountDeactivatedModal.id = 'accountDeactivatedModal';
        accountDeactivatedModal.className = 'fixed inset-0 bg-gray-800 bg-opacity-90 hidden items-center justify-center z-50';
        accountDeactivatedModal.innerHTML = `
            <div class="bg-white rounded-lg max-w-md w-full p-6">
                <div class="text-center">
                    <h3 class="text-xl font-bold text-red-600 mb-2">Account Deactivated</h3>
                    <p id="accountDeactivatedMessage" class="text-gray-800 text-lg mb-2">Your account has been deactivated by an administrator.</p>
                    <p class="text-gray-600 mt-2">You will be logged out in <span id="logoutCountdown" class="font-bold text-red-600">5</span> seconds.</p>
                </div>
                <div class="mt-4 flex justify-center">
                    <button id="logoutBtn" class="bg-red-500 hover:bg-red-600 text-white font-bold py-3 px-8 rounded-lg transition-colors text-lg">
                        Logout Now
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(accountDeactivatedModal);
    }
    
    // Variable to store the countdown interval
    let countdownInterval = null;
    
    // Function to perform logout
    const performLogout = () => {
        // Clear the interval if it exists
        if (countdownInterval) {
            clearInterval(countdownInterval);
            countdownInterval = null;
        }
        
        // Call the existing logout function
        if (typeof window.logout === 'function') {
            window.logout();
        } else {
            // Fallback if logout function isn't available
            console.error('Logout function not found, redirecting to logout page');
            window.location.href = '/logout';
        }
    };
    
    // Start countdown timer
    const startCountdown = () => {
        let secondsLeft = 5;
        const countdownElement = document.getElementById('logoutCountdown');
        
        // Update the countdown every second
        countdownInterval = setInterval(() => {
            secondsLeft--;
            
            // Update the UI
            if (countdownElement) {
                countdownElement.textContent = secondsLeft;
            }
            
            // When countdown reaches 0, logout
            if (secondsLeft <= 0) {
                performLogout();
            }
        }, 1000);
    };
    
    // Listen for account deactivation from the server
    socket.on('account-deactivated', (data) => {
        console.log('Received account deactivation notification:', data);
        
        // Update the message if provided
        const accountDeactivatedMessage = document.getElementById('accountDeactivatedMessage');
        if (data.message) {
            accountDeactivatedMessage.textContent = data.message;
        }
        
        // Show the modal
        const accountDeactivatedModal = document.getElementById('accountDeactivatedModal');
        accountDeactivatedModal.classList.remove('hidden');
        accountDeactivatedModal.classList.add('flex');
        
        // Prevent any interaction with the rest of the page
        document.body.classList.add('overflow-hidden');
        
        // Start the countdown
        startCountdown();
    });
    
    // Handle logout button click
    document.body.addEventListener('click', (event) => {
        if (event.target.id === 'logoutBtn') {
            performLogout();
        }
    });
});