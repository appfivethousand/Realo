import { getEducatorDb, requireEducatorUser, educatorMethodNotAllowed, educatorSendError } from "../../lib/educators.js";

async function requireAcademyAccount(db, uid) {
  const ref = db.collection("educatorAccounts").doc(uid);
  const snap = await ref.get();
  if (!snap.exists) throw Object.assign(new Error("Educator account required."), { statusCode: 403 });
  const account = snap.data();
  const code = account.educatorCodeId ? await db.collection("educatorCodes").doc(account.educatorCodeId).get() : null;
  if (!code?.exists || code.data()?.enabled !== true || code.data()?.usedBy !== uid) throw Object.assign(new Error("Educator access inactive."), { statusCode: 403 });
  return { ref, snap, account };
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, private");
  if (!["GET", "PATCH"].includes(req.method)) return educatorMethodNotAllowed(res, "GET, PATCH");
  try {
    const user = await requireEducatorUser(req);
    const db = getEducatorDb();
    const { ref, account } = await requireAcademyAccount(db, user.uid);
    if (req.method === "GET") return res.status(200).json({ brandName: account.brandName || "Academy", partner: account.academyPartner || { partnerLogo:"", partnerName:"", partnerDescription:"", partnerCta:"Explore Partner", partnerUrl:"" } });
    const body = req.body || {};
    const partnerUrl = String(body.partnerUrl || "").trim();
    const partnerLogo = String(body.partnerLogo || "").trim();
    if (partnerUrl && !/^https:\/\//i.test(partnerUrl)) throw Object.assign(new Error("Partner URL must begin with https://"), { statusCode: 400 });
    if (partnerLogo && !/^https:\/\//i.test(partnerLogo)) throw Object.assign(new Error("Partner logo URL must begin with https://"), { statusCode: 400 });
    const fields = {
      partnerLogo: partnerLogo.slice(0, 1000),
      partnerName: String(body.partnerName || "").trim().slice(0, 120),
      partnerDescription: String(body.partnerDescription || "").trim().slice(0, 1000),
      partnerCta: String(body.partnerCta || "Explore Partner").trim().slice(0, 80),
      partnerUrl: partnerUrl.slice(0, 1000),
    };
    await ref.set({ academyPartner: fields, updatedAt: new Date() }, { merge: true });
    return res.status(200).json({ saved: true, partner: fields });
  } catch (error) { return educatorSendError(res, error); }
}
