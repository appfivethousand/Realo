import { getEducatorDb, requireEducatorUser, educatorMethodNotAllowed, educatorSendError } from "../../lib/educators.js";

async function requireAcademyAccount(db, uid) {
  const ref = db.collection("educatorAccounts").doc(uid);
  const snap = await ref.get();
  if (!snap.exists) throw Object.assign(new Error("Educator account required."), { statusCode: 403 });
  const account = snap.data();
  const code = account.educatorCodeId ? await db.collection("educatorCodes").doc(account.educatorCodeId).get() : null;
  if (!code?.exists || code.data()?.enabled !== true || code.data()?.usedBy !== uid) throw Object.assign(new Error("Educator access inactive."), { statusCode: 403 });
  return { ref, snap, account, codeData: code?.exists ? code.data() : {} };
}

function normalizePartner(account = {}, codeData = {}) {
  const saved = account.academyPartner || account.partner || {};
  const brandName = String(account.brandName || account.academyName || codeData.brandName || saved.brandName || saved.partnerName || "Academy").trim();
  const logo = String(saved.partnerLogo || saved.brandImageUrl || saved.logoUrl || saved.imageUrl || saved.imageURL || account.brandImageUrl || account.brandLogo || account.academyLogoUrl || account.logoUrl || account.imageUrl || account.imageURL || codeData.brandImageUrl || codeData.brandLogo || codeData.academyLogoUrl || codeData.logoUrl || codeData.imageUrl || codeData.imageURL || "").trim();
  return {
    partnerLogo: logo,
    brandImageUrl: logo,
    partnerName: String(saved.partnerName || saved.brandName || account.partnerName || codeData.partnerName || brandName).trim(),
    brandName,
    partnerDescription: String(saved.partnerDescription || saved.description || account.brandDescription || account.description || codeData.brandDescription || codeData.description || "").trim(),
    partnerCta: String(saved.partnerCta || saved.cta || "Explore Partner").trim(),
    partnerUrl: String(saved.partnerUrl || saved.website || saved.url || account.partnerUrl || account.website || codeData.partnerUrl || codeData.website || "").trim(),
  };
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, private");
  if (!["GET", "PATCH"].includes(req.method)) return educatorMethodNotAllowed(res, "GET, PATCH");
  try {
    const user = await requireEducatorUser(req);
    const db = getEducatorDb();
    const { ref, account, codeData } = await requireAcademyAccount(db, user.uid);
    if (req.method === "GET") return res.status(200).json({ brandName: account.brandName || account.academyName || "Academy", partner: normalizePartner(account, codeData), profile: { brandName: account.brandName || account.academyName || "Academy" } });
    const body = req.body || {};
    const partnerUrl = String(body.partnerUrl || "").trim();
    const partnerLogo = String(body.partnerLogo || body.brandImageUrl || body.logoUrl || "").trim();
    const brandName = String(body.brandName || body.academyName || account.brandName || "Academy").trim();
    if (!brandName || brandName.length > 120) throw Object.assign(new Error("Academy name must be between 1 and 120 characters."), { statusCode: 400 });
    if (partnerUrl && !/^https:\/\//i.test(partnerUrl)) throw Object.assign(new Error("Partner URL must begin with https://"), { statusCode: 400 });
    if (partnerLogo && !/^https:\/\//i.test(partnerLogo)) throw Object.assign(new Error("Partner logo URL must begin with https://"), { statusCode: 400 });
    const fields = {
      partnerLogo: partnerLogo.slice(0, 1000),
      brandImageUrl: partnerLogo.slice(0, 1000),
      partnerName: String(body.partnerName || brandName).trim().slice(0, 120),
      brandName,
      partnerDescription: String(body.partnerDescription || body.brandDescription || "").trim().slice(0, 1000),
      partnerCta: String(body.partnerCta || "Explore Partner").trim().slice(0, 80),
      partnerUrl: partnerUrl.slice(0, 1000),
    };
    await ref.set({ brandName, academyPartner: fields, updatedAt: new Date() }, { merge: true });
    return res.status(200).json({ saved: true, brandName, partner: normalizePartner({ brandName, academyPartner: fields }) });
  } catch (error) { return educatorSendError(res, error); }
}
