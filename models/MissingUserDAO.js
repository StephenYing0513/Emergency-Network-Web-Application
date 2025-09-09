import MongoDB from "../dao/MongoDB.js";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import { ObjectId } from "mongodb";

let instance = null;

class MissingCitizenDAO {
    constructor(dbConnection) {
        this.db = new MongoDB(dbConnection);
        console.log("MissingCitizenDAO created with db:", dbConnection);
    }

    static getInstance(dbConnection) {
        if (!instance || dbConnection) {
        instance = new MissingCitizenDAO(dbConnection || process.env.MONGO_URI);
        }
        return instance;
    }

    static resetInstance() {
        instance = null;
    }

    // Get all missing citizens
    async getAllMissingCitizens() {
        try {
        const users = await this.db.models.users.find({
            isMissing: true
        })
        .sort({ reportedMissingAt: 1 }) // Sort by reportedMissingAt in ascending order (oldest first)
        .lean()
        .exec();
        
        return users;
        } catch (error) {
        console.error("Error fetching missing citizens:", error);
        throw error;
        }
    }

    // Get a specific missing citizen by username
    async getMissingCitizenByUsername(username) {
        const lowercase_username = username.toLowerCase();
        return await this.db.readResource("users", {
        lowercase_username,
        isMissing: true
        });
    }

    // Check if a citizen is already marked as missing
    async isAlreadyMissing(username) {
        const lowercase_username = username.toLowerCase();
        const user = await this.db.readResource("users", {
        lowercase_username,
        isMissing: true
        });
        return user ? true : false;
    }

    // Mark a citizen as missing with details
    async markAsMissing(username, missingDetails) {
        const updateObject = {
        $set: {
            isMissing: true,
            gender: missingDetails.gender,
            age: missingDetails.age,
            height: missingDetails.height,
            physicalFeatures: missingDetails.physicalFeatures,
            photo: missingDetails.photo,
            reportedMissingAt: new Date()
        }
        };

        return await this.db.updateResource("users", username, updateObject);
    }

    // Update the physical features of a missing citizen
    async updatePhysicalFeatures(username, physicalFeatures) {
        const updateObject = {
            $set: {
                physicalFeatures: physicalFeatures
            }
        };

        return await this.db.updateResource("users", username, updateObject);
    }

    // Mark a citizen as found (no longer missing)
    async markAsFound(username) {
        const updateObject = {
            $set: {
                isMissing: false
            },
            $unset: {
                gender: "",
                age: "",
                height: "",
                physicalFeatures: "",
                photo: "",
                reportedMissingAt: ""
            }
        };

        return await this.db.updateResource("users", username, updateObject);
    }

    // Validate missing citizen information
    validateMissingInfo(info) {
        const errors = [];

        // Check if all required fields are present and non-empty
        if (!info.gender || info.gender.trim() === '') {
        errors.push("Gender is required");
        }

        // Age should be a valid integer
        if (!info.age) {
        errors.push("Age is required");
        } else if (!Number.isInteger(Number(info.age)) || Number(info.age) <= 0) {
        errors.push("Age must be a positive integer");
        }

        // Height should be a valid number (in cm)
        if (!info.height) {
        errors.push("Height is required");
        } else if (isNaN(Number(info.height)) || Number(info.height) <= 0) {
        errors.push("Height must be a positive number (in cm)");
        }

        // Physical features should be non-empty
        if (!info.physicalFeatures || info.physicalFeatures.trim() === '') {
        errors.push("Physical features are required");
        }

        return errors;
    }

    // Validate the photo
    validatePhoto(photo) {
        const errors = [];

        if (!photo) {
        errors.push("Photo is required");
        return errors;
        }

        // Check file size (should be less than 1MB)
        if (photo.size > 2097152 ) { // 2MB in bytes
        errors.push("Photo size should be less than 2MB");
        }

        // Check file type (should be JPG)
        if (photo.mimetype !== 'image/jpeg') {
        errors.push("Photo should be in JPG format");
        }

        return errors;
    }
}

export default MissingCitizenDAO;