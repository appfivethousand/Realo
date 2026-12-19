import crypto from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { getEducatorDb, requireEducatorUser, educatorMethodNotAllowed, educatorSendError } from "../../lib/educators.js";

function hashCode(code) {
  return crypto.createHash("sha256").update(String(code).trim().toUpperCase()).digest("hex");
}

const starterQuestions = Array.from({ length: 30 }, (_, index) => ({
  stage: index + 1,
  prompt: `Educator question for Stage ${index + 1} (edit this question)`,
  options: ["Answer option A", "Answer option B", "Answer option C", "Answer option D"],
  correctIndex: 0,
  explanation: "Add a clear educational explanation for the correct answer.",
  environmentLocation: "",
}));

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return educatorMethodNotAllowed(res);
  try {
    const user = await requireEducatorUser(req);
    const code = String(req.body?.code || "").trim();
    if (code.length < 12 || code.length > 128) return res.status(400).json({ error: "Enter a valid dedicated educator code." });

    const db = getEducatorDb();
    const codeRef = db.collection("educatorCodes").doc(hashCode(code));
    const accountRef = db.collection("educatorAccounts").doc(user.uid);
    const result = await db.runTransaction(async (tx) => {
      const [codeSnap, accountSnap] = await Promise.all([tx.get(codeRef), tx.get(accountRef)]);
      if (!codeSnap.exists) throw Object.assign(new Error("This educator code is invalid."), { statusCode: 403 });
      const codeData = codeSnap.data();
      if (codeData.enabled !== true) throw Object.assign(new Error("This educator code is disabled."), { statusCode: 403 });
      if (codeData.usedBy && codeData.usedBy !== user.uid) throw Object.assign(new Error("This dedicated educator code has already been assigned."), { statusCode: 403 });

      if (!accountSnap.exists) {
        tx.set(accountRef, {
          uid: user.uid,
          brandName: String(codeData.brandName || "Educational Account").slice(0, 120),
          educatorCodeId: codeRef.id,
          questions: starterQuestions,
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        });
      }
      if (!codeData.usedBy) tx.update(codeRef, { usedBy: user.uid, redeemedAt: FieldValue.serverTimestamp() });
      const account = accountSnap.exists ? accountSnap.data() : {
        brandName: codeData.brandName || "Educational Account",
        questions: starterQuestions,
      };
      return { brandName: account.brandName || codeData.brandName || "Educational Account", questions: account.questions || starterQuestions };
    });
    return res.status(200).json(result);
  } catch (error) {
    console.error("Educator access redemption failed:", error.message);
    return educatorSendError(res, error);
  }
}
