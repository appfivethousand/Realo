import { getApps, initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

let cachedApp;
export function getEducatorAdminApp() {
  if (cachedApp) return cachedApp;
  if (getApps().length) {
    cachedApp = getApps()[0];
    return cachedApp;
  }
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT is not configured in Vercel.");
  let serviceAccount;
  try { serviceAccount = JSON.parse(raw); }
  catch { throw new Error("FIREBASE_SERVICE_ACCOUNT must contain the full service-account JSON."); }
  if (!serviceAccount.project_id || !serviceAccount.client_email || !serviceAccount.private_key) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT is missing project_id, client_email, or private_key.");
  }
  serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, "\n");
  cachedApp = initializeApp({ credential: cert(serviceAccount), projectId: serviceAccount.project_id });
  return cachedApp;
}

export function getEducatorDb() {
  return getFirestore(getEducatorAdminApp());
}

export async function requireEducatorUser(req) {
  const authorization = req.headers.authorization || req.headers.Authorization || "";
  const match = String(authorization).match(/^Bearer\s+(.+)$/i);
  if (!match) throw Object.assign(new Error("Sign in is required."), { statusCode: 401 });
  try {
    return await getAuth(getEducatorAdminApp()).verifyIdToken(match[1]);
  } catch {
    throw Object.assign(new Error("Your sign-in session is invalid or expired. Sign in again."), { statusCode: 401 });
  }
}

export function educatorMethodNotAllowed(res, allowed = "POST") {
  res.setHeader("Allow", allowed);
  return res.status(405).json({ error: "Method not allowed." });
}

export function educatorSendError(res, error) {
  const status = Number.isInteger(error.statusCode) ? error.statusCode : 400;
  return res.status(status).json({ error: error.message || "Educator request failed." });
}
