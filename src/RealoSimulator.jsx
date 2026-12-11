import React, { useState, useMemo, useEffect } from "react";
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

// ============================================================================
// 1. CONSTANTS, CAREER TIERS, ANNUAL PASS PLANS & STAGE-EXPANDING DICTIONARY
// ============================================================================

const DEFAULT_STARTING_BALANCE = 2500;

const ONBOARDING_SLIDES = [
  {
    step: "01 / 05",
    badge: "Safe Flight Simulator",
    title: "Learn Real Estate Risk-Free",
    body: "Practice real deals with $2,500 virtual cash before risking real savings",
    pillLabel: "Starter Account",
    pillValue: "$2,500 Virtual Cash",
    cta: "Proceed →",
  },
  {
    step: "02 / 05",
    badge: "Real-World Instincts",
    title: "Spot Red Flags & Close Buyers",
    body: "Master due diligence, beat rival heat, and build buyer trust",
    pillLabel: "Core Deal Skills",
    pillValue: "Title Checks · Rival Heat · 3-Round Trust",
    cta: "Proceed →",
  },
  {
    step: "03 / 05",
    badge: "Built-In Terms Dictionary",
    title: "Plain-English Deal Dictionary",
    body: "Tap any glowing term during a deal for instant plain-English meanings, real examples, and scam warnings—unlocking 5 new terms per tier.",
    pillLabel: "Stage-Expanding Glossary",
    pillValue: "30 Real Estate Terms · Zero Jargon Confusion",
    cta: "Proceed →",
  },
  {
    step: "04 / 05",
    badge: "6-Tier Avatar Evolution",
    title: "Future Versions of You",
    body: "Evolve across 6 career ranks—from Street Scout to Real Estate Mogul—unlocking new outfits, staff, and portfolio powers every 5 stages.",
    pillLabel: "Career Evolution Track",
    pillValue: "Scout → Deal-Maker → Flipper → Landlord → Developer → Mogul",
    cta: "Proceed →",
  },
  {
    step: "05 / 05",
    badge: "Annual Pass · ₦15,000 / $29.99/yr",
    title: "Unlock All 30 Stages",
    body: "Start Stage 1 free, then unlock Stages 2–30 + unlimited free Bank Money for one annual fee of ₦15,000 ($29.99 / £24.99 / €27.99 per year).",
    pillLabel: "Annual Fee Rate (1 Payment / Year)",
    pillValue: "₦15,000 / $29.99 · £24.99 · €27.99 per year",
    cta: "Get Started →",
  },
];

const ANNUAL_PLANS = {
  NGN: {
    code: "NGN",
    flag: "🇳🇬",
    priceText: "₦15,000",
    monthlyEqv: "~₦1,250 / mo",
    gateway: "Paystack",
    methods: "Cards, Bank Transfer & USSD",
  },
  USD: {
    code: "USD",
    flag: "🇺🇸",
    priceText: "$29.99",
    monthlyEqv: "~$2.50 / mo",
    gateway: "Stripe",
    methods: "Visa, Mastercard, Apple Pay & Google Pay",
  },
  GBP: {
    code: "GBP",
    flag: "🇬🇧",
    priceText: "£24.99",
    monthlyEqv: "~£2.08 / mo",
    gateway: "Stripe",
    methods: "UK Debit/Credit Cards & Apple Pay",
  },
  EUR: {
    code: "EUR",
    flag: "🇪🇺",
    priceText: "€27.99",
    monthlyEqv: "~€2.33 / mo",
    gateway: "Stripe",
    methods: "SEPA, Visa & Mastercard",
  },
};

const BANK_DEPOSIT_AMOUNTS = [
  { amount: 5000, label: "+$5,000", tag: "Starter Cushion" },
  { amount: 25000, label: "+$25,000", tag: "Land & Flip Capital" },
  { amount: 100000, label: "+$100,000", tag: "Mid-Market Boost" },
  { amount: 500000, label: "+$500,000", tag: "Institutional Vault" },
];

const CAREER_TIERS = [
  {
    id: 1,
    range: "Stages 1–5",
    stageStart: 1,
    name: "Beginner Sandbox",
    avatarTitle: "Street Scout",
    unlockTag: "Core Deal Basics",
    outfitDesc: "Casual field polo, clipboard & sharp neighborhood instincts.",
    summary:
      "Master Asking Price, Commission splits, Rival Heat, and verifying C-of-O / Title papers before risking cash.",
  },
  {
    id: 2,
    range: "Stages 6–10",
    stageStart: 6,
    name: "Land Deal-Maker",
    avatarTitle: "Land Deal-Maker",
    unlockTag: "Closing Costs & Escrow",
    outfitDesc: "Smart blazer, survey rolled maps & verified registry credentials.",
    summary:
      "Navigate government land excision, survey beacons, Escrow protection, and 6% legal closing fees.",
  },
  {
    id: 3,
    range: "Stages 11–15",
    stageStart: 11,
    name: "Property Flipper",
    avatarTitle: "Property Flipper",
    unlockTag: "Bank Loans & Leverage",
    outfitDesc: "Tailored jacket, site helmet & renovation budget mastery.",
    summary:
      "Use 25% Down Payment bank loans to renovate distressed homes and resell for high Equity gains.",
  },
  {
    id: 4,
    range: "Stages 16–20",
    stageStart: 16,
    name: "Portfolio Landlord",
    avatarTitle: "Portfolio Landlord",
    unlockTag: "Passive Rental Income",
    outfitDesc: "Executive suit, multi-unit keys & recurring cashflow focus.",
    summary:
      "Hold high-yield apartments for recurring Rental Income across every stage while compounding net worth.",
  },
  {
    id: 5,
    range: "Stages 21–25",
    stageStart: 21,
    name: "Estate Developer",
    avatarTitle: "Estate Developer",
    unlockTag: "Hiring Specialist Team",
    outfitDesc: "Architectural coat, master blueprints & specialist crew.",
    summary:
      "Hire Surveyors, Real Estate Lawyers, and Civil Engineers to build multi-home gated estates.",
  },
  {
    id: 6,
    range: "Stages 26–30",
    stageStart: 26,
    name: "Real Estate Mogul",
    avatarTitle: "Real Estate Mogul",
    unlockTag: "Company Valuation & Funds",
    outfitDesc: "Bespoke dark-gold attire, skyline tower & institutional fund.",
    summary:
      "Scale your own Real Estate Company, raise institutional co-investment, and cross $5M+ valuation.",
  },
];

const DICTIONARY_LIST = [
  // Tier 1 (Stages 1-5)
  {
    term: "Asking Price",
    tier: 1,
    meaning: "The starting price a seller puts on a house or plot of land.",
    example: "The seller's Asking Price is $18,000, but fair value is $17,000.",
    tip: "Never assume the Asking Price is final—compare nearby sales first.",
  },
  {
    term: "Commission",
    tier: 1,
    meaning: "A percentage fee paid to an agent for connecting a buyer and seller.",
    example: "Closing an $18,000 flat at a 5% Commission earns you $900.",
    tip: "Always sign a clear finder/agency agreement before introducing your buyer.",
  },
  {
    term: "Rival Heat",
    tier: 1,
    meaning:
      "How close competing agents or cash buyers are to snatching the deal from you (0% to 100%).",
    example: "Slow checks push Rival Heat up; if it hits 100%, a rival steals the property.",
    tip: "Balance thorough verification with decisive speed before Rival Heat maxes out.",
  },
  {
    term: "C-of-O / Title",
    tier: 1,
    meaning:
      "Certificate of Occupancy or legal deed proving who truly owns the land.",
    example: "Checking the C-of-O / Title at the land registry stops fake-seller scams.",
    tip: "Never pay non-refundable money for land without verifying its Title.",
  },
  {
    term: "Buyer Trust",
    tier: 1,
    meaning:
      "How confident your buyer feels that the property is genuine and fairly priced (0–100).",
    example: "Reaching 68+ Buyer Trust unlocks a full-price closing.",
    tip: "Facts, registry proof, and Escrow build trust faster than pushy sales talk.",
  },
  // Tier 2 (Stages 6-10)
  {
    term: "Escrow",
    tier: 2,
    meaning:
      "A neutral third-party holding account that keeps money safe until all papers clear.",
    example: "Placing funds in Escrow ensures the seller gets paid only after signing.",
    tip: "Use Escrow whenever ownership transfer takes more than one day.",
  },
  {
    term: "Survey Plan",
    tier: 2,
    meaning:
      "An official map showing exact land boundaries and whether government owns the zone.",
    example: "A registered Survey Plan confirms the plot is not inside a road setback.",
    tip: "Match the coordinates on the Survey Plan against the physical corner beacons.",
  },
  {
    term: "Closing Costs",
    tier: 2,
    meaning:
      "Extra legal, stamp duty, and registration fees paid when finalizing a property purchase.",
    example: "Budget roughly 6% on top of the purchase price for Closing Costs.",
    tip: "Forgetting Closing Costs can turn a profitable flip into a cash loss.",
  },
  {
    term: "Excision",
    tier: 2,
    meaning:
      "Official government release of indigenous community land for private residential sale.",
    example: "Land with Gazette/Excision can safely be developed without demolition risk.",
    tip: "Avoid 'under government acquisition' land unless valid Excision is published.",
  },
  {
    term: "Due Diligence",
    tier: 2,
    meaning:
      "The investigation of legal documents, physical condition, and debts before buying.",
    example: "Spending $250 on Due Diligence saved you from a $4,000 dispute.",
    tip: "Cheap deals with messy paperwork are usually the most expensive traps.",
  },
  // Tier 3 (Stages 11-15)
  {
    term: "Down Payment",
    tier: 3,
    meaning:
      "The upfront cash slice (e.g., 25%) you pay when using a bank loan to buy property.",
    example: "A 25% Down Payment on a $40,000 duplex requires $10,000 cash.",
    tip: "Keep extra cash reserves after your Down Payment for repairs and monthly burn.",
  },
  {
    term: "Equity",
    tier: 3,
    meaning:
      "The portion of a property's value that you actually own after subtracting any loan.",
    example: "If a home is worth $60,000 and your loan is $30,000, your Equity is $30,000.",
    tip: "Smart renovations increase property value and build instant Equity.",
  },
  {
    term: "Leverage",
    tier: 3,
    meaning:
      "Using borrowed bank capital to control a larger asset than cash alone allows.",
    example: "Using Leverage lets you acquire two properties instead of one.",
    tip: "Leverage multiplies gains when deals succeed, so verify cashflow carefully.",
  },
  {
    term: "ARV (After-Repair Value)",
    tier: 3,
    meaning:
      "What a renovated property will sell for once all upgrades are complete.",
    example: "Buying at $30k + $8k rehab for a $52k ARV leaves a strong margin.",
    tip: "Base your offer on conservative ARV, not best-case fantasies.",
  },
  {
    term: "Liquidity",
    tier: 3,
    meaning:
      "How quickly an asset can be converted into spendable cash without a steep discount.",
    example: "Cash in your wallet has 100% Liquidity; raw land takes longer to sell.",
    tip: "Never lock 100% of your Liquidity into one slow-moving asset.",
  },
  // Tier 4 (Stages 16-20)
  {
    term: "Rental Income",
    tier: 4,
    meaning:
      "Recurring cash paid by tenants every cycle for living or operating in your property.",
    example: "Holding 3 apartments generates +$2,400 in passive Rental Income every stage.",
    tip: "Steady Rental Income covers your monthly operating burn automatically.",
  },
  {
    term: "Rental Yield",
    tier: 4,
    meaning:
      "Annual rent collected divided by the total purchase cost of the property.",
    example: "$12,000 yearly rent on a $120,000 building equals a 10% Rental Yield.",
    tip: "Compare Rental Yield against bank interest rates before locking capital.",
  },
  {
    term: "Vacancy Rate",
    tier: 4,
    meaning:
      "Percentage of time rental units sit empty between tenants without earning rent.",
    example: "A 5% Vacancy Rate means units stay occupied roughly 11.4 months a year.",
    tip: "Properties near transit, schools, and job hubs enjoy the lowest Vacancy Rate.",
  },
  {
    term: "Cap Rate",
    tier: 4,
    meaning:
      "Net operating income (after maintenance) divided by property market value.",
    example: "Higher Cap Rates mean stronger cashflow relative to purchase price.",
    tip: "Always subtract maintenance and taxes before calculating Cap Rate.",
  },
  {
    term: "Tenant Screening",
    tier: 4,
    meaning:
      "Checking a prospective tenant's income, references, and rental history before handover.",
    example: "Proper Tenant Screening prevents late rent and property damage.",
    tip: "One reliable long-term tenant beats rushing in an unverified occupant.",
  },
  // Tier 5 (Stages 21-25)
  {
    term: "Off-Plan Sale",
    tier: 5,
    meaning:
      "Selling apartments or townhouses using architectural plans before construction finishes.",
    example: "Off-Plan buyers pay milestone deposits that help fund construction.",
    tip: "Deliver milestones on schedule so buyer referrals fuel your next phase.",
  },
  {
    term: "Building Approval",
    tier: 5,
    meaning:
      "Official municipal permit authorizing the height, density, and structural design of a project.",
    example: "Securing Building Approval early avoids costly stop-work orders.",
    tip: "Never pour foundation concrete without stamped Building Approval.",
  },
  {
    term: "Bill of Quantities",
    tier: 5,
    meaning:
      "Itemized engineering schedule of every cement bag, steel rod, and labor cost needed.",
    example: "A detailed Bill of Quantities stops contractor cost overruns.",
    tip: "Lock material prices early when inflation threatens construction budgets.",
  },
  {
    term: "Joint Venture (JV)",
    tier: 5,
    meaning:
      "Partnership where a landowner contributes land and a developer funds and builds the estate.",
    example: "A 50/50 Joint Venture lets you build luxury units without buying land upfront.",
    tip: "Define sharing formulas and timelines clearly in the JV Deed.",
  },
  {
    term: "Infrastructure Levy",
    tier: 5,
    meaning:
      "Shared development cost for paved roads, drainage, transformers, and estate security.",
    example: "Good drainage and paved roads boost estate resale values by 20%+.",
    tip: "Factor Infrastructure Levy into unit pricing from Day 1.",
  },
  // Tier 6 (Stages 26-30)
  {
    term: "Portfolio Valuation",
    tier: 6,
    meaning:
      "Combined market value of all properties, cash reserves, and active developments you own.",
    example: "Crossing $5,000,000 Portfolio Valuation unlocks Mogul status.",
    tip: "Institutional partners judge both Portfolio Valuation and debt discipline.",
  },
  {
    term: "SPV (Special Purpose Vehicle)",
    tier: 6,
    meaning:
      "A dedicated legal company created to ring-fence risk on a single large development.",
    example: "Holding each commercial plaza in its own SPV protects your core company.",
    tip: "Serious developers isolate every major project inside an SPV.",
  },
  {
    term: "REIT / Institutional Fund",
    tier: 6,
    meaning:
      "Pooled investment vehicle allowing large investors to co-own income-producing real estate.",
    example: "Raising an Institutional Fund lets you acquire entire residential towers.",
    tip: "Clean audited records are mandatory to attract institutional capital.",
  },
  {
    term: "Cap Table",
    tier: 6,
    meaning:
      "Ownership ledger showing exact equity percentages held by founders and co-investors.",
    example: "Keeping 70% on your Cap Table preserves full strategic control.",
    tip: "Raise equity only when it accelerates projects bigger than you could build alone.",
  },
  {
    term: "Exit Multiple",
    tier: 6,
    meaning:
      "Total cash returned from a completed project divided by the initial cash invested.",
    example: "Turning $500k into $1.35M delivers a 2.7x Exit Multiple.",
    tip: "Consistent 2x+ Exit Multiples define a generational Real Estate Mogul.",
  },
];

const HIRE_STAFF_LIST = [
  {
    id: "surveyor",
    name: "Chartered Surveyor",
    fee: 2500,
    perk: "-10% Rival Heat on all Due Diligence checks",
  },
  {
    id: "lawyer",
    name: "Property Lawyer",
    fee: 3500,
    perk: "-70% penalty reduction if a hidden title trap slips through",
  },
  {
    id: "engineer",
    name: "Structural Engineer",
    fee: 4500,
    perk: "+5% Fair Value boost on every property you sell",
  },
];

// ============================================================================
// 2. STAGE GENERATOR (30 PROGRESSIVE STAGES ACROSS PATH A & PATH B)
// ============================================================================

function buildStage(stageNum, startingPath) {
  const tierId = Math.min(6, Math.ceil(stageNum / 5));
  const isPathA = startingPath === "hustler" && stageNum <= 10;

  const catalog = [
    // Tier 1 (1-5)
    {
      title: isPathA
        ? "Lekki Starter Flat Finder"
        : "Ibeju Corner Plot Allocation",
      regionTag: "NG Land Law · Registry & C-of-O Check",
      story: isPathA
        ? "A relocating family needs a clean 2-bedroom flat fast. Connect the landlord and buyer for a 5% Commission with $0 upfront!"
        : "A verified dry corner plot is listed at a fair Asking Price. Deploy a $1,200 starter allocation slice, verify the C-of-O / Title, and resell.",
      fairValue: isPathA ? 18000 : 1900,
      askingPrice: isPathA ? 18000 : 1200,
      targetProfit: isPathA ? 450 : 350,
      monthlyBurn: 150,
      priceMeter: "Fair Price",
      passiveRent: 280,
      safetyCard: {
        claim:
          "The seller says: 'My uncle signed the family receipt yesterday—no need to check the C-of-O / Title registry!'",
        isTrap: true,
        checkCost: 220,
        hiddenPenalty: 650,
        lesson:
          "Family receipts alone do not prove clear ownership—always verify the C-of-O / Title at the registry.",
      },
      buyer: {
        name: "Mr. Tunde",
        role: "First-Time Buyer",
        opening:
          "I've saved hard for this. How do I know the seller actually owns this property and won't disappear?",
      },
    },
    {
      title: isPathA
        ? "Yaba Tech Loft Mandate"
        : "Gwarinpa Terrace Plot Flip",
      regionTag: "NG Land Law · Beacon & Boundary Audit",
      story: isPathA
        ? "A startup founder wants a quiet live-work duplex. Secure an exclusive Commission mandate and beat Rival Heat."
        : "A distressed seller wants quick cash below market value. Verify the Survey Plan before locking the deal.",
      fairValue: isPathA ? 24000 : 2800,
      askingPrice: isPathA ? 24000 : 1850,
      targetProfit: isPathA ? 650 : 550,
      monthlyBurn: 180,
      priceMeter: "Looks Cheap",
      passiveRent: 380,
      safetyCard: {
        claim:
          "The agent claims: 'The corner beacons are buried under grass, trust me the plot size is full 600sqm!'",
        isTrap: true,
        checkCost: 260,
        hiddenPenalty: 800,
        lesson:
          "Never buy land with missing boundary beacons—unverified plots often encroach on neighbor lines.",
      },
      buyer: {
        name: "Amaka O.",
        role: "Product Designer",
        opening:
          "Two other agents showed me flats today. Why should I trust your listing over theirs?",
      },
    },
    {
      title: isPathA
        ? "Surulere Shop Lease Broker"
        : "Epe Dry-Land Allocation",
      regionTag: "Environmental & Floodplain Check",
      story: isPathA
        ? "A pharmacy chain needs a high-footfall corner shop. Negotiate a clean 5% Commission without overpricing."
        : "A clean dry plot near the new expressway corridor has strong appreciation potential.",
      fairValue: isPathA ? 30000 : 3600,
      askingPrice: isPathA ? 30000 : 2400,
      targetProfit: isPathA ? 850 : 750,
      monthlyBurn: 200,
      priceMeter: "Fair Price",
      passiveRent: 460,
      safetyCard: {
        claim:
          "The owner presents stamped registry papers and invites your surveyor to confirm coordinates immediately.",
        isTrap: false,
        checkCost: 250,
        hiddenPenalty: 0,
        lesson:
          "Transparent sellers welcome independent verification—quick confirmation lets you close before rivals.",
      },
      buyer: {
        name: "Dr. Bello",
        role: "Pharmacy Owner",
        opening:
          "Foot traffic is great, but the Asking Price feels steep. Can you justify this number?",
      },
    },
    {
      title: isPathA
        ? "Ikeja GRA Executive Duplex"
        : "Ajah Gated Estate Plot",
      regionTag: "Cross-Border Escrow & Power of Attorney",
      story: isPathA
        ? "An expat executive needs a verified duplex within 10 days. Keep Rival Heat low while proving clear title."
        : "Secure a gated estate plot with paved roads and resell to a diaspora investor.",
      fairValue: isPathA ? 42000 : 4800,
      askingPrice: isPathA ? 42000 : 3300,
      targetProfit: isPathA ? 1200 : 950,
      monthlyBurn: 240,
      priceMeter: "Fair Price",
      passiveRent: 600,
      safetyCard: {
        claim:
          "A relative says: 'The actual owner is abroad, just wire the deposit to my personal account today!'",
        isTrap: true,
        checkCost: 300,
        hiddenPenalty: 1100,
        lesson:
          "Never wire funds to a third party without a notarized Power of Attorney and Escrow protection.",
      },
      buyer: {
        name: "Marcus V.",
        role: "Regional Director",
        opening:
          "My company legal team rejects anything with unclear ownership. Show me solid proof.",
      },
    },
    {
      title: isPathA
        ? "Victoria Island Penthouse Deal"
        : "Lekki Phase 2 Prime Flip",
      regionTag: "Tier 1 Graduation · Ground Rent & Lien Clearance",
      story:
        "Tier 1 Graduation Deal! Close this high-stakes transaction cleanly to evolve from Street Scout into a Land Deal-Maker.",
      fairValue: isPathA ? 55000 : 6200,
      askingPrice: isPathA ? 55000 : 4300,
      targetProfit: isPathA ? 1650 : 1300,
      monthlyBurn: 280,
      priceMeter: "Fair Price",
      passiveRent: 800,
      safetyCard: {
        claim:
          "A fast-talking middleman warns: 'Pay right now without checks or another buyer takes it in 10 minutes!'",
        isTrap: true,
        checkCost: 350,
        hiddenPenalty: 1450,
        lesson:
          "Artificial urgency is the #1 tactic used to hide unpaid ground rent or disputed titles.",
      },
      buyer: {
        name: "Mrs. Kemi",
        role: "Diaspora Investor",
        opening:
          "I'm wiring funds from London. Walk me through how my money stays protected until handover.",
      },
    },
  ];

  if (stageNum <= 5) {
    const item = catalog[stageNum - 1];
    return {
      stageNumber: stageNum,
      tierId,
      pathLabel: isPathA
        ? "Path A · $0 Upfront Brokerage"
        : "Path B · Smart Investor",
      isCommission: isPathA,
      commissionRate: 0.05,
      ...item,
    };
  }

  // Dynamic Scaling for Stages 6 - 30
  const scale = Math.pow(1.32, stageNum - 5);
  const isComm = isPathA && stageNum <= 10;
  const fairValue = Math.round((isComm ? 65000 : 9500) * scale * 0.55);
  const askingPrice = isComm ? fairValue : Math.round(fairValue * 0.74);
  const targetProfit = Math.round(
    (isComm ? fairValue * 0.032 : fairValue * 0.14)
  );
  const monthlyBurn = Math.round(280 + stageNum * 45);
  const isTrap = stageNum % 2 === 0 || stageNum % 3 === 0;

  const tierTitles = {
    2: [
      "Excision Acreage Block",
      "Waterfront Beacon Plot",
      "Commercial Corner Acre",
      "Dry-Land Syndicate Lot",
      "Township Gateway Acreage",
    ],
    3: [
      "Distressed Bungalow Rehab",
      "Semi-Detached Duplex Flip",
      "Modern Loft Renovation",
      "Courtyard Townhouse Flip",
      "Luxury Villa Transformation",
    ],
    4: [
      "6-Unit Student Hostel",
      "Smart 4-Flat Block",
      "Retail & Office Strip",
      "Serviced Short-Let Suites",
      "Mid-Rise Apartment Wing",
    ],
    5: [
      "12-Home Gated Terraces",
      "Greenview Mini-Estate",
      "Mixed-Use Tech Hub",
      "Waterfront Townhomes",
      "Emerald Court Phase 1",
    ],
    6: [
      "Skyline Commercial Plaza",
      "15-Story Residential Tower",
      "Regional Logistics Park",
      "Institutional REIT Portfolio",
      "Grand Sovereign City Flagship",
    ],
  };

  const titlesForTier = tierTitles[tierId] || tierTitles[6];
  const title = titlesForTier[(stageNum - 1) % 5];

  return {
    stageNumber: stageNum,
    tierId,
    regionTag:
      tierId === 2
        ? "Global Land Law · Excision & Escrow"
        : tierId === 3
        ? "Leverage & Renovation Margin"
        : tierId === 4
        ? "Cashflow Yield & Tenancy"
        : tierId === 5
        ? "Municipal Permit & Engineering"
        : "Institutional SPV & Capital Markets",
    pathLabel:
      tierId === 2
        ? "Tier 2 · Land Deal-Maker"
        : tierId === 3
        ? "Tier 3 · Property Flipper"
        : tierId === 4
        ? "Tier 4 · Portfolio Landlord"
        : tierId === 5
        ? "Tier 5 · Estate Developer"
        : "Tier 6 · Real Estate Mogul",
    isCommission: isComm,
    commissionRate: 0.05,
    title,
    story:
      tierId === 2
        ? "Verify Excision, Survey Plan, and Escrow terms while accounting for 6% Closing Costs."
        : tierId === 3
        ? "Deploy cash or a 25% Down Payment bank loan to unlock Equity gains on resale."
        : tierId === 4
        ? "Sell for immediate profit or Hold Unit for recurring Rental Income across future stages."
        : tierId === 5
        ? "Coordinate Building Approval and specialist staff to deliver high-margin estate homes."
        : "Execute institutional-grade acquisitions to grow your Real Estate Company valuation.",
    fairValue,
    askingPrice,
    targetProfit,
    monthlyBurn,
    priceMeter: stageNum % 3 === 0 ? "Looks Cheap" : "Fair Price",
    passiveRent: Math.round(fairValue * 0.085),
    safetyCard: {
      claim: isTrap
        ? "The seller's representative insists: 'Our old survey and unapproved layout are fine—skip registry verification to save time!'"
        : "Full registry search, tax clearance, and stamped survey coordinates are open for immediate audit.",
      isTrap,
      checkCost: Math.round(askingPrice * 0.035),
      hiddenPenalty: isTrap ? Math.round(askingPrice * 0.16) : 0,
      lesson: isTrap
        ? "Skipping Due Diligence on high-value deals invites costly regulatory penalties and buyer walk-aways."
        : "Clean documentation accelerates buyer trust and protects your full profit margin.",
    },
    buyer: {
      name:
        tierId >= 5
          ? "Apex Capital Fund"
          : tierId >= 3
          ? "Engr. Chinedu"
          : "Sarah Jenkins",
      role:
        tierId >= 5
          ? "Institutional Buyer"
          : tierId >= 3
          ? "Portfolio Buyer"
          : "Verified Investor",
      opening:
        "Numbers look interesting, but at this ticket size our board requires airtight title proof and clear closing terms.",
    },
  };
}

// ============================================================================
// 3. PURE INLINE SVG ICONS & ARCHITECTURAL / AVATAR ILLUSTRATIONS
// ============================================================================

function Icon({ name, className = "w-4 h-4", style }) {
  const props = {
    className,
    style,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round",
  };

  switch (name) {
    case "home":
      return (
        <svg {...props}>
          <path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V9.5z" />
        </svg>
      );
    case "building":
      return (
        <svg {...props}>
          <rect x="4" y="3" width="16" height="18" rx="2" />
          <path d="M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1M10 21v-3h4v3" />
        </svg>
      );
    case "user":
      return (
        <svg {...props}>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20c1.8-4 14.2-4 16 0" />
        </svg>
      );
    case "wallet":
      return (
        <svg {...props}>
          <rect x="2" y="5" width="20" height="14" rx="2.5" />
          <path d="M16 12h.01M2 9h20" />
        </svg>
      );
    case "book":
      return (
        <svg {...props}>
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        </svg>
      );
    case "crown":
      return (
        <svg {...props}>
          <path d="M2 7l5 5 5-7 5 7 5-5-2 12H4L2 7z" />
        </svg>
      );
    case "check":
      return (
        <svg {...props}>
          <polyline points="20 6 9 17 4 12" />
        </svg>
      );
    case "lock":
      return (
        <svg {...props}>
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
      );
    case "plus":
      return (
        <svg {...props}>
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      );
    case "chevronRight":
      return (
        <svg {...props}>
          <polyline points="9 18 15 12 9 6" />
        </svg>
      );
    case "chevronLeft":
      return (
        <svg {...props}>
          <polyline points="15 18 9 12 15 6" />
        </svg>
      );
    case "rotateLeft":
      return (
        <svg {...props}>
          <polyline points="1 4 1 10 7 10" />
          <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
        </svg>
      );
    case "logout":
      return (
        <svg {...props}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
      );
    case "sparkles":
      return (
        <svg {...props}>
          <path d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3z" />
          <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z" />
        </svg>
      );
    case "flame":
      return (
        <svg {...props}>
          <path d="M12 2c1.5 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5-.2 1.8.8 3 2 3 0-3-1-5.5 1-8.5z" />
        </svg>
      );
    case "send":
      return (
        <svg {...props}>
          <line x1="22" y1="2" x2="11" y2="13" />
          <polygon points="22 2 15 22 11 13 2 9 22 2" />
        </svg>
      );
    case "x":
      return (
        <svg {...props}>
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      );
    case "search":
      return (
        <svg {...props}>
          <circle cx="11" cy="11" r="7" />
          <line x1="20" y1="20" x2="16.2" y2="16.2" />
        </svg>
      );
    case "card":
      return (
        <svg {...props}>
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <line x1="2" y1="10" x2="22" y2="10" />
        </svg>
      );
    case "bank":
      return (
        <svg {...props}>
          <polygon points="12 2 2 7 22 7 12 2" />
          <line x1="5" y1="10" x2="5" y2="18" />
          <line x1="10" y1="10" x2="10" y2="18" />
          <line x1="14" y1="10" x2="14" y2="18" />
          <line x1="19" y1="10" x2="19" y2="18" />
          <line x1="2" y1="21" x2="22" y2="21" />
        </svg>
      );
    case "sun":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
        </svg>
      );
    case "moon":
      return (
        <svg {...props}>
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        </svg>
      );
    default:
      return null;
  }
}

function MinimalOnboardingIllustration({ index }) {
  if (index === 0) {
    // Slide 1: Isometric Neighborhood & $2,500 Safe Flight Simulator
    return (
      <svg viewBox="0 0 340 164" className="w-full h-40 mx-auto">
        <defs>
          <linearGradient id="obSky0" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1E3A5F" />
            <stop offset="65%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#0B1120" />
          </linearGradient>
          <linearGradient id="obRoof0" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#A0522D" />
            <stop offset="100%" stopColor="#6B3410" />
          </linearGradient>
          <linearGradient id="obGlass0" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#0284C7" stopOpacity="0.12" />
          </linearGradient>
        </defs>
        <rect width="340" height="164" rx="20" fill="url(#obSky0)" />
        {/* Subtle Architectural Grid */}
        <g stroke="#38BDF8" strokeOpacity="0.08" strokeWidth="1">
          <line x1="0" y1="32" x2="340" y2="32" />
          <line x1="0" y1="64" x2="340" y2="64" />
          <line x1="0" y1="96" x2="340" y2="96" />
          <line x1="68" y1="0" x2="68" y2="164" />
          <line x1="170" y1="0" x2="170" y2="164" />
          <line x1="272" y1="0" x2="272" y2="164" />
        </g>
        {/* Warm Sun & Halo */}
        <circle cx="272" cy="40" r="26" fill="#8B4513" fillOpacity="0.16" />
        <circle cx="272" cy="40" r="14" fill="#A0522D" />
        {/* Background Skyline */}
        <rect x="28" y="68" width="32" height="68" rx="4" fill="#172B49" />
        <rect x="66" y="46" width="40" height="90" rx="5" fill="#1E3A5F" />
        <rect x="75" y="58" width="8" height="8" rx="1.5" fill="#D99B52" />
        <rect x="89" y="58" width="8" height="8" rx="1.5" fill="#7DD3FC" />
        <rect x="75" y="74" width="8" height="8" rx="1.5" fill="#7DD3FC" />
        <rect x="89" y="74" width="8" height="8" rx="1.5" fill="#D99B52" />
        <rect x="75" y="90" width="8" height="8" rx="1.5" fill="#D99B52" />
        {/* Modern Duplex Hero House */}
        <polygon points="122,82 170,48 218,82" fill="url(#obRoof0)" />
        <polygon points="170,48 218,82 208,82 170,55" fill="#9A3412" fillOpacity="0.45" />
        <rect x="132" y="82" width="76" height="54" rx="4" fill="#1E293B" stroke="#334155" strokeWidth="1.2" />
        <rect x="142" y="92" width="22" height="18" rx="2.5" fill="url(#obGlass0)" stroke="#38BDF8" strokeWidth="1" />
        <rect x="176" y="100" width="18" height="36" rx="2.5" fill="#A0522D" />
        <circle cx="190" cy="118" r="1.8" fill="#0B1120" />
        {/* Landscaping */}
        <circle cx="116" cy="126" r="10" fill="#10B981" />
        <circle cx="123" cy="129" r="7" fill="#34D399" />
        <rect x="115" y="131" width="2.5" height="6" fill="#78350F" />
        {/* Floating $2,500 Virtual Cash Shield Badge */}
        <g transform="translate(226, 74)">
          <rect x="0" y="0" width="86" height="44" rx="11" fill="#0B1120" stroke="#34D399" strokeWidth="1.5" />
          <circle cx="18" cy="22" r="10" fill="#34D399" fillOpacity="0.2" />
          <text x="18" y="26" textAnchor="middle" fill="#34D399" fontSize="11" fontWeight="bold">$</text>
          <text x="34" y="19" fill="#94A3B8" fontSize="7.5" fontWeight="bold">VIRTUAL</text>
          <text x="34" y="31" fill="#FFFFFF" fontSize="11" fontWeight="bold">$2,500</text>
        </g>
        {/* Ground Street Line */}
        <line x1="18" y1="136" x2="322" y2="136" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="40" y1="144" x2="90" y2="144" stroke="#334155" strokeWidth="2" strokeDasharray="8 6" />
        <line x1="150" y1="144" x2="290" y2="144" stroke="#334155" strokeWidth="2" strokeDasharray="8 6" />
      </svg>
    );
  }
  if (index === 1) {
    // Slide 2: Title Deed C-of-O Verification & Magnifying Glass Audit
    return (
      <svg viewBox="0 0 340 164" className="w-full h-40 mx-auto">
        <defs>
          <linearGradient id="obSky1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#172554" />
          </linearGradient>
        </defs>
        <rect width="340" height="164" rx="20" fill="url(#obSky1)" />
        {/* Blueprint Land Grid */}
        <rect x="26" y="24" width="110" height="116" rx="12" fill="#0B1120" stroke="#38BDF8" strokeOpacity="0.3" strokeWidth="1.2" />
        <g stroke="#38BDF8" strokeOpacity="0.18" strokeWidth="1">
          <line x1="48" y1="24" x2="48" y2="140" />
          <line x1="70" y1="24" x2="70" y2="140" />
          <line x1="92" y1="24" x2="92" y2="140" />
          <line x1="114" y1="24" x2="114" y2="140" />
          <line x1="26" y1="52" x2="136" y2="52" />
          <line x1="26" y1="82" x2="136" y2="82" />
          <line x1="26" y1="112" x2="136" y2="112" />
        </g>
        {/* Survey Corner Beacons */}
        <polygon points="48,52 114,44 120,108 44,114" fill="#34D399" fillOpacity="0.15" stroke="#34D399" strokeWidth="1.8" />
        <circle cx="48" cy="52" r="4" fill="#8B4513" />
        <circle cx="114" cy="44" r="4" fill="#8B4513" />
        <circle cx="120" cy="108" r="4" fill="#8B4513" />
        <circle cx="44" cy="114" r="4" fill="#8B4513" />
        <text x="81" y="83" textAnchor="middle" fill="#34D399" fontSize="9" fontWeight="bold">PLOT 600SQM</text>

        {/* Title Deed / C-of-O Document */}
        <rect x="154" y="22" width="106" height="120" rx="12" fill="#1E293B" stroke="#A0522D" strokeWidth="1.6" />
        <rect x="168" y="34" width="52" height="12" rx="4" fill="#A0522D" fillOpacity="0.2" />
        <text x="194" y="43" textAnchor="middle" fill="#D99B52" fontSize="8" fontWeight="bold">C-OF-O DEED</text>
        <line x1="168" y1="58" x2="244" y2="58" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="168" y1="72" x2="232" y2="72" stroke="#64748B" strokeWidth="2" strokeLinecap="round" />
        <line x1="168" y1="86" x2="220" y2="86" stroke="#64748B" strokeWidth="2" strokeLinecap="round" />
        {/* Official Registry Seal */}
        <circle cx="186" cy="114" r="14" fill="#34D399" fillOpacity="0.2" stroke="#34D399" strokeWidth="1.5" />
        <polyline points="180,114 184,118 193,109" fill="none" stroke="#34D399" strokeWidth="2.5" strokeLinecap="round" />

        {/* Magnifying Glass */}
        <circle cx="256" cy="86" r="28" fill="#0B1120" fillOpacity="0.92" stroke="#8B4513" strokeWidth="4" />
        <line x1="276" y1="106" x2="302" y2="132" stroke="#8B4513" strokeWidth="6" strokeLinecap="round" />
        <polyline points="245,86 253,94 268,78" fill="none" stroke="#34D399" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (index === 2) {
    // Slide 3: Built-In Realo Terms / Dictionary Promotion Visual
    return (
      <svg viewBox="0 0 340 164" className="w-full h-40 mx-auto">
        <defs>
          <linearGradient id="obDictBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#172554" />
            <stop offset="100%" stopColor="#0B1120" />
          </linearGradient>
        </defs>
        <rect width="340" height="164" rx="20" fill="url(#obDictBg)" />
        {/* Floating Glowing Term Pills on Left */}
        <g transform="translate(18, 22)">
          <rect x="0" y="0" width="118" height="28" rx="10" fill="#1E293B" stroke="#D99B52" strokeWidth="1.4" />
          <circle cx="14" cy="14" r="4" fill="#D99B52" />
          <text x="24" y="17.5" fill="#D99B52" fontSize="9.5" fontWeight="bold" textDecoration="underline">
            C-of-O / Title
          </text>
        </g>
        <g transform="translate(26, 58)">
          <rect x="0" y="0" width="114" height="28" rx="10" fill="#1E293B" stroke="#D4A373" strokeWidth="1.4" />
          <circle cx="14" cy="14" r="4" fill="#D4A373" />
          <text x="24" y="17.5" fill="#F5EBE0" fontSize="9.5" fontWeight="bold">
            Rival Heat
          </text>
        </g>
        <g transform="translate(18, 94)">
          <rect x="0" y="0" width="118" height="28" rx="10" fill="#1E293B" stroke="#34D399" strokeWidth="1.4" />
          <circle cx="14" cy="14" r="4" fill="#34D399" />
          <text x="24" y="17.5" fill="#34D399" fontSize="9.5" fontWeight="bold">
            Escrow Shield
          </text>
        </g>
        <text x="77" y="142" textAnchor="middle" fill="#94A3B8" fontSize="8.5" fontWeight="bold">
          TAP ANY GLOWING TERM
        </text>

        {/* Connector Beam */}
        <path d="M136 36 C 148 36, 148 56, 158 56" fill="none" stroke="#D99B52" strokeWidth="2" strokeDasharray="3 3" />

        {/* Live Plain-English Definition Popover Card on Right */}
        <g transform="translate(156, 18)">
          <rect x="0" y="0" width="166" height="128" rx="16" fill="#0F172A" stroke="#D4A373" strokeWidth="1.6" />
          <rect x="12" y="12" width="76" height="15" rx="5" fill="#D4A373" fillOpacity="0.22" />
          <text x="50" y="22.5" textAnchor="middle" fill="#E6CCB2" fontSize="7.5" fontWeight="bold">
            PLAIN ENGLISH
          </text>
          <text x="12" y="42" fill="#FFFFFF" fontSize="11" fontWeight="bold">
            C-of-O / Title
          </text>
          <text x="12" y="56" fill="#CBD5E1" fontSize="8">
            Legal deed proving who truly
          </text>
          <text x="12" y="67" fill="#CBD5E1" fontSize="8">
            owns the land at the registry.
          </text>
          {/* Scam Warning Box */}
          <rect x="12" y="77" width="142" height="38" rx="8" fill="#431407" stroke="#8B4513" strokeOpacity="0.5" />
          <text x="20" y="90" fill="#D99B52" fontSize="7.5" fontWeight="bold">
            REAL-WORLD WARNING
          </text>
          <text x="20" y="102" fill="#FED7AA" fontSize="7.5">
            Never pay without verifying!
          </text>
        </g>
      </svg>
    );
  }

  if (index === 3) {
    // Slide 4: Future Avatars Grid Showcase (All 6 Career Tiers)
    return (
      <div className="rounded-2xl bg-gradient-to-b from-[#172554] to-[#0B1120] p-3">
        <div className="grid grid-cols-3 gap-2">
          {CAREER_TIERS.map((t) => (
            <div
              key={t.id}
              className="rounded-xl bg-[#0F172A]/90 border border-white/10 p-1.5 text-center"
            >
              <EvolvingAvatarSVG tier={t.id} size={42} />
              <p className="mt-1 text-[9px] font-extrabold text-white truncate">
                {t.avatarTitle}
              </p>
              <p className="text-[8px] font-semibold text-[#E6CCB2]">
                {t.range}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Slide 5: 6-Tier Evolution Skyline & Mogul Vault
  return (
    <svg viewBox="0 0 340 164" className="w-full h-40 mx-auto">
      <defs>
        <linearGradient id="obSky2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1E1B4B" />
          <stop offset="100%" stopColor="#0B1120" />
        </linearGradient>
        <linearGradient id="obGold2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#D99B52" />
          <stop offset="100%" stopColor="#8B4513" />
        </linearGradient>
      </defs>
      <rect width="340" height="164" rx="20" fill="url(#obSky2)" />
      <circle cx="170" cy="82" r="64" fill="#8B4513" fillOpacity="0.1" />
      {/* Progressive Growth Steps (Tier 1 -> Tier 6) */}
      <rect x="34" y="112" width="34" height="28" rx="4" fill="#1E3A5F" />
      <rect x="74" y="96" width="34" height="44" rx="4" fill="#0284C7" />
      <rect x="114" y="78" width="34" height="62" rx="4" fill="#0D9488" />
      {/* Sovereign High-Rise Tower */}
      <rect x="154" y="42" width="44" height="98" rx="5" fill="#1E293B" stroke="#A0522D" strokeWidth="1.8" />
      <rect x="163" y="54" width="10" height="10" rx="1.5" fill="#D99B52" />
      <rect x="179" y="54" width="10" height="10" rx="1.5" fill="#D99B52" />
      <rect x="163" y="72" width="10" height="10" rx="1.5" fill="#38BDF8" />
      <rect x="179" y="72" width="10" height="10" rx="1.5" fill="#D99B52" />
      <rect x="163" y="90" width="10" height="10" rx="1.5" fill="#D99B52" />
      <rect x="179" y="90" width="10" height="10" rx="1.5" fill="#38BDF8" />
      {/* Crown on Tower */}
      <path d="M161 36l8 5 7-9 7 9 8-5-2 6h-26l-2-6z" fill="url(#obGold2)" />
      {/* Ascending Profit Arrow */}
      <path d="M36 102 Q 95 78 145 36" fill="none" stroke="#34D399" strokeWidth="3" strokeLinecap="round" />
      <polygon points="148,32 136,35 144,44" fill="#34D399" />
      {/* Annual Pass Fee Rate Card */}
      <g transform="translate(206, 48)">
        <rect x="0" y="0" width="110" height="76" rx="14" fill="#0B1120" stroke="#A0522D" strokeWidth="1.6" />
        <text x="12" y="18" fill="#A0522D" fontSize="7.5" fontWeight="bold">ANNUAL PASS RATE</text>
        <text x="12" y="34" fill="#FFFFFF" fontSize="12.5" fontWeight="bold">₦15,000 / yr</text>
        <text x="12" y="47" fill="#94A3B8" fontSize="8.5" fontWeight="bold">$29.99 · £24.99 · €27.99</text>
        <rect x="12" y="55" width="86" height="12" rx="6" fill="#34D399" fillOpacity="0.2" />
        <text x="55" y="63.5" textAnchor="middle" fill="#34D399" fontSize="7.5" fontWeight="bold">30 STAGES + FREE BANK</text>
      </g>
      <line x1="20" y1="140" x2="320" y2="140" stroke="#475569" strokeWidth="2" />
    </svg>
  );
}

function AuthHeroIllustration({ mode = "signup" }) {
  return (
    <svg viewBox="0 0 340 108" className="w-full h-24 mx-auto">
      <defs>
        <linearGradient id="authGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1E3A5F" />
          <stop offset="55%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#1E1B4B" />
        </linearGradient>
      </defs>
      <rect width="340" height="108" rx="18" fill="url(#authGrad)" stroke="#334155" strokeOpacity="0.6" />
      {/* Mini Skyline */}
      <rect x="22" y="44" width="24" height="48" rx="3" fill="#1E293B" />
      <rect x="50" y="28" width="30" height="64" rx="4" fill="#254B7A" />
      <rect x="57" y="38" width="6" height="6" rx="1" fill="#D99B52" />
      <rect x="67" y="38" width="6" height="6" rx="1" fill="#38BDF8" />
      <rect x="57" y="50" width="6" height="6" rx="1" fill="#38BDF8" />
      <polygon points="86,58 112,38 138,58" fill="#8B4513" />
      <rect x="92" y="58" width="40" height="34" rx="3" fill="#334155" />
      <rect x="107" y="70" width="10" height="22" rx="1.5" fill="#A0522D" />
      <line x1="14" y1="92" x2="152" y2="92" stroke="#475569" strokeWidth="2" />

      {/* Novice Starter Key & Cloud Save Card */}
      <g transform="translate(164, 18)">
        <rect x="0" y="0" width="156" height="72" rx="14" fill="#0B1120" fillOpacity="0.9" stroke="#8B4513" strokeOpacity="0.45" />
        <circle cx="24" cy="24" r="11" fill="#8B4513" fillOpacity="0.2" />
        <circle cx="24" cy="21" r="4" fill="none" stroke="#8B4513" strokeWidth="2" />
        <line x1="24" y1="25" x2="24" y2="31" stroke="#8B4513" strokeWidth="2" />
        <text x="42" y="22" fill="#D99B52" fontSize="8.5" fontWeight="bold">
          {mode === "signup" ? "FREE STARTER VAULT" : "CLOUD CAREER SYNC"}
        </text>
        <text x="42" y="34" fill="#FFFFFF" fontSize="11" fontWeight="bold">
          $2,500 Virtual Capital
        </text>
        <rect x="14" y="46" width="128" height="16" rx="6" fill="#34D399" fillOpacity="0.16" />
        <text x="78" y="57" textAnchor="middle" fill="#34D399" fontSize="8" fontWeight="bold">
          {mode === "signup" ? "STAGE 1 FREE · NO CARD NEEDED" : "RESUME YOUR 30-STAGE JOURNEY"}
        </text>
      </g>
    </svg>
  );
}

function PropertySceneSVG({ deal, compact = false }) {
  const stageNum = deal?.stageNumber || 1;
  const tierId = deal?.tierId || Math.min(6, Math.ceil(stageNum / 5));
  const isCommission = Boolean(deal?.isCommission);
  const titleLower = (deal?.title || "").toLowerCase();
  const isLand =
    !isCommission &&
    (titleLower.includes("plot") ||
      titleLower.includes("land") ||
      titleLower.includes("allocation") ||
      tierId === 1);

  const tierThemes = {
    1: { skyTop: "#1E3A5F", skyBot: "#0F172A", accent: "#38BDF8", badge: "STARTER ASSET" },
    2: { skyTop: "#164E63", skyBot: "#0F172A", accent: "#34D399", badge: "GROWTH ASSET" },
    3: { skyTop: "#3B2818", skyBot: "#0F172A", accent: "#A0522D", badge: "PRIME MANDATE" },
    4: { skyTop: "#1E293B", skyBot: "#0B1120", accent: "#34D399", badge: "RENTAL YIELD" },
    5: { skyTop: "#2E1065", skyBot: "#0F172A", accent: "#8B4513", badge: "DEVELOPMENT" },
    6: { skyTop: "#291D0E", skyBot: "#0B1120", accent: "#D99B52", badge: "TROPHY FLAGSHIP" },
  };
  const theme = tierThemes[tierId] || tierThemes[1];

  return (
    <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#0B1120]">
      <svg
        viewBox="0 0 360 132"
        className={`w-full ${compact ? "h-24" : "h-32"} block`}
      >
        <defs>
          <linearGradient id={`propSky-${stageNum}-${tierId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={theme.skyTop} />
            <stop offset="100%" stopColor={theme.skyBot} />
          </linearGradient>
        </defs>
        <rect width="360" height="132" fill={`url(#propSky-${stageNum}-${tierId})`} />
        {/* Architectural Blueprint Lines */}
        <g stroke="#FFFFFF" strokeOpacity="0.06" strokeWidth="1">
          <line x1="0" y1="33" x2="360" y2="33" />
          <line x1="0" y1="66" x2="360" y2="66" />
          <line x1="0" y1="99" x2="360" y2="99" />
          <line x1="90" y1="0" x2="90" y2="132" />
          <line x1="180" y1="0" x2="180" y2="132" />
          <line x1="270" y1="0" x2="270" y2="132" />
        </g>

        {/* Sun / Moon Orb */}
        <circle cx="306" cy="30" r="18" fill={theme.accent} fillOpacity="0.18" />
        <circle cx="306" cy="30" r="9" fill={theme.accent} />

        {/* SCENE TYPE A: SURVEYED LAND PLOT & BEACONS */}
        {isLand && (
          <g>
            {/* Distant Hills */}
            <path d="M0 95 Q 80 72 170 92 T 360 88 L 360 132 L 0 132 Z" fill="#0F2922" />
            {/* Isometric Surveyed Land Parcel */}
            <polygon
              points="76,108 134,74 252,74 214,108"
              fill="#10B981"
              fillOpacity="0.22"
              stroke="#34D399"
              strokeWidth="2"
            />
            {/* Grid Subdivision Lines */}
            <line x1="105" y1="91" x2="233" y2="91" stroke="#34D399" strokeOpacity="0.45" strokeDasharray="4 3" />
            <line x1="172" y1="74" x2="145" y2="108" stroke="#34D399" strokeOpacity="0.45" strokeDasharray="4 3" />
            {/* 4 Corner Survey Beacons */}
            {[
              [76, 108],
              [134, 74],
              [252, 74],
              [214, 108],
            ].map(([bx, by], idx) => (
              <g key={idx}>
                <rect x={bx - 3} y={by - 10} width="6" height="10" rx="1.5" fill="#8B4513" />
                <circle cx={bx} cy={by - 11} r="2.5" fill="#D99B52" />
              </g>
            ))}
            {/* Signboard */}
            <rect x="262" y="76" width="4" height="32" fill="#94A3B8" />
            <rect x="246" y="64" width="38" height="16" rx="3" fill="#1E293B" stroke="#A0522D" strokeWidth="1.2" />
            <text x="265" y="74.5" textAnchor="middle" fill="#D99B52" fontSize="7" fontWeight="bold">
              C-OF-O PLOT
            </text>
          </g>
        )}

        {/* SCENE TYPE B: RESIDENTIAL APARTMENT / DUPLEX (TIERS 1-3) */}
        {!isLand && tierId <= 3 && (
          <g>
            <rect x="34" y="54" width="36" height="58" rx="4" fill="#172B49" />
            <rect x="274" y="48" width="42" height="64" rx="4" fill="#172B49" />
            {/* Main Residential Duplex */}
            <polygon points="94,58 176,26 258,58" fill="#8B4513" />
            <polygon points="176,26 258,58 244,58 176,32" fill="#9A3412" fillOpacity="0.5" />
            <rect x="108" y="58" width="136" height="54" rx="4" fill="#1E293B" stroke="#475569" strokeWidth="1.2" />
            {/* Balcony & Windows */}
            <rect x="122" y="68" width="28" height="16" rx="2.5" fill="#38BDF8" fillOpacity="0.35" stroke="#7DD3FC" strokeWidth="1" />
            <rect x="202" y="68" width="28" height="16" rx="2.5" fill="#D99B52" fillOpacity="0.4" stroke="#D99B52" strokeWidth="1" />
            <rect x="164" y="76" width="24" height="36" rx="3" fill="#A0522D" />
            <circle cx="182" cy="94" r="2" fill="#0B1120" />
            {/* Trees */}
            <circle cx="88" cy="100" r="11" fill="#10B981" />
            <circle cx="264" cy="100" r="11" fill="#34D399" />
          </g>
        )}

        {/* SCENE TYPE C: HIGH-RISE COMMERCIAL / SOVEREIGN TOWER (TIERS 4-6) */}
        {!isLand && tierId >= 4 && (
          <g>
            {/* Left Mid-Rise */}
            <rect x="44" y="46" width="48" height="66" rx="4" fill="#1E293B" stroke="#334155" />
            <rect x="54" y="56" width="10" height="8" rx="1.5" fill="#38BDF8" />
            <rect x="72" y="56" width="10" height="8" rx="1.5" fill="#D99B52" />
            <rect x="54" y="72" width="10" height="8" rx="1.5" fill="#D99B52" />
            <rect x="72" y="72" width="10" height="8" rx="1.5" fill="#38BDF8" />

            {/* Central Flagship Glass Tower */}
            <rect x="108" y="20" width="76" height="92" rx="6" fill="#0F172A" stroke={theme.accent} strokeWidth="1.8" />
            <rect x="134" y="12" width="24" height="8" rx="2" fill={theme.accent} />
            {[32, 48, 64, 80].map((wy, rIdx) => (
              <g key={rIdx}>
                <rect x="120" y={wy} width="14" height="9" rx="1.5" fill={rIdx % 2 === 0 ? "#D99B52" : "#38BDF8"} fillOpacity="0.85" />
                <rect x="139" y={wy} width="14" height="9" rx="1.5" fill="#38BDF8" fillOpacity="0.7" />
                <rect x="158" y={wy} width="14" height="9" rx="1.5" fill={rIdx % 2 === 1 ? "#D99B52" : "#34D399"} fillOpacity="0.85" />
              </g>
            ))}
            <rect x="136" y="94" width="20" height="18" rx="2" fill={theme.accent} />

            {/* Right Wing Complex */}
            <rect x="196" y="42" width="64" height="70" rx="5" fill="#1E293B" stroke="#475569" />
            <rect x="208" y="54" width="16" height="10" rx="2" fill="#34D399" fillOpacity="0.7" />
            <rect x="232" y="54" width="16" height="10" rx="2" fill="#D99B52" fillOpacity="0.7" />
            <rect x="208" y="72" width="16" height="10" rx="2" fill="#D99B52" fillOpacity="0.7" />
            <rect x="232" y="72" width="16" height="10" rx="2" fill="#38BDF8" fillOpacity="0.7" />
          </g>
        )}

        {/* Ground Horizon */}
        <line x1="16" y1="112" x2="344" y2="112" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />

        {/* Top-Left Deal Blueprint Tag */}
        <g transform="translate(12, 10)">
          <rect x="0" y="0" width="106" height="20" rx="7" fill="#0B1120" fillOpacity="0.85" stroke={theme.accent} strokeOpacity="0.5" />
          <circle cx="11" cy="10" r="3.5" fill={theme.accent} />
          <text x="20" y="13" fill="#FFFFFF" fontSize="8" fontWeight="bold">
            {isCommission ? "5% MANDATE" : theme.badge}
          </text>
        </g>

        {/* Bottom-Right Yield / Stage Pill */}
        <g transform="translate(246, 98)">
          <rect x="0" y="0" width="102" height="22" rx="8" fill="#0B1120" fillOpacity="0.92" stroke="#34D399" strokeOpacity="0.55" />
          <text x="51" y="14" textAnchor="middle" fill="#34D399" fontSize="8.5" fontWeight="bold">
            STAGE {stageNum} · TIER {tierId}
          </text>
        </g>
      </svg>
    </div>
  );
}

function DealStepVisualBanner({ step, isTrap = false, passed = true }) {
  if (step === 2) {
    // Card 2: Registry & Title Inspection Banner
    return (
      <div className="rounded-xl bg-[#0B1120] border border-sky-400/20 p-2.5 flex items-center gap-3">
        <svg viewBox="0 0 64 48" className="w-14 h-11 shrink-0">
          <rect width="64" height="48" rx="10" fill="#162238" />
          <rect x="12" y="8" width="26" height="32" rx="4" fill="#1E293B" stroke="#38BDF8" strokeWidth="1.4" />
          <line x1="17" y1="16" x2="32" y2="16" stroke="#94A3B8" strokeWidth="2" />
          <line x1="17" y1="22" x2="29" y2="22" stroke="#64748B" strokeWidth="1.8" />
          <circle cx="42" cy="26" r="11" fill="#0B1120" stroke="#8B4513" strokeWidth="2.5" />
          <line x1="50" y1="34" x2="57" y2="41" stroke="#8B4513" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M38 26l3 3 6-6" fill="none" stroke="#34D399" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
        <div className="min-w-0">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-sky-300">
            Field Inspection &amp; Title Audit
          </p>
          <p className="text-[11px] text-slate-300 leading-snug">
            Verify ownership claims before committing cash—or move fast if the coast is clear.
          </p>
        </div>
      </div>
    );
  }

  if (step === 3) {
    // Card 3: Escrow & Capital Allocation Visual
    return (
      <div className="rounded-xl bg-[#0B1120] border border-amber-400/20 p-2.5 flex items-center gap-3">
        <svg viewBox="0 0 64 48" className="w-14 h-11 shrink-0">
          <rect width="64" height="48" rx="10" fill="#162238" />
          <rect x="10" y="14" width="44" height="24" rx="6" fill="#1E293B" stroke="#A0522D" strokeWidth="1.5" />
          <circle cx="32" cy="26" r="7" fill="#0B1120" stroke="#34D399" strokeWidth="2" />
          <text x="32" y="29" textAnchor="middle" fill="#34D399" fontSize="9" fontWeight="bold">$</text>
          <path d="M22 14v-3a10 10 0 0 1 20 0v3" fill="none" stroke="#A0522D" strokeWidth="2" />
        </svg>
        <div className="min-w-0">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
            Deal Structuring &amp; Escrow
          </p>
          <p className="text-[11px] text-slate-300 leading-snug">
            Lock in your capital slice and operating budget cleanly before meeting the buyer.
          </p>
        </div>
      </div>
    );
  }

  if (step === 4) {
    // Card 4: Buyer Closing Table Visual
    return (
      <div className="rounded-xl bg-[#0B1120] border border-emerald-400/20 p-2.5 flex items-center gap-3">
        <svg viewBox="0 0 64 48" className="w-14 h-11 shrink-0">
          <rect width="64" height="48" rx="10" fill="#162238" />
          <circle cx="21" cy="18" r="6" fill="#38BDF8" />
          <path d="M11 36c1.5-8 18.5-8 20 0" fill="#0284C7" />
          <circle cx="43" cy="18" r="6" fill="#A0522D" />
          <path d="M33 36c1.5-8 18.5-8 20 0" fill="#8B4513" />
          <circle cx="32" cy="28" r="6" fill="#34D399" />
          <polyline points="29,28 31,30 35,26" fill="none" stroke="#0B1120" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <div className="min-w-0">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#34D399]">
            Live Closing Negotiation
          </p>
          <p className="text-[11px] text-slate-300 leading-snug">
            Answer buyer concerns transparently to boost trust and close at your target price.
          </p>
        </div>
      </div>
    );
  }

  // Card 5: Settlement Celebration / Lesson Visual
  return (
    <svg viewBox="0 0 64 64" className="w-14 h-14 shrink-0">
      <rect width="64" height="64" rx="16" fill={passed ? "#064E3B" : "#431407"} />
      <circle cx="32" cy="32" r="22" fill={passed ? "#34D399" : "#8B4513"} fillOpacity="0.2" />
      {passed ? (
        <>
          <path d="M22 20h20v10c0 6-4.5 10-10 10s-10-4-10-10V20z" fill="#A0522D" />
          <rect x="29" y="40" width="6" height="6" fill="#A0522D" />
          <rect x="23" y="46" width="18" height="4" rx="2" fill="#34D399" />
          <polyline points="27,29 31,33 38,25" fill="none" stroke="#0B1120" strokeWidth="2.5" strokeLinecap="round" />
        </>
      ) : (
        <>
          <polygon points="32,16 48,44 16,44" fill="#8B4513" />
          <line x1="32" y1="25" x2="32" y2="34" stroke="#0B1120" strokeWidth="3" strokeLinecap="round" />
          <circle cx="32" cy="39" r="2" fill="#0B1120" />
        </>
      )}
    </svg>
  );
}

function EvolvingAvatarSVG({ tier = 1, size = 84, locked = false }) {
  const palettes = {
    1: {
      bgTop: "#1E3A5F",
      bgBot: "#0F172A",
      suit: "#2563EB",
      shirt: "#E2E8F0",
      accent: "#38BDF8",
      skin: "#D99B66",
      hair: "#0F172A",
      hat: false,
      glasses: false,
      crown: false,
      pin: "R1",
    },
    2: {
      bgTop: "#164E63",
      bgBot: "#0F172A",
      suit: "#0284C7",
      shirt: "#F8FAFC",
      accent: "#34D399",
      skin: "#D99B66",
      hair: "#0F172A",
      hat: false,
      glasses: true,
      crown: false,
      pin: "R2",
    },
    3: {
      bgTop: "#451A03",
      bgBot: "#0F172A",
      suit: "#D97706",
      shirt: "#F5EBE0",
      accent: "#D99B52",
      skin: "#D99B66",
      hair: "#0F172A",
      hat: true,
      glasses: false,
      crown: false,
      pin: "R3",
    },
    4: {
      bgTop: "#1E293B",
      bgBot: "#090D16",
      suit: "#334155",
      shirt: "#FFFFFF",
      accent: "#34D399",
      skin: "#D99B66",
      hair: "#0F172A",
      hat: false,
      glasses: true,
      crown: false,
      pin: "R4",
    },
    5: {
      bgTop: "#3B0764",
      bgBot: "#0F172A",
      suit: "#6D28D9",
      shirt: "#F8FAFC",
      accent: "#8B4513",
      skin: "#D99B66",
      hair: "#0F172A",
      hat: false,
      glasses: true,
      crown: false,
      pin: "R5",
    },
    6: {
      bgTop: "#422006",
      bgBot: "#090D16",
      suit: "#0F172A",
      shirt: "#E6CCB2",
      accent: "#A0522D",
      skin: "#D99B66",
      hair: "#0F172A",
      hat: false,
      glasses: false,
      crown: true,
      pin: "VIP",
    },
  };
  const p = palettes[tier] || palettes[1];

  return (
    <div
      style={{ width: size, height: size }}
      className={`mx-auto rounded-2xl overflow-hidden flex items-center justify-center border ${
        locked
          ? "border-white/10 opacity-55 grayscale"
          : "border-amber-400/45 shadow-lg"
      }`}
    >
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <defs>
          <linearGradient id={`avBg-${tier}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.bgTop} />
            <stop offset="100%" stopColor={p.bgBot} />
          </linearGradient>
        </defs>
        <rect width="100" height="100" fill={`url(#avBg-${tier})`} />

        {/* Architectural Skyline Silhouette Behind Avatar */}
        <rect x="8" y="42" width="14" height="58" rx="2" fill="#FFFFFF" fillOpacity="0.06" />
        <rect x="76" y="34" width="16" height="66" rx="2" fill="#FFFFFF" fillOpacity="0.08" />
        <circle cx="80" cy="20" r="12" fill={p.accent} fillOpacity="0.22" />

        {/* Tailored Suit Shoulders & Lapels */}
        <path d="M16 98c4-24 64-24 68 0" fill={p.suit} />
        <polygon points="39,72 61,72 55,98 45,98" fill={p.shirt} />
        <polygon points="47,73 53,73 52,96 48,96" fill={p.accent} />
        {/* Lapel Cuts */}
        <polyline points="39,72 46,86 45,98" fill="none" stroke="#0B1120" strokeOpacity="0.35" strokeWidth="1.5" />
        <polyline points="61,72 54,86 55,98" fill="none" stroke="#0B1120" strokeOpacity="0.35" strokeWidth="1.5" />

        {/* Neck & Head */}
        <rect x="44" y="56" width="12" height="13" rx="5" fill={p.skin} />
        <circle cx="50" cy="43" r="16" fill={p.skin} />

        {/* Headwear / Styled Hair */}
        {p.hat ? (
          <g>
            <path d="M31 37c3-13 35-13 38 0H31z" fill="#A0522D" />
            <rect x="28" y="36" width="44" height="3.5" rx="1.5" fill="#8B4513" />
          </g>
        ) : (
          <path d="M34 39c2-14 30-14 32 0-6-5-26-5-32 0z" fill={p.hair} />
        )}

        {/* Tier 6 Sovereign Crown */}
        {p.crown && (
          <path d="M37 24l6.5 4.5L50 21l6.5 7.5L63 24l-2 6.5H39L37 24z" fill="#A0522D" />
        )}

        {/* Eyes & Optional Executive Frames */}
        <circle cx="44" cy="43" r="1.8" fill="#0F172A" />
        <circle cx="56" cy="43" r="1.8" fill="#0F172A" />
        {p.glasses && (
          <g stroke={p.accent} strokeWidth="1.2" fill="none">
            <rect x="39" y="39.5" width="9" height="6.5" rx="1.5" />
            <rect x="52" y="39.5" width="9" height="6.5" rx="1.5" />
            <line x1="48" y1="42.5" x2="52" y2="42.5" />
          </g>
        )}

        {/* Confident Smile */}
        <path
          d="M45 50c3 3 7 3 10 0"
          fill="none"
          stroke="#0F172A"
          strokeWidth="1.8"
          strokeLinecap="round"
        />

        {/* Tier Badge Pill */}
        <rect x="7" y="7" width="26" height="14" rx="5" fill="#0B1120" fillOpacity="0.9" stroke={p.accent} strokeOpacity="0.5" />
        <text
          x="20"
          y="16.5"
          textAnchor="middle"
          fill={p.accent}
          fontSize="7.5"
          fontWeight="bold"
        >
          T{tier}
        </text>
      </svg>
    </div>
  );
}

// ============================================================================
// 4. INTERACTIVE TERM HIGHLIGHTER & HEADER COMPONENTS
// ============================================================================

function Term({ word, onSelect, currentTier = 6 }) {
  const entry = DICTIONARY_LIST.find(
    (d) => d.term.toLowerCase() === word.toLowerCase() && d.tier <= currentTier
  );
  if (!entry) return <span>{word}</span>;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onSelect(entry);
      }}
      className="inline font-bold text-[#D99B52] underline decoration-dotted decoration-[#8B4513] underline-offset-2 hover:text-amber-200 transition"
    >
      {word}
    </button>
  );
}

function RichText({ text, onSelectTerm, currentTier = 6 }) {
  const unlockedTerms = useMemo(
    () =>
      DICTIONARY_LIST.filter((d) => d.tier <= currentTier).sort(
        (a, b) => b.term.length - a.term.length
      ),
    [currentTier]
  );

  if (!text) return null;

  const escaped = unlockedTerms.map((t) =>
    t.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  );
  if (escaped.length === 0) return <span>{text}</span>;

  const regex = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = text.split(regex);

  return (
    <>
      {parts.map((part, i) => {
        const match = unlockedTerms.find(
          (d) => d.term.toLowerCase() === part.toLowerCase()
        );
        if (match) {
          return (
            <button
              key={i}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectTerm(match);
              }}
              className="inline font-bold text-[#D99B52] underline decoration-dotted decoration-[#8B4513] underline-offset-2 hover:text-amber-200 transition"
            >
              {part}
            </button>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

function AtmosphericHeader({
  mode,
  onToggleMode,
  onOpenDictionary,
  unlockedTermsCount,
  hasNewTerms,
  greeting,
  subtitle,
  stageBadge,
  compact = false,
  children,
}) {
  return (
    <header
      className={`relative overflow-hidden px-5 border-b transition-colors ${
        compact ? "pt-4 pb-3" : "pt-5 pb-4"
      } ${
        mode === "day"
          ? "bg-gradient-to-b from-[#FFFDF9] via-[#F7F2EA] to-[#FAF8F5] border-[#E5DEC9] text-[#1C1917]"
          : "bg-gradient-to-b from-[#0B1120] to-[#0F172A] border-white/10 text-white"
      }`}
    >
      {/* Subtle Architectural Skyline Backdrop */}
      <svg
        viewBox="0 0 400 84"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-16 w-full opacity-20"
      >
        <rect x="18" y="38" width="22" height="46" rx="2" fill="#38BDF8" />
        <rect x="46" y="24" width="28" height="60" rx="2" fill="#8B4513" />
        <rect x="82" y="44" width="20" height="40" rx="2" fill="#34D399" />
        <polygon points="116,52 136,36 156,52" fill="#A0522D" />
        <rect x="120" y="52" width="32" height="32" fill="#38BDF8" />
        <rect x="268" y="30" width="26" height="54" rx="2" fill="#38BDF8" />
        <rect x="300" y="18" width="32" height="66" rx="2" fill="#8B4513" />
        <rect x="338" y="40" width="24" height="44" rx="2" fill="#34D399" />
      </svg>

      <div className="relative z-10 flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#8B4513]/20 border border-[#8B4513]/40 text-[#8B4513]">
            <Icon name="building" className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#8B4513]">
                Realo
              </span>
              {stageBadge && (
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-bold text-slate-200">
                  {stageBadge}
                </span>
              )}
              <span className="text-[10px] text-slate-400">·</span>
              <span className="text-xs font-bold text-white truncate">
                {greeting}
              </span>
            </div>
            <p className="text-[11px] text-slate-300 truncate">{subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenDictionary}
            className="relative flex items-center gap-1.5 rounded-full bg-white/[0.08] backdrop-blur-md border border-amber-400/45 px-3 py-1.5 text-[11px] font-extrabold text-amber-200 shadow-md hover:bg-amber-400/25 active:scale-95 transition"
          >
            <Icon name="book" className="w-3.5 h-3.5 text-[#8B4513]" />
            <span>Dictionary · {unlockedTermsCount}</span>
            {hasNewTerms && (
              <span className="h-2 w-2 rounded-full bg-[#8B4513] animate-ping" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleMode}
            aria-label="Toggle atmosphere theme"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-200 hover:bg-white/20 transition"
          >
            <Icon name={mode === "day" ? "moon" : "sun"} className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="relative z-10">{children}</div>
    </header>
  );
}

// ============================================================================
// 5. MAIN REALO APPLICATION (DEFAULT EXPORT)
// ============================================================================

export default function RealoSimulator() {
  // App Entry Flow State: "onboarding" -> "auth" -> "game"
  const [screen, setScreen] = useState("onboarding");
  const [onboardingStep, setOnboardingStep] = useState(0); // 0 | 1 | 2
  const [swipeStartX, setSwipeStartX] = useState(null);
  const [swipeDeltaX, setSwipeDeltaX] = useState(0);

  // Firebase Auth + Cloud Firestore Account State
  const [authUser, setAuthUser] = useState(null); // null | { uid, name, email }
  const [authMode, setAuthMode] = useState("signup"); // "signup" | "signin"
  const [authFormName, setAuthFormName] = useState("");
  const [authFormEmail, setAuthFormEmail] = useState("");
  const [authFormPin, setAuthFormPin] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Navigation & Theme
  const [activeTab, setActiveTab] = useState("home"); // "home" | "deal" | "profile"
  const [themeMode, setThemeMode] = useState("day");

  // Annual Pass Subscription & Multi-Currency Gateway State
  const [isAnnualMember, setIsAnnualMember] = useState(false);
  const [selectedCurrency, setSelectedCurrency] = useState("NGN"); // "NGN" | "USD" | "GBP" | "EUR"
  const [showAnnualGateway, setShowAnnualGateway] = useState(false);
  const [pendingNextStage, setPendingNextStage] = useState(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  // Unlimited Free Virtual Bank Teller Modal
  const [showBankTeller, setShowBankTeller] = useState(false);

  // Career, Avatar & Wallet State ($2,500 calibrated Stage 1 starting balance)
  const [startingPath, setStartingPath] = useState("hustler"); // "hustler" | "investor"
  const [avatarName, setAvatarName] = useState("Alex Mercer");
  const [companyName, setCompanyName] = useState("Sunrise Homes Ltd");
  const [walletCash, setWalletCash] = useState(DEFAULT_STARTING_BALANCE);
  const [totalCapitalInjected, setTotalCapitalInjected] = useState(
    DEFAULT_STARTING_BALANCE
  );
  const [buyerTrustScore, setBuyerTrustScore] = useState(70);
  const [unlockedStage, setUnlockedStage] = useState(1);
  const [passedStages, setPassedStages] = useState([]);
  const [companyValuation, setCompanyValuation] = useState(0);

  // Portfolio & Hired Team
  const [portfolio, setPortfolio] = useState([]);
  const [hiredStaff, setHiredStaff] = useState([]);
  const [selectedGalleryTier, setSelectedGalleryTier] = useState(1);

  // Modals & Dictionary State
  const [lowCashModal, setLowCashModal] = useState(null);
  const [activeTermPopup, setActiveTermPopup] = useState(null);
  const [showDictionaryDrawer, setShowDictionaryDrawer] = useState(false);
  const [dictSearch, setDictSearch] = useState("");
  const [dictTierFilter, setDictTierFilter] = useState("ALL");
  const [hasNewTerms, setHasNewTerms] = useState(true);
  const [evolutionModal, setEvolutionModal] = useState(null);
  const [toast, setToast] = useState("");

  // 5-Second Fade-In Dictionary Notification Banner
  const [dictNoticeMounted, setDictNoticeMounted] = useState(false);
  const [dictNoticeVisible, setDictNoticeVisible] = useState(false);

  // 5-Card One-Card-Per-Screen Deal Room State (Cards 1 -> 2 -> 3 -> 4 -> 5)
  const [activeDeal, setActiveDeal] = useState(() => buildStage(1, "hustler"));
  const [cardStep, setCardStep] = useState(1); // 1 | 2 | 3 | 4 | 5
  const [useBankLoan, setUseBankLoan] = useState(false);
  const [upfrontPaid, setUpfrontPaid] = useState(0);
  const [burnPaid, setBurnPaid] = useState(0);
  const [checkPaid, setCheckPaid] = useState(0);

  // Card 2: 4-Option Due Diligence & Rival Heat
  const [rivalHeat, setRivalHeat] = useState(20);
  const [snatchedByRival, setSnatchedByRival] = useState(false);
  const [safetyAnswered, setSafetyAnswered] = useState(false);
  const [auditLevel, setAuditLevel] = useState("none"); // "full" | "quick" | "escrow" | "none"
  const [caughtTrap, setCaughtTrap] = useState(false);
  const [safetyFeedback, setSafetyFeedback] = useState("");

  // Card 4: 3-Round Progressive Buyer Negotiation & Price Adjustment
  const [askingSliderPrice, setAskingSliderPrice] = useState(18000);
  const [liveTrust, setLiveTrust] = useState(40);
  const [negotiationRound, setNegotiationRound] = useState(1); // 1 | 2 | 3
  const [offerPrice, setOfferPrice] = useState(18000);
  const [customChatText, setCustomChatText] = useState("");
  const [buyerAgreed, setBuyerAgreed] = useState(false);
  const [buyerWalkedAway, setBuyerWalkedAway] = useState(false);
  const [chatHistory, setChatHistory] = useState([]);

  // Card 5: Deal Settlement & Autopsy
  const [report, setReport] = useState(null);

  // Sync game state to Cloud Firestore whenever a signed-in user progresses
  const persistCloudProgress = async (uid, overrides = {}) => {
    if (!uid) return;
    try {
      await updateDoc(doc(db, "users", uid), {
        avatarName,
        companyName,
        startingPath,
        walletCash,
        totalCapitalInjected,
        buyerTrustScore,
        unlockedStage,
        passedStages,
        companyValuation,
        portfolio,
        hiredStaff,
        ...overrides,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      console.error("Cloud sync error:", err);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const displayName =
          user.displayName || user.email?.split("@")[0] || "Alex Mercer";
        setAuthUser({
          uid: user.uid,
          name: displayName,
          email: user.email || "",
        });
        setAvatarName(displayName);
        try {
          const userRef = doc(db, "users", user.uid);
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            const d = snap.data();
            if (d.avatarName) setAvatarName(d.avatarName);
            if (d.companyName) setCompanyName(d.companyName);
            if (d.startingPath) setStartingPath(d.startingPath);
            if (typeof d.walletCash === "number") setWalletCash(d.walletCash);
            if (typeof d.totalCapitalInjected === "number") {
              setTotalCapitalInjected(d.totalCapitalInjected);
            }
            if (typeof d.buyerTrustScore === "number") {
              setBuyerTrustScore(d.buyerTrustScore);
            }
            if (typeof d.unlockedStage === "number") {
              setUnlockedStage(d.unlockedStage);
              setSelectedGalleryTier(Math.min(6, Math.ceil(d.unlockedStage / 5)));
            }
            if (Array.isArray(d.passedStages)) setPassedStages(d.passedStages);
            if (typeof d.companyValuation === "number") {
              setCompanyValuation(d.companyValuation);
            }
            if (Array.isArray(d.portfolio)) setPortfolio(d.portfolio);
            if (Array.isArray(d.hiredStaff)) setHiredStaff(d.hiredStaff);
            if (typeof d.hasAnnualPass === "boolean") {
              setIsAnnualMember(d.hasAnnualPass);
            }
          } else {
            await setDoc(userRef, {
              avatarName: displayName,
              email: user.email || "",
              companyName: "Sunrise Homes Ltd",
              startingPath: "hustler",
              walletCash: DEFAULT_STARTING_BALANCE,
              totalCapitalInjected: DEFAULT_STARTING_BALANCE,
              buyerTrustScore: 70,
              unlockedStage: 1,
              passedStages: [],
              companyValuation: 0,
              portfolio: [],
              hiredStaff: [],
              hasAnnualPass: false,
              createdAt: serverTimestamp(),
            });
          }
        } catch (err) {
          console.error("Failed to fetch user document:", err);
        }
        setScreen("game");
      } else {
        setAuthUser(null);
      }
    });

    return () => unsubscribe();
  }, []);

  const activePlan = ANNUAL_PLANS[selectedCurrency] || ANNUAL_PLANS.NGN;

  const currentTier = useMemo(
    () => Math.min(6, Math.ceil(unlockedStage / 5)),
    [unlockedStage]
  );

  const currentTierObj = useMemo(
    () => CAREER_TIERS.find((t) => t.id === currentTier) || CAREER_TIERS[0],
    [currentTier]
  );

  const bracketTier = useMemo(() => {
    if (walletCash >= 250000) return "Institutional";
    if (walletCash >= 50000) return "Mid-Market";
    return "Starter";
  }, [walletCash]);

  const netGrowthPct = useMemo(() => {
    const base = Math.max(DEFAULT_STARTING_BALANCE, totalCapitalInjected);
    const totalAssets =
      walletCash + portfolio.reduce((s, p) => s + (p.value || 0), 0);
    return Math.round(((totalAssets - base) / base) * 100);
  }, [walletCash, totalCapitalInjected, portfolio]);

  // Stage-Expanding Dictionary (5 new terms unlocked per tier)
  const unlockedDictionary = useMemo(() => {
    const maxTier = Math.max(currentTier, activeDeal.tierId || 1);
    return DICTIONARY_LIST.filter((d) => d.tier <= maxTier);
  }, [currentTier, activeDeal.tierId]);

  const triggerDictionaryBanner = () => {
    setDictNoticeMounted(true);
    setDictNoticeVisible(false);
    const tIn = setTimeout(() => setDictNoticeVisible(true), 60);
    const tOut = setTimeout(() => setDictNoticeVisible(false), 5060);
    const tEnd = setTimeout(() => setDictNoticeMounted(false), 5600);
    return () => {
      clearTimeout(tIn);
      clearTimeout(tOut);
      clearTimeout(tEnd);
    };
  };

  useEffect(() => {
    if (screen === "game") {
      return triggerDictionaryBanner();
    }
  }, [screen]);

  const totalPassiveRent = useMemo(
    () => portfolio.reduce((sum, p) => sum + (p.passiveRent || 0), 0),
    [portfolio]
  );

  const evolutionProgress = useMemo(() => {
    if (unlockedStage >= 30 && passedStages.includes(30)) {
      return { pct: 100, label: "Max Evolution Reached (Tier 6 Mogul)" };
    }
    const tierStart = (currentTier - 1) * 5 + 1;
    const doneInTier = Math.max(0, unlockedStage - tierStart);
    const pct = Math.min(100, Math.round((doneInTier / 5) * 100));
    const nextTier = CAREER_TIERS.find((t) => t.id === currentTier + 1);
    return {
      pct,
      label: nextTier
        ? `${5 - doneInTier} stage(s) to evolve into ${nextTier.avatarTitle}`
        : `${5 - doneInTier} stage(s) to Mogul Mastery`,
    };
  }, [unlockedStage, passedStages, currentTier]);

  const coPilotTip = useMemo(() => {
    if (cardStep === 1) {
      return "Your goal: Review the property brief, Asking Price, and regional land law context.";
    }
    if (cardStep === 2) {
      return "Your goal: Weigh cost, speed (Rival Heat), and legal safety across Options A, B, C, or D.";
    }
    if (cardStep === 3) {
      return activeDeal.isCommission
        ? "Your goal: Confirm your $0 agency/wholesaling split + monthly operating burn."
        : "Your goal: Commit your capital allocation slice + monthly operating burn.";
    }
    if (cardStep === 4) {
      return `Round ${Math.min(
        3,
        negotiationRound
      )} of 3: Set a fair price and overcome buyer objections to reach 68+ Buyer Trust.`;
    }
    return "Your goal: Review your Deal Autopsy, monthly burn, and Net Growth %, then tap Collect & Next Stage!";
  }, [cardStep, activeDeal, negotiationRound]);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  }

  function handleOpenDictionary() {
    setHasNewTerms(false);
    setShowDictionaryDrawer(true);
  }

  // Onboarding Proceed, Replay & Touch/Mouse Swipe Handlers
  function handleOnboardingProceed() {
    if (onboardingStep < ONBOARDING_SLIDES.length - 1) {
      setOnboardingStep((s) => s + 1);
    } else if (authUser) {
      setScreen("game");
    } else {
      setAuthError("");
      setScreen("auth");
    }
  }

  function handleOnboardingReplay() {
    setOnboardingStep(0);
    setSwipeDeltaX(0);
    setScreen("onboarding");
  }

  function handleSwipeStart(clientX) {
    setSwipeStartX(clientX);
    setSwipeDeltaX(0);
  }

  function handleSwipeMove(clientX) {
    if (swipeStartX === null) return;
    setSwipeDeltaX(clientX - swipeStartX);
  }

  function handleSwipeEnd() {
    if (swipeStartX === null) return;
    if (swipeDeltaX <= -45 && onboardingStep < ONBOARDING_SLIDES.length - 1) {
      setOnboardingStep((s) => s + 1);
    } else if (swipeDeltaX >= 45 && onboardingStep > 0) {
      setOnboardingStep((s) => s - 1);
    }
    setSwipeStartX(null);
    setSwipeDeltaX(0);
  }

  function mapFirebaseAuthError(code) {
    switch (code) {
      case "auth/email-already-in-use":
        return "That email already has an account. Switch to Sign In above.";
      case "auth/invalid-email":
        return "Please enter a valid email address.";
      case "auth/weak-password":
        return "Password must be at least 6 characters.";
      case "auth/user-not-found":
      case "auth/wrong-password":
      case "auth/invalid-credential":
        return "Incorrect email or password. Please try again.";
      default:
        return "Unable to sign in right now. Please check your connection.";
    }
  }

  async function handleAuthFormSubmit(e) {
    e.preventDefault();
    const emailClean = authFormEmail.trim().toLowerCase();
    if (!emailClean || !emailClean.includes("@")) {
      setAuthError("Please enter a valid email address.");
      return;
    }
    if (authFormPin.trim().length < 6) {
      setAuthError("Please enter a password of at least 6 characters.");
      return;
    }
    if (authMode === "signup" && !authFormName.trim()) {
      setAuthError("Please enter your full name.");
      return;
    }

    setAuthLoading(true);
    setAuthError("");
    try {
      if (authMode === "signup") {
        const cleanName = authFormName.trim();
        const cred = await createUserWithEmailAndPassword(
          auth,
          emailClean,
          authFormPin
        );
        await updateProfile(cred.user, { displayName: cleanName });
        await setDoc(doc(db, "users", cred.user.uid), {
          avatarName: cleanName,
          email: emailClean,
          companyName: "Sunrise Homes Ltd",
          startingPath: "hustler",
          walletCash: DEFAULT_STARTING_BALANCE,
          totalCapitalInjected: DEFAULT_STARTING_BALANCE,
          buyerTrustScore: 70,
          unlockedStage: 1,
          passedStages: [],
          companyValuation: 0,
          portfolio: [],
          hiredStaff: [],
          hasAnnualPass: false,
          createdAt: serverTimestamp(),
        });
        setAuthUser({
          uid: cred.user.uid,
          name: cleanName,
          email: emailClean,
        });
        setAvatarName(cleanName);
        setScreen("game");
        showToast(`Welcome, ${cleanName}! Stage 1 Free Trial is ready.`);
      } else {
        await signInWithEmailAndPassword(auth, emailClean, authFormPin);
        setScreen("game");
        showToast("Welcome back! Cloud progress loaded.");
      }
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err.code));
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleSignOut() {
    try {
      await signOut(auth);
    } catch (err) {
      console.error("Sign out error:", err);
    }
    setAuthUser(null);
    setAuthMode("signin");
    setAuthFormPin("");
    setAuthError("");
    setWalletCash(DEFAULT_STARTING_BALANCE);
    setTotalCapitalInjected(DEFAULT_STARTING_BALANCE);
    setUnlockedStage(1);
    setPassedStages([]);
    setPortfolio([]);
    setHiredStaff([]);
    setIsAnnualMember(false);
    setShowAnnualGateway(false);
    setShowBankTeller(false);
    setShowDictionaryDrawer(false);
    setScreen("auth");
    showToast("Signed out. Sign in anytime to continue.");
  }

  // Free Path A & Path B Selection on Stage 1 (Zero Paywall on Path A/B)
  function handleSelectCareerPath(pathChoice) {
    setStartingPath(pathChoice);
    let nextCash = walletCash;
    let nextInjected = totalCapitalInjected;

    if (pathChoice === "investor" && walletCash < 1350) {
      if (isAnnualMember) {
        setShowBankTeller(true);
        showToast("Path B selected! Deposit free Bank Money below to start.");
      } else {
        nextCash = DEFAULT_STARTING_BALANCE;
        nextInjected = Math.max(totalCapitalInjected, DEFAULT_STARTING_BALANCE);
        setWalletCash(nextCash);
        setTotalCapitalInjected(nextInjected);
        showToast(
          `Path B (Smart Investor) active! $${DEFAULT_STARTING_BALANCE.toLocaleString()} Stage 1 balance restored.`
        );
      }
    } else {
      showToast(
        pathChoice === "hustler"
          ? "Path A (Low / No Money Hustler) active!"
          : "Path B (Smart Investor) active!"
      );
    }

    if (authUser?.uid) {
      persistCloudProgress(authUser.uid, {
        startingPath: pathChoice,
        walletCash: nextCash,
        totalCapitalInjected: nextInjected,
      });
    }
  }

  // Wallet "+ Bank Money" Button Handler
  function handleWalletPlusClick() {
    if (isAnnualMember) {
      setShowBankTeller(true);
    } else {
      setPendingNextStage(null);
      setShowAnnualGateway(true);
    }
  }

  // Simulated Paystack / Stripe Annual Pass Activation
  function handleConfirmAnnualPayment() {
    if (isProcessingPayment) return;
    setIsProcessingPayment(true);
    setTimeout(() => {
      setIsProcessingPayment(false);
      setIsAnnualMember(true);
      setShowAnnualGateway(false);

      if (pendingNextStage && pendingNextStage >= 2) {
        const target = pendingNextStage;
        setPendingNextStage(null);
        openStage(target, startingPath, Math.max(unlockedStage, target), true);
        showToast(
          `Annual Pass Active! Advancing directly into Stage ${target}.`
        );
      } else {
        setShowBankTeller(true);
        showToast(
          "Annual Pass Active! All 30 stages & Free Virtual Bank unlocked."
        );
      }
    }, 650);
  }

  // Free Virtual Bank Deposit (Logs refill on ledger so Net Growth % remains fair)
  function handleFreeBankDeposit(amount) {
    const nextCash = walletCash + amount;
    const nextInjected = totalCapitalInjected + amount;
    setWalletCash(nextCash);
    setTotalCapitalInjected(nextInjected);
    setShowBankTeller(false);
    setLowCashModal(null);
    if (authUser?.uid) {
      persistCloudProgress(authUser.uid, {
        walletCash: nextCash,
        totalCapitalInjected: nextInjected,
      });
    }
    showToast(
      `+$${amount.toLocaleString()} deposited from Virtual Bank (Free Annual Pass)!`
    );
  }

  function handleQuickFinderHustle() {
    const nextCash = walletCash + 300;
    const nextInjected = totalCapitalInjected + 300;
    setWalletCash(nextCash);
    setTotalCapitalInjected(nextInjected);
    setLowCashModal(null);
    if (authUser?.uid) {
      persistCloudProgress(authUser.uid, {
        walletCash: nextCash,
        totalCapitalInjected: nextInjected,
      });
    }
    showToast("+$300 earned from Quick Finder Hustle!");
  }

  function openStage(
    stageNum,
    pathOverride = startingPath,
    unlockedCap = unlockedStage,
    forceMember = isAnnualMember
  ) {
    if (stageNum >= 2 && !forceMember) {
      setPendingNextStage(stageNum);
      setShowAnnualGateway(true);
      return;
    }

    if (stageNum > unlockedCap) {
      showToast(`Pass Stage ${unlockedCap} first to unlock Stage ${stageNum}!`);
      return;
    }
    const deal = buildStage(stageNum, pathOverride);
    const engineerBonus = hiredStaff.includes("engineer") ? 1.05 : 1.0;
    const adjustedFair = Math.round(deal.fairValue * engineerBonus);

    setActiveDeal({ ...deal, fairValue: adjustedFair });
    setCardStep(1);
    setUseBankLoan(false);
    setUpfrontPaid(0);
    setBurnPaid(0);
    setCheckPaid(0);
    setRivalHeat(hiredStaff.includes("surveyor") ? 15 : 25);
    setSnatchedByRival(false);
    setSafetyAnswered(false);
    setAuditLevel("none");
    setCaughtTrap(false);
    setSafetyFeedback("");
    setAskingSliderPrice(adjustedFair);
    setLiveTrust(40);
    setNegotiationRound(1);
    setOfferPrice(adjustedFair);
    setCustomChatText("");
    setBuyerAgreed(false);
    setBuyerWalkedAway(false);
    setChatHistory([]);
    setReport(null);
    setActiveTab("deal");
    triggerDictionaryBanner();
  }

  // Card 2: 4-Option Due Diligence Decision (Options A, B, C, D)
  const diligenceOptions = useMemo(() => {
    const baseCost = activeDeal.safetyCard.checkCost;
    const fullCost = Math.round(baseCost * 1.8);
    const quickCost = baseCost;
    const escrowCost = Math.max(40, Math.round(baseCost * 0.45));
    const surveyorDiscount = hiredStaff.includes("surveyor") ? 10 : 0;

    return [
      {
        id: "full",
        letter: "A",
        title: "Full Legal & Physical Audit",
        cost: fullCost,
        heatAdd: Math.max(15, 35 - surveyorDiscount),
        tag: `-$${fullCost.toLocaleString()} · +${Math.max(
          15,
          35 - surveyorDiscount
        )}% Rival Heat`,
        desc: "Registry title verification & on-site beacon audit: catches 100% of hidden traps & maximizes buyer proof.",
        tone: "emerald",
      },
      {
        id: "quick",
        letter: "B",
        title: "Quick Title & Visual Check",
        cost: quickCost,
        heatAdd: Math.max(10, 20 - surveyorDiscount),
        tag: `-$${quickCost.toLocaleString()} · +${Math.max(
          10,
          20 - surveyorDiscount
        )}% Rival Heat`,
        desc: "Moderate speed & cost: catches primary paper traps quickly before rivals close in.",
        tone: "sky",
      },
      {
        id: "escrow",
        letter: "C",
        title: "Conditional Escrow Hold",
        cost: escrowCost,
        heatAdd: Math.max(5, 10 - Math.round(surveyorDiscount / 2)),
        tag: `-$${escrowCost.toLocaleString()} · +${Math.max(
          5,
          10 - Math.round(surveyorDiscount / 2)
        )}% Rival Heat`,
        desc: "Locks the deal fast with an Escrow clawback clause—shields 70% of penalty risk.",
        tone: "amber",
      },
      {
        id: "none",
        letter: "D",
        title: "Skip Checks & Move Fast",
        cost: 0,
        heatAdd: 5,
        tag: "$0 Cost · +5% Rival Heat",
        desc: "Fastest lock-in with near-zero Rival Heat, but you absorb 100% of hidden penalties if a trap exists.",
        tone: "rose",
      },
    ];
  }, [activeDeal.safetyCard.checkCost, hiredStaff]);

  function handleSelectDiligenceOption(opt) {
    if (cardStep !== 2 || safetyAnswered) return;

    if (opt.cost > 0 && walletCash < opt.cost) {
      setLowCashModal({
        needed: opt.cost,
        reason: `Option ${opt.letter}: ${opt.title} ($${opt.cost.toLocaleString()})`,
      });
      return;
    }

    if (opt.cost > 0) {
      const nextCash = walletCash - opt.cost;
      setWalletCash(nextCash);
      setCheckPaid(opt.cost);
      if (authUser?.uid) {
        persistCloudProgress(authUser.uid, { walletCash: nextCash });
      }
    }

    const nextHeat = Math.min(100, rivalHeat + opt.heatAdd);
    setRivalHeat(nextHeat);
    setAuditLevel(opt.id);

    const wasTrap = activeDeal.safetyCard.isTrap;
    if (opt.id === "full") {
      setCaughtTrap(true);
      setSafetyFeedback(
        `Full Legal & Physical Audit Complete! You uncovered every document detail before settlement. ${activeDeal.safetyCard.lesson}`
      );
    } else if (opt.id === "quick") {
      setCaughtTrap(true);
      setSafetyFeedback(
        `Quick Title & Visual Check Complete! You verified the main ownership claim quickly. ${activeDeal.safetyCard.lesson}`
      );
    } else if (opt.id === "escrow") {
      setCaughtTrap(!wasTrap);
      setSafetyFeedback(
        wasTrap
          ? "Conditional Escrow Hold Active! Your clause protects 70% of your capital against the red flag."
          : "Conditional Escrow Hold Active! Deal secured rapidly with conditional funds protection."
      );
    } else {
      setCaughtTrap(!wasTrap);
      setSafetyFeedback(
        wasTrap
          ? "High-Risk Speed Play! You skipped checks on a real red flag—expect a closing penalty and tough buyer pushback!"
          : "Clean Gamble! No trap was hidden here, and you beat rivals to lock-in."
      );
    }

    setSafetyAnswered(true);
    if (nextHeat >= 100) {
      setSnatchedByRival(true);
    }
  }

  // Card 3 -> Card 4: Commit Capital & Enter 3-Round Buyer Trust Negotiation
  function handleCommitAllocationToNegotiation() {
    const upfront = activeDeal.isCommission
      ? 0
      : useBankLoan
      ? Math.round(activeDeal.askingPrice * 0.25)
      : activeDeal.askingPrice;

    const totalRequired = upfront + activeDeal.monthlyBurn;

    if (walletCash < totalRequired) {
      setLowCashModal({
        needed: totalRequired,
        reason: activeDeal.isCommission
          ? `Monthly Operating Burn ($${activeDeal.monthlyBurn} for transport & calls)`
          : `Allocation Slice ($${upfront.toLocaleString()}) + Monthly Burn ($${activeDeal.monthlyBurn})`,
      });
      return;
    }

    const nextCash = walletCash - totalRequired;
    setWalletCash(nextCash);
    setUpfrontPaid(upfront);
    setBurnPaid(activeDeal.monthlyBurn);
    if (authUser?.uid) {
      persistCloudProgress(authUser.uid, { walletCash: nextCash });
    }

    setRivalHeat(0);
    setSnatchedByRival(false);

    const ratio = askingSliderPrice / Math.max(activeDeal.fairValue, 1);
    const priceBonus = ratio <= 1.03 ? 8 : ratio <= 1.1 ? 0 : -10;
    const auditBonus =
      auditLevel === "full"
        ? 8
        : auditLevel === "quick"
        ? 4
        : auditLevel === "escrow"
        ? 0
        : -6;
    const startTrust = Math.min(
      62,
      Math.max(24, Math.round(buyerTrustScore * 0.45) + priceBonus + auditBonus)
    );

    setOfferPrice(askingSliderPrice);
    setLiveTrust(startTrust);
    setNegotiationRound(1);
    setBuyerAgreed(false);
    setBuyerWalkedAway(false);
    setChatHistory([
      {
        role: "buyer",
        text: `Round 1 (Proof & Skepticism) — ${activeDeal.buyer.opening}`,
        badge: `Starting Buyer Trust: ${startTrust}/100`,
      },
    ]);
    setCardStep(4);
  }

  function handleUpdateSliderPrice(newVal) {
    setAskingSliderPrice(newVal);
    if (!buyerAgreed && !buyerWalkedAway && negotiationRound === 1) {
      setOfferPrice(newVal);
    }
  }

  // Tier 4+ Hold for Rental Income option
  function handleHoldForRentalIncome() {
    const closingCosts =
      activeDeal.stageNumber >= 6
        ? Math.round(activeDeal.askingPrice * 0.06)
        : 0;
    if (closingCosts > 0 && walletCash < closingCosts) {
      setLowCashModal({
        needed: closingCosts,
        reason: `Closing Costs ($${closingCosts.toLocaleString()}) to register rental deed`,
      });
      return;
    }

    const newProp = {
      id: `prop_${Date.now()}`,
      title: activeDeal.title,
      value: activeDeal.fairValue,
      passiveRent: activeDeal.passiveRent,
    };
    const nextPortfolio = [newProp, ...portfolio];
    const nextCash =
      walletCash - closingCosts + totalPassiveRent + activeDeal.passiveRent;
    const nextValuation = companyValuation + activeDeal.fairValue;
    const nextPassed = passedStages.includes(activeDeal.stageNumber)
      ? passedStages
      : [...passedStages, activeDeal.stageNumber];
    const nextNum = Math.min(30, activeDeal.stageNumber + 1);
    const newUnlocked = Math.max(unlockedStage, nextNum);

    setPortfolio(nextPortfolio);
    setWalletCash(nextCash);
    setCompanyValuation(nextValuation);
    setPassedStages(nextPassed);
    setUnlockedStage(newUnlocked);

    if (authUser?.uid) {
      persistCloudProgress(authUser.uid, {
        portfolio: nextPortfolio,
        walletCash: nextCash,
        companyValuation: nextValuation,
        passedStages: nextPassed,
        unlockedStage: newUnlocked,
      });
    }

    if (activeDeal.stageNumber % 5 === 0 && activeDeal.stageNumber < 30) {
      const nextT = CAREER_TIERS.find((t) => t.id === activeDeal.tierId + 1);
      if (nextT) {
        setEvolutionModal(nextT);
        setSelectedGalleryTier(nextT.id);
        setHasNewTerms(true);
      }
    }

    showToast(
      `Held "${activeDeal.title}"! Earning +$${activeDeal.passiveRent.toLocaleString()}/stage.`
    );
    if (activeDeal.stageNumber < 30) {
      openStage(nextNum, startingPath, newUnlocked);
    } else {
      setActiveTab("profile");
    }
  }

  // Card 4: 3-Round Progressive Buyer Conversation
  const currentRoundPrompts = useMemo(() => {
    const hasVerifiedProof = auditLevel === "full" || auditLevel === "quick";
    if (negotiationRound === 1) {
      return [
        {
          id: "r1_proof",
          label: hasVerifiedProof
            ? "A. Present your verified audit & Title / C-of-O printout (+18 Trust)"
            : "A. Claim papers are fine without showing an audit (-12 Trust · Bluffed!)",
          delta: hasVerifiedProof ? 18 : -12,
          priceFactor: 1,
          userText: hasVerifiedProof
            ? "Here is our stamped registry audit and Title / C-of-O verification—every boundary and ownership record is confirmed."
            : "Trust me, the seller's word is solid—we didn't need a formal registry check.",
          buyerReply: hasVerifiedProof
            ? "Impressive—seeing actual registry verification answers my first worry. However, what about price and hidden closing fees?"
            : "You didn't even verify the title? That makes me very nervous about hidden claims!",
          badge: hasVerifiedProof
            ? "+18 Trust · Verified Proof"
            : "-12 Trust · Unverified Claim",
        },
        {
          id: "r1_comps",
          label: "B. Walk through nearby sold prices & location growth (+12 Trust)",
          delta: 12,
          priceFactor: 1,
          userText: `Comparable properties in this corridor have risen steadily, so $${offerPrice.toLocaleString()} reflects real market value.`,
          buyerReply:
            "Fair point on neighborhood value. Still, before I commit, how do we justify the price and avoid closing surprises?",
          badge: "+12 Trust · Market Comps",
        },
        {
          id: "r1_pressure",
          label: "C. Pressure buyer to pay immediately or lose out (-8 Trust)",
          delta: -8,
          priceFactor: 1,
          userText:
            "Other buyers are lined up—take this price right now without asking questions.",
          buyerReply:
            "High-pressure tactics don't work on me. Give me real answers if you want to close.",
          badge: "-8 Trust · Pushy Tone",
        },
      ];
    }

    if (negotiationRound === 2) {
      return [
        {
          id: "r2_escrow",
          label:
            "A. Guarantee neutral Bank Escrow & clear handover milestones (+18 Trust)",
          delta: 18,
          priceFactor: 1,
          userText:
            "We will route funds through a neutral Bank Escrow account so nothing releases until all transfer signatures clear.",
          buyerReply:
            "Escrow protection removes my fear of transfer delays. One last thing before I sign: let's agree on final closing terms.",
          badge: "+18 Trust · Escrow Shield",
        },
        {
          id: "r2_timeline",
          label:
            "B. Share a step-by-step 14-day legal & tax breakdown (+12 Trust)",
          delta: 12,
          priceFactor: 1,
          userText:
            "Here is the exact closing schedule and fee breakdown so there are zero surprise bills at handover.",
          buyerReply:
            "Transparency helps a lot. Now let's talk final closing terms—meet me fairly and we have a deal.",
          badge: "+12 Trust · Transparent Timeline",
        },
        {
          id: "r2_dismiss",
          label: "C. Tell the buyer closing fees are their problem (-10 Trust)",
          delta: -10,
          priceFactor: 1,
          userText:
            "Once you wire the money, any transfer delays or extra costs are on you.",
          buyerReply:
            "That sounds risky. I'm close to walking away unless you show real flexibility at closing.",
          badge: "-10 Trust · Dismissive",
        },
      ];
    }

    // Round 3: Final Closing Terms
    return [
      {
        id: "r3_hold_firm",
        label: `A. Stand firm on $${offerPrice.toLocaleString()} with full handover support (+15 Trust)`,
        delta: 15,
        priceFactor: 1,
        userText: `At $${offerPrice.toLocaleString()}, I am including full handover coordination and verified documentation.`,
        buyerReply: "You've earned my confidence.",
        badge: "+15 Trust · Confident Close",
      },
      {
        id: "r3_concession",
        label: `B. Offer a 3% closing credit ($${Math.round(
          offerPrice * 0.97
        ).toLocaleString()}) to seal today (+20 Trust)`,
        delta: 20,
        priceFactor: 0.97,
        userText: `To close smoothly today, I'll trim 3% to $${Math.round(
          offerPrice * 0.97
        ).toLocaleString()}.`,
        buyerReply: "That 3% concession seals it for me.",
        badge: "+20 Trust · Win-Win Concession",
      },
      {
        id: "r3_ultimatum",
        label: "C. Issue a take-it-or-leave-it ultimatum (-12 Trust)",
        delta: -12,
        priceFactor: 1,
        userText: "Sign right now or I'm walking out.",
        buyerReply: "Then I'm walking away too.",
        badge: "-12 Trust · Ultimatum Backfired",
      },
    ];
  }, [negotiationRound, auditLevel, offerPrice]);

  function handleProgressiveReply(choice, customText = "") {
    if (buyerAgreed || buyerWalkedAway) return;

    let delta = 0;
    let userMsg = "";
    let buyerMsg = "";
    let badge = "";
    let nextPrice = offerPrice;

    if (choice === "custom") {
      const cleaned = customText.trim();
      if (!cleaned) return;
      userMsg = cleaned;
      const lower = cleaned.toLowerCase();
      const mentionsProof =
        lower.includes("escrow") ||
        lower.includes("title") ||
        lower.includes("proof") ||
        lower.includes("check") ||
        lower.includes("c-of-o") ||
        lower.includes("survey");
      delta = mentionsProof ? 15 : 8;
      buyerMsg =
        negotiationRound === 1
          ? "Good answer—now tell me how we justify the price and avoid closing delays."
          : negotiationRound === 2
          ? "Fair enough. Give me one solid reason to sign the final closing terms today."
          : "Let's look at where our trust stands.";
      badge = mentionsProof
        ? "+15 Trust · Fact-Based Reply"
        : "+8 Trust · Direct Reply";
      setCustomChatText("");
    } else {
      delta = choice.delta;
      userMsg = choice.userText;
      buyerMsg = choice.buyerReply;
      badge = choice.badge;
      nextPrice = Math.round(offerPrice * (choice.priceFactor || 1));
      setOfferPrice(nextPrice);
    }

    const nextTrust = Math.max(0, Math.min(100, liveTrust + delta));
    setLiveTrust(nextTrust);

    if (negotiationRound < 3) {
      const nextRound = negotiationRound + 1;
      setNegotiationRound(nextRound);
      const roundTag =
        nextRound === 2 ? "Price & Value Pushback" : "Final Closing Terms";
      setChatHistory((prev) => [
        ...prev,
        { role: "user", text: userMsg },
        {
          role: "buyer",
          text: `Round ${nextRound} (${roundTag}) — ${buyerMsg}`,
          badge,
        },
      ]);
    } else {
      if (nextTrust >= 68) {
        setBuyerAgreed(true);
        setChatHistory((prev) => [
          ...prev,
          { role: "user", text: userMsg },
          {
            role: "buyer",
            text: `${buyerMsg} Deal! Closing at full agreed price of $${nextPrice.toLocaleString()} (Trust ${nextTrust}/100).`,
            badge: `${badge} · Full-Price Close!`,
          },
        ]);
      } else if (nextTrust >= 55) {
        const compromisePrice = Math.round(nextPrice * 0.96);
        setOfferPrice(compromisePrice);
        setBuyerAgreed(true);
        setChatHistory((prev) => [
          ...prev,
          { role: "user", text: userMsg },
          {
            role: "buyer",
            text: `Trust is ${nextTrust}/100—I'll close, but only with a 4% compromise at $${compromisePrice.toLocaleString()}.`,
            badge: `${badge} · Compromise Close (-4%)`,
          },
        ]);
      } else {
        setBuyerWalkedAway(true);
        setChatHistory((prev) => [
          ...prev,
          { role: "user", text: userMsg },
          {
            role: "buyer",
            text: `Trust fell to ${nextTrust}/100 (needed 68+ for full close). I don't feel safe proceeding—I'm walking away from this deal.`,
            badge: `${badge} · Buyer Walked Away`,
          },
        ]);
      }
    }
  }

  // Card 4 -> Card 5: Deal Settlement & Autopsy Summary
  function handleSettleDeal() {
    const grossIn = activeDeal.isCommission
      ? Math.round(offerPrice * activeDeal.commissionRate)
      : offerPrice;

    const loanRepay =
      !activeDeal.isCommission && useBankLoan
        ? Math.round(activeDeal.askingPrice * 0.75)
        : 0;

    const closingCosts =
      !activeDeal.isCommission && activeDeal.stageNumber >= 6
        ? Math.round(activeDeal.askingPrice * 0.06)
        : 0;

    const basePenalty = activeDeal.safetyCard.isTrap
      ? auditLevel === "full" || auditLevel === "quick"
        ? 0
        : auditLevel === "escrow"
        ? Math.round(activeDeal.safetyCard.hiddenPenalty * 0.3)
        : activeDeal.safetyCard.hiddenPenalty
      : 0;
    const hasLawyer = hiredStaff.includes("lawyer");
    const penaltyPaid = hasLawyer ? Math.round(basePenalty * 0.3) : basePenalty;

    const netProfit =
      grossIn -
      loanRepay -
      upfrontPaid -
      burnPaid -
      checkPaid -
      closingCosts -
      penaltyPaid;

    const walletPayout = grossIn - loanRepay - closingCosts - penaltyPaid;
    const passed = netProfit >= activeDeal.targetProfit;

    const trustDelta = passed ? (liveTrust >= 68 ? 7 : 3) : -4;
    const valGain =
      passed && activeDeal.stageNumber >= 26
        ? Math.round(Math.max(netProfit * 1.5, offerPrice * 0.25))
        : 0;

    const projectedBalance = Math.max(
      0,
      walletCash + walletPayout + totalPassiveRent
    );
    const baseCap = Math.max(DEFAULT_STARTING_BALANCE, totalCapitalInjected);
    const projectedAssets =
      projectedBalance + portfolio.reduce((s, p) => s + (p.value || 0), 0);
    const projectedGrowthPct = Math.round(
      ((projectedAssets - baseCap) / baseCap) * 100
    );

    setReport({
      passed,
      grossIn,
      upfrontPaid,
      burnPaid,
      checkPaid,
      closingCosts,
      penaltyPaid,
      hasLawyer,
      passiveRentEarned: totalPassiveRent,
      netProfit,
      walletPayout,
      projectedBalance,
      projectedGrowthPct,
      targetProfit: activeDeal.targetProfit,
      trustDelta,
      valGain,
      grade:
        passed && penaltyPaid === 0 && liveTrust >= 68
          ? "A+"
          : passed
          ? "B+"
          : "TRY AGAIN",
      lesson: activeDeal.safetyCard.lesson,
    });
    setCardStep(5);
  }

  // Card 5 -> Seamless "Collect & Next Stage" Progression (Paywall triggers after Stage 1!)
  function handleCollectAndNextStage() {
    if (!report) return;

    const updatedCash = Math.max(
      0,
      walletCash + report.walletPayout + report.passiveRentEarned
    );
    const updatedTrust = Math.max(
      15,
      Math.min(100, buyerTrustScore + report.trustDelta)
    );
    setWalletCash(updatedCash);
    setBuyerTrustScore(updatedTrust);

    if (report.passed) {
      const updatedValuation =
        report.valGain > 0 ? companyValuation + report.valGain : companyValuation;
      if (report.valGain > 0) {
        setCompanyValuation(updatedValuation);
      }
      const updatedPassed = passedStages.includes(activeDeal.stageNumber)
        ? passedStages
        : [...passedStages, activeDeal.stageNumber];
      setPassedStages(updatedPassed);

      const nextNum = Math.min(30, activeDeal.stageNumber + 1);
      const newUnlocked = Math.max(unlockedStage, nextNum);
      setUnlockedStage(newUnlocked);

      if (authUser?.uid) {
        persistCloudProgress(authUser.uid, {
          walletCash: updatedCash,
          buyerTrustScore: updatedTrust,
          companyValuation: updatedValuation,
          passedStages: updatedPassed,
          unlockedStage: newUnlocked,
        });
      }

      // Paywall triggers when transitioning from Stage 1 to Stage 2 if not yet subscribed
      if (activeDeal.stageNumber === 1 && !isAnnualMember) {
        setPendingNextStage(2);
        setShowAnnualGateway(true);
        showToast("Stage 1 Complete! Unlock the Annual Pass to enter Stage 2.");
        return;
      }

      const evolved =
        activeDeal.stageNumber % 5 === 0 && activeDeal.stageNumber < 30;
      if (evolved) {
        const nextT = CAREER_TIERS.find((t) => t.id === activeDeal.tierId + 1);
        if (nextT) {
          setEvolutionModal(nextT);
          setSelectedGalleryTier(nextT.id);
          setHasNewTerms(true);
        }
      }

      if (activeDeal.stageNumber < 30) {
        openStage(nextNum, startingPath, newUnlocked);
        showToast(
          evolved
            ? `Evolved to Tier ${activeDeal.tierId + 1}! Starting Stage ${nextNum}.`
            : `Collected! Advancing directly to Stage ${nextNum}.`
        );
      } else {
        setSelectedGalleryTier(6);
        setActiveTab("profile");
        showToast("Congratulations! All 30 Stages Complete!");
      }
    } else {
      if (authUser?.uid) {
        persistCloudProgress(authUser.uid, {
          walletCash: updatedCash,
          buyerTrustScore: updatedTrust,
        });
      }
      openStage(activeDeal.stageNumber, startingPath, unlockedStage);
      showToast("Goal missed—verify papers & build 68+ Buyer Trust on retry!");
    }
  }

  function handleDemoJumpTier() {
    if (!isAnnualMember) {
      setPendingNextStage(2);
      setShowAnnualGateway(true);
      return;
    }
    const nextStart = Math.min(26, Math.floor((unlockedStage - 1) / 5) * 5 + 6);
    const cashBoost =
      nextStart === 6
        ? 22000
        : nextStart === 11
        ? 85000
        : nextStart === 16
        ? 280000
        : nextStart === 21
        ? 950000
        : 4000000;
    const nextTierId = Math.ceil(nextStart / 5);
    setUnlockedStage(nextStart);
    let nextCash = walletCash;
    let nextInjected = totalCapitalInjected;
    if (walletCash < cashBoost) {
      const diff = cashBoost - walletCash;
      nextCash = cashBoost;
      nextInjected = totalCapitalInjected + diff;
      setWalletCash(nextCash);
      setTotalCapitalInjected(nextInjected);
    }
    setSelectedGalleryTier(nextTierId);
    setHasNewTerms(true);
    const nextVal =
      nextStart >= 26 ? Math.max(companyValuation, 5500000) : companyValuation;
    if (nextStart >= 26) {
      setCompanyValuation(nextVal);
    }
    if (authUser?.uid) {
      persistCloudProgress(authUser.uid, {
        unlockedStage: nextStart,
        walletCash: nextCash,
        totalCapitalInjected: nextInjected,
        companyValuation: nextVal,
      });
    }
    const tierObj = CAREER_TIERS.find((t) => t.id === nextTierId);
    if (tierObj) setEvolutionModal(tierObj);
    showToast(`Unlocked Tier ${nextTierId}: ${tierObj?.avatarTitle}!`);
  }

  function handleToggleHire(staffId) {
    const member = HIRE_STAFF_LIST.find((s) => s.id === staffId);
    if (!member) return;
    if (hiredStaff.includes(staffId)) {
      const nextStaff = hiredStaff.filter((id) => id !== staffId);
      setHiredStaff(nextStaff);
      if (authUser?.uid) {
        persistCloudProgress(authUser.uid, { hiredStaff: nextStaff });
      }
      return;
    }
    if (walletCash < member.fee) {
      setLowCashModal({
        needed: member.fee,
        reason: `Hire ${member.name} ($${member.fee.toLocaleString()})`,
      });
      return;
    }
    const nextCash = walletCash - member.fee;
    const nextStaff = [...hiredStaff, staffId];
    setWalletCash(nextCash);
    setHiredStaff(nextStaff);
    if (authUser?.uid) {
      persistCloudProgress(authUser.uid, {
        walletCash: nextCash,
        hiredStaff: nextStaff,
      });
    }
    showToast(`Hired ${member.name}!`);
  }

  const sliderMeterLabel = useMemo(() => {
    const ratio = askingSliderPrice / Math.max(activeDeal.fairValue, 1);
    if (ratio < 0.96) return "Looks Cheap";
    if (ratio > 1.08) return "Way Too High";
    return "Fair Price";
  }, [askingSliderPrice, activeDeal.fairValue]);

  const meterBadgeStyle = (label) => {
    if (label === "Looks Cheap")
      return "bg-[#34D399]/20 text-[#34D399] border-[#34D399]/30";
    if (label === "Way Too High")
      return "bg-[#8B4513]/20 text-[#8B4513] border-[#8B4513]/30";
    return "bg-[#7DD3FC]/20 text-[#7DD3FC] border-[#7DD3FC]/30";
  };

  const filteredDictionary = useMemo(() => {
    const q = dictSearch.trim().toLowerCase();
    return unlockedDictionary.filter((item) => {
      const matchTier =
        dictTierFilter === "ALL" || item.tier === Number(dictTierFilter);
      const matchText =
        !q ||
        item.term.toLowerCase().includes(q) ||
        item.meaning.toLowerCase().includes(q);
      return matchTier && matchText;
    });
  }, [unlockedDictionary, dictSearch, dictTierFilter]);

  return (
    <div className={`h-[100dvh] w-full flex items-center justify-center overflow-hidden font-sans antialiased transition-colors ${themeMode === "day" ? "bg-[#F3EFEA] text-[#1C1917]" : "bg-[#0B1120] text-white"}`}>
      {/* Viewport-Locked Mobile-First Container so Bottom Navigation Stays Pinned */}
      <div className={`max-w-md w-full mx-auto h-[100dvh] md:h-[820px] md:max-h-[840px] md:rounded-[36px] shadow-2xl overflow-hidden flex flex-col relative transition-colors ${themeMode === "day" ? "bg-[#FAF8F5] text-[#1C1917] md:border md:border-[#D6CFC4]" : "bg-[#0F172A] text-white md:border md:border-white/10"}`}>
        {/* ============================================================== */}
        {/* SCREEN 1: 3-SLIDE SWIPEABLE STARTUP ONBOARDING                 */}
        {/* ============================================================== */}
        {screen === "onboarding" &&
          (() => {
            const slide = ONBOARDING_SLIDES[onboardingStep];
            const isLastSlide = onboardingStep === ONBOARDING_SLIDES.length - 1;
            return (
              <div
                onTouchStart={(e) => handleSwipeStart(e.touches[0].clientX)}
                onTouchMove={(e) => handleSwipeMove(e.touches[0].clientX)}
                onTouchEnd={handleSwipeEnd}
                onMouseDown={(e) => handleSwipeStart(e.clientX)}
                onMouseMove={(e) => handleSwipeMove(e.clientX)}
                onMouseUp={handleSwipeEnd}
                onMouseLeave={handleSwipeEnd}
                className="absolute inset-0 z-50 flex flex-col justify-between bg-gradient-to-b from-[#0B1120] via-[#0D1628] to-[#0F172A] p-6 overflow-hidden select-none touch-pan-y cursor-grab active:cursor-grabbing"
              >
                {/* Top Brand Bar & Slide Counter */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#8B4513]/15 border border-[#8B4513]/35 text-[#8B4513]">
                      <Icon name="building" className="w-4 h-4" />
                    </span>
                    <span className="text-sm font-extrabold tracking-tight text-white">
                      Realo
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {authUser && (
                      <span className="rounded-full bg-[#34D399]/15 border border-[#34D399]/30 px-2.5 py-1 text-[10px] font-extrabold text-[#34D399]">
                        Signed In ✓
                      </span>
                    )}
                    <span className="rounded-full bg-white/5 border border-white/10 px-2.5 py-1 text-[11px] font-bold text-slate-300">
                      {slide.step}
                    </span>
                  </div>
                </div>

                {/* Touch / Mouse Horizontal Swipeable Carousel */}
                <div className="my-auto overflow-hidden py-3">
                  <div
                    className="flex"
                    style={{
                      transform: `translateX(calc(-${
                        onboardingStep * 100
                      }% + ${swipeDeltaX}px))`,
                      transition:
                        swipeStartX === null
                          ? "transform 340ms cubic-bezier(0.22, 1, 0.36, 1)"
                          : "none",
                    }}
                  >
                    {ONBOARDING_SLIDES.map((item, idx) => {
                      const last = idx === ONBOARDING_SLIDES.length - 1;
                      return (
                        <div
                          key={item.step}
                          className="w-full shrink-0 px-0.5 space-y-5 text-center"
                        >
                          <div className="rounded-3xl bg-white/[0.02] border border-white/10 p-2 shadow-xl">
                            <MinimalOnboardingIllustration index={idx} />
                          </div>

                          <div className="space-y-2 px-1">
                            <span className="inline-block rounded-full bg-[#8B4513]/15 border border-[#8B4513]/30 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                              {item.badge}
                            </span>
                            <h1 className="text-2xl font-extrabold tracking-tight text-white">
                              {item.title}
                            </h1>
                            <p className="text-xs text-slate-300 leading-relaxed">
                              {item.body}
                            </p>
                          </div>

                          <div
                            className={`rounded-2xl p-3.5 text-left border ${
                              last
                                ? "bg-[#8B4513]/10 border-[#8B4513]/35"
                                : "bg-white/[0.03] border-white/10"
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                                  last
                                    ? "bg-[#8B4513]/20 text-[#8B4513]"
                                    : "bg-amber-400/15 text-amber-300"
                                }`}
                              >
                                <Icon
                                  name={last ? "crown" : "wallet"}
                                  className="w-4 h-4"
                                />
                              </span>
                              <div className="min-w-0">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                  {item.pillLabel}
                                </p>
                                <p className="text-xs font-extrabold text-white truncate">
                                  {item.pillValue}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Bottom Swipe Direction Cue, Dots + Proceed & Replay Controls */}
                <div className="space-y-3 pt-2 text-center">
                  {/* Clear Directional Slide Cue */}
                  <div className="flex items-center justify-center gap-3">
                    {onboardingStep > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOnboardingStep((s) => Math.max(0, s - 1));
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] border border-white/15 px-3 py-1 text-[11px] font-bold text-slate-200 hover:bg-white/10 active:scale-95 transition"
                      >
                        <Icon name="chevronLeft" className="w-3.5 h-3.5 text-amber-300" />
                        <span>Slide</span>
                      </button>
                    )}

                    <div className="flex items-center justify-center gap-2">
                      {ONBOARDING_SLIDES.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOnboardingStep(idx);
                          }}
                          aria-label={`Go to onboarding slide ${idx + 1}`}
                          className={`h-2 rounded-full transition-all ${
                            idx === onboardingStep
                              ? "w-6 bg-[#8B4513]"
                              : "w-2 bg-white/25 hover:bg-white/40"
                          }`}
                        />
                      ))}
                    </div>

                    {onboardingStep < ONBOARDING_SLIDES.length - 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOnboardingStep((s) =>
                            Math.min(ONBOARDING_SLIDES.length - 1, s + 1)
                          );
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] border border-white/15 px-3 py-1 text-[11px] font-bold text-slate-200 hover:bg-white/10 active:scale-95 transition"
                      >
                        <span>Slide</span>
                        <Icon name="chevronRight" className="w-3.5 h-3.5 text-amber-300" />
                      </button>
                    )}
                  </div>

                  <div className="flex flex-col items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOnboardingProceed();
                      }}
                      className="bg-transparent border-0 shadow-none px-4 py-1.5 text-base font-semibold tracking-wide text-[#8B4513] hover:text-amber-300 active:scale-95 transition"
                    >
                      {slide.cta}
                    </button>

                    {isLastSlide && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOnboardingReplay();
                        }}
                        className="bg-transparent border-0 shadow-none inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-white transition"
                      >
                        <Icon name="rotateLeft" className="w-3.5 h-3.5" />
                        <span>Replay</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

        {/* ============================================================== */}
        {/* SCREEN 2: CLEAN TWO-TAB SIGN UP & SIGN IN GATE                 */}
        {/* ============================================================== */}
        {screen === "auth" && (
          <div className="absolute inset-0 z-50 flex flex-col justify-between bg-gradient-to-b from-[#0B1120] via-[#0D1628] to-[#0F172A] p-6 overflow-y-auto">
            {/* Top Bar: Back to Slides Link */}
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setOnboardingStep(ONBOARDING_SLIDES.length - 1);
                  setScreen("onboarding");
                }}
                className="bg-transparent border-0 shadow-none inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-white transition"
              >
                <Icon name="chevronLeft" className="w-3.5 h-3.5" />
                <span>Back to Slides</span>
              </button>

              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 border border-white/10 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                Realo
              </span>
            </div>

            <div className="my-auto py-4 space-y-4">
              <AuthHeroIllustration mode={authMode} />

              {/* Heading */}
              <div className="space-y-1">
                <h1 className="text-2xl font-extrabold tracking-tight text-white">
                  {authMode === "signup"
                    ? "Create Your Account"
                    : "Welcome Back"}
                </h1>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Save your progress and start Stage 1 free with $2,500 virtual
                  cash.
                </p>
              </div>

              {/* Two Clean Tabs: Sign Up vs Sign In */}
              <div className="grid grid-cols-2 gap-1 rounded-2xl bg-white/[0.04] border border-white/10 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("signup");
                    setAuthError("");
                  }}
                  className={`rounded-xl py-2.5 text-xs font-extrabold transition ${
                    authMode === "signup"
                      ? "bg-gradient-to-r from-amber-400 to-[#8B4513] text-[#0B1120] shadow"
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
                  className={`rounded-xl py-2.5 text-xs font-extrabold transition ${
                    authMode === "signin"
                      ? "bg-gradient-to-r from-amber-400 to-[#8B4513] text-[#0B1120] shadow"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Sign In
                </button>
              </div>

              {/* Credential Form */}
              <form onSubmit={handleAuthFormSubmit} className="space-y-3">
                {authMode === "signup" && (
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={authFormName}
                      onChange={(e) => setAuthFormName(e.target.value)}
                      placeholder="e.g. Alex Mercer"
                      className="mt-1 w-full rounded-xl bg-white/[0.05] border border-white/10 px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-amber-400/50 focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={authFormEmail}
                    onChange={(e) => setAuthFormEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1 w-full rounded-xl bg-white/[0.05] border border-white/10 px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-amber-400/50 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Password
                  </label>
                  <input
                    type="password"
                    value={authFormPin}
                    onChange={(e) => setAuthFormPin(e.target.value)}
                    placeholder="At least 6 characters"
                    className="mt-1 w-full rounded-xl bg-white/[0.05] border border-white/10 px-3.5 py-2.5 text-xs tracking-widest text-white placeholder:text-slate-500 focus:border-amber-400/50 focus:outline-none"
                  />
                </div>

                {authError && (
                  <p className="rounded-xl bg-[#8B4513]/15 border border-[#8B4513]/30 px-3 py-2 text-[11px] font-semibold text-[#8B4513]">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full rounded-2xl bg-gradient-to-r from-[#8B4513] to-[#6B3410] py-3.5 text-xs font-extrabold text-white shadow-lg hover:brightness-110 active:scale-[0.99] disabled:opacity-60 transition"
                >
                  {authLoading
                    ? "Connecting..."
                    : authMode === "signup"
                    ? "Create Account & Start"
                    : "Sign In"}
                </button>
              </form>
            </div>

            <div className="h-2" />
          </div>
        )}

        {/* 5-SECOND FADE-IN DICTIONARY NOTIFICATION BANNER */}
        {screen === "game" && dictNoticeMounted && (
          <div
            className={`absolute top-3 left-3 right-3 z-50 rounded-2xl bg-[#0B1120]/95 border border-[#8B4513]/50 px-3.5 py-2.5 shadow-2xl transition-all duration-500 ${
              dictNoticeVisible
                ? "opacity-100 translate-y-0"
                : "opacity-0 -translate-y-2 pointer-events-none"
            }`}
          >
            <div className="flex items-start gap-2.5">
              <Icon
                name="book"
                className="w-4 h-4 text-[#8B4513] shrink-0 mt-0.5"
              />
              <p className="text-[11px] text-slate-100 leading-snug flex-1">
                <strong className="text-[#8B4513]">
                  Realo Dictionary ({unlockedDictionary.length}/30 Terms):
                </strong>{" "}
                Tap any glowing word or the top <strong>Dictionary</strong>{" "}
                pill for plain-English definitions.
              </p>
              <button
                type="button"
                onClick={() => {
                  setDictNoticeVisible(false);
                  setDictNoticeMounted(false);
                }}
                aria-label="Close dictionary tip"
                className="text-slate-400 hover:text-white shrink-0"
              >
                <Icon name="x" className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Toast Notification */}
        {toast && (
          <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-50 w-[88%] max-w-xs rounded-2xl bg-[#0B1120]/95 border border-white/15 px-4 py-2.5 text-center text-xs font-semibold text-[#34D399] shadow-xl">
            {toast}
          </div>
        )}

        {/* Independently Scrolling Main Workspace Above Fixed Bottom Dock */}
        <main className={`flex-1 min-h-0 overflow-y-auto pb-24 transition-colors ${themeMode === "day" ? "bg-[#FAF8F5] text-[#1C1917]" : "bg-[#0F172A] text-white"}">
          {/* ============================================================== */}
          {/* TAB 1: HOME — DUAL-PATH SELECTOR & 30-STAGE ROADMAP            */}
          {/* ============================================================== */}
          {activeTab === "home" && (
            <div className="flex flex-col">
              <AtmosphericHeader
                mode={themeMode}
                onToggleMode={() =>
                  setThemeMode((m) => (m === "day" ? "night" : "day"))
                }
                onOpenDictionary={handleOpenDictionary}
                unlockedTermsCount={unlockedDictionary.length}
                hasNewTerms={hasNewTerms}
                stageBadge={`Stage ${unlockedStage}/30`}
                greeting={`Hi, ${avatarName.split(" ")[0]}`}
                subtitle={`${currentTierObj.avatarTitle} · ${bracketTier} Bracket`}
              >
                <div className="bg-[#162238]/95 border border-white/10 text-white rounded-2xl p-4 shadow-lg">
                  <div className="flex items-center justify-between text-xs gap-1.5">
                    <span className="flex items-center gap-1.5 font-bold text-amber-300">
                      <Icon name="wallet" className="w-3.5 h-3.5 text-[#8B4513]" />
                      {bracketTier.toUpperCase()} BRACKET
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-[#0B1120] border border-white/10 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-300">
                        {isAnnualMember ? "Annual ✓" : "Free Trial"}
                      </span>
                      <button
                        type="button"
                        onClick={handleSignOut}
                        aria-label="Sign Out"
                        title="Sign Out"
                        className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-slate-200 hover:bg-[#8B4513] hover:text-white transition"
                      >
                        <Icon name="logout" className="w-3 h-3" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-2xl font-extrabold tracking-tight text-white">
                        ${walletCash.toLocaleString()}
                      </p>
                      <p className="text-[11px] text-slate-300">
                        Net Growth:{" "}
                        <strong
                          className={
                            netGrowthPct >= 0
                              ? "text-[#34D399]"
                              : "text-[#8B4513]"
                          }
                        >
                          {netGrowthPct >= 0 ? "+" : ""}
                          {netGrowthPct}%
                        </strong>{" "}
                        · Trust: {buyerTrustScore}/100
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleWalletPlusClick}
                      className={`flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold text-white shadow-md active:scale-95 transition ${
                        isAnnualMember
                          ? "bg-[#059669] hover:bg-[#047857]"
                          : "bg-[#8B4513] hover:bg-[#6B3410]"
                      }`}
                    >
                      <Icon name="plus" className="w-3.5 h-3.5" />
                      {isAnnualMember ? "Free Bank Money" : "Bank Money"}
                    </button>
                  </div>
                </div>
              </AtmosphericHeader>

              <div className="space-y-5 px-5 pt-2">
                {/* DUAL-PATH START SELECTOR (BOTH FREE ON STAGE 1 — NO PAYWALL) */}
                {unlockedStage <= 5 && (
                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-white">
                        Choose Your Career Path
                      </h2>
                      <span className="text-[10px] font-semibold text-[#34D399]">
                        {isAnnualMember
                          ? "Annual Pass Active ✓"
                          : "Stage 1 Free on Both Paths"}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleSelectCareerPath("hustler")}
                        className={`rounded-2xl p-3.5 text-left transition relative border ${
                          startingPath === "hustler"
                            ? "bg-[#1E293B] text-white border-[#8B4513] shadow-md"
                            : "bg-[#162238] text-slate-300 border-white/5 hover:bg-[#1E2E4A]"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                            Path A · Free
                          </span>
                          {startingPath === "hustler" && (
                            <Icon
                              name="check"
                              className="w-3.5 h-3.5 text-[#8B4513]"
                            />
                          )}
                        </div>
                        <p className="text-xs font-bold text-white">
                          Low / No Money Hustler
                        </p>
                        <p className="mt-1 text-[10px] opacity-90 leading-snug">
                          Start at $0 upfront! Connect buyers &amp; sellers for
                          a 5% Commission.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSelectCareerPath("investor")}
                        className={`rounded-2xl p-3.5 text-left transition relative border ${
                          startingPath === "investor"
                            ? "bg-[#1E293B] text-white border-[#8B4513] shadow-md"
                            : "bg-[#162238] text-slate-300 border-white/5 hover:bg-[#1E2E4A]"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#34D399]">
                            Path B · Free
                          </span>
                          {startingPath === "investor" && (
                            <Icon
                              name="check"
                              className="w-3.5 h-3.5 text-[#8B4513]"
                            />
                          )}
                        </div>
                        <p className="text-xs font-bold text-white">
                          Smart Investor
                        </p>
                        <p className="mt-1 text-[10px] opacity-90 leading-snug">
                          Deploy capital into safe land plots &amp; learn Title /
                          C-of-O checks.
                        </p>
                      </button>
                    </div>
                  </section>
                )}

                {/* Current Stage Quick Launch Card */}
                {(() => {
                  const currentDeal = buildStage(unlockedStage, startingPath);
                  const needsPass = unlockedStage >= 2 && !isAnnualMember;
                  return (
                    <div className="rounded-2xl bg-[#162238] border border-white/10 p-4 space-y-3">
                      <PropertySceneSVG deal={currentDeal} compact />
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#34D399]">
                          {unlockedStage === 1 && !isAnnualMember
                            ? "Free Stage 1 Trial"
                            : currentTierObj.unlockTag}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          Stage {unlockedStage} / 30
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-white">
                        {currentDeal.title}
                      </h3>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        <RichText
                          text={currentDeal.story}
                          onSelectTerm={setActiveTermPopup}
                          currentTier={currentTier}
                        />
                      </p>
                      <button
                        type="button"
                        onClick={() => openStage(unlockedStage, startingPath)}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#8B4513] to-[#6B3410] py-2.5 text-xs font-bold text-white shadow hover:brightness-110 transition"
                      >
                        {needsPass ? (
                          <>
                            <Icon name="lock" className="w-3.5 h-3.5" />
                            Unlock Annual Pass to Play Stage {unlockedStage}
                          </>
                        ) : (
                          <>
                            Play Stage {unlockedStage}
                            {unlockedStage === 1 && !isAnnualMember
                              ? " (Free Trial)"
                              : ""}
                            <Icon name="chevronRight" className="w-4 h-4" />
                          </>
                        )}
                      </button>
                    </div>
                  );
                })()}

                {/* 6 PROGRESSIVE TIERS (30 STAGES) */}
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-white">
                      30-Stage Learning Path
                    </h2>
                    <span className="text-[11px] text-slate-400">
                      6 Avatar Tiers
                    </span>
                  </div>

                  {CAREER_TIERS.map((tier) => {
                    const nums = [
                      tier.stageStart,
                      tier.stageStart + 1,
                      tier.stageStart + 2,
                      tier.stageStart + 3,
                      tier.stageStart + 4,
                    ];
                    const isUnlocked = unlockedStage >= tier.stageStart;
                    const doneCount = nums.filter((n) =>
                      passedStages.includes(n)
                    ).length;

                    return (
                      <section
                        key={tier.id}
                        className={`rounded-2xl p-4 space-y-2.5 border border-white/5 ${
                          isUnlocked
                            ? "bg-[#162238]"
                            : "bg-[#162238]/55 opacity-75"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#8B4513]">
                              {tier.range} · {tier.avatarTitle}
                            </span>
                            <h3 className="text-sm font-bold text-white mt-0.5">
                              {tier.name}
                            </h3>
                          </div>
                          <span className="rounded-full bg-[#0B1120] px-2.5 py-0.5 text-[10px] font-bold text-[#34D399]">
                            {doneCount}/5
                          </span>
                        </div>

                        <p className="text-xs text-slate-300 leading-relaxed">
                          <RichText
                            text={tier.summary}
                            onSelectTerm={setActiveTermPopup}
                            currentTier={currentTier}
                          />
                        </p>

                        <ol className="relative space-y-2 pt-1">
                          {nums.map((num, idx) => {
                            const st = buildStage(num, startingPath);
                            const passed = passedStages.includes(num);
                            const current = num === unlockedStage;
                            const locked =
                              num > unlockedStage ||
                              (num >= 2 && !isAnnualMember);

                            return (
                              <li key={num} className="relative">
                                {idx < nums.length - 1 && (
                                  <span
                                    className="absolute left-6 top-8 h-3 w-px bg-white/10"
                                    aria-hidden="true"
                                  />
                                )}
                                <button
                                  type="button"
                                  onClick={() => openStage(num, startingPath)}
                                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs transition ${
                                    current && !locked
                                      ? "bg-[#8B4513] text-white shadow-md"
                                      : passed
                                      ? "bg-[#0B1120] text-slate-200 hover:bg-[#101829]"
                                      : "bg-[#0B1120]/60 text-slate-400"
                                  }`}
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <span
                                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                                        passed
                                          ? "bg-[#34D399]/20 text-[#34D399]"
                                          : current && !locked
                                          ? "bg-white text-[#6B3410]"
                                          : "bg-white/5 text-slate-400"
                                      }`}
                                    >
                                      {passed ? (
                                        <Icon
                                          name="check"
                                          className="w-3.5 h-3.5"
                                        />
                                      ) : locked ? (
                                        <Icon name="lock" className="w-3 h-3" />
                                      ) : (
                                        num
                                      )}
                                    </span>
                                    <span className="font-semibold truncate">
                                      {num}. {st.title}
                                    </span>
                                  </div>
                                  <span
                                    className={`text-[10px] font-bold shrink-0 ml-2 ${
                                      current && !locked
                                        ? "text-white/95"
                                        : "text-slate-400"
                                    }`}
                                  >
                                    {num === 1 && !isAnnualMember
                                      ? "FREE"
                                      : st.isCommission
                                      ? "$0 Upfront"
                                      : `$${st.askingPrice.toLocaleString()}`}
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ol>
                      </section>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 2: ONE-CARD-PER-SCREEN DEAL ROOM (CARDS 1 -> 2 -> 3 -> 4 -> 5) */}
          {/* ============================================================== */}
          {activeTab === "deal" && (
            <div className="flex flex-col">
              <AtmosphericHeader
                mode={themeMode}
                onToggleMode={() =>
                  setThemeMode((m) => (m === "day" ? "night" : "day"))
                }
                onOpenDictionary={handleOpenDictionary}
                unlockedTermsCount={unlockedDictionary.length}
                hasNewTerms={hasNewTerms}
                stageBadge={`Card ${cardStep}/5`}
                greeting={`Stage ${activeDeal.stageNumber}: ${
                  cardStep === 1
                    ? "Deal Brief & Scan"
                    : cardStep === 2
                    ? "Due Diligence"
                    : cardStep === 3
                    ? "Capital Allocation"
                    : cardStep === 4
                    ? "Buyer Negotiation"
                    : "Deal Autopsy"
                }`}
                subtitle={`Wallet: $${walletCash.toLocaleString()} · ${activeDeal.regionTag}`}
                compact
              >
                <div className="flex items-center gap-1.5 pt-1">
                  {[1, 2, 3, 4, 5].map((step) => (
                    <div
                      key={step}
                      className={`h-1.5 flex-1 rounded-full transition-all ${
                        step <= cardStep ? "bg-[#8B4513]" : "bg-white/20"
                      }`}
                    />
                  ))}
                </div>
              </AtmosphericHeader>

              <div className="space-y-4 px-5 pt-2">
                {/* 1-SENTENCE CO-PILOT MENTOR STRIP */}
                <div className="rounded-2xl bg-[#0B1120]/90 border border-amber-400/25 px-3.5 py-2.5 flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <Icon
                      name="sparkles"
                      className="w-4 h-4 text-amber-300 shrink-0 mt-0.5"
                    />
                    <p className="text-[11px] text-slate-100 leading-snug">
                      <strong className="text-amber-300">Co-Pilot Tip:</strong>{" "}
                      {coPilotTip}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenDictionary}
                    className="shrink-0 rounded-lg bg-[#162238] border border-amber-400/30 px-2.5 py-1 text-[10px] font-bold text-[#D99B52] hover:bg-[#1E2E4A]"
                  >
                    Terms
                  </button>
                </div>

                {/* ========================================================== */}
                {/* CARD 1: DEAL BRIEF & MARKET SCAN                           */}
                {/* ========================================================== */}
                {cardStep === 1 && (
                  <div className="rounded-2xl bg-[#162238] border border-white/10 p-4 space-y-3.5">
                    <PropertySceneSVG deal={activeDeal} />
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#8B4513]">
                        {activeDeal.pathLabel}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${meterBadgeStyle(
                          activeDeal.priceMeter
                        )}`}
                      >
                        Price Meter: {activeDeal.priceMeter}
                      </span>
                    </div>

                    <div>
                      <h2 className="text-base font-bold text-white">
                        {activeDeal.title}
                      </h2>
                      <p className="text-[10px] font-semibold text-amber-300 mt-0.5">
                        {activeDeal.regionTag}
                      </p>
                    </div>

                    <p className="text-xs text-slate-200 leading-relaxed">
                      <RichText
                        text={activeDeal.story}
                        onSelectTerm={setActiveTermPopup}
                        currentTier={currentTier}
                      />
                    </p>

                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <div className="rounded-xl bg-[#0B1120] p-3">
                        <p className="text-[10px] text-slate-400">
                          Seller&apos;s{" "}
                          <Term
                            word="Asking Price"
                            onSelect={setActiveTermPopup}
                            currentTier={currentTier}
                          />
                        </p>
                        <p className="mt-0.5 font-extrabold text-white">
                          {activeDeal.isCommission
                            ? "$0 Upfront (5%)"
                            : `$${activeDeal.askingPrice.toLocaleString()}`}
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#0B1120] p-3">
                        <p className="text-[10px] text-slate-400">
                          Target Profit Goal
                        </p>
                        <p className="mt-0.5 font-extrabold text-[#34D399]">
                          +${activeDeal.targetProfit.toLocaleString()}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setCardStep(2)}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#8B4513] to-[#6B3410] py-3.5 text-sm font-bold text-white shadow-lg hover:brightness-110"
                    >
                      Run Due Diligence
                      <Icon name="chevronRight" className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* ========================================================== */}
                {/* CARD 2: HIGH-STAKES DUE DILIGENCE (OPTIONS A, B, C, D)     */}
                {/* ========================================================== */}
                {cardStep === 2 && (
                  <>
                    {snatchedByRival ? (
                      <div className="rounded-2xl bg-[#8B4513]/15 border border-[#8B4513]/30 p-5 text-center space-y-3">
                        <Icon
                          name="flame"
                          className="mx-auto w-10 h-10 text-[#8B4513]"
                        />
                        <h3 className="text-base font-bold text-white">
                          A Rival Snatched the Deal!
                        </h3>
                        <p className="text-xs text-slate-200 leading-relaxed">
                          <Term
                            word="Rival Heat"
                            onSelect={setActiveTermPopup}
                            currentTier={currentTier}
                          />{" "}
                          hit 100% while you deliberated! Balance speed and
                          verification on your replay.
                        </p>
                        <button
                          type="button"
                          onClick={() => openStage(activeDeal.stageNumber)}
                          className="w-full rounded-xl bg-[#8B4513] py-3 text-xs font-bold text-white"
                        >
                          Replay Stage {activeDeal.stageNumber}
                        </button>
                      </div>
                    ) : (
                      <div className="rounded-2xl bg-[#162238] border border-white/10 p-4 space-y-3.5">
                        <DealStepVisualBanner step={2} />
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="flex items-center gap-1 font-bold text-[#8B4513]">
                              <Icon name="flame" className="w-3.5 h-3.5" />
                              <Term
                                word="Rival Heat"
                                onSelect={setActiveTermPopup}
                                currentTier={currentTier}
                              />{" "}
                              <span className="text-[10px] font-normal text-slate-400">
                                (Tap term)
                              </span>
                            </span>
                            <span className="font-bold text-white">
                              {rivalHeat}%
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-[#0B1120]">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${rivalHeat}%`,
                                backgroundColor:
                                  rivalHeat >= 75 ? "#8B4513" : "#A0522D",
                              }}
                            />
                          </div>
                        </div>

                        <div className="rounded-xl bg-[#0B1120] p-3.5 text-xs italic text-slate-100 leading-relaxed border border-white/5">
                          &ldquo;
                          <RichText
                            text={activeDeal.safetyCard.claim}
                            onSelectTerm={setActiveTermPopup}
                            currentTier={currentTier}
                          />
                          &rdquo;
                        </div>

                        {!safetyAnswered ? (
                          <div className="space-y-2">
                            {diligenceOptions.map((opt) => {
                              const toneStyles = {
                                emerald:
                                  "bg-[#34D399]/10 border-[#34D399]/30 hover:bg-[#34D399]/20 text-white",
                                sky: "bg-[#38BDF8]/10 border-[#38BDF8]/30 hover:bg-[#38BDF8]/20 text-white",
                                amber:
                                  "bg-amber-400/10 border-amber-400/30 hover:bg-amber-400/20 text-white",
                                rose: "bg-[#8B4513]/10 border-[#8B4513]/30 hover:bg-[#8B4513]/20 text-white",
                              };
                              const badgeColors = {
                                emerald: "text-[#34D399]",
                                sky: "text-[#7DD3FC]",
                                amber: "text-amber-300",
                                rose: "text-[#8B4513]",
                              };
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => handleSelectDiligenceOption(opt)}
                                  className={`w-full rounded-xl border p-3 text-left transition ${
                                    toneStyles[opt.tone]
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-extrabold">
                                      Option {opt.letter}: {opt.title}
                                    </span>
                                    <span
                                      className={`text-[10px] font-bold shrink-0 ${
                                        badgeColors[opt.tone]
                                      }`}
                                    >
                                      {opt.tag}
                                    </span>
                                  </div>
                                  <p className="mt-1 text-[11px] text-slate-300 leading-snug">
                                    {opt.desc}
                                  </p>
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="space-y-3">
                            <div
                              className={`rounded-xl p-3.5 text-xs leading-relaxed ${
                                caughtTrap
                                  ? "bg-[#34D399]/15 text-[#34D399]"
                                  : "bg-[#8B4513]/15 text-[#8B4513]"
                              }`}
                            >
                              {safetyFeedback}
                            </div>

                            <button
                              type="button"
                              onClick={() => setCardStep(3)}
                              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#8B4513] to-[#6B3410] py-3.5 text-sm font-bold text-white shadow-lg hover:brightness-110"
                            >
                              Capital &amp; Structure Allocation
                              <Icon name="chevronRight" className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}

                {/* ========================================================== */}
                {/* CARD 3: CAPITAL & STRUCTURE ALLOCATION                     */}
                {/* ========================================================== */}
                {cardStep === 3 && (
                  <div className="rounded-2xl bg-[#162238] border border-white/10 p-4 space-y-3.5">
                    <DealStepVisualBanner step={3} />
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                        {activeDeal.isCommission
                          ? "Path A · Agency / Wholesaling Structure"
                          : "Path B · Direct Capital Allocation"}
                      </span>
                      <span className="text-[11px] font-bold text-slate-300">
                        Wallet: ${walletCash.toLocaleString()}
                      </span>
                    </div>

                    <h2 className="text-base font-bold text-white">
                      {activeDeal.isCommission
                        ? "$0 Upfront Mandate + Operating Burn"
                        : "Commit Allocation Slice + Operating Burn"}
                    </h2>

                    <div className="rounded-xl bg-[#0B1120] p-3.5 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">
                          {activeDeal.isCommission
                            ? "Agency / Wholesaling Upfront"
                            : "Starter Allocation Slice"}
                        </span>
                        <span className="font-extrabold text-white">
                          {activeDeal.isCommission
                            ? "$0 (5% Commission Split)"
                            : `$${(useBankLoan
                                ? Math.round(activeDeal.askingPrice * 0.25)
                                : activeDeal.askingPrice
                              ).toLocaleString()}`}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">
                          Monthly Operating Burn (Transport &amp; Filings)
                        </span>
                        <span className="font-bold text-[#8B4513]">
                          -${activeDeal.monthlyBurn.toLocaleString()}
                        </span>
                      </div>
                      <div className="border-t border-white/10 pt-2 flex items-center justify-between">
                        <span className="font-bold text-slate-200">
                          Total Cash Required Now
                        </span>
                        <span className="font-extrabold text-[#34D399]">
                          $
                          {(
                            (activeDeal.isCommission
                              ? 0
                              : useBankLoan
                              ? Math.round(activeDeal.askingPrice * 0.25)
                              : activeDeal.askingPrice) + activeDeal.monthlyBurn
                          ).toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {/* Bank Loan Option Unlocks at Tier 3 (Stage 11+) */}
                    {!activeDeal.isCommission &&
                      activeDeal.stageNumber >= 11 && (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setUseBankLoan(false)}
                            className={`rounded-xl p-3 text-left text-xs transition ${
                              !useBankLoan
                                ? "bg-[#8B4513] text-white"
                                : "bg-[#0B1120] text-slate-400"
                            }`}
                          >
                            <p className="font-bold">Pay All Cash</p>
                            <p className="text-[10px] opacity-85">
                              ${activeDeal.askingPrice.toLocaleString()} upfront
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={() => setUseBankLoan(true)}
                            className={`rounded-xl p-3 text-left text-xs transition ${
                              useBankLoan
                                ? "bg-[#8B4513] text-white"
                                : "bg-[#0B1120] text-slate-400"
                            }`}
                          >
                            <p className="font-bold">Use Bank Loan</p>
                            <p className="text-[10px] opacity-85">
                              25%{" "}
                              <Term
                                word="Down Payment"
                                onSelect={setActiveTermPopup}
                                currentTier={currentTier}
                              />{" "}
                              ($
                              {Math.round(
                                activeDeal.askingPrice * 0.25
                              ).toLocaleString()}
                              )
                            </p>
                          </button>
                        </div>
                      )}

                    <button
                      type="button"
                      onClick={handleCommitAllocationToNegotiation}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#8B4513] to-[#6B3410] py-3.5 text-sm font-bold text-white shadow-lg hover:brightness-110"
                    >
                      Commit &amp; Enter Buyer Negotiation
                      <Icon name="chevronRight" className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* ========================================================== */}
                {/* CARD 4: 3-ROUND PROGRESSIVE BUYER TRUST NEGOTIATION        */}
                {/* ========================================================== */}
                {cardStep === 4 && (
                  <div className="space-y-3">
                    {/* Optional Tier 4+ Rental Hold Banner */}
                    {!activeDeal.isCommission &&
                      activeDeal.stageNumber >= 16 &&
                      negotiationRound === 1 &&
                      !buyerAgreed && (
                        <div className="rounded-2xl bg-[#34D399]/10 border border-[#34D399]/30 p-3.5 flex items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold text-[#34D399]">
                              Hold for{" "}
                              <Term
                                word="Rental Income"
                                onSelect={setActiveTermPopup}
                                currentTier={currentTier}
                              />
                            </p>
                            <p className="text-[10px] text-slate-300">
                              Earn +${activeDeal.passiveRent.toLocaleString()}
                              /stage instead of selling
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={handleHoldForRentalIncome}
                            className="shrink-0 rounded-xl bg-[#34D399] px-3 py-2 text-[11px] font-extrabold text-[#0B1120]"
                          >
                            Hold Unit
                          </button>
                        </div>
                      )}

                    <DealStepVisualBanner step={4} />

                    {/* Target Price & Live Buyer Trust Bar */}
                    <div className="rounded-2xl bg-[#162238] border border-white/10 p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-white">
                          {activeDeal.buyer.name}{" "}
                          <span className="font-normal text-slate-400">
                            ({activeDeal.buyer.role})
                          </span>
                        </span>
                        <span className="font-bold text-[#34D399]">
                          <Term
                            word="Buyer Trust"
                            onSelect={setActiveTermPopup}
                            currentTier={currentTier}
                          />
                          : {liveTrust}/100
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#0B1120]">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${liveTrust}%`,
                              backgroundColor:
                                liveTrust >= 68
                                  ? "#34D399"
                                  : liveTrust >= 55
                                  ? "#A0522D"
                                  : "#8B4513",
                            }}
                          />
                        </div>
                        <div className="flex justify-between text-[10px] text-slate-400">
                          <span>
                            Round {Math.min(3, negotiationRound)} of 3 · Offer:{" "}
                            <strong className="text-white">
                              ${offerPrice.toLocaleString()}
                            </strong>
                          </span>
                          <span>68+ Full Price</span>
                        </div>
                      </div>

                      {/* Adjustable Offer / Commission Strategy Slider in Round 1 */}
                      {negotiationRound === 1 &&
                        !buyerAgreed &&
                        !buyerWalkedAway && (
                          <div className="pt-1 space-y-1 border-t border-white/10">
                            <div className="flex items-center justify-between text-[10px]">
                              <span className="text-slate-400">
                                {activeDeal.isCommission
                                  ? "Deal Valuation (5% Commission)"
                                  : "Set Your Offer / Resale Price"}
                              </span>
                              <span
                                className={`rounded-full border px-2 py-0.5 font-bold ${meterBadgeStyle(
                                  sliderMeterLabel
                                )}`}
                              >
                                {sliderMeterLabel}
                              </span>
                            </div>
                            <input
                              type="range"
                              min={Math.round(activeDeal.fairValue * 0.85)}
                              max={Math.round(activeDeal.fairValue * 1.25)}
                              step={Math.max(
                                100,
                                Math.round(activeDeal.fairValue * 0.01)
                              )}
                              value={askingSliderPrice}
                              onChange={(e) =>
                                handleUpdateSliderPrice(Number(e.target.value))
                              }
                              className="w-full accent-[#8B4513]"
                            />
                          </div>
                        )}
                    </div>

                    {/* 3-Round Objection Chat Feed */}
                    <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                      {chatHistory.map((msg, idx) => (
                        <div
                          key={idx}
                          className={`rounded-2xl p-3 text-xs leading-relaxed ${
                            msg.role === "user"
                              ? "ml-6 bg-[#8B4513] text-white"
                              : "mr-6 bg-[#162238] text-slate-100 border border-white/10"
                          }`}
                        >
                          <p>{msg.text}</p>
                          {msg.badge && (
                            <p className="mt-1 text-[10px] font-semibold text-amber-300">
                              {msg.badge}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>

                    {buyerAgreed ? (
                      <button
                        type="button"
                        onClick={handleSettleDeal}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#34D399] py-3.5 text-sm font-extrabold text-[#0B1120] shadow-lg"
                      >
                        <Icon name="check" className="w-4 h-4" />
                        View Deal Settlement &amp; Autopsy
                      </button>
                    ) : buyerWalkedAway ? (
                      <button
                        type="button"
                        onClick={() => openStage(activeDeal.stageNumber)}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#8B4513] py-3.5 text-sm font-extrabold text-white shadow-lg"
                      >
                        Buyer Walked Away · Replay Stage{" "}
                        {activeDeal.stageNumber}
                      </button>
                    ) : (
                      <div className="space-y-2">
                        {currentRoundPrompts.map((choice) => (
                          <button
                            key={choice.id}
                            type="button"
                            onClick={() => handleProgressiveReply(choice)}
                            className="w-full rounded-xl bg-[#162238] border border-white/10 p-3 text-left text-xs font-semibold text-white hover:bg-[#1E2E4A] transition"
                          >
                            {choice.label}
                          </button>
                        ))}

                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            handleProgressiveReply("custom", customChatText);
                          }}
                          className="flex items-center gap-2 pt-1"
                        >
                          <input
                            type="text"
                            value={customChatText}
                            onChange={(e) => setCustomChatText(e.target.value)}
                            placeholder={`Round ${negotiationRound}: Write a convincing reply...`}
                            className="flex-1 rounded-xl bg-[#0B1120] border border-white/10 px-3 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-amber-400/40 focus:outline-none"
                          />
                          <button
                            type="submit"
                            aria-label="Send reply"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#8B4513] text-white"
                          >
                            <Icon name="send" className="w-4 h-4" />
                          </button>
                        </form>
                      </div>
                    )}
                  </div>
                )}

                {/* ========================================================== */}
                {/* CARD 5: DEAL SETTLEMENT & AUTOPSY                          */}
                {/* ========================================================== */}
                {cardStep === 5 && report && (
                  <div className="space-y-4">
                    <div
                      className={`flex items-center justify-between rounded-2xl p-4 border ${
                        report.passed
                          ? "bg-[#162238] border-[#34D399]/30"
                          : "bg-[#8B4513]/15 border-[#8B4513]/30"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <DealStepVisualBanner step={5} passed={report.passed} />
                        <div>
                          <p className="text-[11px] font-bold uppercase text-slate-400">
                            {report.passed
                              ? "Stage Passed!"
                              : `Goal: +$${report.targetProfit.toLocaleString()}`}
                          </p>
                          <p
                            className={`text-xl font-extrabold ${
                              report.netProfit >= 0
                                ? "text-[#34D399]"
                                : "text-[#8B4513]"
                            }`}
                          >
                            {report.netProfit >= 0 ? "+" : "-"}$
                            {Math.abs(report.netProfit).toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-bold text-[#34D399]">
                          Net Growth:{" "}
                          {report.projectedGrowthPct >= 0 ? "+" : ""}
                          {report.projectedGrowthPct}%
                        </p>
                        <p className="text-[10px] text-slate-400">
                          Trust {report.trustDelta >= 0 ? "+" : ""}
                          {report.trustDelta}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#162238] border border-white/10 p-4 space-y-2.5">
                      <h3 className="text-xs font-bold uppercase text-slate-400">
                        Deal Autopsy &amp; Payout Breakdown
                      </h3>
                      {[
                        {
                          label: "Gross Payout (Sale / Commission)",
                          val: report.grossIn,
                          color: "#34D399",
                          sign: "+",
                        },
                        {
                          label: "Allocation Slice Deployed",
                          val: report.upfrontPaid,
                          color: "#38BDF8",
                          sign: "-",
                        },
                        {
                          label: "Monthly Operating Burn",
                          val: report.burnPaid,
                          color: "#8B4513",
                          sign: "-",
                        },
                        {
                          label: "Due Diligence Fee",
                          val: report.checkPaid,
                          color: "#A0522D",
                          sign: "-",
                        },
                        {
                          label: "Closing Costs (6%)",
                          val: report.closingCosts,
                          color: "#60A5FA",
                          sign: "-",
                        },
                        {
                          label: report.hasLawyer
                            ? "Hidden Trap Penalty (Lawyer -70%!)"
                            : "Skipped Check Penalty",
                          val: report.penaltyPaid,
                          color: "#EF4444",
                          sign: "-",
                        },
                      ]
                        .filter((r) => r.val > 0)
                        .map((row) => {
                          const pct = Math.min(
                            100,
                            Math.round(
                              (row.val / Math.max(report.grossIn, 1)) * 100
                            )
                          );
                          return (
                            <div key={row.label} className="space-y-1">
                              <div className="flex justify-between text-xs">
                                <span className="text-slate-200">
                                  {row.label}
                                </span>
                                <span className="font-bold text-white">
                                  {row.sign}${row.val.toLocaleString()}
                                </span>
                              </div>
                              <div className="h-1.5 w-full rounded-full bg-[#0B1120] overflow-hidden">
                                <div
                                  className="h-full rounded-full"
                                  style={{
                                    width: `${pct}%`,
                                    backgroundColor: row.color,
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}

                      <p className="rounded-xl bg-[#0B1120] p-3 text-[11px] text-slate-200 leading-relaxed mt-2">
                        <strong>Key Lesson:</strong> {report.lesson}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleCollectAndNextStage}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#8B4513] to-[#6B3410] py-3.5 text-sm font-bold text-white shadow-lg hover:brightness-110"
                    >
                      {report.passed
                        ? activeDeal.stageNumber === 1 && !isAnnualMember
                          ? "Collect & Next Stage"
                          : activeDeal.stageNumber < 30
                          ? `Collect & Next Stage (Stage ${
                              activeDeal.stageNumber + 1
                            })`
                          : "Complete Empire & View Profile!"
                        : `Replay Stage ${activeDeal.stageNumber}`}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 3: AVATAR PROFILE, EVOLUTION GRID & TEAM                   */}
          {/* ============================================================== */}
          {activeTab === "profile" && (
            <div className="flex flex-col">
              <AtmosphericHeader
                mode={themeMode}
                onToggleMode={() =>
                  setThemeMode((m) => (m === "day" ? "night" : "day"))
                }
                onOpenDictionary={handleOpenDictionary}
                unlockedTermsCount={unlockedDictionary.length}
                hasNewTerms={hasNewTerms}
                stageBadge={`Tier ${currentTier}/6`}
                greeting="Avatar & Career"
                subtitle={`${currentTierObj.avatarTitle} · ${passedStages.length}/30 Deals Closed`}
                compact
              />

              <div className="space-y-4 px-5 pt-2">
                {/* Current Evolving Avatar Hero Card */}
                <div className="rounded-2xl bg-[#162238] border border-white/10 p-4 space-y-3.5">
                  <div className="flex items-center gap-3.5">
                    <EvolvingAvatarSVG tier={currentTier} size={92} />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="inline-block rounded-full bg-[#34D399]/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#34D399]">
                          {currentTierObj.avatarTitle}
                        </span>
                        <span className="rounded-md bg-[#0B1120] px-2 py-0.5 text-[10px] font-extrabold text-amber-300">
                          {isAnnualMember ? "ANNUAL PASS" : "STAGE 1 FREE"}
                        </span>
                      </div>
                      <input
                        type="text"
                        value={avatarName}
                        onChange={(e) => setAvatarName(e.target.value)}
                        onBlur={() => {
                          if (authUser?.uid) {
                            persistCloudProgress(authUser.uid, { avatarName });
                          }
                        }}
                        aria-label="Your Avatar Name"
                        className="w-full rounded-xl bg-[#0B1120] px-3 py-1.5 text-sm font-bold text-white focus:outline-none"
                      />
                      <p className="text-[11px] text-slate-400">
                        {currentTierObj.outfitDesc}
                      </p>
                    </div>
                  </div>

                  {/* Account Status & Sign Out */}
                  <div className="rounded-xl bg-[#0B1120]/90 border border-white/10 p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                        Realo Account · {bracketTier} Bracket
                      </p>
                      <p className="text-[11px] text-slate-300 truncate mt-0.5">
                        {authUser?.email || "player@realo.app"} · Progress Saved
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="flex shrink-0 items-center gap-1.5 rounded-xl bg-[#8B4513]/15 border border-[#8B4513]/35 px-3 py-1.5 text-[10px] font-extrabold text-[#8B4513] hover:bg-[#8B4513] hover:text-white transition"
                    >
                      <Icon name="logout" className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>

                  {/* Evolution Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-white">
                        Avatar Evolution Progress
                      </span>
                      <span className="font-bold text-[#34D399]">
                        {evolutionProgress.pct}%
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#0B1120]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#8B4513] to-[#34D399] transition-all duration-500"
                        style={{ width: `${evolutionProgress.pct}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-400">
                      {evolutionProgress.label}
                    </p>
                  </div>

                  {/* Key Career Stats */}
                  <div className="grid grid-cols-3 gap-2 text-center pt-1">
                    <div className="rounded-xl bg-[#0B1120] p-2.5">
                      <p className="text-[10px] text-slate-400">Net Growth</p>
                      <p
                        className={`text-xs font-extrabold ${
                          netGrowthPct >= 0
                            ? "text-[#34D399]"
                            : "text-[#8B4513]"
                        }`}
                      >
                        {netGrowthPct >= 0 ? "+" : ""}
                        {netGrowthPct}%
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#0B1120] p-2.5">
                      <p className="text-[10px] text-slate-400">Bracket</p>
                      <p className="text-xs font-extrabold text-amber-300">
                        {bracketTier}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#0B1120] p-2.5">
                      <p className="text-[10px] text-slate-400">Terms Learned</p>
                      <p className="text-xs font-extrabold text-[#D99B52]">
                        {unlockedDictionary.length}/{DICTIONARY_LIST.length}
                      </p>
                    </div>
                  </div>
                </div>

                {/* FUTURE VERSIONS OF YOU — 2-COLUMN AVATAR EVOLUTION GRID */}
                <section className="rounded-2xl bg-[#162238] border border-white/10 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-bold text-white">
                        Future Versions of You
                      </h2>
                      <p className="text-[11px] text-slate-400">
                        Tap any tier to preview who you can become
                      </p>
                    </div>
                    <span className="text-[10px] font-bold text-[#8B4513]">
                      Tier {currentTier}/6
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    {CAREER_TIERS.map((t) => {
                      const unlocked = currentTier >= t.id;
                      const selected = selectedGalleryTier === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setSelectedGalleryTier(t.id)}
                          className={`w-full rounded-2xl p-3 text-center transition border ${
                            selected
                              ? "bg-[#0B1120] border-[#8B4513] shadow-md"
                              : "bg-[#0B1120]/60 border-white/5 hover:bg-[#0B1120]"
                          }`}
                        >
                          <EvolvingAvatarSVG
                            tier={t.id}
                            size={74}
                            locked={!unlocked}
                          />
                          <p className="mt-2 text-[11px] font-extrabold text-white truncate">
                            {t.avatarTitle}
                          </p>
                          <p className="text-[9px] font-semibold text-slate-400">
                            {unlocked ? "Unlocked ✓" : t.range}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {(() => {
                    const previewObj =
                      CAREER_TIERS.find((t) => t.id === selectedGalleryTier) ||
                      currentTierObj;
                    const isUnlocked = currentTier >= previewObj.id;
                    return (
                      <div className="rounded-xl bg-[#0B1120] p-3.5 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold text-white">
                            {previewObj.avatarTitle} ({previewObj.range})
                          </span>
                          <span
                            className={`text-[10px] font-bold ${
                              isUnlocked ? "text-[#34D399]" : "text-[#8B4513]"
                            }`}
                          >
                            {isUnlocked ? "Unlocked ✓" : "Future Goal"}
                          </span>
                        </div>
                        <p className="text-[11px] text-amber-300 font-semibold">
                          {previewObj.unlockTag}
                        </p>
                        <p className="text-[11px] text-slate-300 leading-relaxed">
                          {previewObj.summary}
                        </p>
                      </div>
                    );
                  })()}
                </section>

                {/* Tier 5+ Hiring Help */}
                <section className="rounded-2xl bg-[#162238] border border-white/10 p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white">
                      Your Support Team
                    </h3>
                    <span className="text-[10px] font-bold text-[#8B4513]">
                      {unlockedStage >= 21 ? "Unlocked ✓" : "Unlocks Stage 21"}
                    </span>
                  </div>

                  <div
                    className={`space-y-2 ${
                      unlockedStage < 21 ? "opacity-55 pointer-events-none" : ""
                    }`}
                  >
                    {HIRE_STAFF_LIST.map((member) => {
                      const hired = hiredStaff.includes(member.id);
                      return (
                        <div
                          key={member.id}
                          className="flex items-center justify-between gap-2 rounded-xl bg-[#0B1120] p-3"
                        >
                          <div>
                            <p className="text-xs font-bold text-white">
                              {member.name}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {member.perk}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleHire(member.id)}
                            className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold ${
                              hired
                                ? "bg-[#34D399]/20 text-[#34D399]"
                                : "bg-[#8B4513] text-white"
                            }`}
                          >
                            {hired
                              ? "Hired ✓"
                              : `$${member.fee.toLocaleString()}`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Tier 6+ Real Estate Company, Demo Jump & Replay Onboarding */}
                <div className="rounded-2xl bg-[#162238] border border-white/10 p-4 space-y-3">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase text-slate-400">
                      Your Real Estate Company (Tier 6 Mogul)
                    </label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      onBlur={() => {
                        if (authUser?.uid) {
                          persistCloudProgress(authUser.uid, { companyName });
                        }
                      }}
                      className="w-full rounded-xl bg-[#0B1120] px-3 py-2 text-sm font-bold text-white focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] text-slate-400">
                      Valuation:{" "}
                      <strong className="text-[#34D399]">
                        ${companyValuation.toLocaleString()}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={handleDemoJumpTier}
                      className="rounded-xl bg-[#0B1120] px-3 py-1.5 text-[11px] font-bold text-amber-300 hover:text-white"
                    >
                      Demo Jump: Next Tier
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleOnboardingReplay}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0B1120] py-2.5 text-xs font-bold text-slate-300 hover:text-white transition"
                  >
                    <Icon name="rotateLeft" className="w-3.5 h-3.5" />
                    <span>Replay Onboarding</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* ============================================================== */}
        {/* SLEEK OBSIDIAN & AMBER GLASSMORPHIC ANNUAL PASS PAYWALL MODAL  */}
        {/* ============================================================== */}
        {showAnnualGateway && (
          <div className="absolute inset-0 z-50 flex items-end justify-center bg-[#060911]/85 backdrop-blur-md">
            <div className="relative w-full max-w-md max-h-[92%] overflow-y-auto rounded-t-[36px] bg-[#0B1120]/95 backdrop-blur-2xl border-t border-amber-400/30 p-6 shadow-[0_-20px_60px_rgba(0,0,0,0.8)] space-y-5">
              <div
                className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 h-32 w-64 rounded-full bg-amber-400/15 blur-3xl"
                aria-hidden="true"
              />

              <div className="relative flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 border border-amber-400/30 px-3 py-1 text-[10px] font-extrabold tracking-wider uppercase text-amber-300">
                    <Icon name="crown" className="w-3 h-3" />
                    All-Access Membership
                  </span>
                  <h2 className="mt-2 text-xl font-extrabold tracking-tight text-white">
                    Realo Annual Pass
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-300 leading-relaxed">
                    Stage 1 complete! Unlock Stages 2–30 and unlimited free
                    virtual bank capital for one simple yearly fee.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAnnualGateway(false)}
                  aria-label="Close membership modal"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10 hover:text-white transition shrink-0"
                >
                  <Icon name="x" className="w-4 h-4" />
                </button>
              </div>

              {/* Account Link Strip Inside Checkout */}
              <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
                    <Icon name="user" className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Account Holder
                    </p>
                    <p className="text-xs font-bold text-white truncate">
                      {authUser
                        ? `${authUser.name} (${authUser.email})`
                        : avatarName}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-[#34D399]/15 border border-[#34D399]/30 px-2.5 py-1 text-[10px] font-extrabold text-[#34D399]">
                  Verified ✓
                </span>
              </div>

              {/* Multi-Currency Selector */}
              <div className="space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Billing Currency
                </p>
                <div className="grid grid-cols-4 gap-1 rounded-2xl bg-white/[0.04] border border-white/10 p-1">
                  {Object.values(ANNUAL_PLANS).map((plan) => {
                    const active = selectedCurrency === plan.code;
                    return (
                      <button
                        key={plan.code}
                        type="button"
                        onClick={() => setSelectedCurrency(plan.code)}
                        className={`rounded-xl py-2 text-xs font-extrabold transition-all ${
                          active
                            ? "bg-gradient-to-r from-amber-400 to-[#8B4513] text-[#0B1120] shadow-md"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        {plan.flag} {plan.code}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Glass Price & Value Checklist Card */}
              <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-5 space-y-4">
                <div className="flex items-baseline justify-between">
                  <div>
                    <p className="text-3xl font-extrabold tracking-tight text-white">
                      {activePlan.priceText}
                      <span className="text-xs font-medium text-slate-400">
                        {" "}
                        / year
                      </span>
                    </p>
                    <p className="text-[11px] font-semibold text-[#34D399] mt-0.5">
                      {activePlan.monthlyEqv} · Single annual payment
                    </p>
                  </div>
                  <span className="rounded-full bg-white/5 border border-white/10 px-3 py-1 text-[10px] font-bold text-amber-300">
                    {activePlan.gateway}
                  </span>
                </div>

                <ul className="divide-y divide-white/10 text-xs text-slate-200">
                  <li className="flex items-center gap-2.5 py-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#34D399]/15 text-[#34D399]">
                      <Icon name="check" className="w-3.5 h-3.5" />
                    </span>
                    <span>
                      <strong>Unlimited Free Bank Money</strong> at will ($0
                      extra fees ever)
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5 py-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#34D399]/15 text-[#34D399]">
                      <Icon name="check" className="w-3.5 h-3.5" />
                    </span>
                    <span>
                      All 30 Career Stages across{" "}
                      <strong>Path A &amp; Path B</strong>
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5 pt-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#34D399]/15 text-[#34D399]">
                      <Icon name="check" className="w-3.5 h-3.5" />
                    </span>
                    <span>
                      Full 30-Term Plain-English Dictionary &amp; 6 Avatar Tiers
                    </span>
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  disabled={isProcessingPayment}
                  onClick={handleConfirmAnnualPayment}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-[#8B4513] to-[#8B4513] py-4 text-sm font-extrabold text-[#0B1120] shadow-[0_10px_30px_rgba(249,115,22,0.35)] hover:brightness-105 active:scale-[0.99] disabled:opacity-60 transition"
                >
                  <Icon name="card" className="w-4 h-4" />
                  {isProcessingPayment
                    ? `Connecting to ${activePlan.gateway}...`
                    : `Continue with ${activePlan.gateway} · ${activePlan.priceText}/yr`}
                </button>
                <p className="text-center text-[10px] text-slate-400">
                  {activePlan.methods} · Instant Activation
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* UNLIMITED FREE VIRTUAL BANK TELLER (POST-SUBSCRIPTION)         */}
        {/* ============================================================== */}
        {showBankTeller && (
          <div className="absolute inset-0 z-50 flex items-end justify-center bg-[#060911]/85 backdrop-blur-md">
            <div className="w-full max-w-md rounded-t-[36px] bg-[#0B1120]/95 backdrop-blur-2xl border-t border-[#34D399]/30 p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#34D399]/15 px-2.5 py-0.5 text-[10px] font-extrabold text-[#34D399]">
                    Annual Pass Perk · $0 Cost
                  </span>
                  <h2 className="mt-1 text-lg font-extrabold text-white flex items-center gap-2">
                    <Icon name="bank" className="w-4 h-4 text-[#34D399]" />
                    Virtual Bank Teller
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBankTeller(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5 border border-white/10 text-slate-300 hover:text-white"
                >
                  <Icon name="x" className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5 flex items-center justify-between text-xs">
                <span className="text-slate-300">Current Wallet Balance</span>
                <span className="text-base font-extrabold text-[#34D399]">
                  ${walletCash.toLocaleString()}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {BANK_DEPOSIT_AMOUNTS.map((item) => (
                  <button
                    key={item.amount}
                    type="button"
                    onClick={() => handleFreeBankDeposit(item.amount)}
                    className="rounded-2xl bg-white/[0.05] border border-white/10 p-3.5 text-left hover:border-[#34D399]/50 hover:bg-white/[0.08] transition"
                  >
                    <p className="text-sm font-extrabold text-[#34D399]">
                      {item.label}
                    </p>
                    <p className="text-[11px] font-semibold text-white mt-0.5">
                      {item.tag}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-1">
                      FREE (Annual Pass)
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* LOW CASH HELPER MODAL                                          */}
        {/* ============================================================== */}
        {lowCashModal && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#060911]/85 p-5 backdrop-blur-md">
            <div className="w-full max-w-sm rounded-3xl bg-[#0B1120]/95 border border-amber-400/30 p-5 space-y-4 shadow-2xl">
              <div className="flex items-start justify-between">
                <h3 className="text-base font-extrabold text-white">
                  Need More Wallet Cash
                </h3>
                <button
                  type="button"
                  onClick={() => setLowCashModal(null)}
                  className="text-slate-400 hover:text-white"
                >
                  <Icon name="x" className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-slate-200 leading-relaxed">
                You need{" "}
                <strong className="text-amber-300">
                  ${lowCashModal.needed.toLocaleString()}
                </strong>{" "}
                for <strong>{lowCashModal.reason}</strong>, and your wallet has{" "}
                <strong>${walletCash.toLocaleString()}</strong>.
              </p>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setLowCashModal(null);
                    if (isAnnualMember) setShowBankTeller(true);
                    else {
                      setPendingNextStage(null);
                      setShowAnnualGateway(true);
                    }
                  }}
                  className="w-full rounded-xl bg-gradient-to-r from-amber-400 to-[#8B4513] py-3 text-xs font-extrabold text-[#0B1120]"
                >
                  {isAnnualMember
                    ? "Open Free Virtual Bank Teller"
                    : "Unlock Annual Pass (Free Bank Money)"}
                </button>
                <button
                  type="button"
                  onClick={handleQuickFinderHustle}
                  className="w-full rounded-xl bg-[#34D399] py-3 text-xs font-extrabold text-[#0B1120]"
                >
                  Quick Finder Hustle (+$300 Free)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* SLEEK GLASSMORPHIC DICTIONARY TERM BOTTOM-SHEET                */}
        {/* ============================================================== */}
        {activeTermPopup && (
          <div className="absolute bottom-20 left-4 right-4 z-40 rounded-3xl bg-[#0B1120]/95 backdrop-blur-xl border border-white/15 p-4 shadow-2xl space-y-2.5 transition-all">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
                  <Icon name="book" className="w-3.5 h-3.5" />
                </span>
                <div>
                  <h4 className="text-sm font-extrabold text-white">
                    {activeTermPopup.term}
                  </h4>
                  <span className="text-[10px] font-semibold text-slate-400">
                    Stage Unlocked · Tier {activeTermPopup.tier}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTermPopup(null)}
                aria-label="Close definition"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white/5 border border-white/10 text-slate-300 hover:text-white"
              >
                <Icon name="x" className="w-3.5 h-3.5" />
              </button>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Plain English Meaning
              </p>
              <p className="text-xs text-slate-100 leading-relaxed mt-0.5">
                {activeTermPopup.meaning}
              </p>
            </div>
            <p className="text-[11px] text-amber-200">
              <strong>Example:</strong> {activeTermPopup.example}
            </p>
            <div className="rounded-2xl bg-[#8B4513]/15 border border-[#8B4513]/25 px-3 py-2 text-[11px] text-amber-100">
              <strong>Real-World Warning:</strong> {activeTermPopup.tip}
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* SLEEK GLASSMORPHIC STAGE-EXPANDING DICTIONARY DRAWER           */}
        {/* ============================================================== */}
        {showDictionaryDrawer && (
          <div className="absolute inset-0 z-50 flex items-end justify-center bg-[#060911]/85 backdrop-blur-md">
            <div className="w-full max-w-md h-[86%] flex flex-col rounded-t-[36px] bg-[#0B1120]/95 backdrop-blur-2xl border-t border-white/15 p-5 shadow-2xl">
              <div className="flex items-center justify-between mb-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-amber-400/15 border border-amber-400/25 text-amber-300">
                    <Icon name="book" className="w-4 h-4" />
                  </span>
                  <div>
                    <h2 className="text-base font-extrabold tracking-tight text-white">
                      Realo Dictionary
                    </h2>
                    <p className="text-[11px] text-slate-400">
                      {unlockedDictionary.length} of {DICTIONARY_LIST.length}{" "}
                      plain-English terms unlocked
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDictionaryDrawer(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10 hover:text-white transition"
                >
                  <Icon name="x" className="w-4 h-4" />
                </button>
              </div>

              <div className="flex gap-1.5 overflow-x-auto pb-2.5 mb-2">
                {["ALL", 1, 2, 3, 4, 5, 6].map((t) => {
                  const locked = t !== "ALL" && Number(t) > currentTier;
                  const active = dictTierFilter === String(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      disabled={locked}
                      onClick={() => setDictTierFilter(String(t))}
                      className={`shrink-0 rounded-full px-3 py-1 text-[10px] font-extrabold transition ${
                        active
                          ? "bg-gradient-to-r from-amber-400 to-[#8B4513] text-[#0B1120]"
                          : locked
                          ? "bg-white/[0.03] text-slate-600 cursor-not-allowed"
                          : "bg-white/[0.06] text-slate-300 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      {t === "ALL"
                        ? "All Unlocked"
                        : locked
                        ? `Tier ${t} 🔒`
                        : `Tier ${t}`}
                    </button>
                  );
                })}
              </div>

              <div className="relative mb-3.5">
                <Icon
                  name="search"
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5"
                />
                <input
                  type="text"
                  value={dictSearch}
                  onChange={(e) => setDictSearch(e.target.value)}
                  placeholder="Search terms (Rival Heat, Asking Price, C-of-O / Title)..."
                  className="w-full rounded-2xl bg-white/[0.05] border border-white/10 pl-10 pr-3.5 py-2.5 text-xs text-white placeholder:text-slate-400 focus:border-amber-400/40 focus:outline-none"
                />
              </div>

              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                {filteredDictionary.map((item) => (
                  <div
                    key={item.term}
                    className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-extrabold text-white">
                        {item.term}
                      </p>
                      <span className="rounded-full bg-amber-400/15 border border-amber-400/25 px-2.5 py-0.5 text-[9px] font-bold text-amber-300">
                        Stage Unlocked · Tier {item.tier}
                      </span>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Plain English Meaning
                      </p>
                      <p className="text-xs text-slate-200 leading-relaxed mt-0.5">
                        {item.meaning}
                      </p>
                    </div>
                    <p className="text-[11px] text-amber-200">
                      <strong>Example:</strong> {item.example}
                    </p>
                    <div className="rounded-xl bg-[#8B4513]/15 border border-[#8B4513]/20 px-3 py-2 text-[11px] text-amber-100">
                      <strong>Real-World Warning:</strong> {item.tip}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* AVATAR EVOLUTION CELEBRATION MODAL                             */}
        {/* ============================================================== */}
        {evolutionModal && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#060911]/85 p-5 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-3xl bg-[#0F172A] border border-[#34D399]/30 p-6 text-center space-y-4 shadow-2xl">
              <EvolvingAvatarSVG tier={evolutionModal.id} size={112} />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#8B4513]">
                  Avatar Evolved!
                </p>
                <h2 className="mt-1 text-lg font-extrabold text-white">
                  {evolutionModal.avatarTitle}
                </h2>
                <p className="text-xs font-bold text-[#34D399] mt-0.5">
                  {evolutionModal.unlockTag} · +5 New Dictionary Terms!
                </p>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed">
                {evolutionModal.summary}
              </p>
              <button
                type="button"
                onClick={() => setEvolutionModal(null)}
                className="w-full rounded-2xl bg-gradient-to-r from-[#8B4513] to-[#6B3410] py-3 text-xs font-bold text-white"
              >
                Continue Career
              </button>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* PERMANENTLY FIXED 3-ICON BOTTOM NAVIGATION BAR                 */}
        {/* ============================================================== */}
        <nav className={`shrink-0 z-30 flex items-center justify-around border-t px-6 py-3 transition-colors ${themeMode === "day" ? "bg-white border-[#E5DEC9] text-[#1C1917]" : "bg-[#0B1120] border-white/10 text-white"}">
          {[
            { id: "home", label: "Home", icon: "home" },
            { id: "deal", label: "Deal Room", icon: "building" },
            { id: "profile", label: "Profile", icon: "user" },
          ].map(({ id, label, icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-label={label}
                className="flex flex-col items-center gap-1 px-4 py-1 focus:outline-none"
              >
                <Icon
                  name={icon}
                  className="w-5 h-5 transition-colors"
                  style={{ color: active ? "#8B4513" : "#94A3B8" }}
                />
                <span
                  className={`text-[10px] font-bold ${
                    active ? "text-[#8B4513]" : "text-slate-400"
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
