import crypto from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { getEducatorDb, requireEducatorUser, educatorMethodNotAllowed, educatorSendError } from "../../lib/educators.js";

function hash(code) { return crypto.createHash("sha256").update(String(code).trim().toUpperCase()).digest("hex"); }
async function accountFor(uid) {
 const db=getEducatorDb(); const s=await db.collection("educatorAccounts").doc(uid).get();
 if(!s.exists) throw Object.assign(new Error("Educational administrator access required."),{statusCode:403});
 const a=s.data(); const c=a.educatorCodeId?await db.collection("educatorCodes").doc(a.educatorCodeId).get():null;
 if(!c?.exists||c.data()?.enabled!==true||c.data()?.usedBy!==uid) throw Object.assign(new Error("Educator access is revoked or inactive."),{statusCode:403});
 return s;
}
export default async function handler(req,res){res.setHeader("Cache-Control","no-store, private");if(!["GET","POST","PATCH"].includes(req.method))return educatorMethodNotAllowed(res,"GET, POST, PATCH");try{
 const user=await requireEducatorUser(req);const account=await accountFor(user.uid);const db=getEducatorDb();
 if(req.method==="GET"){const snap=await db.collection("academyEnrollmentCodes").where("academyId","==",user.uid).limit(100).get();return res.status(200).json({codes:snap.docs.map(d=>({codeId:d.id,brandName:d.data().brandName,enabled:d.data().enabled,createdAt:d.data().createdAt?.toDate?.()?.toISOString?.()||null,code:d.data().code||null}))});}
 if(req.method==="POST"){const code=String(req.body?.code||"").trim().toUpperCase();if(!/^[A-Z0-9][A-Z0-9-]{3,31}$/.test(code))throw Object.assign(new Error("Choose a code using 4–32 letters, numbers, or hyphens; it must start with a letter or number."),{statusCode:400});const codeId=hash(code);const ref=db.collection("academyEnrollmentCodes").doc(codeId);const existing=await ref.get();if(existing.exists)throw Object.assign(new Error("That enrollment code is already in use. Choose a different code."),{statusCode:409});await ref.create({academyId:user.uid,brandName:account.data().brandName||"Educational Academy",enabled:true,createdBy:user.uid,createdAt:FieldValue.serverTimestamp()});return res.status(201).json({code,codeId,brandName:account.data().brandName||"Educational Academy"});}
 const codeId=String(req.body?.codeId||"");const enabled=req.body?.enabled;if(!/^[a-f0-9]{64}$/.test(codeId)||typeof enabled!=="boolean")throw Object.assign(new Error("Valid code ID and enabled status required."),{statusCode:400});const ref=db.collection("academyEnrollmentCodes").doc(codeId);const snap=await ref.get();if(!snap.exists||snap.data().academyId!==user.uid)throw Object.assign(new Error("Enrollment code not found."),{statusCode:404});await ref.update({enabled,updatedAt:FieldValue.serverTimestamp()});return res.status(200).json({status:enabled?"enabled":"revoked"});
 }catch(e){return educatorSendError(res,e)}}
