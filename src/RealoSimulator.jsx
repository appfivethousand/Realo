import React, { useState, useRef, useEffect } from "react";
import {
  auth,
  db,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  signOut,
  onAuthStateChanged,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp
} from "./firebase.js";

const STAGES = [
  { id: 1, title: "Street Scout", path: "Wholesale & Flip", free: true },
  { id: 2, title: "Distressed Finder", path: "Wholesale & Flip", free: false },
  { id: 3, title: "First Assignment", path: "Wholesale & Flip", free: false },
  { id: 4, title: "Dual-Exit Closer", path: "Rental & Hold", free: false },
  { id: 5, title: "BRRRR Apprentice", path: "Rental & Hold", free: false },
  { id: 10, title: "Portfolio Builder", path: "Rental & Hold", free: false },
  { id: 15, title: "Commercial Syndicator", path: "Commercial & Dev", free: false },
  { id: 20, title: "District Developer", path: "Commercial & Dev", free: false },
  { id: 30, title: "Real Estate Mogul", path: "Empire", free: false }
];

const DEALS = [
  {
    id: "oak-st",
    name: "412 Oak St Bungalow",
    tag: "Distressed · Probate",
    asking: 85000,
    arv: 142000,
    rehab: 22000,
    emd: 1000,
    rent: 1450,
    clue: "Roof is 18 yrs old; foundation clean; motivated heir."
  },
  {
    id: "maple-duplex",
    name: "19 Maple Ave Duplex",
    tag: "Value-Add · 2 Units",
    asking: 138000,
    arv: 205000,
    rehab: 28000,
    emd: 1500,
    rent: 2300,
    clue: "Unit B under-market by $450/mo; separate meters."
  },
  {
    id: "pine-lot",
    name: "88 Pine Corner Infill",
    tag: "Zoning Play · Lot",
    asking: 49000,
    arv: 94000,
    rehab: 8000,
    emd: 750,
    rent: 950,
    clue: "City approved duplex variance last month."
  },
  {
    id: "cedar-condo",
    name: "305 Cedar Loft",
    tag: "Turnkey · HOA",
    asking: 112000,
    arv: 134000,
    rehab: 4500,
    emd: 1200,
    rent: 1320,
    clue: "HOA cap on rentals at 25% — currently at 24%."
  },
  {
    id: "elm-triplex",
    name: "704 Elm Brick Triplex",
    tag: "Off-Market · Tired Landlord",
    asking: 165000,
    arv: 248000,
    rehab: 34000,
    emd: 2000,
    rent: 3150,
    clue: "Seller open to 15% seller-carry second note."
  }
];

const DICTIONARY_TERMS = [
  {
    term: "ARV (After Repair Value)",
    minStage: 1,
    plain: "What a house will sell for once all renovations are finished.",
    formula: "Comparable Sold Homes + Upgrades"
  },
  {
    term: "EMD (Earnest Money Deposit)",
    minStage: 1,
    plain: "Good-faith deposit proving to the seller you are serious about closing.",
    formula: "Usually 1% – 2% of Offer Price"
  },
  {
    term: "MAO (Maximum Allowable Offer)",
    minStage: 1,
    plain: "The highest price you can pay and still protect your profit margin.",
    formula: "(ARV × 70%) − Rehab − Wholesale Fee"
  },
  {
    term: "Wholesale Assignment",
    minStage: 2,
    plain: "Selling your purchase contract rights to a cash buyer before closing.",
    formula: "End Buyer Price − Original Contract Price"
  },
  {
    term: "Cap Rate",
    minStage: 4,
    plain: "Annual rental yield if you bought the property all-cash without a loan.",
    formula: "Net Operating Income ÷ Purchase Price"
  },
  {
    term: "BRRRR Method",
    minStage: 5,
    plain: "Buy, Rehab, Rent, Refinance, Repeat — pulling your cash back out.",
    formula: "Refi Loan (75% ARV) − All-In Cost"
  }
];

const AVATAR_TIERS = [
  {
    stage: 1,
    title: "Street Scout",
    badge: "Stage 1",
    perk: "Driving for dollars & spotting distressed roofs",
    accent: "#10B981"
  },
  {
    stage: 3,
    title: "Contract Closer",
    badge: "Stage 3",
    perk: "Assigning off-market deals for $5k–$15k fees",
    accent: "#38BDF8"
  },
  {
    stage: 5,
    title: "BRRRR Builder",
    badge: "Stage 5",
    perk: "Recycling capital into cash-flowing duplexes",
    accent: "#F59E0B"
  },
  {
    stage: 10,
    title: "Portfolio Owner",
    badge: "Stage 10",
    perk: "10+ doors generating monthly passive net cashflow",
    accent: "#A78BFA"
  },
  {
    stage: 20,
    title: "District Developer",
    badge: "Stage 20",
    perk: "Ground-up infill & zoning entitlements",
    accent: "#FB7185"
  },
  {
    stage: 30,
    title: "Real Estate Mogul",
    badge: "Stage 30",
    perk: "Multi-asset empire & private equity syndication",
    accent: "#34D399"
  }
];

const CURRENCY_PLANS = {
  NGN: { symbol: "₦", amount: "15,000", label: "Nigeria (NGN)", gateway: "Paystack" },
  USD: { symbol: "$", amount: "29.99", label: "US Dollar (USD)", gateway: "Stripe" },
  GBP: { symbol: "£", amount: "24.99", label: "British Pound (GBP)", gateway: "Stripe" },
  EUR: { symbol: "€", amount: "27.99", label: "Euro (EUR)", gateway: "Stripe" }
};

function SlideIllustration({ index }) {
  if (index === 0) {
    return (
      <svg viewBox="0 0 240 160" className="w-56 h-36 mx-auto" fill="none">
        <rect x="24" y="34" width="192" height="104" rx="18" fill="#111C2E" stroke="#1E293B" strokeWidth="1.5" />
        <path d="M56 108V76L88 54L120 76V108H56Z" fill="#10B981" fillOpacity="0.14" stroke="#10B981" strokeWidth="2" strokeLinejoin="round" />
        <rect x="81" y="88" width="14" height="20" rx="2" fill="#10B981" />
        <circle cx="164" cy="74" r="22" fill="#0F172A" stroke="#34D399" strokeWidth="2" />
        <text x="164" y="79" textAnchor="middle" fill="#34D399" fontSize="13" fontWeight="700">$2.5k</text>
        <path d="M134 106H192" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (index === 1) {
    return (
      <svg viewBox="0 0 240 160" className="w-56 h-36 mx-auto" fill="none">
        <rect x="24" y="34" width="192" height="104" rx="18" fill="#111C2E" stroke="#1E293B" strokeWidth="1.5" />
        <rect x="44" y="54" width="68" height="64" rx="12" fill="#0F172A" stroke="#10B981" strokeWidth="1.8" />
        <text x="78" y="82" textAnchor="middle" fill="#34D399" fontSize="11" fontWeight="700">PATH A</text>
        <text x="78" y="99" textAnchor="middle" fill="#94A3B8" fontSize="9">Quick Flip</text>
        <rect x="128" y="54" width="68" height="64" rx="12" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.8" />
        <text x="162" y="82" textAnchor="middle" fill="#38BDF8" fontSize="11" fontWeight="700">PATH B</text>
        <text x="162" y="99" textAnchor="middle" fill="#94A3B8" fontSize="9">Rental Hold</text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 240 160" className="w-56 h-36 mx-auto" fill="none">
      <rect x="24" y="34" width="192" height="104" rx="18" fill="#111C2E" stroke="#1E293B" strokeWidth="1.5" />
      <path d="M48 112L86 88L122 96L164 62L192 52" stroke="#10B981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="192" cy="52" r="6" fill="#34D399" />
      <rect x="48" y="50" width="76" height="22" rx="11" fill="#10B981" fillOpacity="0.18" />
      <text x="86" y="64" textAnchor="middle" fill="#34D399" fontSize="10" fontWeight="700">30 STAGES</text>
    </svg>
  );
}

export default function RealoSimulator() {
  const [screen, setScreen] = useState("onboarding");
  const [slideIndex, setSlideIndex] = useState(0);
  const touchStartX = useRef(null);

  // Auth states
  const [authMode, setAuthMode] = useState("signup");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [syncStatus, setSyncStatus] = useState("Saved");

  // Game states
  const [activeTab, setActiveTab] = useState("home");
  const [bankBalance, setBankBalance] = useState(2500);
  const [currentStage, setCurrentStage] = useState(1);
  const [selectedPath, setSelectedPath] = useState(null);
  const [hasAnnualPass, setHasAnnualPass] = useState(false);
  const [netGrowthPct, setNetGrowthPct] = useState(0);
  const [completedDeals, setCompletedDeals] = useState(0);

  // Active deal room states
  const [selectedDeal, setSelectedDeal] = useState(DEALS[0]);
  const [dealStep, setDealStep] = useState("select");
  const [rivalHeat, setRivalHeat] = useState(25);
  const [inspectedClues, setInspectedClues] = useState([]);
  const [trustRound, setTrustRound] = useState(1);
  const [buyerTrust, setBuyerTrust] = useState(50);
  const [offerAmount, setOfferAmount] = useState(78000);
  const [dealOutcome, setDealOutcome] = useState(null);

  // Modals
  const [showPaywall, setShowPaywall] = useState(false);
  const [currency, setCurrency] = useState("NGN");
  const [showDictionary, setShowDictionary] = useState(false);

  const slides = [
    {
      badge: "ZERO-RISK FLIGHT SIMULATOR",
      title: "Learn Real Estate With $2,500 Virtual Capital",
      body: "Practice spotting distressed deals, calculating repair margins, and negotiating with sellers before risking a single dollar in real life."
    },
    {
      badge: "TWO CAREER PATHS",
      title: "Flip Fast or Build Long-Term Rental Cashflow",
      body: "Test Path A (Quick Wholesale & Flip) or Path B (Buy, Rehab & Hold) inside live market conditions with rival investors bidding against you."
    },
    {
      badge: "30-STAGE PROGRESSION",
      title: "Play Stage 1 Free, Then Unlock All 30 Stages",
      body: "Complete Stage 1 for free. Upgrade anytime with the Realo Annual Pass for full 30-stage career access and unlimited Bank Money refills."
    }
  ];

  // Listen for active Firebase Auth session and load Firestore progress
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setCurrentUser({
          uid: user.uid,
          name: user.displayName || user.email?.split("@")[0] || "Player",
          email: user.email || ""
        });
        try {
          const userRef = doc(db, "users", user.uid);
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            const data = snap.data();
            if (typeof data.bankBalance === "number") setBankBalance(data.bankBalance);
            if (typeof data.currentStage === "number") setCurrentStage(data.currentStage);
            if (data.selectedPath !== undefined) setSelectedPath(data.selectedPath);
            if (typeof data.hasAnnualPass === "boolean") setHasAnnualPass(data.hasAnnualPass);
            if (typeof data.netGrowthPct === "number") setNetGrowthPct(data.netGrowthPct);
            if (typeof data.completedDeals === "number") setCompletedDeals(data.completedDeals);
          } else {
            await setDoc(userRef, {
              name: user.displayName || user.email?.split("@")[0] || "Player",
              email: user.email || "",
              bankBalance: 2500,
              currentStage: 1,
              selectedPath: null,
              hasAnnualPass: false,
              netGrowthPct: 0,
              completedDeals: 0,
              createdAt: serverTimestamp()
            });
          }
        } catch (err) {
          console.error("Error loading user profile:", err);
        }
        setScreen("game");
      } else {
        setCurrentUser(null);
      }
      setCheckingSession(false);
    });

    return () => unsubscribe();
  }, []);

  // Persist game progress updates to Firestore
  const saveProgress = async (updates) => {
    if (!currentUser?.uid) return;
    setSyncStatus("Saving...");
    try {
      const userRef = doc(db, "users", currentUser.uid);
      await updateDoc(userRef, {
        ...updates,
        updatedAt: serverTimestamp()
      });
      setSyncStatus("Saved");
    } catch (err) {
      console.error("Save error:", err);
      setSyncStatus("Offline");
    }
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches ? e.touches[0].clientX : e.clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches ? e.changedTouches[0].clientX : e.clientX;
    const delta = touchStartX.current - endX;
    if (delta > 45 && slideIndex < slides.length - 1) {
      setSlideIndex((prev) => prev + 1);
    } else if (delta < -45 && slideIndex > 0) {
      setSlideIndex((prev) => prev - 1);
    }
    touchStartX.current = null;
  };

  const handleProceedSlide = () => {
    if (slideIndex < slides.length - 1) {
      setSlideIndex((prev) => prev + 1);
    } else {
      setScreen("auth");
    }
  };

  const mapFirebaseError = (code) => {
    switch (code) {
      case "auth/email-already-in-use":
        return "That email already has an account. Switch to Sign In above.";
      case "auth/invalid-email":
        return "Please enter a valid email address.";
      case "auth/weak-password":
        return "Password should be at least 6 characters.";
      case "auth/user-not-found":
      case "auth/wrong-password":
      case "auth/invalid-credential":
        return "Incorrect email or password. Please try again.";
      default:
        return "Could not complete sign in. Check your connection and try again.";
    }
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");
    if (!email.trim() || !password.trim()) {
      setAuthError("Please enter your email and password.");
      return;
    }
    if (authMode === "signup" && !fullName.trim()) {
      setAuthError("Please enter your full name to create your account.");
      return;
    }

    setAuthLoading(true);
    try {
      if (authMode === "signup") {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: fullName.trim() });
        await setDoc(doc(db, "users", cred.user.uid), {
          name: fullName.trim(),
          email: email.trim(),
          bankBalance: 2500,
          currentStage: 1,
          selectedPath: null,
          hasAnnualPass: false,
          netGrowthPct: 0,
          completedDeals: 0,
          createdAt: serverTimestamp()
        });
        setCurrentUser({
          uid: cred.user.uid,
          name: fullName.trim(),
          email: email.trim()
        });
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
      setScreen("game");
    } catch (err) {
      setAuthError(mapFirebaseError(err.code));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setCurrentUser(null);
      setBankBalance(2500);
      setCurrentStage(1);
      setSelectedPath(null);
      setHasAnnualPass(false);
      setNetGrowthPct(0);
      setCompletedDeals(0);
      setScreen("auth");
      setActiveTab("home");
    } catch (err) {
      console.error("Sign out error:", err);
    }
  };

  const startDeal = (deal) => {
    setSelectedDeal(deal);
    setOfferAmount(Math.round(deal.asking * 0.9));
    setRivalHeat(20);
    setInspectedClues([]);
    setTrustRound(1);
    setBuyerTrust(50);
    setDealOutcome(null);
    setDealStep("diligence");
    setActiveTab("deals");
  };

  const runInspectionOption = (option) => {
    if (inspectedClues.includes(option.id)) return;
    const nextBalance = Math.max(0, bankBalance - option.cost);
    setBankBalance(nextBalance);
    setInspectedClues((prev) => [...prev, option.id]);
    setRivalHeat((prev) => Math.min(100, prev + option.heat));
    saveProgress({ bankBalance: nextBalance });
  };

  const handleTrustChoice = (trustDelta, priceDelta) => {
    setBuyerTrust((prev) => Math.max(0, Math.min(100, prev + trustDelta)));
    setOfferAmount((prev) => Math.max(20000, prev + priceDelta));
    if (trustRound < 3) {
      setTrustRound((prev) => prev + 1);
    } else {
      const mao = Math.round(selectedDeal.arv * 0.7 - selectedDeal.rehab);
      const profit =
        selectedPath === "Path B: Rental & Hold"
          ? selectedDeal.rent * 12
          : Math.max(4500, mao - offerAmount + 6500);
      const won = rivalHeat < 90 && buyerTrust + trustDelta >= 45;
      setDealOutcome({
        won,
        profit: won ? profit : 0,
        mao,
        summary: won
          ? `Seller accepted $${offerAmount.toLocaleString()} with ${buyerTrust + trustDelta}% trust!`
          : "Rival buyer outbid you while Rival Heat maxed out. Tighter due diligence next time!"
      });
      setDealStep("result");
    }
  };

  const collectAndAdvanceStage = () => {
    const nextBalance = dealOutcome?.won ? bankBalance + dealOutcome.profit : bankBalance;
    const nextCompleted = dealOutcome?.won ? completedDeals + 1 : completedDeals;
    const nextGrowth = dealOutcome?.won
      ? Math.round(((nextBalance - 2500) / 2500) * 100)
      : netGrowthPct;

    setBankBalance(nextBalance);
    setCompletedDeals(nextCompleted);
    setNetGrowthPct(nextGrowth);

    if (!hasAnnualPass && currentStage >= 1) {
      saveProgress({
        bankBalance: nextBalance,
        completedDeals: nextCompleted,
        netGrowthPct: nextGrowth
      });
      setShowPaywall(true);
      return;
    }

    const nextStage = Math.min(30, currentStage + 1);
    setCurrentStage(nextStage);
    setDealStep("select");
    setActiveTab("home");
    saveProgress({
      bankBalance: nextBalance,
      completedDeals: nextCompleted,
      netGrowthPct: nextGrowth,
      currentStage: nextStage
    });
  };

  const handleChoosePath = (pathLabel) => {
    setSelectedPath(pathLabel);
    saveProgress({ selectedPath: pathLabel });
  };

  const handleRefillBank = () => {
    if (!hasAnnualPass) {
      setShowPaywall(true);
      return;
    }
    const nextBalance = bankBalance + 2500;
    setBankBalance(nextBalance);
    saveProgress({ bankBalance: nextBalance });
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-[#0B1320] text-white flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-9 h-9 mx-auto rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 font-bold">
            R
          </div>
          <p className="text-xs text-slate-400">Loading your Realo vault...</p>
        </div>
      </div>
    );
  }

  // 1. ONBOARDING SCREEN
  if (screen === "onboarding") {
    const currentSlide = slides[slideIndex];
    return (
      <div
        className="min-h-screen bg-[#0B1320] text-white flex flex-col justify-between max-w-md mx-auto px-6 py-8 select-none"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 font-bold">
              R
            </div>
            <span className="font-semibold tracking-tight text-lg">Realo</span>
          </div>
          <button
            onClick={() => setScreen("auth")}
            className="text-xs text-slate-400 hover:text-white transition"
          >
            Sign In
          </button>
        </div>

        <div className="my-auto py-6 text-center space-y-6">
          <SlideIllustration index={slideIndex} />

          <div className="space-y-3">
            <span className="inline-block text-[11px] font-semibold tracking-widest uppercase text-emerald-400">
              {currentSlide.badge}
            </span>
            <h1 className="text-2xl font-bold leading-snug text-white">
              {currentSlide.title}
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed max-w-xs mx-auto">
              {currentSlide.body}
            </p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="flex items-center justify-center gap-2">
            {slides.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setSlideIndex(idx)}
                aria-label={`Slide ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  idx === slideIndex ? "w-7 bg-emerald-400" : "w-2 bg-slate-700"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center justify-between pt-1">
            {slideIndex === slides.length - 1 ? (
              <button
                onClick={() => setSlideIndex(0)}
                className="text-sm font-medium text-slate-400 hover:text-white transition"
              >
                Replay
              </button>
            ) : (
              <span className="text-xs text-slate-500">
                Swipe or tap proceed
              </span>
            )}

            <button
              onClick={handleProceedSlide}
              className="text-base font-semibold text-emerald-400 hover:text-emerald-300 transition tracking-wide"
            >
              Proceed →
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. AUTHENTICATION GATE (SIGN UP / SIGN IN)
  if (screen === "auth") {
    return (
      <div className="min-h-screen bg-[#0B1320] text-white flex flex-col justify-between max-w-md mx-auto px-6 py-8">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setScreen("onboarding")}
            className="text-xs text-slate-400 hover:text-white transition"
          >
            ← Back to Slides
          </button>
          <span className="text-xs font-semibold text-emerald-400">Realo Account</span>
        </div>

        <div className="my-auto space-y-6">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold">
              {authMode === "signup" ? "Create Your Account" : "Welcome Back"}
            </h1>
            <p className="text-sm text-slate-400">
              {authMode === "signup"
                ? "Save your $2,500 starting bank and Stage 1 progress."
                : "Sign in to continue your real estate career."}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800">
            <button
              type="button"
              onClick={() => {
                setAuthMode("signup");
                setAuthError("");
              }}
              className={`py-2 text-xs font-semibold rounded-lg transition ${
                authMode === "signup"
                  ? "bg-emerald-500 text-slate-950"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Sign Up
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("signin");
                setAuthError("");
              }}
              className={`py-2 text-xs font-semibold rounded-lg transition ${
                authMode === "signin"
                  ? "bg-emerald-500 text-slate-950"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Sign In
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authMode === "signup" && (
              <div className="space-y-1">
                <label className="text-xs text-slate-400">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Morgan"
                  className="w-full px-3.5 py-3 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-400"
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs text-slate-400">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-3 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-slate-400">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full px-3.5 py-3 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-400"
              />
            </div>

            {authError && (
              <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-bold text-sm transition"
            >
              {authLoading
                ? "Connecting..."
                : authMode === "signup"
                ? "Create Account & Enter Stage 1"
                : "Sign In & Continue"}
            </button>
          </form>
        </div>

        <p className="text-[11px] text-center text-slate-500">
          Stage 1 is 100% free · Cloud synced via Firebase
        </p>
      </div>
    );
  }

  // 3. MAIN GAME SHELL
  const currentStageMeta = STAGES.find((s) => s.id === currentStage) || STAGES[0];
  const unlockedDictionary = DICTIONARY_TERMS.filter((d) => d.minStage <= currentStage);

  return (
    <div className="min-h-screen bg-[#0B1320] text-white max-w-md mx-auto pb-24 flex flex-col">
      {/* Top Bar */}
      <header className="px-5 pt-5 pb-3 flex items-center justify-between border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-base tracking-tight">Realo</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 font-semibold">
              Stage {currentStage}/30
            </span>
            <span className="text-[10px] text-slate-500">{syncStatus}</span>
          </div>
          <p className="text-xs text-slate-400">{currentStageMeta.title}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowDictionary(true)}
            className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300 hover:border-emerald-500/50"
          >
            Dictionary ({unlockedDictionary.length})
          </button>
          <button
            onClick={handleSignOut}
            title="Sign Out"
            className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-400 hover:text-rose-300"
          >
            Sign Out
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-5 py-4 space-y-4 overflow-y-auto">
        {activeTab === "home" && (
          <>
            {/* Wallet Card */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">Bank Money</span>
                <span className="text-[11px] text-emerald-400 font-medium">
                  {hasAnnualPass ? "Annual Pass Active" : "Free Trial · Stage 1"}
                </span>
              </div>
              <div className="flex items-baseline justify-between">
                <div className="text-3xl font-bold tracking-tight text-white">
                  ${bankBalance.toLocaleString()}
                </div>
                <button
                  onClick={handleRefillBank}
                  className="text-xs font-semibold text-emerald-400 hover:text-emerald-300"
                >
                  + Refill Bank
                </button>
              </div>
              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                <span>Player: {currentUser?.name}</span>
                <span className="text-emerald-300 font-semibold">
                  Net Growth: {netGrowthPct >= 0 ? `+${netGrowthPct}%` : `${netGrowthPct}%`}
                </span>
              </div>
            </div>

            {/* Choose Career Path */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  1. Choose Your Path
                </h2>
                {selectedPath && (
                  <span className="text-xs text-emerald-400 font-medium">Selected</span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={() => handleChoosePath("Path A: Quick Flip")}
                  className={`p-3.5 rounded-xl border text-left transition ${
                    selectedPath === "Path A: Quick Flip"
                      ? "bg-emerald-500/15 border-emerald-400"
                      : "bg-slate-900/80 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  <div className="text-xs font-bold text-emerald-300">Path A</div>
                  <div className="text-sm font-semibold mt-0.5">Quick Flip</div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Assign contracts fast for lump-sum fees.
                  </p>
                </button>

                <button
                  onClick={() => handleChoosePath("Path B: Rental & Hold")}
                  className={`p-3.5 rounded-xl border text-left transition ${
                    selectedPath === "Path B: Rental & Hold"
                      ? "bg-sky-500/15 border-sky-400"
                      : "bg-slate-900/80 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  <div className="text-xs font-bold text-sky-300">Path B</div>
                  <div className="text-sm font-semibold mt-0.5">Rental & Hold</div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Rehab, lease, and build monthly yield.
                  </p>
                </button>
              </div>
            </div>

            {/* Stage Roadmap Preview */}
            <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  2. Active Mission
                </h2>
                {!hasAnnualPass && (
                  <button
                    onClick={() => setShowPaywall(true)}
                    className="text-xs font-semibold text-amber-400 hover:text-amber-300"
                  >
                    Unlock Stages 2–30
                  </button>
                )}
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                Scout 1 distressed property in the <strong className="text-white">Deal Room</strong>,
                run due diligence without maxing out Rival Heat, and close your first deal.
              </p>
              <button
                onClick={() => setActiveTab("deals")}
                className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition"
              >
                Enter Deal Room (5 Properties) →
              </button>
            </div>
          </>
        )}

        {activeTab === "deals" && (
          <div className="space-y-4">
            {dealStep === "select" && (
              <>
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold">Live Deal Room (5 Listings)</h2>
                  <span className="text-xs text-slate-400">Pick 1 to analyze</span>
                </div>

                <div className="space-y-2.5">
                  {DEALS.map((deal) => (
                    <div
                      key={deal.id}
                      className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="text-[10px] uppercase tracking-wider text-emerald-400 font-semibold">
                            {deal.tag}
                          </span>
                          <h3 className="text-sm font-bold text-white">{deal.name}</h3>
                        </div>
                        <span className="text-xs font-bold text-slate-200">
                          Ask: ${deal.asking.toLocaleString()}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-[11px] text-slate-400 bg-slate-950/60 p-2 rounded-lg">
                        <div>ARV: ${deal.arv.toLocaleString()}</div>
                        <div>Rehab: ${deal.rehab.toLocaleString()}</div>
                        <div>EMD: ${deal.emd.toLocaleString()}</div>
                      </div>
                      <button
                        onClick={() => startDeal(deal)}
                        className="w-full py-2 rounded-lg bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-xs font-semibold transition"
                      >
                        Analyze & Make Offer
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}

            {dealStep === "diligence" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <button
                    onClick={() => setDealStep("select")}
                    className="text-xs text-slate-400 hover:text-white"
                  >
                    ← All Deals
                  </button>
                  <span className="text-xs font-semibold text-amber-400">
                    Rival Heat: {rivalHeat}%
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                  <h3 className="font-bold text-base">{selectedDeal.name}</h3>
                  <p className="text-xs text-slate-400">
                    Asking ${selectedDeal.asking.toLocaleString()} · ARV $
                    {selectedDeal.arv.toLocaleString()} · Est. Rehab $
                    {selectedDeal.rehab.toLocaleString()}
                  </p>
                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-amber-400 transition-all"
                      style={{ width: `${rivalHeat}%` }}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Due Diligence (4 Options — Watch Rival Heat)
                  </h4>
                  {[
                    { id: "comps", label: "Pull Neighborhood Comps", cost: 50, heat: 10, note: `Confirmed ARV around $${selectedDeal.arv.toLocaleString()}.` },
                    { id: "contractor", label: "Contractor Walk-Through", cost: 150, heat: 20, note: selectedDeal.clue },
                    { id: "title", label: "Title & Lien Check", cost: 100, heat: 15, note: "Clear title; zero back taxes." },
                    { id: "rush", label: "Skip Inspection & Rush Offer", cost: 0, heat: 5, note: "Fastest move, but higher blind risk." }
                  ].map((opt) => {
                    const done = inspectedClues.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        onClick={() => runInspectionOption(opt)}
                        className={`w-full p-3 rounded-xl border text-left transition ${
                          done
                            ? "bg-emerald-500/10 border-emerald-500/40"
                            : "bg-slate-900 border-slate-800 hover:border-slate-700"
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span>{opt.label}</span>
                          <span className="text-slate-400">
                            -${opt.cost} · +{opt.heat}% Heat
                          </span>
                        </div>
                        {done && (
                          <p className="text-[11px] text-emerald-300 mt-1">{opt.note}</p>
                        )}
                      </button>
                    );
                  })}
                </div>

                <button
                  onClick={() => setDealStep("negotiate")}
                  className="w-full py-3 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm"
                >
                  Enter Seller Negotiation →
                </button>
              </div>
            )}

            {dealStep === "negotiate" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Round {trustRound} of 3</span>
                  <span className="text-emerald-400 font-semibold">
                    Seller Trust: {buyerTrust}%
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                  <div className="text-xs text-slate-400">Current Offer on Table</div>
                  <div className="text-2xl font-bold">${offerAmount.toLocaleString()}</div>
                  <p className="text-xs text-slate-300">
                    {trustRound === 1 &&
                      "Seller: 'Another investor called this morning. Why should I work with you?'"}
                    {trustRound === 2 &&
                      "Seller: 'Your number is lower than I hoped. How fast can you close?'"}
                    {trustRound === 3 &&
                      "Seller: 'Give me your final terms and proof you won't waste my time.'"}
                  </p>
                </div>

                <div className="space-y-2">
                  <button
                    onClick={() => handleTrustChoice(18, -1500)}
                    className="w-full p-3.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-emerald-400 text-left text-xs space-y-1"
                  >
                    <div className="font-bold text-emerald-300">
                      Show Repair Data & Flexible Closing (+18% Trust)
                    </div>
                    <div className="text-slate-400">
                      Justify a $1,500 lower price using your inspection findings.
                    </div>
                  </button>

                  <button
                    onClick={() => handleTrustChoice(10, 1500)}
                    className="w-full p-3.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-sky-400 text-left text-xs space-y-1"
                  >
                    <div className="font-bold text-sky-300">
                      Raise Offer by $1,500 & Guarantee 14-Day Close (+10% Trust)
                    </div>
                    <div className="text-slate-400">
                      Sweetens the price while protecting your MAO margin.
                    </div>
                  </button>

                  <button
                    onClick={() => handleTrustChoice(-12, -3000)}
                    className="w-full p-3.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-rose-400 text-left text-xs space-y-1"
                  >
                    <div className="font-bold text-rose-300">
                      Aggressive Lowball (-$3,000, -12% Trust)
                    </div>
                    <div className="text-slate-400">
                      Maximizes spread if the seller doesn't walk away.
                    </div>
                  </button>
                </div>
              </div>
            )}

            {dealStep === "result" && dealOutcome && (
              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-4">
                <div
                  className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                    dealOutcome.won
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-rose-500/20 text-rose-300"
                  }`}
                >
                  {dealOutcome.won ? "DEAL CLOSED" : "OUTBID"}
                </div>
                <h3 className="text-xl font-bold">
                  {dealOutcome.won
                    ? `+$${dealOutcome.profit.toLocaleString()} Earned`
                    : "No Profit This Round"}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">{dealOutcome.summary}</p>
                <div className="text-xs text-slate-500">
                  Property MAO benchmark was ${dealOutcome.mao.toLocaleString()}
                </div>
                <button
                  onClick={collectAndAdvanceStage}
                  className="w-full py-3.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm"
                >
                  Collect & Next Stage →
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === "profile" && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="font-bold text-base">{currentUser?.name}</h2>
                <p className="text-xs text-slate-400">{currentUser?.email}</p>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-400">Net Growth</div>
                <div className="text-base font-bold text-emerald-400">
                  {netGrowthPct >= 0 ? `+${netGrowthPct}%` : `${netGrowthPct}%`}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Future Versions of You
                </h3>
                <span className="text-[11px] text-slate-500">
                  {completedDeals} Deals Closed
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {AVATAR_TIERS.map((tier) => {
                  const unlocked = currentStage >= tier.stage;
                  return (
                    <div
                      key={tier.stage}
                      className={`p-3.5 rounded-2xl border transition ${
                        unlocked
                          ? "bg-slate-900 border-emerald-500/40"
                          : "bg-slate-950/60 border-slate-800/80 opacity-60"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold text-slate-950"
                          style={{ backgroundColor: tier.accent }}
                        >
                          {tier.stage}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-400">
                          {unlocked ? "UNLOCKED" : tier.badge}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-white">{tier.title}</div>
                      <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                        {tier.perk}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              onClick={handleSignOut}
              className="w-full py-3 rounded-xl bg-slate-900 border border-slate-800 text-xs font-semibold text-rose-400 hover:border-rose-500/40"
            >
              Sign Out
            </button>
          </div>
        )}
      </main>

      {/* Fixed 3-Icon Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-[#0B1320]/95 backdrop-blur border-t border-slate-800 px-6 py-2.5 flex items-center justify-around">
        {[
          { id: "home", label: "Home" },
          { id: "deals", label: "Deal Room" },
          { id: "profile", label: "Profile" }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex flex-col items-center gap-1 px-4 py-1 rounded-xl transition ${
              activeTab === tab.id ? "text-emerald-400" : "text-slate-500 hover:text-slate-300"
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                activeTab === tab.id ? "bg-emerald-400" : "bg-slate-700"
              }`}
            />
            <span className="text-xs font-semibold">{tab.label}</span>
          </button>
        ))}
      </nav>

      {/* Dictionary Modal */}
      {showDictionary && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-5 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="font-bold text-base">Realo Dictionary</h3>
                <p className="text-xs text-slate-400">
                  Expands automatically as you unlock stages
                </p>
              </div>
              <button
                onClick={() => setShowDictionary(false)}
                className="text-xs text-slate-400 hover:text-white"
              >
                Close
              </button>
            </div>

            <div className="py-3 space-y-3 overflow-y-auto">
              {DICTIONARY_TERMS.map((item) => {
                const locked = item.minStage > currentStage;
                return (
                  <div
                    key={item.term}
                    className={`p-3 rounded-xl border ${
                      locked
                        ? "bg-slate-950/60 border-slate-800 opacity-55"
                        : "bg-slate-950 border-slate-800"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-300">{item.term}</span>
                      <span className="text-[10px] text-slate-500">Stage {item.minStage}+</span>
                    </div>
                    <p className="text-xs text-slate-300 mt-1">
                      {locked ? `Reach Stage ${item.minStage} to unlock this term.` : item.plain}
                    </p>
                    {!locked && (
                      <div className="mt-1.5 text-[11px] font-mono text-slate-400">
                        {item.formula}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Stage 2 Annual Pass Paywall Modal */}
      {showPaywall && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                Stage 2 Locked
              </span>
              <button
                onClick={() => setShowPaywall(false)}
                className="text-xs text-slate-400 hover:text-white"
              >
                Maybe Later
              </button>
            </div>

            <div className="space-y-1">
              <h3 className="text-xl font-bold">Unlock the Realo Annual Pass</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Get full access to Stages 2–30, all commercial & rental strategies, and unlimited
                Bank Money refills for 12 months.
              </p>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {Object.keys(CURRENCY_PLANS).map((code) => (
                <button
                  key={code}
                  onClick={() => setCurrency(code)}
                  className={`py-2 rounded-lg text-xs font-bold border transition ${
                    currency === code
                      ? "bg-emerald-500/20 border-emerald-400 text-emerald-300"
                      : "bg-slate-950 border-slate-800 text-slate-400"
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold">
                  {CURRENCY_PLANS[currency].symbol}
                  {CURRENCY_PLANS[currency].amount}
                  <span className="text-xs font-normal text-slate-400"> / year</span>
                </div>
                <div className="text-[11px] text-slate-400">
                  Secured via {CURRENCY_PLANS[currency].gateway}
                </div>
              </div>
              <span className="text-[11px] px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 font-semibold">
                12 Months
              </span>
            </div>

            <button
              onClick={() => {
                alert(
                  `Next Step: Connecting ${CURRENCY_PLANS[currency].gateway} checkout for ${CURRENCY_PLANS[currency].symbol}${CURRENCY_PLANS[currency].amount}/yr!`
                );
              }}
              className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition"
            >
              Continue with {CURRENCY_PLANS[currency].gateway} →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
