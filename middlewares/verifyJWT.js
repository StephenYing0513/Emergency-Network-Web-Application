import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET;

// Middleware to verify JWT
function verifyJWT(req, res, next) {
    if (process.env.NODE_ENV === 'test' && req.headers['x-test-user']) {
        return next();
      }
    const token = req.cookies.token; // get token from cookie
    if (!token) {
        if (req.originalUrl.startsWith('/api/')) {
            return res.status(401).json({ message: 'Unauthorized' });
        } else {
            // token not found, redirect to index
            return res.redirect('/');
        }
    }

    jwt.verify(token, JWT_SECRET, (err, decoded) => {
        if (err) {
            if (req.originalUrl.startsWith('/api/')) {
                return res.status(403).json({ message: 'Invalid Token' });
            } else {
                // token verification failed, redirect to index
                return res.redirect('/');
            }
        }   

        // Store the username or fallback if not present
        req.currentUsername = decoded.username || decoded.id || 'unknownUser';
        next();
    });
}

export default verifyJWT;