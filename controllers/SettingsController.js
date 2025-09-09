import UserDAO from '../models/UserDAO.js';
import {getPrivilegeFromCookie, getUsernameFromCookie} from '../middlewares/authHelper.js';



const getSettings = async (req, res) => {
    try{
        const userDAO = new UserDAO(process.env.MONGO_URI);
        const currentUsername = await getUsernameFromCookie(req);
        const privilege = getPrivilegeFromCookie(req);
        if (!currentUsername) {
            return res.status(401).send('Invalid token');
        }

        const user = await userDAO.findByUsername(currentUsername);
        if (!user) {
            return res.status(404).send('User not found');
        }

        res.render('settings', {
            username: user.username,
            status: user.status || 'undefined',
            privilege: privilege || 'Citizen',
            canViewUserProfilesFn: canViewUserProfiles,
        });
            
    } catch (error) {
        console.error(error);
        res.status(500).send('Server error');
    }
};

function canViewUserProfiles(privilege) {
    return privilege === 'Administrator';
  }
  

export {getSettings, canViewUserProfiles};