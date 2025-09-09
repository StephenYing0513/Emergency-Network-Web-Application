import jwt from 'jsonwebtoken';

let getUsernameById = null;

export function configureAuthHelpers(dependencies) {
  getUsernameById = dependencies.getUsernameById;
}

export async function getUsernameFromCookie(req) {
  if (process.env.NODE_ENV === 'test' && req.headers['x-test-user']) {
    return req.headers['x-test-user'];
  }

  const token = req.cookies?.token;
  if (!token) return null;

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded.userId) return null;

    if (getUsernameById) {
      const username = await getUsernameById(decoded.userId);
      return username;
    }

    return null;
  } catch (error) {
    console.error("Token verification error:", error);
    return null;
  }
}

export function getPrivilegeFromCookie(req) {
  if (process.env.NODE_ENV === 'test' && req.headers['x-test-privilege']) {
    return req.headers['x-test-privilege'];
  }

  const token = req.cookies?.token;
  if (!token) return null;

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    return decoded.privilege || "Citizen";
  } catch (error) {
    console.error("Token verification error:", error);
    return null;
  }
}
