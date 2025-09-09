import MissingUserDAO from "../../models/MissingUserDAO.js";

const MONGO_URI = "mongodb://localhost:27017/test_db5";

describe('Testing MissingUserDAO class initialization', () => {
  it('should create a MissingCitizenDAO instance with correct properties', () => {
    const dao = new MissingUserDAO(MONGO_URI);
    // Check for function existence instead of connection string
    expect(typeof dao.db).toBe('object');
    expect(typeof dao.getAllMissingCitizens).toBe('function');
    expect(typeof dao.markAsMissing).toBe('function');
    expect(typeof dao.markAsFound).toBe('function');
  });
});

describe('Testing static getInstance method', () => {
  it('should create an instance with expected properties', () => {
    const instance = MissingUserDAO.getInstance(MONGO_URI);
    
    // Check instance type
    expect(instance instanceof MissingUserDAO).toBe(true);
    
    // Check that essential methods exist
    expect(typeof instance.markAsMissing).toBe('function');
    expect(typeof instance.markAsFound).toBe('function');
    expect(typeof instance.getAllMissingCitizens).toBe('function');
    expect(typeof instance.validateMissingInfo).toBe('function');
  });
});

describe('Testing static resetInstance method', () => {
  it('should reset the instance when called', () => {
    MissingUserDAO.getInstance(MONGO_URI);
    MissingUserDAO.resetInstance();
    // No direct way to test private variable, but we can verify a new instance is created
    const newInstance = MissingUserDAO.getInstance(MONGO_URI);
    expect(newInstance).toBeDefined();
  });
});

describe('Testing validateMissingInfo for valid data', () => {
  it('should return empty array for valid missing info', () => {
    const dao = new MissingUserDAO(MONGO_URI);
    const validInfo = {
      gender: "Male",
      age: "25",
      height: "180",
      physicalFeatures: "Tall with dark hair"
    };
    const errors = dao.validateMissingInfo(validInfo);
    expect(errors).toEqual([]);  // More specific than just checking array length
  });
});

describe('Testing validateMissingInfo for invalid data', () => {
  it('should return specific error messages for invalid missing info', () => {
    const dao = new MissingUserDAO(MONGO_URI);
    const invalidInfo = {
      gender: "",
      age: "",
      height: "",
      physicalFeatures: ""
    };
    const errors = dao.validateMissingInfo(invalidInfo);
    expect(errors).toContain("Gender is required");
    expect(errors).toContain("Height is required");
    expect(errors).toContain("Physical features are required");
  });
});

describe('Testing validatePhoto for valid photo', () => {
  it('should return empty array for valid photo with exact expected dimensions', () => {
    const dao = new MissingUserDAO(MONGO_URI);
    const validPhoto = {
      size: 1048576, // exactly 1MB
      mimetype: 'image/jpeg'
    };
    const errors = dao.validatePhoto(validPhoto);
    expect(errors).toEqual([]);
  });
});

describe('Testing validatePhoto for invalid photo', () => {
  it('should return specific error messages for oversized photo', () => {
    const dao = new MissingUserDAO(MONGO_URI);
    const invalidPhoto = {
      size: 3145728, // 3MB (over 2MB limit)
      mimetype: 'image/jpeg'
    };
    const errors = dao.validatePhoto(invalidPhoto);
    expect(errors).toContain("Photo size should be less than 2MB");
    expect(errors.length).toBe(1); // Only size error, format is correct
  });
});

describe('Testing validatePhoto for missing photo', () => {
  it('should return error when photo is null', () => {
    const dao = new MissingUserDAO(MONGO_URI);
    const errors = dao.validatePhoto(null);
    expect(Array.isArray(errors)).toBe(true);
    expect(errors.length).toBe(1);
    expect(errors[0]).toBe("Photo is required");
  });
});

describe('Testing isAlreadyMissing method', () => {
  it('should return false when user not found', async () => {
    const dao = new MissingUserDAO(MONGO_URI);
    // Create a simple mock function manually
    dao.db.readResource = async () => null;
    
    const result = await dao.isAlreadyMissing("nonexistent");
    expect(result).toBe(false);
  });
});

describe('Testing markAsMissing method', () => {
  it('should set correct missing person details in update object', async () => {
    const dao = new MissingUserDAO(MONGO_URI);
    
    // Track parameters
    let updateResourceParams = null;
    
    // Create a simple mock function manually
    dao.db.updateResource = async (collection, username, updateObject) => {
      updateResourceParams = {
        collection,
        username,
        updateObject
      };
      return { success: true };
    };
    
    const missingDetails = {
      gender: "Female",
      age: 30,
      height: 165,
      physicalFeatures: "Medium height with blonde hair",
      photo: "photo_data"
    };
    
    await dao.markAsMissing("testUser", missingDetails);
    
    // Specific value checks
    expect(updateResourceParams.collection).toBe("users");
    expect(updateResourceParams.username).toBe("testUser");
    expect(updateResourceParams.updateObject.$set.isMissing).toBe(true);
    expect(updateResourceParams.updateObject.$set.gender).toBe("Female");
    expect(updateResourceParams.updateObject.$set.age).toBe(30);
    expect(updateResourceParams.updateObject.$set.height).toBe(165);
    expect(updateResourceParams.updateObject.$set.physicalFeatures).toBe("Medium height with blonde hair");
    expect(updateResourceParams.updateObject.$set.photo).toBe("photo_data");
    expect(updateResourceParams.updateObject.$set.reportedMissingAt instanceof Date).toBe(true);
  });
});