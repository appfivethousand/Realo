import { FieldValue } from "firebase-admin/firestore";
import { getEducatorDb, requireEducatorUser, educatorMethodNotAllowed, educatorSendError } from "../../lib/educators.js";

function validateQuestions(questions) {
  if (!Array.isArray(questions) || questions.length !== 30) throw new Error("Exactly 30 stage questions are required.");
  return questions.map((question, index) => {
    const prompt = String(question?.prompt || "").trim();
    const explanation = String(question?.explanation || "").trim();
    const options = Array.isArray(question?.options) ? question.options.map((option) => String(option || "").trim()) : [];
    const correctIndex = Number(question?.correctIndex);
    const environmentLocation = String(question?.environmentLocation || "").trim();
    if (!prompt || prompt.length > 1600) throw new Error(`Stage ${index + 1}: question must be 1–1600 characters.`);
    if (options.length !== 4 || options.some((option) => !option || option.length > 700)) throw new Error(`Stage ${index + 1}: provide four non-empty answer options, each up to 700 characters.`);
    if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) throw new Error(`Stage ${index + 1}: choose a correct answer.`);
    if (explanation.length > 2200) throw new Error(`Stage ${index + 1}: explanation must be at most 2200 characters.`);
    if (environmentLocation.length > 120) throw new Error(`Stage ${index + 1}: property location must be at most 120 characters.`);
    return { stage: index + 1, prompt, options, correctIndex, explanation, environmentLocation };
  });
}

async function educatorAccount(uid) {
  const db = getEducatorDb();
  const snap = await db.collection("educatorAccounts").doc(uid).get();
  if (!snap.exists) throw Object.assign(new Error("This account does not have educational administrator access."), { statusCode: 403 });
  const account = snap.data();
  if (!account.educatorCodeId) throw Object.assign(new Error("This educator account has no active access code."), { statusCode: 403 });
  const codeSnap = await db.collection("educatorCodes").doc(account.educatorCodeId).get();
  if (!codeSnap.exists || codeSnap.data()?.enabled !== true || codeSnap.data()?.usedBy !== uid) {
    throw Object.assign(new Error("Your educator access has been revoked. Contact Realo Company Management."), { statusCode: 403 });
  }
  return snap;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET" && req.method !== "POST") return educatorMethodNotAllowed(res, "GET, POST");
  try {
    const user = await requireEducatorUser(req);
    const accountSnap = await educatorAccount(user.uid);
    const account = accountSnap.data();
    if (req.method === "GET") return res.status(200).json({ brandName: account.brandName || "Educational Account", questions: account.questions || [] });
    const questions = validateQuestions(req.body?.questions);
    await accountSnap.ref.update({ questions, updatedAt: FieldValue.serverTimestamp() });
    return res.status(200).json({ status: "saved", count: questions.length });
  } catch (error) {
    console.error("Educator question endpoint failed:", error.message);
    return educatorSendError(res, error);
  }
}
