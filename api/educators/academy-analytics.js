import { FieldPath } from "firebase-admin/firestore";
import { getEducatorDb, requireEducatorUser, educatorMethodNotAllowed, educatorSendError } from "../../lib/educators.js";

async function educatorAccount(db, uid) {
  const account = await db.collection("educatorAccounts").doc(uid).get();
  if (!account.exists) throw Object.assign(new Error("Educational administrator access required."), { statusCode: 403 });
  const codeId = account.data().educatorCodeId;
  const code = codeId ? await db.collection("educatorCodes").doc(codeId).get() : null;
  if (!code?.exists || code.data()?.enabled !== true || code.data()?.usedBy !== uid) throw Object.assign(new Error("Educator access inactive."), { statusCode: 403 });
  return account;
}
function isoDate(value, endOfDay = false) {
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw Object.assign(new Error("Dates must use YYYY-MM-DD."), { statusCode: 400 });
  const date = new Date(`${value}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}Z`);
  if (Number.isNaN(date.getTime())) throw Object.assign(new Error("Invalid date filter."), { statusCode: 400 });
  return date;
}
function eventDate(event) { return event.createdAt?.toDate?.() || (event.createdAt ? new Date(event.createdAt) : null); }
function dayKey(date) { return date.toISOString().slice(0, 10); }
function daysAgo(n) { const d = new Date(); d.setUTCHours(0,0,0,0); d.setUTCDate(d.getUTCDate()-n); return d; }

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, private");
  if (req.method !== "GET") return educatorMethodNotAllowed(res, "GET");
  try {
    const user = await requireEducatorUser(req);
    const db = getEducatorDb();
    const account = await educatorAccount(db, user.uid);
    const from = isoDate(String(req.query?.from || ""));
    const to = isoDate(String(req.query?.to || ""), true);
    if (from && to && from > to) throw Object.assign(new Error("The start date must be before the end date."), { statusCode: 400 });
    async function readAllByAcademy(collectionName) {
      const results = [];
      let cursor = null;
      while (true) {
        let query = db.collection(collectionName).where("academyId", "==", user.uid).orderBy(FieldPath.documentId()).limit(1000);
        if (cursor) query = query.startAfter(cursor);
        const page = await query.get();
        results.push(...page.docs);
        if (page.size < 1000) break;
        cursor = page.docs[page.docs.length - 1];
      }
      return results;
    }
    const [learnerDocs, eventDocs] = await Promise.all([readAllByAcademy("users"), readAllByAcademy("academyLearningEvents")]);
    const allEvents = eventDocs.map(d => ({ id: d.id, ...d.data() }));
    const events = allEvents.filter(e => { const d = eventDate(e); return d && (!from || d >= from) && (!to || d <= to); });
    const answers = events.filter(e => e.type === "answer");
    const correct = answers.filter(e => e.correct === true).length;
    const questionStats = {};
    const stageStats = {};
    const anchor = to || new Date();
    const anchorTime = anchor.getTime();
    const activity = { daily: new Set(), weekly: new Set(), monthly: new Set() };
    const learnerStats = {};
    for (const e of events) {
      const uid = e.learnerUid;
      const d = eventDate(e);
      if (uid && d) {
        const dayAge = (anchorTime - d.getTime()) / 86400000;
        if (dayAge >= 0 && dayAge < 1) activity.daily.add(uid);
        if (dayAge >= 0 && dayAge < 7) activity.weekly.add(uid);
        if (dayAge >= 0 && dayAge < 30) activity.monthly.add(uid);
        learnerStats[uid] ||= { attempts: 0, correct: 0, passes: 0, lastActive: null, timeSeconds: 0 };
        const ls = learnerStats[uid];
        ls.lastActive = !ls.lastActive || d > ls.lastActive ? d : ls.lastActive;
        if (e.type === "answer") { ls.attempts++; if (e.correct === true) ls.correct++; if (Number.isFinite(Number(e.elapsedSeconds))) ls.timeSeconds += Number(e.elapsedSeconds); }
        if (e.type === "quiz_pass" || e.type === "stage_complete") ls.passes++;
      }
      if (e.type === "answer") {
        const q = String(e.questionId || `Stage ${e.stage || "?"}`);
        questionStats[q] ||= { questionId: q, stage: Number(e.stage) || null, attempts: 0, failed: 0, correct: 0 };
        const qs = questionStats[q]; qs.attempts++; if (e.correct === true) qs.correct++; else qs.failed++;
        const s = String(e.stage || "?");
        stageStats[s] ||= { stage: Number(s) || null, attempts: 0, correct: 0, failed: 0, attemptSum: 0, elapsedSum: 0, elapsedCount: 0 };
        const ss = stageStats[s]; ss.attempts++; if (e.correct === true) ss.correct++; else ss.failed++;
        if (Number.isFinite(Number(e.attempt)) && Number(e.attempt) > 0) ss.attemptSum += Number(e.attempt);
        if (Number.isFinite(Number(e.elapsedSeconds)) && Number(e.elapsedSeconds) >= 0) { ss.elapsedSum += Number(e.elapsedSeconds); ss.elapsedCount++; }
      }
    }
    const learners = learnerDocs.map(d => {
      const data = d.data(), stats = learnerStats[d.id] || {};
      const passed = Array.isArray(data.academyPassedStages) ? data.academyPassedStages.length : (stats.passes || 0);
      return { uid: d.id, name: data.avatarName || "Learner", email: data.email || "", joinedAt: data.academyJoinedAt?.toDate?.()?.toISOString?.() || null, passedStages: Math.min(30, passed), attempts: stats.attempts || 0, accuracy: stats.attempts ? Math.round(100 * (stats.correct || 0) / stats.attempts) : 0, lastActive: stats.lastActive?.toISOString?.() || null, timeSpentSeconds: stats.timeSeconds || 0 };
    });
    const stagePerformance = Object.values(stageStats).map(s => ({ stage:s.stage, attempts:s.attempts, correct:s.correct, failed:s.failed, accuracy:s.attempts ? Math.round(100*s.correct/s.attempts) : 0, averageAttempts:s.attempts ? Number((s.attemptSum/s.attempts).toFixed(2)) : 0, averageTimeSeconds:s.elapsedCount ? Math.round(s.elapsedSum/s.elapsedCount) : 0 })).sort((a,b)=>(a.stage||0)-(b.stage||0));
    const trendMap = {};
    for (const e of events) { const d = eventDate(e); if (!d) continue; const key = dayKey(d); trendMap[key] ||= { date:key, activeLearners:new Set(), attempts:0, correct:0, completions:0 }; const t=trendMap[key]; if(e.learnerUid)t.activeLearners.add(e.learnerUid); if(e.type==="answer"){t.attempts++;if(e.correct===true)t.correct++;} if(e.type==="stage_complete"||e.type==="quiz_pass")t.completions++; }
    const dailyTrend=Object.values(trendMap).sort((a,b)=>a.date.localeCompare(b.date)).map(t=>({date:t.date,activeLearners:t.activeLearners.size,attempts:t.attempts,correct:t.correct,completions:t.completions}));
    const passedLearners = new Set(events.filter(e=>e.type==="quiz_pass"||e.type==="stage_complete").map(e=>e.learnerUid).filter(Boolean));
    return res.status(200).json({ academyName:account.data().brandName||"Academy", dateRange:{from:req.query?.from||null,to:req.query?.to||null}, totalLearners:learners.length, activeLearners:activity.daily.size, dau:activity.daily.size, wau:activity.weekly.size, mau:activity.monthly.size, totalAnswerAttempts:answers.length, overallAccuracy:answers.length?Math.round(100*correct/answers.length):0, stageCompletions:events.filter(e=>e.type==="stage_complete").length, learningCheckPasses:events.filter(e=>e.type==="quiz_pass").length, completionRate:learners.length?Math.round(100*passedLearners.size/learners.length):0, averageAttemptsPerLearner:learners.length?Number((answers.length/learners.length).toFixed(2)):0, averageTimePerAnswerSeconds:answers.filter(e=>Number.isFinite(Number(e.elapsedSeconds))).length?Math.round(answers.reduce((n,e)=>n+(Number(e.elapsedSeconds)||0),0)/answers.filter(e=>Number.isFinite(Number(e.elapsedSeconds))).length):0, toughestQuestions:Object.values(questionStats).sort((a,b)=>b.failed-a.failed||b.attempts-a.attempts).slice(0,20), stagePerformance, dailyTrend, learners });
  } catch (error) { return educatorSendError(res, error); }
}
