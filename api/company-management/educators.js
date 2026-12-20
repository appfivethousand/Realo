import crypto from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { getEducatorAdminApp, getEducatorDb, requireEducatorUser, educatorMethodNotAllowed, educatorSendError } from "../../lib/educators.js";
import { getAuth } from "firebase-admin/auth";

const ADMIN_COLLECTION = "companyManagementAdmins";
const CODE_COLLECTION = "educatorCodes";
const ACCOUNT_COLLECTION = "educatorAccounts";

function hashCode(code) {
  return crypto.createHash("sha256").update(String(code).trim().toUpperCase(), "utf8").digest("hex");
}

async function requireCompanyManager(uid) {
  const snap = await getEducatorDb().collection(ADMIN_COLLECTION).doc(uid).get();
  if (!snap.exists || snap.data()?.enabled !== true) {
    throw Object.assign(new Error("This account does not have Company Management access."), { statusCode: 403 });
  }
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, private");
  if (!["GET", "POST", "PATCH"].includes(req.method)) return educatorMethodNotAllowed(res, "GET, POST, PATCH");
  try {
    const user = await requireEducatorUser(req);
    await requireCompanyManager(user.uid);
    const db = getEducatorDb();

    if (req.method === "GET") {
      const [codesSnap, accountsSnap] = await Promise.all([
        db.collection(CODE_COLLECTION).limit(500).get(),
        db.collection(ACCOUNT_COLLECTION).limit(500).get(),
      ]);
      const codeDocs = codesSnap.docs;
      const accounts = await Promise.all(accountsSnap.docs.map(async (accountDoc) => {
        const account = accountDoc.data();
        const linkedCode = account.educatorCodeId ? codeDocs.find((codeDoc) => codeDoc.id === account.educatorCodeId) : null;
        let email = null;
        try { email = (await getAuth(getEducatorAdminApp()).getUser(accountDoc.id)).email || null; } catch { /* account may have been deleted */ }
        return {
          uid: account.uid || accountDoc.id,
          email,
          brandName: account.brandName || "Educational Account",
          active: Boolean(linkedCode && linkedCode.data()?.enabled === true),
          educatorCodeId: account.educatorCodeId || null,
        };
      }));
      const codes = codeDocs.map((codeDoc) => {
        const code = codeDoc.data();
        const linkedAccount = accounts.find((account) => account.uid === code.usedBy);
        return {
          codeId: codeDoc.id,
          brandName: String(code.brandName || "Educational Account"),
          enabled: code.enabled === true,
          usedBy: code.usedBy || null,
          usedByEmail: linkedAccount?.email || null,
          createdAt: code.createdAt?.toDate?.()?.toISOString?.() || null,
          redeemedAt: code.redeemedAt?.toDate?.()?.toISOString?.() || null,
        };
      });
      return res.status(200).json({ codes, accounts });
    }

    if (req.method === "POST") {
      const brandName = String(req.body?.brandName || "").trim();
      if (!brandName || brandName.length > 120) throw Object.assign(new Error("Enter an education brand name between 1 and 120 characters."), { statusCode: 400 });
      const code = `REALO-EDU-${crypto.randomBytes(18).toString("hex").toUpperCase()}`;
      const codeId = hashCode(code);
      await db.collection(CODE_COLLECTION).doc(codeId).create({
        brandName,
        enabled: true,
        usedBy: null,
        createdBy: user.uid,
        createdAt: FieldValue.serverTimestamp(),
      });
      return res.status(201).json({ code, codeId, brandName, enabled: true });
    }

    const codeId = String(req.body?.codeId || "").trim();
    const enabled = req.body?.enabled;
    if (!/^[a-f0-9]{64}$/.test(codeId) || typeof enabled !== "boolean") {
      throw Object.assign(new Error("A valid educator code identifier and enabled status are required."), { statusCode: 400 });
    }
    const codeRef = db.collection(CODE_COLLECTION).doc(codeId);
    const codeSnap = await codeRef.get();
    if (!codeSnap.exists) throw Object.assign(new Error("Educator code was not found."), { statusCode: 404 });
    await codeRef.update({ enabled, updatedAt: FieldValue.serverTimestamp(), updatedBy: user.uid });
    return res.status(200).json({ status: enabled ? "enabled" : "revoked" });
  } catch (error) {
    console.error("Company educator management endpoint failed:", error.message);
    return educatorSendError(res, error);
  }
}
