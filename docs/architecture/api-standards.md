# API and Error Handling Standards

## Overview

This document outlines the standardized API response format and error handling patterns implemented to improve the conceptual integrity of our codebase, specifically addressing:

1. API/Interface Contract Uniformity
2. Error Handling Consistency

## API Response Format Standards

### Success Response Format

All successful API responses follow this standard structure:

```javascript
res.status(200|201).json({
  success: true,
  message: "A descriptive success message",
  data: { /* response data */ }
});
```

Example:
```javascript
res.status(200).json({
  success: true,
  message: "Speed test started successfully",
  data: { duration: 30 }
});
```

### Error Response Format

All error responses follow this standard structure:

```javascript
res.status(4xx|5xx).json({
  success: false,
  message: "A descriptive error message"
});
```

Example:
```javascript
res.status(400).json({
  success: false,
  message: "Invalid duration provided"
});
```

## Implementation

To ensure consistent patterns across the application, we've created utility functions in `utils/apiResponse.js`:

```javascript
// For success responses
sendSuccessResponse(res, HTTP_STATUS.OK.code, "Operation successful", { /* data */ });

// For error responses
sendErrorResponse(res, HTTP_STATUS.BAD_REQUEST.code, "Validation failed");
```

## Error Handling Standards

All controller functions should:

1. Be wrapped in try-catch blocks
2. Log errors using `console.error`
3. Use consistent HTTP status codes from `HTTP_STATUS` constants
4. Return structured error responses with `success: false` and a `message` field

Example:
```javascript
export const someFunction = async (req, res) => {
  try {
    // Function logic
    return sendSuccessResponse(res, HTTP_STATUS.OK.code, "Success message", data);
  } catch (error) {
    console.error("Error in someFunction:", error);
    return sendErrorResponse(res, HTTP_STATUS.SERVER_ERROR.code, "Error message");
  }
};
```

## Standard HTTP Status Codes

Use these standard status codes consistently:

| Code | Constant | Description |
|------|----------|-------------|
| 200 | HTTP_STATUS.OK | Successful operation |
| 201 | HTTP_STATUS.CREATED | Resource created |
| 400 | HTTP_STATUS.BAD_REQUEST | Invalid request parameters |
| 401 | HTTP_STATUS.UNAUTHORIZED | Authentication required |
| 403 | HTTP_STATUS.FORBIDDEN | Permission denied |
| 404 | HTTP_STATUS.NOT_FOUND | Resource not found |
| 409 | HTTP_STATUS.CONFLICT | Resource conflict |
| 500 | HTTP_STATUS.SERVER_ERROR | Internal server error |

## Benefits

Implementing these standards improves:

1. **Conceptual Integrity** - Consistent patterns across the codebase
2. **Developer Experience** - Predictable API response format
3. **Client Integration** - Reliable structure for frontend components
4. **Debugging** - Standardized error logging
5. **Maintenance** - Easier to understand and update code 