import crypto from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { getEducatorDb, requireEducatorUser, educatorMethodNotAllowed, educatorSendError } from "../../lib/educators.js";

const CONFIG_COLLECTION = "companyManagementConfig";
const ADMIN_COLLECTION = "companyManagementAdmins";
const CONFIG_DOC = "sharedPasscode";

function hashPasscode(value) {
  return crypto.createHash("sha256").update(String(value), "utf8").digest("hex");
}

function sameHash(left, right) {
  const a = Buffer.from(String(left || ""), "hex");
  const b = Buffer.from(String(right || ""), "hex");
  return a.length === b.length && a.length > 0 && crypto.timingSafeEqual(a, b);
}

async function getOrInitializePasscodeDoc() {
  const db = getEducatorDb();
  const ref = db.collection(CONFIG_COLLECTION).doc(CONFIG_DOC);
  const initialCode = process.env.REALO_COMPANY_MANAGEMENT_CODE;
  if (!initialCode) throw Object.assign(new Error("Set REALO_COMPANY_MANAGEMENT_CODE in Vercel to initialize the Company Management passcode."), { statusCode: 500 });
  await db.runTransaction(async (transaction) => {
    const snap = await transaction.get(ref);
    if (!snap.exists) {
      transaction.create(ref, {
        codeHash: hashPasscode(initialCode),
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
  });
  return ref.get();
}

async function requireCompanyManager(uid) {
  const snap = await getEducatorDb().collection(ADMIN_COLLECTION).doc(uid).get();
  if (!snap.exists || snap.data()?.enabled !== true) {
    throw Object.assign(new Error("This account does not have Company Management access."), { statusCode: 403 });
  }
  return snap;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, private");
  if (!["GET", "POST", "PUT"].includes(req.method)) return educatorMethodNotAllowed(res, "GET, POST, PUT");
  try {
    const user = await requireEducatorUser(req);
    const db = getEducatorDb();

    if (req.method === "GET") {
      const adminSnap = await db.collection(ADMIN_COLLECTION).doc(user.uid).get();
      return res.status(200).json({ isCompanyManager: adminSnap.exists && adminSnap.data()?.enabled === true });
    }

    if (req.method === "POST") {
      const passcode = String(req.body?.passcode || "");
      if (!passcode) throw Object.assign(new Error("Enter the Company Management passcode."), { statusCode: 400 });
      const configSnap = await getOrInitializePasscodeDoc();
      const savedHash = configSnap.data()?.codeHash;
      if (!sameHash(savedHash, hashPasscode(passcode))) {
        throw Object.assign(new Error("The Company Management passcode is incorrect."), { statusCode: 403 });
      }
      await db.collection(ADMIN_COLLECTION).doc(user.uid).set({
        enabled: true,
        email: user.email || null,
        grantedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      }, { merge: true });
      return res.status(200).json({ status: "granted", isCompanyManager: true });
    }

    await requireCompanyManager(user.uid);
    const newPasscode = String(req.body?.newPasscode || "").trim();
    if (newPasscode.length < 8 || newPasscode.length > 128) {
      throw Object.assign(new Error("The new passcode must be between 8 and 128 characters."), { statusCode: 400 });
    }
    const configSnap = await getOrInitializePasscodeDoc();
    await configSnap.ref.update({
      codeHash: hashPasscode(newPasscode),
      updatedAt: FieldValue.serverTimestamp(),
      changedBy: user.uid,
    });
    return res.status(200).json({ status: "updated" });
  } catch (error) {
    console.error("Company Management endpoint failed:", error.message);
    return educatorSendError(res, error);
  }
}
