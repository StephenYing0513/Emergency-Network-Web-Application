/**
 * Missing citizen sound alert socket handler
 * This file sets up socket.io event handlers for the missing citizen sound alert functionality
 */

// Flag to track if the handler has already been initialized
let handlerInitialized = false;

const setupMissingSoundHandler = (io) => {
    // Only set up the handler once
    if (handlerInitialized) {
        return;
    }
        
    // Set up connection handler
    io.on('connection', (socket) => {
        // Handle user joining their room
        socket.on('join-room', (data) => {
            if (data.username) {
                // Join a room named after the username to target specific users
                socket.join(data.username);
            }
        });
        
        // Handle sound alert acknowledgment
        socket.on('sound-acknowledged', (data) => {
            if (data.username) {
                // Broadcast to all connected clients that the sound was acknowledged
                io.emit('sound-acknowledged-notification', {
                    username: data.username,
                    timestamp: new Date().toISOString()
                });
                
                console.log(`Sound alert acknowledged by ${data.username}`);
            }
        });
    });
    
    // Mark the handler as initialized
    handlerInitialized = true;
};

export default setupMissingSoundHandler;