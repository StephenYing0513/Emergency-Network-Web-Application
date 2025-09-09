import jwt from 'jsonwebtoken';
import UserDAO from '../models/UserDAO.js';
import { formatDate } from '../utils/dateFormatter.js';
import { getUsernameFromCookie } from '../middlewares/authHelper.js';

const userDAO = new UserDAO(process.env.MONGO_URI);

const getUser = async (req, res) => {
    try {
        const currentUsername = await getUsernameFromCookie(req);
        if (!currentUsername) {
            return res.status(401).send('Invalid token');
        }

        console.log("currentUsername", currentUsername);

        const user = await userDAO.findByUsername(currentUsername);

        if (req.headers.accept === 'application/json' || req.query.format === 'json') {
            return res.status(200).json({
                username: user.username,
                status: user.status || 'undefined',
                statusTime: user.statusTime
            });
        }
        res.render('share-status', { user, currentUsername }); // Pass user data to EJS
    } catch (error) {
        console.error(error);
        res.status(500).send('Server error');
    }
};


// const updateStatus = async (req, res) => {
//     try {
//         const currentUsername = await getUsernameFromCookie(req);
//         if (!currentUsername) {
//             return res.status(401).send('Invalid token');
//         }

//         const { status } = req.body; // Get status from form

//         if (!status) {
//             return res.status(400).send("Status is required.");
//         }

//         const statusTime = new Date(); 
//         await userDAO.updateCitizenStatus(currentUsername, { status, statusTime });

//         const formattedTime = formatDate(statusTime);

//         req.io.emit("statusUpdated", { username: currentUsername, status, time: formattedTime });

//         if (req.headers.accept === 'application/json' || req.query.format === 'json') {
//             return res.json({ 
//                 redirect: "/directory",
//                 username: currentUsername,
//                 status: status,
//                 statusTime: formattedTime,
//                 success: true
//             });
//         }
        
//         // Redirect user back to the directory after updating status
//         return res.json({ redirect: "/directory" });
//     } catch (error) {
//         console.error(error);
//         res.status(500).send('Server error');
//     }
// };
const updateStatus = async (req, res) => {
    try {
      const currentUsername = await getUsernameFromCookie(req);
      if (!currentUsername) return respondUnauthorized(res);
  
      const { status } = req.body;
      if (!status) return respondMissingStatus(res);
  
      const statusTime = new Date();
      await userDAO.updateCitizenStatus(currentUsername, { status, statusTime });
  
      const formattedTime = formatDate(statusTime);
      broadcastStatusUpdate(req.io, currentUsername, status, formattedTime);
  
      return respondStatusUpdate(res, req, currentUsername, status, formattedTime);
    } catch (error) {
      console.error(error);
      return res.status(500).send('Server error');
    }
  };
  function respondUnauthorized(res) {
    return res.status(401).send('Invalid token');
  }
  
  function respondMissingStatus(res) {
    return res.status(400).send("Status is required.");
  }
  
  function broadcastStatusUpdate(io, username, status, time) {
    if (io) {
      io.emit("statusUpdated", { username, status, time });
    }
  }
  
  function respondStatusUpdate(res, req, username, status, formattedTime) {
    const response = {
      redirect: "/directory",
      username,
      status,
      statusTime: formattedTime,
      success: true
    };
  
    // Return full JSON if requested, otherwise just redirect path
    if (req.headers.accept === 'application/json' || req.query.format === 'json') {
      return res.json(response);
    }
  
    return res.json({ redirect: "/directory" });
  }
    



export {getUser, updateStatus}
