import crypto from "node:crypto";

// Company-side helper: generate a unique dedicated educator code and its Firestore document ID.
// Add a document to Firestore collection `educatorCodes` using the printed document ID.
// Keep the plaintext code private and deliver it directly to the assigned educator.
const brandName = process.argv.slice(2).join(" ").trim() || "Educational Account";
const code = `REALO-EDU-${crypto.randomBytes(18).toString("hex").toUpperCase()}`;
const documentId = crypto.createHash("sha256").update(code.trim().toUpperCase()).digest("hex");
console.log(JSON.stringify({
  privateCodeToDeliver: code,
  firestoreCollection: "educatorCodes",
  firestoreDocumentId: documentId,
  documentFields: { brandName, enabled: true, usedBy: null },
}, null, 2));
