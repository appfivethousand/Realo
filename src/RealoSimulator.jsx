import React, { useState, useMemo, useEffect, useRef } from "react";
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
// 1. CONSTANTS, CAREER TIERS & STAGE-EXPANDING DICTIONARY
// ============================================================================

const DEFAULT_STARTING_BALANCE = 2500;

const REAL_ESTATE_PARTNERS = [
  {
    id: "northstar",
    category: "developer",
    name: "Northstar Properties",
    tagline: "Building Better Lives",
    summary: "Premium residential and commercial properties across Nigeria.",
    locations: "Lagos, Abuja, Port Harcourt",
    image: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85",
    website: "https://example.com",
  },
  {
    id: "urbankey",
    category: "property",
    name: "UrbanKey Realty",
    tagline: "Find your next address",
    summary: "Discover quality homes and investment properties across Nigeria.",
    locations: "Lagos, Abuja",
    image: "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=900&q=85",
    website: "https://example.com",
  },
  {
    id: "cedarstone",
    category: "land",
    name: "CedarStone Estates",
    tagline: "Invest with confidence",
    summary: "Thoughtfully selected properties for long-term real estate growth.",
    locations: "Lagos, Abuja",
    image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=85",
    website: "https://example.com",
  },
  {
    id: "dreamhome",
    category: "property",
    name: "DreamHome Properties",
    tagline: "Your dream home, our priority",
    summary: "Helping buyers explore homes suited to their lifestyle and budget.",
    locations: "Lagos, Abuja",
    image: "https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=900&q=85",
    website: "https://example.com",
  },
];


const REAL_ESTATE_GROWTH_TIPS = [
  { text: "It always seems impossible until it’s done.", source: "Nelson Mandela" },
  { text: "The secret of getting ahead is getting started.", source: "Mark Twain" },
  { text: "Great things are done by a series of small things brought together.", source: "Vincent van Gogh" },
  { text: "You are never too old to set another goal or to dream a new dream.", source: "C. S. Lewis" },
  { text: "The future depends on what you do today.", source: "Mahatma Gandhi" },
  { text: "Well done is better than well said.", source: "Benjamin Franklin" },
  { text: "Act as if what you do makes a difference. It does.", source: "William James" },
  { text: "Believe you can and you’re halfway there.", source: "Theodore Roosevelt" },
  { text: "It is never too late to be what you might have been.", source: "George Eliot" },
  { text: "The way to get started is to quit talking and begin doing.", source: "Walt Disney" },
  { text: "Dream big and dare to fail.", source: "Norman Vaughan" },
  { text: "The only limit to our realization of tomorrow is our doubts of today.", source: "Franklin D. Roosevelt" },
  { text: "Do what you can, with what you have, where you are.", source: "Theodore Roosevelt" },
  { text: "Success is the sum of small efforts, repeated day in and day out.", source: "Robert Collier" },
  { text: "If opportunity does not knock, build a door.", source: "Milton Berle" },
  { text: "Energy and persistence conquer all things.", source: "Benjamin Franklin" },
  { text: "The harder I work, the luckier I get.", source: "Samuel Goldwyn" },
  { text: "Don’t watch the clock; do what it does. Keep going.", source: "Sam Levenson" },
  { text: "Nothing will work unless you do.", source: "Maya Angelou" },
  { text: "Start where you are. Use what you have. Do what you can.", source: "Arthur Ashe" },
  { text: "A journey of a thousand miles begins with a single step.", source: "Lao Tzu" },
  { text: "Great minds have purpose; others have wishes.", source: "Washington Irving" },
  { text: "The best way out is always through.", source: "Robert Frost" },
  { text: "Perseverance is not a long race; it is many short races one after the other.", source: "Walter Elliot" },
  { text: "You miss 100% of the shots you don’t take.", source: "Wayne Gretzky" },
  { text: "Failure is simply the opportunity to begin again, this time more intelligently.", source: "Henry Ford" },
  { text: "Our greatest glory is not in never falling, but in rising every time we fall.", source: "Confucius" },
  { text: "Fall seven times, stand up eight.", source: "Japanese proverb" },
  { text: "Courage is resistance to fear, mastery of fear—not absence of fear.", source: "Mark Twain" },
  { text: "Nothing is impossible; the word itself says ‘I’m possible!’", source: "Audrey Hepburn" },
  { text: "If you can dream it, you can do it.", source: "Walt Disney" },
  { text: "The only way to do great work is to love what you do.", source: "Steve Jobs" },
  { text: "Your time is limited, so don’t waste it living someone else’s life.", source: "Steve Jobs" },
  { text: "Stay hungry. Stay foolish.", source: "Steve Jobs" },
  { text: "Whether you think you can or you think you can’t, you’re right.", source: "Henry Ford" },
  { text: "Quality means doing it right when no one is looking.", source: "Henry Ford" },
  { text: "If you want to lift yourself up, lift up someone else.", source: "Booker T. Washington" },
  { text: "The most effective way to do it, is to do it.", source: "Amelia Earhart" },
  { text: "You must do the thing you think you cannot do.", source: "Eleanor Roosevelt" },
  { text: "No one can make you feel inferior without your consent.", source: "Eleanor Roosevelt" },
  { text: "The future belongs to those who believe in the beauty of their dreams.", source: "Eleanor Roosevelt" },
  { text: "Keep your face always toward the sunshine—and shadows will fall behind you.", source: "Walt Whitman" },
  { text: "Do not wait to strike till the iron is hot; make it hot by striking.", source: "William Butler Yeats" },
  { text: "The only place success comes before work is in the dictionary.", source: "Vidal Sassoon" },
  { text: "Action is the foundational key to all success.", source: "Pablo Picasso" },
  { text: "Inspiration exists, but it has to find you working.", source: "Pablo Picasso" },
  { text: "What you get by achieving your goals is not as important as what you become.", source: "Zig Ziglar" },
  { text: "You don’t have to be great to start, but you have to start to be great.", source: "Zig Ziglar" },
  { text: "People often say motivation doesn’t last. Well, neither does bathing—that’s why we recommend it daily.", source: "Zig Ziglar" },
  { text: "A goal without a plan is just a wish.", source: "Antoine de Saint-Exupéry" },
  { text: "Perfection is not attainable, but if we chase perfection we can catch excellence.", source: "Vince Lombardi" },
  { text: "The difference between the impossible and the possible lies in a person’s determination.", source: "Tommy Lasorda" },
  { text: "The only thing we have to fear is fear itself.", source: "Franklin D. Roosevelt" },
  { text: "The best preparation for tomorrow is doing your best today.", source: "H. Jackson Brown Jr." },
  { text: "Do not be embarrassed by your failures, learn from them and start again.", source: "Richard Branson" },
  { text: "Business opportunities are like buses, there’s always another one coming.", source: "Richard Branson" },
  { text: "You don’t learn to walk by following rules. You learn by doing, and by falling over.", source: "Richard Branson" },
  { text: "If you’re not making mistakes, then you’re not making decisions.", source: "Catherine Cook" },
  { text: "The way to achieve your own success is to be willing to help somebody else get it first.", source: "Iyanla Vanzant" },
  { text: "If you can’t, you must. If you must, you can.", source: "Tony Robbins" },
  { text: "Setting goals is the first step in turning the invisible into the visible.", source: "Tony Robbins" },
  { text: "It is in your moments of decision that your destiny is shaped.", source: "Tony Robbins" },
  { text: "The path to success is to take massive, determined action.", source: "Tony Robbins" },
  { text: "Don’t be afraid to give up the good to go for the great.", source: "John D. Rockefeller" },
  { text: "I do not think there is any other quality so essential to success as persistence.", source: "John D. Rockefeller" },
  { text: "The most important thing is to be able to sacrifice what you are for what you will become.", source: "Eric Thomas" },
  { text: "When you want to succeed as bad as you want to breathe, then you’ll be successful.", source: "Eric Thomas" },
  { text: "Everybody has a plan until they get punched in the mouth.", source: "Mike Tyson" },
  { text: "The only person you are destined to become is the person you decide to be.", source: "Ralph Waldo Emerson" },
  { text: "Do not go where the path may lead; go instead where there is no path and leave a trail.", source: "Ralph Waldo Emerson" },
  { text: "The creation of a thousand forests is in one acorn.", source: "Ralph Waldo Emerson" },
  { text: "What lies behind us and what lies before us are tiny matters compared to what lies within us.", source: "Ralph Waldo Emerson" },
  { text: "Knowing is not enough; we must apply. Willing is not enough; we must do.", source: "Johann Wolfgang von Goethe" },
  { text: "Whatever you can do, or dream you can, begin it.", source: "Johann Wolfgang von Goethe" },
  { text: "Nothing great was ever achieved without enthusiasm.", source: "Ralph Waldo Emerson" },
  { text: "The secret of success is to do the common thing uncommonly well.", source: "John D. Rockefeller Jr." },
  { text: "Success is walking from failure to failure with no loss of enthusiasm.", source: "Winston Churchill" },
  { text: "Continuous effort—not strength or intelligence—is the key to unlocking our potential.", source: "Winston Churchill" },
  { text: "Never, never, never give up.", source: "Winston Churchill" },
  { text: "We make a living by what we get, but we make a life by what we give.", source: "Winston Churchill" },
  { text: "The man who moves a mountain begins by carrying away small stones.", source: "Confucius" },
  { text: "It does not matter how slowly you go as long as you do not stop.", source: "Confucius" },
  { text: "Choose a job you love, and you will never have to work a day in your life.", source: "Confucius" },
  { text: "The secret of change is to focus all of your energy not on fighting the old, but on building the new.", source: "Socrates" },
  { text: "He who conquers himself is the mightiest warrior.", source: "Confucius" },
  { text: "If you have the courage to begin, you have the courage to succeed.", source: "David Viscott" },
  { text: "You can’t build a reputation on what you are going to do.", source: "Henry Ford" },
  { text: "The best revenge is massive success.", source: "Frank Sinatra" },
  { text: "Success is not final, failure is not fatal: it is the courage to continue that counts.", source: "Winston Churchill" },
  { text: "The mind is everything. What you think you become.", source: "Buddha" },
  { text: "Thousands of candles can be lit from a single candle, and the life of the candle will not be shortened.", source: "Buddha" },
  { text: "The only way to discover the limits of the possible is to go beyond them into the impossible.", source: "Arthur C. Clarke" },
  { text: "Great achievement is usually born of great sacrifice, and is never the result of selfishness.", source: "Napoleon Hill" },
  { text: "Whatever the mind can conceive and believe, it can achieve.", source: "Napoleon Hill" },
  { text: "Strength and growth come only through continuous effort and struggle.", source: "Napoleon Hill" },
  { text: "A winner is a dreamer who never gives up.", source: "Nelson Mandela" },
  { text: "Education is the most powerful weapon which you can use to change the world.", source: "Nelson Mandela" },
  { text: "It is better to fail in originality than to succeed in imitation.", source: "Herman Melville" },
  { text: "The value of an idea lies in the using of it.", source: "Thomas Edison" },
  { text: "Genius is one percent inspiration and ninety-nine percent perspiration.", source: "Thomas Edison" }
];

const EDUCATOR_DEFAULT_QUESTIONS = Array.from({ length: 30 }, (_, index) => ({
  stage: index + 1,
  prompt: `Educator question for Stage ${index + 1} (edit this question)`,
  options: ["Answer option A", "Answer option B", "Answer option C", "Answer option D"],
  correctIndex: 0,
  explanation: "Add a clear educational explanation for the correct answer.",
  environmentLocation: "",
}));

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
    badge: "Full Journey · Free to Play",
    title: "Start Your Real Estate Career.",
    body: "Play all 30 stages across both career paths, build your skills, and grow your virtual real estate business.",
    pillLabel: "Full Career Access",
    pillValue: "All 30 Stages · Both Paths",
    cta: "Get Started →",
  },
];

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
  {
    term: "Allocation Slice",
    tier: 1,
    meaning: "The portion of your available money set aside or committed to a specific property deal.",
    example: "If you have $2,500 and commit $1,200 to a plot, that $1,200 is your allocation slice.",
    tip: "Keep enough cash aside for operating costs, legal checks, and unexpected fees."
  },
  {
    term: "Registry Audit",
    tier: 1,
    meaning: "A check of official land or property records to confirm ownership and identify legal issues.",
    example: "A registry audit checks whether the seller's name matches the official title records.",
    tip: "Verify records through the relevant land registry rather than relying only on seller-provided copies."
  },
  {
    term: "Beacon",
    tier: 1,
    meaning: "A physical marker placed on the ground to show a surveyed land boundary or corner.",
    example: "A surveyor locates the plot's beacons to confirm its edges and dimensions.",
    tip: "Missing, moved, or disputed beacons are a reason to verify the survey before purchase."
  },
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
    case "external":
      return (
        <svg {...props}>
          <path d="M14 3h7v7" />
          <path d="M10 14L21 3" />
          <path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5" />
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
    default:
      return null;
  }
}

function MinimalOnboardingIllustration({ index }) {
  if (index === 0) {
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
        <g stroke="#38BDF8" strokeOpacity="0.08" strokeWidth="1">
          <line x1="0" y1="32" x2="340" y2="32" />
          <line x1="0" y1="64" x2="340" y2="64" />
          <line x1="0" y1="96" x2="340" y2="96" />
          <line x1="68" y1="0" x2="68" y2="164" />
          <line x1="170" y1="0" x2="170" y2="164" />
          <line x1="272" y1="0" x2="272" y2="164" />
        </g>
        <circle cx="272" cy="40" r="26" fill="#8B4513" fillOpacity="0.16" />
        <circle cx="272" cy="40" r="14" fill="#A0522D" />
        <rect x="28" y="68" width="32" height="68" rx="4" fill="#172B49" />
        <rect x="66" y="46" width="40" height="90" rx="5" fill="#1E3A5F" />
        <rect x="75" y="58" width="8" height="8" rx="1.5" fill="#D99B52" />
        <rect x="89" y="58" width="8" height="8" rx="1.5" fill="#7DD3FC" />
        <rect x="75" y="74" width="8" height="8" rx="1.5" fill="#7DD3FC" />
        <rect x="89" y="74" width="8" height="8" rx="1.5" fill="#D99B52" />
        <rect x="75" y="90" width="8" height="8" rx="1.5" fill="#D99B52" />
        <polygon points="122,82 170,48 218,82" fill="url(#obRoof0)" />
        <polygon points="170,48 218,82 208,82 170,55" fill="#5C2D12" fillOpacity="0.45" />
        <rect x="132" y="82" width="76" height="54" rx="4" fill="#1E293B" stroke="#334155" strokeWidth="1.2" />
        <rect x="142" y="92" width="22" height="18" rx="2.5" fill="url(#obGlass0)" stroke="#38BDF8" strokeWidth="1" />
        <rect x="176" y="100" width="18" height="36" rx="2.5" fill="#A0522D" />
        <circle cx="190" cy="118" r="1.8" fill="#0B1120" />
        <circle cx="116" cy="126" r="10" fill="#10B981" />
        <circle cx="123" cy="129" r="7" fill="#34D399" />
        <rect x="115" y="131" width="2.5" height="6" fill="#4A2511" />
        <g transform="translate(226, 74)">
          <rect x="0" y="0" width="86" height="44" rx="11" fill="#0B1120" stroke="#34D399" strokeWidth="1.5" />
          <circle cx="18" cy="22" r="10" fill="#34D399" fillOpacity="0.2" />
          <text x="18" y="26" textAnchor="middle" fill="#34D399" fontSize="11" fontWeight="bold">$</text>
          <text x="34" y="19" fill="#94A3B8" fontSize="7.5" fontWeight="bold">VIRTUAL</text>
          <text x="34" y="31" fill="#FFFFFF" fontSize="11" fontWeight="bold">$2,500</text>
        </g>
        <line x1="18" y1="136" x2="322" y2="136" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="40" y1="144" x2="90" y2="144" stroke="#334155" strokeWidth="2" strokeDasharray="8 6" />
        <line x1="150" y1="144" x2="290" y2="144" stroke="#334155" strokeWidth="2" strokeDasharray="8 6" />
      </svg>
    );
  }
  if (index === 1) {
    return (
      <svg viewBox="0 0 340 164" className="w-full h-40 mx-auto">
        <defs>
          <linearGradient id="obSky1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#172554" />
          </linearGradient>
        </defs>
        <rect width="340" height="164" rx="20" fill="url(#obSky1)" />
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
        <polygon points="48,52 114,44 120,108 44,114" fill="#34D399" fillOpacity="0.15" stroke="#34D399" strokeWidth="1.8" />
        <circle cx="48" cy="52" r="4" fill="#8B4513" />
        <circle cx="114" cy="44" r="4" fill="#8B4513" />
        <circle cx="120" cy="108" r="4" fill="#8B4513" />
        <circle cx="44" cy="114" r="4" fill="#8B4513" />
        <text x="81" y="83" textAnchor="middle" fill="#34D399" fontSize="9" fontWeight="bold">PLOT 600SQM</text>

        <rect x="154" y="22" width="106" height="120" rx="12" fill="#1E293B" stroke="#A0522D" strokeWidth="1.6" />
        <rect x="168" y="34" width="52" height="12" rx="4" fill="#A0522D" fillOpacity="0.2" />
        <text x="194" y="43" textAnchor="middle" fill="#D99B52" fontSize="8" fontWeight="bold">C-OF-O DEED</text>
        <line x1="168" y1="58" x2="244" y2="58" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="168" y1="72" x2="232" y2="72" stroke="#64748B" strokeWidth="2" strokeLinecap="round" />
        <line x1="168" y1="86" x2="220" y2="86" stroke="#64748B" strokeWidth="2" strokeLinecap="round" />
        <circle cx="186" cy="114" r="14" fill="#34D399" fillOpacity="0.2" stroke="#34D399" strokeWidth="1.5" />
        <polyline points="180,114 184,118 193,109" fill="none" stroke="#34D399" strokeWidth="2.5" strokeLinecap="round" />

        <circle cx="256" cy="86" r="28" fill="#0B1120" fillOpacity="0.92" stroke="#8B4513" strokeWidth="4" />
        <line x1="276" y1="106" x2="302" y2="132" stroke="#8B4513" strokeWidth="6" strokeLinecap="round" />
        <polyline points="245,86 253,94 268,78" fill="none" stroke="#34D399" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (index === 2) {
    return (
      <svg viewBox="0 0 340 164" className="w-full h-40 mx-auto">
        <defs>
          <linearGradient id="obDictBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#172554" />
            <stop offset="100%" stopColor="#0B1120" />
          </linearGradient>
        </defs>
        <rect width="340" height="164" rx="20" fill="url(#obDictBg)" />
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

        <path d="M136 36 C 148 36, 148 56, 158 56" fill="none" stroke="#D99B52" strokeWidth="2" strokeDasharray="3 3" />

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
          <rect x="12" y="77" width="142" height="38" rx="8" fill="#2A1508" stroke="#8B4513" strokeOpacity="0.5" />
          <text x="20" y="90" fill="#D99B52" fontSize="7.5" fontWeight="bold">
            REAL-WORLD WARNING
          </text>
          <text x="20" y="102" fill="#E6CCB2" fontSize="7.5">
            Never pay without verifying!
          </text>
        </g>
      </svg>
    );
  }

  if (index === 3) {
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
      <rect x="34" y="112" width="34" height="28" rx="4" fill="#1E3A5F" />
      <rect x="74" y="96" width="34" height="44" rx="4" fill="#0284C7" />
      <rect x="114" y="78" width="34" height="62" rx="4" fill="#0D9488" />
      <rect x="154" y="42" width="44" height="98" rx="5" fill="#1E293B" stroke="#A0522D" strokeWidth="1.8" />
      <rect x="163" y="54" width="10" height="10" rx="1.5" fill="#D99B52" />
      <rect x="179" y="54" width="10" height="10" rx="1.5" fill="#D99B52" />
      <rect x="163" y="72" width="10" height="10" rx="1.5" fill="#38BDF8" />
      <rect x="179" y="72" width="10" height="10" rx="1.5" fill="#D99B52" />
      <rect x="163" y="90" width="10" height="10" rx="1.5" fill="#D99B52" />
      <rect x="179" y="90" width="10" height="10" rx="1.5" fill="#38BDF8" />
      <path d="M161 36l8 5 7-9 7 9 8-5-2 6h-26l-2-6z" fill="url(#obGold2)" />
      <path d="M36 102 Q 95 78 145 36" fill="none" stroke="#34D399" strokeWidth="3" strokeLinecap="round" />
      <polygon points="148,32 136,35 144,44" fill="#34D399" />
      <g transform="translate(206, 48)">
        <rect x="0" y="0" width="110" height="76" rx="14" fill="#0B1120" stroke="#A0522D" strokeWidth="1.6" />
        <text x="12" y="18" fill="#D4A373" fontSize="7.5" fontWeight="bold">ALL 30 STAGES</text>
        <text x="12" y="34" fill="#FFFFFF" fontSize="12.5" fontWeight="bold">NO PAYWALL</text>
        <text x="12" y="47" fill="#94A3B8" fontSize="8.5" fontWeight="bold">NO SUBSCRIPTION</text>
        <rect x="12" y="55" width="86" height="12" rx="6" fill="#34D399" fillOpacity="0.2" />
        <text x="55" y="63.5" textAnchor="middle" fill="#34D399" fontSize="7.5" fontWeight="bold">FULL FREE ACCESS</text>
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
      <rect x="22" y="44" width="24" height="48" rx="3" fill="#1E293B" />
      <rect x="50" y="28" width="30" height="64" rx="4" fill="#254B7A" />
      <rect x="57" y="38" width="6" height="6" rx="1" fill="#D99B52" />
      <rect x="67" y="38" width="6" height="6" rx="1" fill="#38BDF8" />
      <rect x="57" y="50" width="6" height="6" rx="1" fill="#38BDF8" />
      <polygon points="86,58 112,38 138,58" fill="#8B4513" />
      <rect x="92" y="58" width="40" height="34" rx="3" fill="#334155" />
      <rect x="107" y="70" width="10" height="22" rx="1.5" fill="#A0522D" />
      <line x1="14" y1="92" x2="152" y2="92" stroke="#475569" strokeWidth="2" />

      <g transform="translate(164, 18)">
        <rect x="0" y="0" width="156" height="72" rx="14" fill="#0B1120" fillOpacity="0.9" stroke="#8B4513" strokeOpacity="0.45" />
        <circle cx="24" cy="24" r="11" fill="#8B4513" fillOpacity="0.25" />
        <circle cx="24" cy="21" r="4" fill="none" stroke="#D4A373" strokeWidth="2" />
        <line x1="24" y1="25" x2="24" y2="31" stroke="#D4A373" strokeWidth="2" />
        <text x="42" y="22" fill="#D99B52" fontSize="8.5" fontWeight="bold">
          {mode === "signup" ? "FREE STARTER VAULT" : "CLOUD CAREER SYNC"}
        </text>
        <text x="42" y="34" fill="#FFFFFF" fontSize="11" fontWeight="bold">
          $2,500 Virtual Capital
        </text>
        <rect x="14" y="46" width="128" height="16" rx="6" fill="#34D399" fillOpacity="0.16" />
        <text x="78" y="57" textAnchor="middle" fill="#34D399" fontSize="8" fontWeight="bold">
          {mode === "signup" ? "ALL 30 STAGES · NO PAYMENT REQUIRED" : "RESUME YOUR 30-STAGE JOURNEY"}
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
    3: { skyTop: "#2E1A0F", skyBot: "#0F172A", accent: "#A0522D", badge: "PRIME MANDATE" },
    4: { skyTop: "#1E293B", skyBot: "#0B1120", accent: "#34D399", badge: "RENTAL YIELD" },
    5: { skyTop: "#2E1065", skyBot: "#0F172A", accent: "#D4A373", badge: "DEVELOPMENT" },
    6: { skyTop: "#26160C", skyBot: "#0B1120", accent: "#D99B52", badge: "TROPHY FLAGSHIP" },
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
        <g stroke="#FFFFFF" strokeOpacity="0.06" strokeWidth="1">
          <line x1="0" y1="33" x2="360" y2="33" />
          <line x1="0" y1="66" x2="360" y2="66" />
          <line x1="0" y1="99" x2="360" y2="99" />
          <line x1="90" y1="0" x2="90" y2="132" />
          <line x1="180" y1="0" x2="180" y2="132" />
          <line x1="270" y1="0" x2="270" y2="132" />
        </g>

        <circle cx="306" cy="30" r="18" fill={theme.accent} fillOpacity="0.18" />
        <circle cx="306" cy="30" r="9" fill={theme.accent} />

        {isLand && (
          <g>
            <path d="M0 95 Q 80 72 170 92 T 360 88 L 360 132 L 0 132 Z" fill="#0F2922" />
            <polygon
              points="76,108 134,74 252,74 214,108"
              fill="#10B981"
              fillOpacity="0.22"
              stroke="#34D399"
              strokeWidth="2"
            />
            <line x1="105" y1="91" x2="233" y2="91" stroke="#34D399" strokeOpacity="0.45" strokeDasharray="4 3" />
            <line x1="172" y1="74" x2="145" y2="108" stroke="#34D399" strokeOpacity="0.45" strokeDasharray="4 3" />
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
            <rect x="262" y="76" width="4" height="32" fill="#94A3B8" />
            <rect x="246" y="64" width="38" height="16" rx="3" fill="#1E293B" stroke="#A0522D" strokeWidth="1.2" />
            <text x="265" y="74.5" textAnchor="middle" fill="#D99B52" fontSize="7" fontWeight="bold">
              C-OF-O PLOT
            </text>
          </g>
        )}

        {!isLand && tierId <= 3 && (
          <g>
            <rect x="34" y="54" width="36" height="58" rx="4" fill="#172B49" />
            <rect x="274" y="48" width="42" height="64" rx="4" fill="#172B49" />
            <polygon points="94,58 176,26 258,58" fill="#8B4513" />
            <polygon points="176,26 258,58 244,58 176,32" fill="#5C2D12" fillOpacity="0.5" />
            <rect x="108" y="58" width="136" height="54" rx="4" fill="#1E293B" stroke="#475569" strokeWidth="1.2" />
            <rect x="122" y="68" width="28" height="16" rx="2.5" fill="#38BDF8" fillOpacity="0.35" stroke="#7DD3FC" strokeWidth="1" />
            <rect x="202" y="68" width="28" height="16" rx="2.5" fill="#D99B52" fillOpacity="0.4" stroke="#D99B52" strokeWidth="1" />
            <rect x="164" y="76" width="24" height="36" rx="3" fill="#A0522D" />
            <circle cx="182" cy="94" r="2" fill="#0B1120" />
            <circle cx="88" cy="100" r="11" fill="#10B981" />
            <circle cx="264" cy="100" r="11" fill="#34D399" />
          </g>
        )}

        {!isLand && tierId >= 4 && (
          <g>
            <rect x="44" y="46" width="48" height="66" rx="4" fill="#1E293B" stroke="#334155" />
            <rect x="54" y="56" width="10" height="8" rx="1.5" fill="#38BDF8" />
            <rect x="72" y="56" width="10" height="8" rx="1.5" fill="#D99B52" />
            <rect x="54" y="72" width="10" height="8" rx="1.5" fill="#D99B52" />
            <rect x="72" y="72" width="10" height="8" rx="1.5" fill="#38BDF8" />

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

            <rect x="196" y="42" width="64" height="70" rx="5" fill="#1E293B" stroke="#475569" />
            <rect x="208" y="54" width="16" height="10" rx="2" fill="#34D399" fillOpacity="0.7" />
            <rect x="232" y="54" width="16" height="10" rx="2" fill="#D99B52" fillOpacity="0.7" />
            <rect x="208" y="72" width="16" height="10" rx="2" fill="#D99B52" fillOpacity="0.7" />
            <rect x="232" y="72" width="16" height="10" rx="2" fill="#38BDF8" fillOpacity="0.7" />
          </g>
        )}

        <line x1="16" y1="112" x2="344" y2="112" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />

        <g transform="translate(12, 10)">
          <rect x="0" y="0" width="106" height="20" rx="7" fill="#0B1120" fillOpacity="0.85" stroke={theme.accent} strokeOpacity="0.5" />
          <circle cx="11" cy="10" r="3.5" fill={theme.accent} />
          <text x="20" y="13" fill="#FFFFFF" fontSize="8" fontWeight="bold">
            {isCommission ? "5% MANDATE" : theme.badge}
          </text>
        </g>

        {deal?.environmentLocation && <g transform="translate(126, 10)">
          <rect x="0" y="0" width="112" height="20" rx="7" fill="#0B1120" fillOpacity="0.88" stroke="#38BDF8" strokeOpacity="0.55" />
          <text x="56" y="13" textAnchor="middle" fill="#BAE6FD" fontSize="7.5" fontWeight="bold">{String(deal.environmentLocation).length > 22 ? `${String(deal.environmentLocation).slice(0, 21)}…` : deal.environmentLocation}</text>
        </g>}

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

function DealStepVisualBanner({ step, passed = true }) {
  if (step === 2) {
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
    return (
      <div className="rounded-xl bg-[#0B1120] border border-[#D4A373]/25 p-2.5 flex items-center gap-3">
        <svg viewBox="0 0 64 48" className="w-14 h-11 shrink-0">
          <rect width="64" height="48" rx="10" fill="#162238" />
          <rect x="10" y="14" width="44" height="24" rx="6" fill="#1E293B" stroke="#A0522D" strokeWidth="1.5" />
          <circle cx="32" cy="26" r="7" fill="#0B1120" stroke="#34D399" strokeWidth="2" />
          <text x="32" y="29" textAnchor="middle" fill="#34D399" fontSize="9" fontWeight="bold">$</text>
          <path d="M22 14v-3a10 10 0 0 1 20 0v3" fill="none" stroke="#A0522D" strokeWidth="2" />
        </svg>
        <div className="min-w-0">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#D4A373]">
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

  return (
    <svg viewBox="0 0 64 64" className="w-14 h-14 shrink-0">
      <rect width="64" height="64" rx="16" fill={passed ? "#064E3B" : "#3E1F0D"} />
      <circle cx="32" cy="32" r="22" fill={passed ? "#34D399" : "#8B4513"} fillOpacity="0.25" />
      {passed ? (
        <>
          <path d="M22 20h20v10c0 6-4.5 10-10 10s-10-4-10-10V20z" fill="#A0522D" />
          <rect x="29" y="40" width="6" height="6" fill="#A0522D" />
          <rect x="23" y="46" width="18" height="4" rx="2" fill="#34D399" />
          <polyline points="27,29 31,33 38,25" fill="none" stroke="#0B1120" strokeWidth="2.5" strokeLinecap="round" />
        </>
      ) : (
        <>
          <polygon points="32,16 48,44 16,44" fill="#A0522D" />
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
    },
    3: {
      bgTop: "#2E1A0F",
      bgBot: "#0F172A",
      suit: "#8B4513",
      shirt: "#F5EBE0",
      accent: "#D99B52",
      skin: "#D99B66",
      hair: "#0F172A",
      hat: true,
      glasses: false,
      crown: false,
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
    },
    5: {
      bgTop: "#3B0764",
      bgBot: "#0F172A",
      suit: "#6D28D9",
      shirt: "#F8FAFC",
      accent: "#D4A373",
      skin: "#D99B66",
      hair: "#0F172A",
      hat: false,
      glasses: true,
      crown: false,
    },
    6: {
      bgTop: "#2B180C",
      bgBot: "#090D16",
      suit: "#0F172A",
      shirt: "#E6CCB2",
      accent: "#A0522D",
      skin: "#D99B66",
      hair: "#0F172A",
      hat: false,
      glasses: false,
      crown: true,
    },
  };
  const p = palettes[tier] || palettes[1];

  return (
    <div
      style={{ width: size, height: size }}
      className={`mx-auto rounded-2xl overflow-hidden flex items-center justify-center border ${
        locked
          ? "border-white/10 opacity-55 grayscale"
          : "border-[#D4A373]/45 shadow-lg"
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

        <rect x="8" y="42" width="14" height="58" rx="2" fill="#FFFFFF" fillOpacity="0.06" />
        <rect x="76" y="34" width="16" height="66" rx="2" fill="#FFFFFF" fillOpacity="0.08" />
        <circle cx="80" cy="20" r="12" fill={p.accent} fillOpacity="0.22" />

        <path d="M16 98c4-24 64-24 68 0" fill={p.suit} />
        <polygon points="39,72 61,72 55,98 45,98" fill={p.shirt} />
        <polygon points="47,73 53,73 52,96 48,96" fill={p.accent} />
        <polyline points="39,72 46,86 45,98" fill="none" stroke="#0B1120" strokeOpacity="0.35" strokeWidth="1.5" />
        <polyline points="61,72 54,86 55,98" fill="none" stroke="#0B1120" strokeOpacity="0.35" strokeWidth="1.5" />

        <rect x="44" y="56" width="12" height="13" rx="5" fill={p.skin} />
        <circle cx="50" cy="43" r="16" fill={p.skin} />

        {p.hat ? (
          <g>
            <path d="M31 37c3-13 35-13 38 0H31z" fill="#A0522D" />
            <rect x="28" y="36" width="44" height="3.5" rx="1.5" fill="#8B4513" />
          </g>
        ) : (
          <path d="M34 39c2-14 30-14 32 0-6-5-26-5-32 0z" fill={p.hair} />
        )}

        {p.crown && (
          <path d="M37 24l6.5 4.5L50 21l6.5 7.5L63 24l-2 6.5H39L37 24z" fill="#A0522D" />
        )}

        <circle cx="44" cy="43" r="1.8" fill="#0F172A" />
        <circle cx="56" cy="43" r="1.8" fill="#0F172A" />
        {p.glasses && (
          <g stroke={p.accent} strokeWidth="1.2" fill="none">
            <rect x="39" y="39.5" width="9" height="6.5" rx="1.5" />
            <rect x="52" y="39.5" width="9" height="6.5" rx="1.5" />
            <line x1="48" y1="42.5" x2="52" y2="42.5" />
          </g>
        )}

        <path
          d="M45 50c3 3 7 3 10 0"
          fill="none"
          stroke="#0F172A"
          strokeWidth="1.8"
          strokeLinecap="round"
        />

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
// 4. INTERACTIVE TERM HIGHLIGHTER & CLEAN HEADER COMPONENTS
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
      className="inline font-bold text-[#D99B52] underline decoration-dotted decoration-[#A0522D] underline-offset-2 hover:text-[#E6CCB2] transition"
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
              className="inline font-bold text-[#D99B52] underline decoration-dotted decoration-[#A0522D] underline-offset-2 hover:text-[#E6CCB2] transition"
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
      className={`relative overflow-hidden px-4 border-b bg-gradient-to-b from-[#0B1120] to-[#0F172A] border-white/10 text-white ${
        compact ? "pt-4 pb-3" : "pt-5 pb-4"
      }`}
    >
      <svg
        viewBox="0 0 400 84"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-14 w-full opacity-15"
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

      <div className="relative z-10 space-y-2.5">
        {/* Top Row: Brand Identity + Stage Pill + Dictionary Action */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#8B4513]/25 border border-[#A0522D]/45 text-[#D4A373]">
              <Icon name="building" className="w-4 h-4" />
            </span>
            <span className="text-sm font-extrabold uppercase tracking-wider text-[#D4A373]">
              Realo
            </span>
            {stageBadge && (
              <span className="rounded-full bg-[#8B4513]/25 border border-[#A0522D]/35 px-2.5 py-0.5 text-[10px] font-bold text-[#E6CCB2] whitespace-nowrap">
                {stageBadge}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenDictionary}
            className="relative flex shrink-0 items-center gap-1.5 rounded-full bg-white/[0.08] backdrop-blur-md border border-[#D4A373]/45 px-3 py-1.5 text-[11px] font-extrabold text-[#E6CCB2] shadow-md hover:bg-[#8B4513]/30 active:scale-95 transition"
          >
            <Icon name="book" className="w-3.5 h-3.5 text-[#D4A373]" />
            <span>{`Dictionary · ${unlockedTermsCount}`}</span>
            {hasNewTerms && (
              <span className="h-2 w-2 rounded-full bg-[#D4A373] animate-ping" />
            )}
          </button>
        </div>

        {/* Second Row: Full-Width Uncluttered Title & Subtitle */}
        <div className="min-w-0">
          <h1 className="text-base font-extrabold tracking-tight text-white leading-snug break-words">
            {greeting}
          </h1>
          <p className="text-xs text-slate-300 leading-snug mt-0.5 break-words">
            {subtitle}
          </p>
        </div>

        {children && <div className="pt-0.5">{children}</div>}
      </div>
    </header>
  );
}

// ============================================================================
// 5. MAIN REALO APPLICATION (DEFAULT EXPORT)
// ============================================================================

export default function RealoSimulator() {
  const [screen, setScreen] = useState("loading");
  const [onboardingStep, setOnboardingStep] = useState(0);
  const [swipeStartX, setSwipeStartX] = useState(null);
  const [swipeDeltaX, setSwipeDeltaX] = useState(0);

  const [authUser, setAuthUser] = useState(null);
  const [authMode, setAuthMode] = useState("signup");
  const [authFormName, setAuthFormName] = useState("");
  const [authFormEmail, setAuthFormEmail] = useState("");
  const [authFormPin, setAuthFormPin] = useState("");
  const [authConfirmPin, setAuthConfirmPin] = useState("");
  const [showAuthPin, setShowAuthPin] = useState(false);
  const [showAuthConfirmPin, setShowAuthConfirmPin] = useState(false);
  const [showCompanyManagementCode, setShowCompanyManagementCode] = useState(false);
  const [showEducatorCode, setShowEducatorCode] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const educatorSessionRef = useRef(false);
  const companyManagerSessionRef = useRef(false);
  // Prevent the Firebase auth listener from overriding management portal navigation
  // while the shared passcode access request is completing.
  const companyManagementNavigationLockRef = useRef(false);
  const [educatorCode, setEducatorCode] = useState("");
  const [academyJoinCode, setAcademyJoinCode] = useState("");
  const [isAcademyLearner, setIsAcademyLearner] = useState(false);
  const [academyBrandName, setAcademyBrandName] = useState("");
  const [academyPartnerInfo, setAcademyPartnerInfo] = useState(null);
  const [academyQuestions, setAcademyQuestions] = useState([]);
  const [academyCodes, setAcademyCodes] = useState([]);
  const [academyNewCode, setAcademyNewCode] = useState("");
  const [academyCustomCodeDraft, setAcademyCustomCodeDraft] = useState("");
  const [educatorPreviewChoice, setEducatorPreviewChoice] = useState(null);
  const [academyAnalytics, setAcademyAnalytics] = useState(null);
  const [academyAnalyticsFrom, setAcademyAnalyticsFrom] = useState("");
  const [academyAnalyticsTo, setAcademyAnalyticsTo] = useState("");
  const [academyPartnerLogo, setAcademyPartnerLogo] = useState("");
  const [academyPartnerName, setAcademyPartnerName] = useState("");
  const [academyPartnerDescription, setAcademyPartnerDescription] = useState("");
  const [academyPartnerCta, setAcademyPartnerCta] = useState("Explore Partner");
  const [academyPartnerUrl, setAcademyPartnerUrl] = useState("");
  const [educatorAdminOverlay, setEducatorAdminOverlay] = useState("");
  const [educatorProfileName, setEducatorProfileName] = useState("");
  const [educatorAcademyName, setEducatorAcademyName] = useState("");
  const [educatorProfileSaving, setEducatorProfileSaving] = useState(false);
  const [academyManageStatus, setAcademyManageStatus] = useState("");
  const [academyManageLoading, setAcademyManageLoading] = useState(false);
  const [academyQuizAttempts, setAcademyQuizAttempts] = useState(0);
  const academyQuizStartedAtRef = useRef(Date.now());
  const [companyManagementCode, setCompanyManagementCode] = useState("");
  const [isCompanyManager, setIsCompanyManager] = useState(false);
  const [companyManagementStatus, setCompanyManagementStatus] = useState("");
  const [companyManagementLoading, setCompanyManagementLoading] = useState(false);
  const [newCompanyManagementCode, setNewCompanyManagementCode] = useState("");
  const [confirmCompanyManagementCode, setConfirmCompanyManagementCode] = useState("");
  const [showNewCompanyManagementCode, setShowNewCompanyManagementCode] = useState(false);
  const [showConfirmCompanyManagementCode, setShowConfirmCompanyManagementCode] = useState(false);
  const [companyEducatorBrandName, setCompanyEducatorBrandName] = useState("");
  const [companyEducatorCodes, setCompanyEducatorCodes] = useState([]);
  const [companyEducatorAccounts, setCompanyEducatorAccounts] = useState([]);
  const [companyEducatorLoading, setCompanyEducatorLoading] = useState(false);
  const [companyEducatorStatus, setCompanyEducatorStatus] = useState("");
  const [newlyGeneratedEducatorCode, setNewlyGeneratedEducatorCode] = useState("");
  const [isEducationalAdmin, setIsEducationalAdmin] = useState(false);
  const [educatorBrandName, setEducatorBrandName] = useState("Educational Account");
  const [educatorQuestions, setEducatorQuestions] = useState(EDUCATOR_DEFAULT_QUESTIONS);
  const [educatorQuestionIndex, setEducatorQuestionIndex] = useState(0);
  const [educatorSaving, setEducatorSaving] = useState(false);
  const [educatorStatus, setEducatorStatus] = useState("");
  const [growthTipIndex, setGrowthTipIndex] = useState(0);
  const [educatorStageQuiz, setEducatorStageQuiz] = useState(null);
  const [educatorQuizChoice, setEducatorQuizChoice] = useState(null);
  const [educatorQuizFeedback, setEducatorQuizFeedback] = useState("");
  const [educatorQuizPassed, setEducatorQuizPassed] = useState(false);

  const [activeTab, setActiveTab] = useState("home");
  const [partnerSpotlight, setPartnerSpotlight] = useState(null);
  const [partnerCategory, setPartnerCategory] = useState("all");
  const [titleProofAvailable, setTitleProofAvailable] = useState(false);


  const [showBankTeller, setShowBankTeller] = useState(false);

  const [startingPath, setStartingPath] = useState("hustler");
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

  const [portfolio, setPortfolio] = useState([]);
  const [hiredStaff, setHiredStaff] = useState([]);
  const [selectedGalleryTier, setSelectedGalleryTier] = useState(1);

  const [lowCashModal, setLowCashModal] = useState(null);
  const [activeTermPopup, setActiveTermPopup] = useState(null);
  const [showDictionaryDrawer, setShowDictionaryDrawer] = useState(false);
  const [dictSearch, setDictSearch] = useState("");
  const [dictTierFilter, setDictTierFilter] = useState("ALL");
  const [hasNewTerms, setHasNewTerms] = useState(true);
  const [evolutionModal, setEvolutionModal] = useState(null);
  const [toast, setToast] = useState("");

  const [dictNoticeMounted, setDictNoticeMounted] = useState(false);
  const [dictNoticeVisible, setDictNoticeVisible] = useState(false);

  const [activeDeal, setActiveDeal] = useState(() => buildStage(1, "hustler"));
  const [cardStep, setCardStep] = useState(1);
  const [useBankLoan, setUseBankLoan] = useState(false);
  const [upfrontPaid, setUpfrontPaid] = useState(0);
  const [burnPaid, setBurnPaid] = useState(0);
  const [checkPaid, setCheckPaid] = useState(0);

  const [rivalHeat, setRivalHeat] = useState(20);
  const [snatchedByRival, setSnatchedByRival] = useState(false);
  const [safetyAnswered, setSafetyAnswered] = useState(false);
  const [auditLevel, setAuditLevel] = useState("none");
  const [caughtTrap, setCaughtTrap] = useState(false);
  const [safetyFeedback, setSafetyFeedback] = useState("");

  const [askingSliderPrice, setAskingSliderPrice] = useState(18000);
  const [liveTrust, setLiveTrust] = useState(40);
  const [negotiationRound, setNegotiationRound] = useState(1);
  const [offerPrice, setOfferPrice] = useState(18000);
  const [customChatText, setCustomChatText] = useState("");
  const [buyerAgreed, setBuyerAgreed] = useState(false);
  const [buyerWalkedAway, setBuyerWalkedAway] = useState(false);
  const [chatHistory, setChatHistory] = useState([]);

  const [report, setReport] = useState(null);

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
            // Restore the user's saved virtual wallet and progress. Legacy annual-pass
            // fields are intentionally ignored now that the payment gate is removed.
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
                  createdAt: serverTimestamp(),
            });
          }
        } catch (err) {
          console.error("Failed to fetch user document:", err);
        }
        if (companyManagerSessionRef.current) {
          setIsCompanyManager(true);
          setScreen("companyManagement");
        } else if (educatorSessionRef.current) {
          setScreen("educatorAdmin");
        } else {
          try {
            const token = await user.getIdToken();
            const managementResponse = await fetch("/api/company-management/access", { headers: { Authorization: `Bearer ${token}` } });
            const managementPayload = managementResponse.ok ? await managementResponse.json() : { isCompanyManager: false };
            if (managementPayload.isCompanyManager) {
              companyManagerSessionRef.current = true;
              setIsCompanyManager(true);
              setScreen("companyManagement");
            } else if (companyManagerSessionRef.current || companyManagementNavigationLockRef.current) {
              setIsCompanyManager(true);
              setScreen("companyManagement");
            } else {
              const educatorResponse = await fetch("/api/educators/questions", { headers: { Authorization: `Bearer ${token}` } });
              if (educatorResponse.ok) {
                const educatorPayload = await educatorResponse.json();
                educatorSessionRef.current = true;
                setIsEducationalAdmin(true);
                setEducatorBrandName(educatorPayload.brandName || "Educational Account");
                setEducatorQuestions(Array.isArray(educatorPayload.questions) && educatorPayload.questions.length === 30 ? educatorPayload.questions : EDUCATOR_DEFAULT_QUESTIONS);
                setScreen("educatorAdmin");
              } else if (companyManagerSessionRef.current || companyManagementNavigationLockRef.current) {
                setIsCompanyManager(true);
                setScreen("companyManagement");
              } else {
                setIsEducationalAdmin(false);
                setScreen("game");
              }
            }
          } catch {
            if (companyManagerSessionRef.current || companyManagementNavigationLockRef.current) {
              setIsCompanyManager(true);
              setScreen("companyManagement");
            } else {
              setIsEducationalAdmin(false);
              setIsCompanyManager(false);
              setScreen("game");
            }
          }
        }
      } else {
        educatorSessionRef.current = false;
        companyManagerSessionRef.current = false;
        companyManagementNavigationLockRef.current = false;
        setIsEducationalAdmin(false);
        setIsCompanyManager(false);
        setAuthUser(null);
        setScreen("onboarding");
      }
    });

    return () => unsubscribe();
  }, []);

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

  useEffect(() => {
    const timer = setInterval(() => {
      setGrowthTipIndex((index) => (index + 1) % REAL_ESTATE_GROWTH_TIPS.length);
    }, 18000);
    return () => clearInterval(timer);
  }, []);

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

  async function redeemEducatorAccess(user, code) {
    educatorSessionRef.current = true;
    const token = await user.getIdToken();
    const response = await fetch("/api/educators/redeem", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ code }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || "Educator code could not be redeemed.");
    setIsEducationalAdmin(true);
    setEducatorBrandName(payload.brandName || "Educational Account");
    setEducatorQuestions(Array.isArray(payload.questions) && payload.questions.length === 30 ? payload.questions : EDUCATOR_DEFAULT_QUESTIONS);
    setEducatorQuestionIndex(0);
    setEducatorStatus("Access activated. Your 30-stage question set is ready to customize.");
    setScreen("educatorAdmin");
  }

  async function loadEducatorQuestions(user) {
    const token = await user.getIdToken();
    const response = await fetch("/api/educators/questions", { headers: { Authorization: `Bearer ${token}` } });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || "Could not load educator questions.");
    setEducatorBrandName(payload.brandName || "Educational Account");
    setEducatorQuestions(Array.isArray(payload.questions) && payload.questions.length === 30 ? payload.questions : EDUCATOR_DEFAULT_QUESTIONS);
  }

  async function saveEducatorQuestions() {
    if (!auth.currentUser || !isEducationalAdmin) return;
    setEducatorSaving(true);
    setEducatorStatus("");
    try {
      const token = await auth.currentUser.getIdToken();
      const response = await fetch("/api/educators/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ questions: educatorQuestions }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Question changes could not be saved.");
      setEducatorStatus("Your stage questions have been saved securely.");
    } catch (error) {
      setEducatorStatus(error.message || "Could not save question changes.");
    } finally {
      setEducatorSaving(false);
    }
  }

  async function requestCompanyManagementAccess(user, passcode) {
    companyManagementNavigationLockRef.current = true;
    const token = await user.getIdToken();
    const response = await fetch("/api/company-management/access", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ passcode }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      companyManagementNavigationLockRef.current = false;
      throw new Error(payload.error || "Company management code was not accepted.");
    }
    companyManagerSessionRef.current = true;
    setIsCompanyManager(true);
    setCompanyManagementStatus("Management access activated for this account.");
    setScreen("companyManagement");
    return payload;
  }

  async function loadCompanyManagementStatus(user) {
    try {
      const token = await user.getIdToken();
      const response = await fetch("/api/company-management/access", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) { setIsCompanyManager(false); return false; }
      const payload = await response.json();
      if (payload.isCompanyManager) {
        companyManagerSessionRef.current = true;
        companyManagementNavigationLockRef.current = true;
        setIsCompanyManager(true);
        setCompanyManagementStatus("You have Company Management access.");
        setScreen("companyManagement");
        return true;
      }
    } catch { /* Normal player sign-in remains available if the management endpoint is unavailable. */ }
    setIsCompanyManager(false);
    return false;
  }

  useEffect(() => {
    if (screen === "companyManagement" && isCompanyManager && auth.currentUser) {
      loadCompanyEducatorManagement();
    }
  }, [screen, isCompanyManager]);

  async function loadCompanyEducatorManagement() {
    if (!auth.currentUser || !companyManagerSessionRef.current) return;
    setCompanyEducatorLoading(true);
    setCompanyEducatorStatus("");
    try {
      const token = await auth.currentUser.getIdToken();
      const response = await fetch("/api/company-management/educators", { headers: { Authorization: `Bearer ${token}` } });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Could not load educator management data.");
      setCompanyEducatorCodes(Array.isArray(payload.codes) ? payload.codes : []);
      setCompanyEducatorAccounts(Array.isArray(payload.accounts) ? payload.accounts : []);
    } catch (error) {
      setCompanyEducatorStatus(error.message || "Could not load educator management data.");
    } finally {
      setCompanyEducatorLoading(false);
    }
  }

  async function createCompanyEducatorCode() {
    const brandName = companyEducatorBrandName.trim();
    if (!brandName) { setCompanyEducatorStatus("Enter the education brand name first."); return; }
    setCompanyEducatorLoading(true);
    setCompanyEducatorStatus("");
    setNewlyGeneratedEducatorCode("");
    try {
      const token = await auth.currentUser.getIdToken();
      const response = await fetch("/api/company-management/educators", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ brandName }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Could not create educator code.");
      setNewlyGeneratedEducatorCode(payload.code || "");
      setCompanyEducatorBrandName("");
      setCompanyEducatorStatus("Educator code created. Copy and deliver it privately; it is shown only once.");
      await loadCompanyEducatorManagement();
    } catch (error) {
      setCompanyEducatorStatus(error.message || "Could not create educator code.");
    } finally {
      setCompanyEducatorLoading(false);
    }
  }

  async function setCompanyEducatorCodeEnabled(codeId, enabled) {
    setCompanyEducatorLoading(true);
    setCompanyEducatorStatus("");
    try {
      const token = await auth.currentUser.getIdToken();
      const response = await fetch("/api/company-management/educators", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ codeId, enabled }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Could not update educator code.");
      setCompanyEducatorStatus(enabled ? "Educator code re-enabled." : "Educator code revoked.");
      await loadCompanyEducatorManagement();
    } catch (error) {
      setCompanyEducatorStatus(error.message || "Could not update educator code.");
    } finally {
      setCompanyEducatorLoading(false);
    }
  }

  async function saveCompanyManagementCode() {
    const nextCode = newCompanyManagementCode.trim();
    if (nextCode.length < 8) {
      setCompanyManagementStatus("The new passcode must be at least 8 characters.");
      return;
    }
    if (nextCode !== confirmCompanyManagementCode) {
      setCompanyManagementStatus("The new passcodes do not match.");
      return;
    }
    setCompanyManagementLoading(true);
    setCompanyManagementStatus("");
    try {
      const token = await auth.currentUser.getIdToken();
      const response = await fetch("/api/company-management/access", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ newPasscode: nextCode }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "The passcode could not be changed.");
      setNewCompanyManagementCode("");
      setConfirmCompanyManagementCode("");
      setCompanyManagementStatus("Company passcode changed. The new code is required for future management access.");
    } catch (error) {
      setCompanyManagementStatus(error.message || "Could not change the passcode.");
    } finally {
      setCompanyManagementLoading(false);
    }
  }

  async function loadAcademyMembership(user) {
    try { const token=await user.getIdToken(); const response=await fetch("/api/educators/academy-enrollment",{headers:{Authorization:`Bearer ${token}`}}); const payload=await response.json().catch(()=>({})); if(response.ok&&payload.academy){setIsAcademyLearner(true);setAcademyBrandName(payload.brandName||"Academy");setAcademyQuestions(Array.isArray(payload.questions)?payload.questions:[]);setAcademyPartnerInfo(payload.partner||null);return true;} } catch {} setIsAcademyLearner(false);setAcademyBrandName("");setAcademyQuestions([]);setAcademyPartnerInfo(null);return false;
  }
  async function recordAcademyEvent(event) {
    if(!isAcademyLearner||!auth.currentUser)return;try{const token=await auth.currentUser.getIdToken();await fetch("/api/educators/academy-events",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`},body:JSON.stringify(event)});}catch{}
  }
  async function loadAcademyManagement() {
    if(!auth.currentUser)return;setAcademyManageLoading(true);setAcademyManageStatus("");try{const token=await auth.currentUser.getIdToken();const [c,a,p]=await Promise.all([fetch("/api/educators/academy-codes",{headers:{Authorization:`Bearer ${token}`}}),fetch(`/api/educators/academy-analytics${academyAnalyticsFrom||academyAnalyticsTo?`?from=${encodeURIComponent(academyAnalyticsFrom)}&to=${encodeURIComponent(academyAnalyticsTo)}`:""}`,{headers:{Authorization:`Bearer ${token}`}}),fetch("/api/educators/academy-profile",{headers:{Authorization:`Bearer ${token}`}})]);const cp=await c.json().catch(()=>({}));const ap=await a.json().catch(()=>({}));const pp=await p.json().catch(()=>({}));if(!c.ok)throw new Error(cp.error||"Could not load academy codes.");if(!a.ok)throw new Error(ap.error||"Could not load academy analytics.");if(p.ok&&pp.partner){setAcademyPartnerLogo(pp.partner.partnerLogo||"");setAcademyPartnerName(pp.partner.partnerName||"");setAcademyPartnerDescription(pp.partner.partnerDescription||"");setAcademyPartnerCta(pp.partner.partnerCta||"Explore Partner");setAcademyPartnerUrl(pp.partner.partnerUrl||"");}if(p.ok){setEducatorAcademyName(pp.brandName||educatorBrandName||"Academy");setEducatorProfileName(auth.currentUser?.displayName||"");}setAcademyCodes(cp.codes||[]);setAcademyAnalytics(ap);}catch(e){setAcademyManageStatus(e.message||"Could not load academy management.");}finally{setAcademyManageLoading(false);}
  }
  function exportAcademyCsv(kind="learners") { const rows=kind==="learners"?(academyAnalytics?.learners||[]).map(l=>[l.name,l.email,l.joinedAt,l.passedStages,l.attempts||0,l.accuracy||0,l.timeSpentSeconds||0,l.lastActive||""]):(academyAnalytics?.stagePerformance||[]).map(s=>[s.stage,s.attempts,s.correct,s.accuracy,s.averageAttempts||"",s.averageTimeSeconds||""]);const headers=kind==="learners"?["Learner","Email","Joined","Stages Passed","Answer Attempts","Accuracy %","Time Spent (seconds)","Last Active"]:["Stage","Attempts","Correct","Accuracy %","Average Attempts","Average Time (seconds)"];const csv=[headers,...rows].map(r=>r.map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(",")).join("\r\n");const blob=new Blob([csv],{type:"text/csv;charset=utf-8;"});const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download=`realo-academy-${kind}.csv`;link.click();URL.revokeObjectURL(url);}
  async function saveEducatorProfileSettings(){if(!auth.currentUser)return;setEducatorProfileSaving(true);setAcademyManageStatus("");try{const cleanName=educatorProfileName.trim();const cleanAcademy=educatorAcademyName.trim();if(!cleanName)throw new Error("Enter your profile name.");if(!cleanAcademy)throw new Error("Enter your academy name.");await updateProfile(auth.currentUser,{displayName:cleanName});const token=await auth.currentUser.getIdToken();const r=await fetch("/api/educators/academy-profile",{method:"PATCH",headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`},body:JSON.stringify({brandName:cleanAcademy})});const q=await r.json().catch(()=>({}));if(!r.ok)throw new Error(q.error||"Could not save profile/settings.");setEducatorBrandName(q.brandName||cleanAcademy);setAcademyBrandName(q.brandName||cleanAcademy);setAcademyPartnerInfo(q.partner||null);setAcademyManageStatus("Profile and academy settings saved. Learner-facing partner panel refreshed on next sign-in/session refresh.");}catch(e){setAcademyManageStatus(e.message||"Could not save profile/settings.");}finally{setEducatorProfileSaving(false);}}
  async function toggleAcademyCode(codeId, enabled){if(!auth.currentUser)return;setAcademyManageLoading(true);try{const token=await auth.currentUser.getIdToken();const r=await fetch("/api/educators/academy-codes",{method:"PATCH",headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`},body:JSON.stringify({codeId,enabled})});const p=await r.json().catch(()=>({}));if(!r.ok)throw new Error(p.error||"Could not update code.");await loadAcademyManagement();setAcademyManageStatus(enabled?"Code re-enabled.":"Code revoked; new enrollments are blocked.");}catch(e){setAcademyManageStatus(e.message||"Could not update code.");}finally{setAcademyManageLoading(false);}}
  async function createAcademyEnrollmentCode(){if(!auth.currentUser)return;const customCode=academyCustomCodeDraft.trim().toUpperCase();if(!/^[A-Z0-9][A-Z0-9-]{3,31}$/.test(customCode)){setAcademyManageStatus("Create a code using 4–32 letters, numbers, or hyphens. It must begin with a letter or number.");return;}setAcademyManageLoading(true);try{const token=await auth.currentUser.getIdToken();const r=await fetch("/api/educators/academy-codes",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`},body:JSON.stringify({code:customCode})});const p=await r.json().catch(()=>({}));if(!r.ok)throw new Error(p.error||"Could not create enrollment code.");setAcademyNewCode(p.code);setAcademyCustomCodeDraft("");await loadAcademyManagement();setAcademyManageStatus("Your enrollment code was created. Share it privately with the intended learners.");}catch(e){setAcademyManageStatus(e.message||"Could not create code.");}finally{setAcademyManageLoading(false);}}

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
    if (authMode === "signup" && authFormPin !== authConfirmPin) {
      setAuthError("Your passwords do not match.");
      return;
    }

    setAuthLoading(true);
    setAuthError("");
    let signInSucceeded = false;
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
          createdAt: serverTimestamp(),
        });
        if (academyJoinCode.trim()) {
          const token = await cred.user.getIdToken();
          const enrollmentResponse = await fetch("/api/educators/academy-enrollment", { method:"POST", headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`}, body:JSON.stringify({code:academyJoinCode.trim()}) });
          const enrollmentPayload = await enrollmentResponse.json().catch(()=>({}));
          if (!enrollmentResponse.ok) throw new Error(enrollmentPayload.error || "Academy code was not accepted.");
          setIsAcademyLearner(true); setAcademyBrandName(enrollmentPayload.brandName||"Academy"); setAcademyQuestions(Array.isArray(enrollmentPayload.questions)?enrollmentPayload.questions:[]);
        } else { setIsAcademyLearner(false); setAcademyBrandName(""); setAcademyQuestions([]); }
        setAuthUser({
          uid: cred.user.uid,
          name: cleanName,
          email: emailClean,
        });
        setAvatarName(cleanName);
        if (companyManagementCode.trim()) {
          await requestCompanyManagementAccess(cred.user, companyManagementCode.trim());
          showToast("Company Management access activated.");
        } else {
          setScreen("game");
          showToast(`Welcome, ${cleanName}! Your full Realo career is ready.`);
        }
      } else {
        if (educatorCode.trim()) educatorSessionRef.current = true;
        const credential = await signInWithEmailAndPassword(auth, emailClean, authFormPin);
        signInSucceeded = true;
        if (companyManagementCode.trim()) {
          await requestCompanyManagementAccess(credential.user, companyManagementCode.trim());
          showToast("Company Management access activated.");
        } else if (educatorCode.trim()) {
          await redeemEducatorAccess(credential.user, educatorCode.trim());
          showToast("Educational administrator access activated.");
        } else {
          const managerAlreadyAuthorized = await loadCompanyManagementStatus(credential.user);
          if (!managerAlreadyAuthorized) {
            await loadAcademyMembership(credential.user);
            setIsEducationalAdmin(false);
            setScreen("game");
            showToast("Welcome back! Cloud progress loaded.");
          }
        }
      }
    } catch (err) {
      if ((educatorCode.trim() || companyManagementCode.trim()) && signInSucceeded) {
        educatorSessionRef.current = false;
        setIsEducationalAdmin(false);
        companyManagerSessionRef.current = false;
        companyManagementNavigationLockRef.current = false;
        setIsCompanyManager(false);
        setScreen("game");
        showToast(err.message || "The administrator code could not be redeemed. You are signed in as a regular Realo user.");
      } else if (authMode === "signup" && companyManagementCode.trim() && auth.currentUser?.email?.toLowerCase() === emailClean) {
        companyManagerSessionRef.current = false;
        companyManagementNavigationLockRef.current = false;
        setIsCompanyManager(false);
        setScreen("game");
        showToast(err.message || "Your account was created, but the Company Management code was not accepted. You are signed in as a regular Realo user.");
      } else if (educatorCode.trim()) {
        educatorSessionRef.current = false;
        setAuthError(mapFirebaseAuthError(err.code));
      } else {
        setAuthError(mapFirebaseAuthError(err.code));
      }
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleSignOut() {
    educatorSessionRef.current = false;
    companyManagerSessionRef.current = false;
    companyManagementNavigationLockRef.current = false;
    setIsCompanyManager(false);
    setIsEducationalAdmin(false);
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
    setShowBankTeller(false);
    setShowDictionaryDrawer(false);
    setScreen("auth");
    showToast("Signed out. Sign in anytime to continue.");
  }

  function handleSelectCareerPath(pathChoice) {
    setStartingPath(pathChoice);
    let nextCash = walletCash;
    let nextInjected = totalCapitalInjected;

    if (pathChoice === "investor" && walletCash < 1350) {
      setShowBankTeller(true);
      showToast("Path B selected! Use the Virtual Bank if you need more starting capital.");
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

  function handleWalletPlusClick() {
    setShowBankTeller(true);
  }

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
      `+$${amount.toLocaleString()} deposited from the Virtual Bank!`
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
    skipEducatorQuiz = false
  ) {
    if ((isEducationalAdmin || isAcademyLearner) && !skipEducatorQuiz && (isEducationalAdmin ? educatorQuestions : academyQuestions)?.[stageNum - 1]?.prompt) {
      academyQuizStartedAtRef.current = Date.now();
      setAcademyQuizAttempts(0);
      setEducatorStageQuiz({ stageNum, pathOverride, unlockedCap });
      setEducatorQuizChoice(null);
      setEducatorQuizFeedback("");
      setEducatorQuizPassed(false);
      return;
    }
    if (stageNum > unlockedCap) {
      showToast(`Pass Stage ${unlockedCap} first to unlock Stage ${stageNum}!`);
      return;
    }
    const deal = buildStage(stageNum, pathOverride);
    const educatorLocation = (isEducationalAdmin || isAcademyLearner) ? String((isEducationalAdmin ? educatorQuestions : academyQuestions)?.[stageNum - 1]?.environmentLocation || "").trim() : "";
    if (educatorLocation) deal.environmentLocation = educatorLocation;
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

  const shuffleChoices = (items, seed) => {
    const shuffled = [...items];
    let state = (Number(seed) || 1) >>> 0;
    const random = () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  };

  const diligenceOptions = useMemo(() => {
    const baseCost = activeDeal.safetyCard.checkCost;
    const fullCost = Math.round(baseCost * 1.8);
    const quickCost = baseCost;
    const escrowCost = Math.max(40, Math.round(baseCost * 0.45));
    const surveyorDiscount = hiredStaff.includes("surveyor") ? 10 : 0;

    const options = [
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
        tone: "brown",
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
    return shuffleChoices(options, activeDeal.stageNumber * 31 + 7).map((option, index) => ({
      ...option,
      letter: String.fromCharCode(65 + index),
    }));
  }, [activeDeal.stageNumber, activeDeal.safetyCard.checkCost, hiredStaff]);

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
    // Carry verified title proof forward as a logical prerequisite in later stages.
    if (opt.id === "full" || opt.id === "quick") setTitleProofAvailable(true);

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

  const currentRoundPrompts = useMemo(() => {
    const hasVerifiedProof = auditLevel === "full" || auditLevel === "quick";
    const canPresentTitleProof = hasVerifiedProof || titleProofAvailable;
    if (negotiationRound === 1) {
      return shuffleChoices([
        {
          id: "r1_proof",
          label: canPresentTitleProof
            ? "A. Present your verified audit & Title / C-of-O printout (+18 Trust)"
            : "A. Present Title / C-of-O proof (LOCKED — you did not verify it earlier)",
          locked: !canPresentTitleProof,
          delta: canPresentTitleProof ? 18 : -12,
          priceFactor: 1,
          userText: canPresentTitleProof
            ? "Here is our stamped registry audit and Title / C-of-O verification—every boundary and ownership record is confirmed."
            : "We do not have verified registry proof because we skipped the earlier check.",
          buyerReply: canPresentTitleProof
            ? "Impressive—seeing actual registry verification answers my first worry. However, what about price and hidden closing fees?"
            : "You do not have the title proof. That makes me very nervous about hidden claims!",
          badge: canPresentTitleProof
            ? "+18 Trust · Verified Proof"
            : "-12 Trust · Missing Proof",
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
      ], activeDeal.stageNumber * 100 + negotiationRound).map((choice, index, shuffled) => ({
        ...choice,
        label: `${String.fromCharCode(65 + index)}. ${choice.label.replace(/^[A-C]\.\s*/, "")}`,
      }));
    }

    if (negotiationRound === 2) {
      return shuffleChoices([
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
      ], activeDeal.stageNumber * 100 + negotiationRound).map((choice, index, shuffled) => ({
        ...choice,
        label: `${String.fromCharCode(65 + index)}. ${choice.label.replace(/^[A-C]\.\s*/, "")}`,
      }));
    }

    return shuffleChoices([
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
    ], activeDeal.stageNumber * 100 + negotiationRound).map((choice, index) => ({
      ...choice,
      label: `${String.fromCharCode(65 + index)}. ${choice.label.replace(/^[A-C]\.\s*/, "")}`,
    }));
  }, [negotiationRound, auditLevel, offerPrice, titleProofAvailable, activeDeal.stageNumber]);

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

      if (isAcademyLearner) recordAcademyEvent({ type: "stage_complete", stage: activeDeal.stageNumber });
      const spotlightPartner = REAL_ESTATE_PARTNERS[(activeDeal.stageNumber - 1) % REAL_ESTATE_PARTNERS.length];
      if (isAcademyLearner && (academyPartnerInfo?.partnerName || academyPartnerInfo?.partnerLogo || academyPartnerInfo?.brandImageUrl)) {
        setPartnerSpotlight({
          id: `academy-${activeDeal.stageNumber}`, name: academyPartnerInfo.partnerName || academyPartnerInfo.brandName || academyBrandName,
          tagline: `${academyBrandName} Partner`, summary: academyPartnerInfo.partnerDescription || "Explore this academy partner.",
          image: academyPartnerInfo.partnerLogo || academyPartnerInfo.brandImageUrl || spotlightPartner.image, website: academyPartnerInfo.partnerUrl || "",
          academyPartner: true, cta: academyPartnerInfo.partnerCta || "Explore Partner", completedStage: activeDeal.stageNumber,
        });
      } else setPartnerSpotlight({ ...spotlightPartner, completedStage: activeDeal.stageNumber });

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
      const replayPartner = REAL_ESTATE_PARTNERS[(activeDeal.stageNumber - 1) % REAL_ESTATE_PARTNERS.length];
      setPartnerSpotlight({ ...replayPartner, completedStage: activeDeal.stageNumber, promptType: "replay", replayStage: activeDeal.stageNumber });
      showToast("Goal missed—review the partner information before replaying this stage.");
    }
  }

  function handleDemoJumpTier() {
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
      return "bg-[#8B4513]/25 text-[#D4A373] border-[#A0522D]/40";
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
    <div className="h-[100dvh] w-full flex items-center justify-center overflow-hidden font-sans antialiased bg-[#0B1120] text-white">
      <div className="max-w-md w-full mx-auto h-[100dvh] md:h-[820px] md:max-h-[840px] md:rounded-[36px] shadow-2xl overflow-hidden flex flex-col relative bg-[#0F172A] text-white md:border md:border-white/10">
        {/* ============================================================== */}
        {/* SCREEN 0: WAIT FOR FIREBASE AUTH SESSION RESTORATION           */}
        {/* ============================================================== */}
        {screen === "loading" && (
          <div className="absolute inset-0 z-[60] flex flex-col items-center justify-center bg-[#0B1120] px-6 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#A0522D]/40 bg-[#8B4513]/20">
              <Icon name="building" className="h-7 w-7 text-[#D4A373]" />
            </div>
            <p className="text-lg font-extrabold tracking-tight text-white">Realo</p>
            <div className="mt-5 h-1.5 w-32 overflow-hidden rounded-full bg-white/10">
              <div className="h-full w-1/2 animate-pulse rounded-full bg-[#D4A373]" />
            </div>
            <p className="mt-3 text-xs text-slate-400">Restoring your account...</p>
          </div>
        )}

        {/* ============================================================== */}
        {/* SCREEN 1: 5-SLIDE SWIPEABLE STARTUP ONBOARDING                 */}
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
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#8B4513]/25 border border-[#A0522D]/40 text-[#D4A373]">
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
                            <span className="inline-block rounded-full bg-[#8B4513]/20 border border-[#A0522D]/35 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#D4A373]">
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
                                ? "bg-[#8B4513]/15 border-[#A0522D]/40"
                                : "bg-white/[0.03] border-white/10"
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                                  last
                                    ? "bg-[#8B4513]/25 text-[#D4A373]"
                                    : "bg-[#D4A373]/15 text-[#D4A373]"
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

                <div className="space-y-3 pt-2 text-center">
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
                        <Icon name="chevronLeft" className="w-3.5 h-3.5 text-[#D4A373]" />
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
                              ? "w-6 bg-[#A0522D]"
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
                        <Icon name="chevronRight" className="w-3.5 h-3.5 text-[#D4A373]" />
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
                      className="bg-transparent border-0 shadow-none px-4 py-1.5 text-base font-semibold tracking-wide text-[#D4A373] hover:text-[#E6CCB2] active:scale-95 transition"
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

              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 border border-white/10 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#D4A373]">
                Realo
              </span>
            </div>

            <div className="my-auto py-4 space-y-4">
              <AuthHeroIllustration mode={authMode} />

              <div className="space-y-1">
                <h1 className="text-2xl font-extrabold tracking-tight text-white">
                  {authMode === "signup"
                    ? "Create Your Account"
                    : "Welcome Back"}
                </h1>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Save your progress and access the full 30-stage journey with $2,500 virtual
                  cash.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-1 rounded-2xl bg-white/[0.04] border border-white/10 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("signup");
                    setAuthConfirmPin("");
                    setAuthError("");
                  }}
                  className={`rounded-xl py-2.5 text-xs font-extrabold transition ${
                    authMode === "signup"
                      ? "bg-gradient-to-r from-[#A0522D] to-[#6B3410] text-white shadow"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Sign Up
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("signin");
                    setAuthConfirmPin("");
                    setAuthError("");
                  }}
                  className={`rounded-xl py-2.5 text-xs font-extrabold transition ${
                    authMode === "signin"
                      ? "bg-gradient-to-r from-[#A0522D] to-[#6B3410] text-white shadow"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Sign In
                </button>
              </div>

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
                      className="mt-1 w-full rounded-xl bg-white/[0.05] border border-white/10 px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-[#D4A373]/50 focus:outline-none"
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
                    className="mt-1 w-full rounded-xl bg-white/[0.05] border border-white/10 px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-[#D4A373]/50 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Password
                  </label>
                  <div className="mt-1 flex items-center rounded-xl bg-white/[0.05] border border-white/10 pr-2 focus-within:border-[#D4A373]/50">
                    <input
                      type={showAuthPin ? "text" : "password"}
                      value={authFormPin}
                      onChange={(e) => setAuthFormPin(e.target.value)}
                      placeholder="At least 6 characters"
                      className="min-w-0 flex-1 bg-transparent px-3.5 py-2.5 text-xs tracking-widest text-white placeholder:text-slate-500 focus:outline-none"
                    />
                    <button type="button" onClick={() => setShowAuthPin((value) => !value)} className="px-2 py-1 text-[10px] font-bold text-[#D4A373]">{showAuthPin ? "Hide" : "Show"}</button>
                  </div>
                </div>

                {authMode === "signup" && (
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Confirm Password</label>
                    <div className="mt-1 flex items-center rounded-xl bg-white/[0.05] border border-white/10 pr-2 focus-within:border-[#D4A373]/50">
                      <input type={showAuthConfirmPin ? "text" : "password"} value={authConfirmPin} onChange={(e) => setAuthConfirmPin(e.target.value)} placeholder="Re-enter your password" className="min-w-0 flex-1 bg-transparent px-3.5 py-2.5 text-xs tracking-widest text-white placeholder:text-slate-500 focus:outline-none" />
                      <button type="button" onClick={() => setShowAuthConfirmPin((value) => !value)} className="px-2 py-1 text-[10px] font-bold text-[#D4A373]">{showAuthConfirmPin ? "Hide" : "Show"}</button>
                    </div>
                  </div>
                )}

                {authMode === "signup" && <div><label className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">Academy Enrollment Code (optional)</label><input type="text" value={academyJoinCode} onChange={(e)=>setAcademyJoinCode(e.target.value.toUpperCase())} placeholder="Enter code from your educator" className="mt-1 w-full rounded-xl bg-white/[0.05] border border-emerald-400/25 px-3.5 py-2.5 text-xs tracking-widest text-white placeholder:text-slate-500 focus:outline-none"/><p className="mt-1 text-[10px] text-slate-500">No code? You’ll join the standard Realo learning environment.</p></div>}
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-[#D4A373]">
                    Company Management Passcode (optional)
                  </label>
                  <div className="mt-1 flex items-center rounded-xl bg-white/[0.05] border border-[#D4A373]/30 pr-2 focus-within:border-[#D4A373]/50">
                    <input type={showCompanyManagementCode ? "text" : "password"} value={companyManagementCode} onChange={(e) => setCompanyManagementCode(e.target.value)} placeholder="Enter shared company management code" className="min-w-0 flex-1 bg-transparent px-3.5 py-2.5 text-xs tracking-widest text-white placeholder:text-slate-500 focus:outline-none" />
                    <button type="button" onClick={() => setShowCompanyManagementCode((value) => !value)} className="px-2 py-1 text-[10px] font-bold text-[#D4A373]">{showCompanyManagementCode ? "Hide" : "Show"}</button>
                  </div>
                  <p className="mt-1 text-[10px] text-slate-500">Leave empty for normal Realo access. Code holders can access and change the shared passcode.</p>
                </div>

                {authMode === "signin" && (
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-[#D4A373]">
                      Educational Administrator Code (optional)
                    </label>
                    <div className="mt-1 flex items-center rounded-xl bg-white/[0.05] border border-[#D4A373]/30 pr-2 focus-within:border-[#D4A373]/50">
                      <input type={showEducatorCode ? "text" : "password"} value={educatorCode} onChange={(e) => setEducatorCode(e.target.value)} placeholder="Enter your dedicated educator code" className="min-w-0 flex-1 bg-transparent px-3.5 py-2.5 text-xs tracking-widest text-white placeholder:text-slate-500 focus:outline-none" />
                      <button type="button" onClick={() => setShowEducatorCode((value) => !value)} className="px-2 py-1 text-[10px] font-bold text-[#D4A373]">{showEducatorCode ? "Hide" : "Show"}</button>
                    </div>
                    <p className="mt-1 text-[10px] text-slate-500">Regular sign-in stays unchanged when this field is empty.</p>
                  </div>
                )}

                {authError && (
                  <p className="rounded-xl bg-[#8B4513]/20 border border-[#A0522D]/40 px-3 py-2 text-[11px] font-semibold text-[#E6CCB2]">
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

        {screen === "companyManagement" && isCompanyManager && (
          <div className="absolute inset-0 z-50 flex flex-col overflow-y-auto bg-gradient-to-b from-[#0B1120] via-[#0D1628] to-[#0F172A] p-4 text-white">
            <div className="mx-auto w-full max-w-2xl space-y-4 pb-6">
              <header className="rounded-2xl border border-[#D4A373]/30 bg-[#111D30] p-4">
                <div className="mb-3 flex items-center justify-between gap-2"><span className="rounded-full border border-[#D4A373]/25 bg-[#D4A373]/10 px-3 py-1.5 text-[10px] font-extrabold text-[#D4A373]">Management Workspace</span><button type="button" onClick={() => { setScreen("game"); setActiveTab("home"); }} className="rounded-xl bg-[#D4A373] px-3 py-2 text-[10px] font-extrabold text-[#0B1120]">Switch to Realo Game</button></div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#D4A373]">Realo · Company Management</p>
                <h1 className="mt-1 text-xl font-extrabold">Management Dashboard</h1>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">Create and manage dedicated educator access codes, assign them to education brands, monitor educator accounts, and manage the shared company passcode.</p>
              </header>

              <section className="space-y-3 rounded-2xl border border-white/10 bg-[#111D30] p-4">
                <div><h2 className="text-sm font-extrabold">Create an Educator Code</h2><p className="mt-1 text-xs text-slate-400">Each code is unique, can be redeemed by one educator account, and is shown only once when created.</p></div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Education brand / organization</label>
                <input type="text" value={companyEducatorBrandName} onChange={(e) => setCompanyEducatorBrandName(e.target.value)} placeholder="e.g. Bright Future Academy" className="w-full rounded-xl border border-white/10 bg-[#0B1120] px-3 py-3 text-xs text-white outline-none focus:border-[#D4A373]/50" />
                <button type="button" onClick={createCompanyEducatorCode} disabled={companyEducatorLoading || !companyEducatorBrandName.trim()} className="w-full rounded-2xl bg-gradient-to-r from-[#D4A373] to-[#B77936] py-3.5 text-xs font-extrabold text-[#0B1120] disabled:opacity-50">{companyEducatorLoading ? "Working…" : "Generate Educator Code"}</button>
                {newlyGeneratedEducatorCode && <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3"><p className="mb-2 text-[10px] font-bold uppercase text-emerald-300">New code · Copy and deliver privately</p><p className="break-all font-mono text-xs text-white">{newlyGeneratedEducatorCode}</p><button type="button" onClick={() => { navigator.clipboard?.writeText(newlyGeneratedEducatorCode); setCompanyEducatorStatus("Code copied. Deliver it directly to the educator."); }} className="mt-2 rounded-lg border border-white/10 px-3 py-2 text-[10px] font-bold">Copy Code</button></div>}
              </section>

              <section className="space-y-3 rounded-2xl border border-white/10 bg-[#111D30] p-4">
                <div className="flex items-center justify-between gap-3"><h2 className="text-sm font-extrabold">Educator Codes & Assignments</h2><button type="button" onClick={loadCompanyEducatorManagement} disabled={companyEducatorLoading} className="rounded-lg border border-white/10 px-3 py-2 text-[10px] font-bold">Refresh</button></div>
                {companyEducatorLoading && <p className="text-xs text-slate-400">Loading educator records…</p>}
                {companyEducatorCodes.length === 0 && !companyEducatorLoading && <p className="text-xs text-slate-500">No educator codes have been created yet.</p>}
                <div className="space-y-2">{companyEducatorCodes.map((item) => <div key={item.codeId} className="rounded-xl border border-white/10 bg-[#0B1120] p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-xs font-bold text-white">{item.brandName}</p><p className="mt-1 text-[10px] text-slate-400">{item.usedByEmail ? `Assigned to ${item.usedByEmail}` : item.usedBy ? "Redeemed by an educator account" : "Not yet redeemed"}</p><p className="mt-1 text-[10px] text-slate-500">Status: {item.enabled ? "Active" : "Revoked"}</p></div><button type="button" onClick={() => setCompanyEducatorCodeEnabled(item.codeId, !item.enabled)} disabled={companyEducatorLoading} className="rounded-lg border border-[#D4A373]/30 px-3 py-2 text-[10px] font-bold text-[#D4A373]">{item.enabled ? "Revoke Code" : "Re-enable"}</button></div></div>)}</div>
              </section>

              <section className="space-y-3 rounded-2xl border border-white/10 bg-[#111D30] p-4">
                <div className="flex items-center justify-between gap-3"><h2 className="text-sm font-extrabold">Educator Accounts</h2><span className="text-[10px] text-slate-400">{companyEducatorAccounts.length} account(s)</span></div>
                {companyEducatorAccounts.length === 0 && <p className="text-xs text-slate-500">No educator accounts have redeemed a code yet.</p>}
                <div className="space-y-2">{companyEducatorAccounts.map((account) => <div key={account.uid} className="rounded-xl border border-white/10 bg-[#0B1120] p-3"><p className="text-xs font-bold text-white">{account.brandName || "Educational Account"}</p><p className="mt-1 text-[10px] text-slate-400">{account.email || account.uid}</p><p className="mt-1 text-[10px] text-slate-500">Access: {account.active ? "Active" : "Code revoked"}</p></div>)}</div>
              </section>

              <section className="space-y-3 rounded-2xl border border-white/10 bg-[#111D30] p-4">
                <div><h2 className="text-sm font-extrabold">Change Shared Management Passcode</h2><p className="mt-1 text-xs text-slate-400">At least 8 characters. Confirm it before saving. The current passcode is never displayed.</p></div>
                <div className="flex items-center rounded-xl border border-white/10 bg-[#0B1120] pr-2"><input type={showNewCompanyManagementCode ? "text" : "password"} value={newCompanyManagementCode} onChange={(e) => setNewCompanyManagementCode(e.target.value)} placeholder="New management passcode" minLength={8} className="min-w-0 flex-1 bg-transparent px-3 py-3 text-xs tracking-widest text-white outline-none focus:border-[#D4A373]/50" /><button type="button" onClick={() => setShowNewCompanyManagementCode((v) => !v)} className="px-2 py-1 text-[10px] font-bold text-[#D4A373]">{showNewCompanyManagementCode ? "Hide" : "Show"}</button></div>
                <div className="flex items-center rounded-xl border border-white/10 bg-[#0B1120] pr-2"><input type={showConfirmCompanyManagementCode ? "text" : "password"} value={confirmCompanyManagementCode} onChange={(e) => setConfirmCompanyManagementCode(e.target.value)} placeholder="Confirm new management passcode" minLength={8} className="min-w-0 flex-1 bg-transparent px-3 py-3 text-xs tracking-widest text-white outline-none focus:border-[#D4A373]/50" /><button type="button" onClick={() => setShowConfirmCompanyManagementCode((v) => !v)} className="px-2 py-1 text-[10px] font-bold text-[#D4A373]">{showConfirmCompanyManagementCode ? "Hide" : "Show"}</button></div>
                <button type="button" onClick={saveCompanyManagementCode} disabled={companyManagementLoading || newCompanyManagementCode.trim().length < 8 || newCompanyManagementCode !== confirmCompanyManagementCode} className="w-full rounded-2xl bg-gradient-to-r from-[#D4A373] to-[#B77936] py-3.5 text-xs font-extrabold text-[#0B1120] disabled:opacity-50">{companyManagementLoading ? "Changing passcode…" : "Change Management Passcode"}</button>
                {companyManagementStatus && <p className="rounded-xl border border-[#D4A373]/20 bg-[#D4A373]/10 px-3 py-2 text-xs text-[#E6CCB2]">{companyManagementStatus}</p>}
                {companyEducatorStatus && <p className="rounded-xl border border-[#D4A373]/20 bg-[#D4A373]/10 px-3 py-2 text-xs text-[#E6CCB2]">{companyEducatorStatus}</p>}
              </section>
              <button type="button" onClick={() => { setScreen("game"); setActiveTab("home"); }} className="w-full rounded-2xl border border-white/10 py-3 text-xs font-bold text-slate-200">Switch to Academy Game</button>
              <button type="button" onClick={handleSignOut} className="w-full py-2 text-xs font-bold text-slate-500">Sign Out</button>
            </div>
          </div>
        )}

        {screen === "educatorAdmin" && isEducationalAdmin && (
          <div className="absolute inset-0 z-50 flex flex-col overflow-y-auto bg-gradient-to-b from-[#0B1120] via-[#0D1628] to-[#0F172A] p-4 text-white">
            <div className="mx-auto w-full max-w-lg space-y-4 pb-6">
              <header className="rounded-2xl border border-[#D4A373]/30 bg-[#111D30] p-4">
                <div className="mb-3 flex items-center justify-between gap-2"><span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5 text-[10px] font-extrabold text-emerald-200">Educator Admin Workspace</span><button type="button" onClick={() => { setScreen("game"); setActiveTab("home"); }} className="rounded-xl bg-emerald-400 px-3 py-2 text-[10px] font-extrabold text-[#0B1120]">Switch to Academy Game</button></div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#D4A373]">Restricted Educational Admin</p>
                <h1 className="mt-1 text-xl font-extrabold">{educatorBrandName}</h1>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">Customize only the educational questions, answer choices, correct answer, explanation, and real-world property location for your 30 stages. Partner brands and advertisements are managed by Realo.</p>
                <div className="mt-3 grid grid-cols-2 gap-2"><button type="button" onClick={()=>{setEducatorAdminOverlay("preview");loadAcademyManagement();}} className="rounded-xl bg-emerald-500/15 border border-emerald-400/30 py-2.5 text-xs font-extrabold text-emerald-200">Preview Student Experience</button><button type="button" onClick={()=>{setEducatorAdminOverlay("profile");loadAcademyManagement();}} className="rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-extrabold text-white">Profile & Settings</button></div>
              </header>
              <section className="space-y-3 rounded-2xl border border-emerald-400/20 bg-[#111D30] p-4"><div><h2 className="text-sm font-extrabold text-emerald-200">Academy Learners & Analytics</h2><p className="mt-1 text-xs text-slate-400">Create enrollment codes and view activity, learner count, answer accuracy, and difficult questions for your academy only.</p></div><button type="button" onClick={loadAcademyManagement} disabled={academyManageLoading} className="w-full rounded-xl border border-emerald-400/30 py-2.5 text-xs font-bold text-emerald-200">{academyManageLoading?"Loading academy data…":"Refresh Analytics & Codes"}</button><div className="space-y-2"><label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Create your own learner enrollment code</label><input value={academyCustomCodeDraft} onChange={e=>setAcademyCustomCodeDraft(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ""))} maxLength={32} placeholder="e.g. REALO-CLASS-2027" className="w-full rounded-xl border border-white/10 bg-[#0B1120] px-3 py-2.5 font-mono text-xs text-white"/><p className="text-[10px] text-slate-500">Use 4–32 letters, numbers, or hyphens. You choose the code.</p><button type="button" onClick={createAcademyEnrollmentCode} disabled={academyManageLoading || !academyCustomCodeDraft.trim()} className="w-full rounded-xl bg-emerald-500/15 border border-emerald-400/30 py-2.5 text-xs font-extrabold text-emerald-200">Create Enrollment Code</button></div>{academyNewCode&&<div className="rounded-xl bg-[#0B1120] border border-emerald-400/20 p-3"><p className="text-[10px] uppercase text-emerald-300">New code · share privately</p><p className="mt-1 break-all font-mono text-sm text-white">{academyNewCode}</p><button type="button" onClick={()=>navigator.clipboard?.writeText(academyNewCode)} className="mt-2 rounded-lg border border-white/10 px-3 py-2 text-[10px] font-bold">Copy Code</button></div>}{academyManageStatus&&<p className="text-xs text-amber-200">{academyManageStatus}</p>}<div className="rounded-xl border border-white/10 bg-[#0B1120] p-3 space-y-2"><p className="text-xs font-bold text-white">Analytics Date Range</p><div className="grid grid-cols-2 gap-2"><input type="date" value={academyAnalyticsFrom} onChange={e=>setAcademyAnalyticsFrom(e.target.value)} className="rounded-lg bg-white/5 border border-white/10 px-2 py-2 text-xs text-white"/><input type="date" value={academyAnalyticsTo} onChange={e=>setAcademyAnalyticsTo(e.target.value)} className="rounded-lg bg-white/5 border border-white/10 px-2 py-2 text-xs text-white"/></div><button type="button" onClick={loadAcademyManagement} className="w-full rounded-lg border border-emerald-400/30 py-2 text-xs font-bold text-emerald-200">Apply Date Filter</button><div className="grid grid-cols-2 gap-2"><button type="button" onClick={()=>exportAcademyCsv("learners")} className="rounded-lg border border-white/10 py-2 text-xs text-white">Download Learner Records (Comma-Separated Values)</button><button type="button" onClick={()=>exportAcademyCsv("stages")} className="rounded-lg border border-white/10 py-2 text-xs text-white">Download Stage Results (Comma-Separated Values)</button></div></div>{academyCodes.length>0&&<div><p className="mb-2 text-xs font-bold text-white">Enrollment codes</p>{academyCodes.map(c=><div key={c.codeId} className="flex items-center justify-between gap-2 border-b border-white/5 py-2"><span className="text-[11px] text-slate-300">{c.brandName} · {c.enabled?"Active":"Revoked"}</span><button type="button" onClick={()=>toggleAcademyCode(c.codeId,!c.enabled)} className="rounded-lg border border-white/10 px-2 py-1 text-[10px] font-bold text-emerald-200">{c.enabled?"Revoke":"Enable"}</button></div>)}</div>}{academyAnalytics&&<div className="grid grid-cols-2 gap-2">{[["Enrolled learners",academyAnalytics.totalLearners],["Learners active today",academyAnalytics.dau??academyAnalytics.activeLearners],["Learners active in the last 7 days",academyAnalytics.wau??0],["Learners active in the last 30 days",academyAnalytics.mau??0],["Answer attempts",academyAnalytics.totalAnswerAttempts],["Overall accuracy",`${academyAnalytics.overallAccuracy}%`],["Stage completions",academyAnalytics.stageCompletions],["Learning-check passes",academyAnalytics.learningCheckPasses??0],["Completion rate",`${academyAnalytics.completionRate}%`],["Average answer attempts per learner",academyAnalytics.averageAttemptsPerLearner??0],["Average time spent per answer",`${academyAnalytics.averageTimePerAnswerSeconds??0} seconds`]].map(([label,value])=><div key={label} className="rounded-xl bg-[#0B1120] p-3"><p className="text-[10px] text-slate-400">{label}</p><p className="mt-1 text-lg font-extrabold text-white">{value}</p></div>)}</div>}{academyAnalytics?.stagePerformance?.length>0&&<div className="rounded-xl border border-white/10 bg-[#0B1120] p-3"><p className="mb-1 text-xs font-extrabold text-white">Stage-by-stage learning performance</p><p className="mb-3 text-[10px] leading-relaxed text-slate-400">Accuracy shows the share of answer attempts that were correct. A lower percentage and more failed answers indicate a stage that may need teaching review.</p>{academyAnalytics.stagePerformance.map(st=><div key={st.stage} className="border-b border-white/5 py-3 last:border-0"><div className="flex items-center justify-between gap-2"><span className="text-xs font-bold text-slate-200">Stage {st.stage}</span><strong className={`text-xs ${st.accuracy>=80?"text-emerald-300":st.accuracy>=60?"text-amber-300":"text-rose-300"}`}>{st.accuracy}% correct</strong></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className={`h-full rounded-full ${st.accuracy>=80?"bg-emerald-400":st.accuracy>=60?"bg-amber-400":"bg-rose-400"}`} style={{width:`${Math.max(0,Math.min(100,st.accuracy||0))}%`}}/></div><div className="mt-2 grid grid-cols-3 gap-2 text-[10px]"><span className="text-slate-400">Answer attempts <b className="block text-white">{st.attempts}</b></span><span className="text-slate-400">Correct answers <b className="block text-emerald-300">{st.correct}</b></span><span className="text-slate-400">Incorrect answers <b className="block text-rose-300">{st.failed}</b></span></div><p className="mt-1 text-[10px] text-slate-500">Average attempts: {st.averageAttempts||0} · Average answer time: {st.averageTimeSeconds||0} seconds</p></div>)}</div>}{academyAnalytics?.toughestQuestions?.length>0&&<div><p className="mb-2 text-xs font-bold text-white">Questions learners struggle with most</p>{academyAnalytics.toughestQuestions.map(q=><div key={q.questionId} className="flex justify-between gap-2 border-b border-white/5 py-2 text-[11px]"><span className="text-slate-300">Stage {q.stage}: {q.questionId}</span><strong className="text-rose-300">{q.failed} incorrect · {q.attempts} attempts · {q.attempts?Math.round(100*q.correct/q.attempts):0}% correct</strong></div>)}</div>}{academyAnalytics?.learners?.length>0&&<div><p className="mb-2 text-xs font-bold text-white">Learner records</p>{academyAnalytics.learners.slice(0,30).map(l=><div key={l.uid} className="flex justify-between gap-2 border-b border-white/5 py-2 text-[11px]"><span className="min-w-0 truncate text-slate-300">{l.name} · {l.email}</span><strong className="shrink-0 text-emerald-300">{l.passedStages}/30 · {l.accuracy||0}%</strong></div>)}</div>}{academyAnalytics?.dailyTrend?.length>0&&<div><p className="mb-2 text-xs font-bold text-white">Learning activity over time</p>{academyAnalytics.dailyTrend.slice(-14).map(t=><div key={t.date} className="grid grid-cols-4 gap-2 border-b border-white/5 py-2 text-[10px] text-slate-300"><span>{t.date}</span><span>{t.activeLearners} active learners</span><span>{t.attempts} answer attempts</span><span>{t.completions} learning passes</span></div>)}</div>}</section>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold">Stage {educatorQuestionIndex + 1} of 30</h2>
                <select value={educatorQuestionIndex} onChange={(e) => setEducatorQuestionIndex(Number(e.target.value))} className="rounded-xl border border-white/10 bg-[#17243A] px-3 py-2 text-xs text-white">{educatorQuestions.map((q, index) => <option key={index} value={index}>Stage {index + 1}</option>)}</select>
              </div>
              {(() => { const q = educatorQuestions[educatorQuestionIndex] || EDUCATOR_DEFAULT_QUESTIONS[educatorQuestionIndex]; const patch = (changes) => setEducatorQuestions((prev) => prev.map((item, index) => index === educatorQuestionIndex ? { ...item, ...changes } : item)); return (
                <section className="space-y-3 rounded-2xl border border-white/10 bg-[#111D30] p-4">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Property environment / real-world location</label>
                  <input value={q.environmentLocation || ""} onChange={(e) => patch({ environmentLocation: e.target.value })} placeholder="e.g. Dubai Marina, UAE · Accra, Ghana · Lekki, Lagos" maxLength={120} className="w-full rounded-xl border border-white/10 bg-[#0B1120] px-3 py-2.5 text-xs text-white outline-none focus:border-[#D4A373]/50" />
                  <p className="text-[10px] leading-relaxed text-slate-500">This location appears on the property scene and stage brief for this stage. Leave blank to use Realo’s default setting.</p>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Stage question</label>
                  <textarea rows={3} value={q.prompt} onChange={(e) => patch({ prompt: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#0B1120] p-3 text-xs text-white outline-none focus:border-[#D4A373]/50" />
                  {q.options.map((option, index) => <div key={index} className="space-y-1"><label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Option {String.fromCharCode(65 + index)} {q.correctIndex === index ? "· Correct answer" : ""}</label><input value={option} onChange={(e) => patch({ options: q.options.map((old, i) => i === index ? e.target.value : old) })} className="w-full rounded-xl border border-white/10 bg-[#0B1120] px-3 py-2.5 text-xs text-white outline-none focus:border-[#D4A373]/50" /></div>)}
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Correct answer</label>
                  <select value={q.correctIndex} onChange={(e) => patch({ correctIndex: Number(e.target.value) })} className="w-full rounded-xl border border-white/10 bg-[#0B1120] px-3 py-2.5 text-xs text-white">{q.options.map((_, index) => <option key={index} value={index}>Option {String.fromCharCode(65 + index)}</option>)}</select>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Educational explanation</label>
                  <textarea rows={3} value={q.explanation} onChange={(e) => patch({ explanation: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#0B1120] p-3 text-xs text-white outline-none focus:border-[#D4A373]/50" />
                  <div className="rounded-xl border border-[#D4A373]/20 bg-[#0B1120] p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-[#D4A373]">Preview</p><p className="mt-2 text-xs font-semibold">{q.prompt}</p>{q.options.map((option, index) => <p key={index} className={`mt-1 text-[11px] ${q.correctIndex === index ? "text-emerald-300" : "text-slate-300"}`}>{String.fromCharCode(65 + index)}. {option}</p>)}<p className="mt-2 text-[10px] text-slate-400">Explanation: {q.explanation}</p></div>
                </section>
              ); })()}
              {educatorStatus && <p className="rounded-xl border border-[#D4A373]/20 bg-[#D4A373]/10 px-3 py-2 text-xs text-[#E6CCB2]">{educatorStatus}</p>}
              <button type="button" onClick={saveEducatorQuestions} disabled={educatorSaving} className="w-full rounded-2xl bg-gradient-to-r from-[#D4A373] to-[#B77936] py-3.5 text-xs font-extrabold text-[#0B1120] disabled:opacity-50">{educatorSaving ? "Saving questions…" : "Save Stage Questions"}</button>
              <button type="button" onClick={() => { setScreen("game"); setActiveTab("home"); }} className="w-full rounded-2xl border border-white/10 py-3 text-xs font-bold text-slate-200">Return to Realo Game</button>
              <button type="button" onClick={handleSignOut} className="w-full py-2 text-xs font-bold text-slate-500">Sign Out</button>
            </div>
            {educatorAdminOverlay && <div className="absolute inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-[#050914]/95 p-4 backdrop-blur-md"><div className="my-auto w-full max-w-md space-y-4 rounded-3xl border border-emerald-400/25 bg-[#0B1120] p-5 shadow-2xl"><div className="flex items-center justify-between gap-3"><div><p className="text-[9px] font-extrabold uppercase tracking-[0.18em] text-emerald-300">Educator Workspace</p><h2 className="mt-1 text-lg font-extrabold text-white">{educatorAdminOverlay === "preview" ? "Student Experience Preview" : "Profile & Settings"}</h2></div><button type="button" onClick={()=>setEducatorAdminOverlay("")} className="rounded-xl border border-white/10 px-3 py-2 text-xs font-bold text-slate-300">Close</button></div>
              {educatorAdminOverlay === "preview" ? (() => { const q = educatorQuestions[educatorQuestionIndex] || EDUCATOR_DEFAULT_QUESTIONS[educatorQuestionIndex]; return <div className="space-y-3 rounded-[28px] border border-white/10 bg-[#080F1D] p-3 shadow-2xl"><div className="flex items-center justify-between rounded-2xl bg-[#111D30] px-4 py-3"><div><p className="text-[9px] font-black uppercase tracking-[0.2em] text-[#D4A373]">REALO · GAME PREVIEW</p><p className="mt-1 text-sm font-extrabold text-white">{educatorAcademyName || educatorBrandName}</p></div><span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-[10px] font-bold text-emerald-200">Stage {educatorQuestionIndex+1}/30</span></div><div className="rounded-2xl border border-[#D4A373]/25 bg-gradient-to-br from-[#142744] to-[#0D1728] p-4"><div className="mb-3 flex items-center justify-between"><span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-300">Property challenge</span><span className="text-[10px] font-bold text-slate-400">Learning check</span></div><div className="mb-3 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-[#D4A373] to-emerald-400" style={{width:`${((educatorQuestionIndex+1)/30)*100}%`}}/></div><p className="text-[10px] font-bold text-slate-400">{q.environmentLocation || "Real-world property environment"}</p><h3 className="mt-2 text-base font-extrabold leading-snug text-white">{q.prompt || "Your academy question will appear here."}</h3><div className="mt-4 space-y-2">{(q.options||[]).map((option,i)=><button key={i} type="button" onClick={()=>setEducatorPreviewChoice(i)} className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left text-xs font-semibold ${educatorPreviewChoice===i?"border-[#D4A373] bg-[#D4A373]/15 text-white":"border-white/10 bg-white/[0.03] text-slate-200"}`}><span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[10px] font-black ${educatorPreviewChoice===i?"bg-[#D4A373] text-[#0B1120]":"bg-white/10 text-slate-300"}`}>{String.fromCharCode(65+i)}</span><span>{option}</span></button>)}</div><button type="button" disabled={educatorPreviewChoice===null} onClick={()=>setEducatorPreviewChoice(null)} className="mt-4 w-full rounded-xl bg-gradient-to-r from-[#D4A373] to-[#B77936] py-3 text-xs font-black text-[#0B1120] disabled:opacity-40">Check Answer · Preview Only</button></div><div className="flex items-center justify-between gap-2 rounded-2xl bg-[#111D30] p-3"><button type="button" onClick={()=>{setEducatorQuestionIndex(i=>Math.max(0,i-1));setEducatorPreviewChoice(null);}} disabled={educatorQuestionIndex===0} className="rounded-xl border border-white/10 px-3 py-2 text-xs font-bold text-slate-200 disabled:opacity-30">Previous Stage</button><span className="text-[9px] text-slate-500">Progress is not saved</span><button type="button" onClick={()=>{setEducatorQuestionIndex(i=>Math.min(29,i+1));setEducatorPreviewChoice(null);}} disabled={educatorQuestionIndex===29} className="rounded-xl border border-white/10 px-3 py-2 text-xs font-bold text-slate-200 disabled:opacity-30">Next Stage</button></div><p className="text-center text-[10px] leading-relaxed text-slate-500">Preview uses the same Realo-style game cards, progress indicator, answer selection and action styling. It does not record learner activity.</p></div>; })() : <div className="space-y-3"><div className="rounded-xl border border-white/10 bg-white/[0.03] p-3"><p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Signed-in account</p><p className="mt-1 text-sm font-bold text-white">{auth.currentUser?.email || authUser?.email || "Account email unavailable"}</p></div><label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Profile name</label><input value={educatorProfileName} onChange={e=>setEducatorProfileName(e.target.value)} placeholder="Your name" className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs text-white"/><label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Academy name</label><input value={educatorAcademyName} onChange={e=>setEducatorAcademyName(e.target.value)} placeholder="Academy name" className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs text-white"/><p className="text-[10px] leading-relaxed text-slate-500">Update your profile name and academy display name. Academy partner advertisements are managed by Realo. Password changes remain managed through your sign-in account flow.</p><button type="button" onClick={saveEducatorProfileSettings} disabled={educatorProfileSaving} className="w-full rounded-xl bg-emerald-500 py-3 text-xs font-extrabold text-[#0B1120]">{educatorProfileSaving ? "Saving…" : "Save Profile & Settings"}</button>{academyManageStatus && <p className="text-xs text-amber-200">{academyManageStatus}</p>}</div>}
              </div></div>}
          </div>
        )}

        {screen === "game" && (isEducationalAdmin || isAcademyLearner) && educatorStageQuiz && (
          <div className="absolute inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-[#060911]/95 p-4 backdrop-blur-sm">
            <div className="my-auto w-full max-w-sm space-y-4 rounded-3xl border border-[#D4A373]/40 bg-[#0B1120] p-5 shadow-2xl">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#D4A373]">{isEducationalAdmin ? educatorBrandName : academyBrandName} · Learning Check</p>
              <h2 className="text-lg font-extrabold text-white">Stage {educatorStageQuiz.stageNum} Question</h2>
              <p className="text-sm font-semibold leading-relaxed text-slate-100">{(isEducationalAdmin ? educatorQuestions : academyQuestions)[educatorStageQuiz.stageNum - 1]?.prompt}</p>
              <div className="space-y-2">{((isEducationalAdmin ? educatorQuestions : academyQuestions)[educatorStageQuiz.stageNum - 1]?.options || []).map((option, index) => <button key={index} type="button" disabled={educatorQuizPassed} onClick={() => { setEducatorQuizChoice(index); setEducatorQuizFeedback(""); }} className={`w-full rounded-xl border px-3 py-3 text-left text-xs ${educatorQuizChoice === index ? "border-[#D4A373] bg-[#D4A373]/15 text-white" : "border-white/10 bg-white/[0.03] text-slate-300"}`}><strong className="mr-2 text-[#D4A373]">{String.fromCharCode(65 + index)}.</strong>{option}</button>)}</div>
              {educatorQuizFeedback && <div className={`rounded-xl border px-3 py-3 text-xs ${educatorQuizPassed ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200" : "border-rose-400/30 bg-rose-400/10 text-rose-200"}`}><p className="font-bold">{educatorQuizPassed ? "Correct!" : "Not quite. Try again."}</p><p className="mt-1">{educatorQuizFeedback}</p></div>}
              {!educatorQuizPassed ? <button type="button" disabled={educatorQuizChoice === null} onClick={() => { const q = (isEducationalAdmin ? educatorQuestions : academyQuestions)[educatorStageQuiz.stageNum - 1]; const isCorrect = educatorQuizChoice === Number(q.correctIndex); const nextAttempt=academyQuizAttempts+1; setAcademyQuizAttempts(nextAttempt); if(isAcademyLearner) recordAcademyEvent({type:"answer",stage:educatorStageQuiz.stageNum,questionId:`stage-${educatorStageQuiz.stageNum}`,correct:isCorrect,attempt:nextAttempt,elapsedSeconds:Math.round((Date.now()-academyQuizStartedAtRef.current)/1000)}); if(isCorrect&&isAcademyLearner) recordAcademyEvent({type:"quiz_pass",stage:educatorStageQuiz.stageNum}); setEducatorQuizPassed(isCorrect); setEducatorQuizFeedback(isCorrect ? (q.explanation || "Well done.") : "Review the options and select the correct answer."); }} className="w-full rounded-2xl bg-gradient-to-r from-[#D4A373] to-[#B77936] py-3 text-xs font-extrabold text-[#0B1120] disabled:opacity-40">Check Answer</button> : <button type="button" onClick={() => { const pending = educatorStageQuiz; setEducatorStageQuiz(null); openStage(pending.stageNum, pending.pathOverride, pending.unlockedCap, true); }} className="w-full rounded-2xl bg-gradient-to-r from-[#D4A373] to-[#B77936] py-3 text-xs font-extrabold text-[#0B1120]">Continue to Stage</button>}
              <button type="button" onClick={() => setEducatorStageQuiz(null)} className="w-full py-1 text-xs font-semibold text-slate-500">Cancel</button>
            </div>
          </div>
        )}

        {/* 5-SECOND FADE-IN DICTIONARY NOTIFICATION BANNER */}
        {screen === "game" && dictNoticeMounted && (
          <div
            className={`absolute top-3 left-3 right-3 z-50 rounded-2xl bg-[#0B1120]/95 border border-[#A0522D]/50 px-3.5 py-2.5 shadow-2xl transition-all duration-500 ${
              dictNoticeVisible
                ? "opacity-100 translate-y-0"
                : "opacity-0 -translate-y-2 pointer-events-none"
            }`}
          >
            <div className="flex items-start gap-2.5">
              <Icon
                name="book"
                className="w-4 h-4 text-[#D4A373] shrink-0 mt-0.5"
              />
              <p className="text-[11px] text-slate-100 leading-snug flex-1">
                <strong className="text-[#D4A373]">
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
        <main className="flex-1 min-h-0 overflow-y-auto pb-24 bg-[#0F172A] text-white">
          {/* ============================================================== */}
          {/* TAB 1: HOME — DUAL-PATH SELECTOR & 30-STAGE ROADMAP            */}
          {/* ============================================================== */}
          {activeTab === "home" && (
            <div className="flex flex-col">
              <AtmosphericHeader
                onOpenDictionary={handleOpenDictionary}
                unlockedTermsCount={unlockedDictionary.length}
                hasNewTerms={hasNewTerms}
                stageBadge={`Stage ${unlockedStage}/30`}
                greeting={`Hi, ${avatarName.split(" ")[0]}`}
                subtitle={`${currentTierObj.avatarTitle} · ${bracketTier} Bracket`}
              >
                <div className="bg-[#162238]/95 border border-white/10 text-white rounded-2xl p-4 shadow-lg">
                  <div className="flex items-center justify-between text-xs gap-1.5">
                    <span className="flex items-center gap-1.5 font-bold text-[#D4A373]">
                      <Icon name="wallet" className="w-3.5 h-3.5 text-[#A0522D]" />
                      {bracketTier.toUpperCase()} BRACKET
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-[#0B1120] border border-white/10 px-2.5 py-0.5 text-[10px] font-extrabold text-[#D4A373]">
                        {"FULL ACCESS"}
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
                              : "text-[#D4A373]"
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
                      className="flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold text-white shadow-md active:scale-95 transition bg-[#059669] hover:bg-[#047857]"
                    >
                      <Icon name="plus" className="w-3.5 h-3.5" />
                      {"Virtual Bank"}
                    </button>
                  </div>
                </div>
              </AtmosphericHeader>

              <div className="space-y-5 px-5 pt-2">
                <section className="relative overflow-hidden rounded-2xl border border-[#D4A373]/35 bg-gradient-to-br from-[#17243A] via-[#101B2E] to-[#0B1120] p-3.5 shadow-lg">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#D4A373]/15 text-[#D4A373]"><Icon name="book" className="h-4 w-4" /></span>
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#D4A373]">Wisdom for Your Wealth Journey</p>
                      <p className="text-[9px] font-semibold text-slate-500">Real estate finance & growth insights · Rotating</p>
                    </div>
                  </div>
                  <p key={growthTipIndex} className="mt-3 min-h-[3.5rem] text-sm font-semibold leading-relaxed text-white">“{REAL_ESTATE_GROWTH_TIPS[growthTipIndex].text}”</p>
                  <p className="mt-2 text-[10px] font-bold tracking-wide text-[#D4A373]">— {REAL_ESTATE_GROWTH_TIPS[growthTipIndex].source}</p>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <button type="button" aria-label="Previous motivational quote" onClick={() => setGrowthTipIndex((index) => (index - 1 + REAL_ESTATE_GROWTH_TIPS.length) % REAL_ESTATE_GROWTH_TIPS.length)} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white hover:bg-white/15 active:scale-95 transition"><Icon name="chevron-left" className="h-4 w-4" /></button>
                    <span className="text-[10px] font-semibold tabular-nums text-slate-400">{growthTipIndex + 1} / {REAL_ESTATE_GROWTH_TIPS.length}</span>
                    <button type="button" aria-label="Next motivational quote" onClick={() => setGrowthTipIndex((index) => (index + 1) % REAL_ESTATE_GROWTH_TIPS.length)} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white hover:bg-white/15 active:scale-95 transition"><Icon name="chevron-right" className="h-4 w-4" /></button>
                  </div>
                </section>

                {unlockedStage <= 5 && (
                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-white">
                        Choose Your Career Path
                      </h2>
                      <span className="text-[10px] font-semibold text-[#34D399]">
                        {"All 30 Stages · Both Paths"}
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
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#D4A373]">
                            Path A · Stage 1 Free
                          </span>
                          {startingPath === "hustler" && (
                            <Icon
                              name="check"
                              className="w-3.5 h-3.5 text-[#A0522D]"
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
                            Path B · Stage 1 Free
                          </span>
                          {startingPath === "investor" && (
                            <Icon
                              name="check"
                              className="w-3.5 h-3.5 text-[#A0522D]"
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

                {(() => {
                  const currentDeal = buildStage(unlockedStage, startingPath);
                  return (
                    <div className="rounded-2xl bg-[#162238] border border-white/10 p-4 space-y-3">
                      <PropertySceneSVG deal={currentDeal} compact />
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#34D399]">
                          {currentTierObj.unlockTag}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {`Stage ${unlockedStage} / 30`}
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
                        <>
                          <span>{`Play Stage ${unlockedStage}`}</span>
                          <Icon name="chevronRight" className="w-4 h-4" />
                        </>
                      </button>
                    </div>
                  );
                })()}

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
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#D4A373]">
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
                            const locked = num > unlockedStage;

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
                                    {st.isCommission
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
                        step <= cardStep ? "bg-[#A0522D]" : "bg-white/20"
                      }`}
                    />
                  ))}
                </div>
              </AtmosphericHeader>

              <div className="space-y-4 px-5 pt-2">
                <div className="rounded-2xl bg-[#0B1120]/90 border border-[#D4A373]/25 px-3.5 py-2.5 flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <Icon
                      name="sparkles"
                      className="w-4 h-4 text-[#D4A373] shrink-0 mt-0.5"
                    />
                    <p className="text-[11px] text-slate-100 leading-snug">
                      <strong className="text-[#D4A373]">Co-Pilot Tip:</strong>{" "}
                      {coPilotTip}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenDictionary}
                    className="shrink-0 rounded-lg bg-[#162238] border border-[#D4A373]/30 px-2.5 py-1 text-[10px] font-bold text-[#E6CCB2] hover:bg-[#1E2E4A]"
                  >
                    Terms
                  </button>
                </div>

                {/* CARD 1: DEAL BRIEF & MARKET SCAN */}
                {cardStep === 1 && (
                  <div className="rounded-2xl bg-[#162238] border border-white/10 p-4 space-y-3.5">
                    <PropertySceneSVG deal={activeDeal} />
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#D4A373]">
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
                      <p className="text-[10px] font-semibold text-[#D4A373] mt-0.5">
                        {activeDeal.regionTag}
                      </p>
                      {activeDeal.environmentLocation && <p className="mt-1 inline-flex rounded-full border border-sky-400/25 bg-sky-400/10 px-2 py-1 text-[10px] font-bold text-sky-200">Property Location: {activeDeal.environmentLocation}</p>}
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

                {/* CARD 2: HIGH-STAKES DUE DILIGENCE */}
                {cardStep === 2 && (
                  <>
                    {snatchedByRival ? (
                      <div className="rounded-2xl bg-[#8B4513]/20 border border-[#A0522D]/40 p-5 text-center space-y-3">
                        <Icon
                          name="flame"
                          className="mx-auto w-10 h-10 text-[#D4A373]"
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
                          onClick={() => { const replayPartner = REAL_ESTATE_PARTNERS[(activeDeal.stageNumber - 1) % REAL_ESTATE_PARTNERS.length]; setPartnerSpotlight({ ...replayPartner, completedStage: activeDeal.stageNumber, promptType: "replay", replayStage: activeDeal.stageNumber }); }}
                          className="w-full rounded-xl bg-[#8B4513] py-3 text-xs font-bold text-white"
                        >
                          {`Replay Stage ${activeDeal.stageNumber}`}
                        </button>
                      </div>
                    ) : (
                      <div className="rounded-2xl bg-[#162238] border border-white/10 p-4 space-y-3.5">
                        <DealStepVisualBanner step={2} />
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="flex items-center gap-1 font-bold text-[#D4A373]">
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
                                brown:
                                  "bg-[#D4A373]/10 border-[#D4A373]/30 hover:bg-[#D4A373]/20 text-white",
                                rose: "bg-[#8B4513]/15 border-[#A0522D]/35 hover:bg-[#8B4513]/25 text-white",
                              };
                              const badgeColors = {
                                emerald: "text-[#34D399]",
                                sky: "text-[#7DD3FC]",
                                brown: "text-[#D4A373]",
                                rose: "text-[#E6CCB2]",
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
                                  : "bg-[#8B4513]/20 text-[#E6CCB2]"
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

                {/* CARD 3: CAPITAL & STRUCTURE ALLOCATION */}
                {cardStep === 3 && (
                  <div className="rounded-2xl bg-[#162238] border border-white/10 p-4 space-y-3.5">
                    <DealStepVisualBanner step={3} />
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#D4A373]">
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
                        <span className="font-bold text-[#D4A373]">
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

                {/* CARD 4: 3-ROUND PROGRESSIVE BUYER TRUST NEGOTIATION */}
                {cardStep === 4 && (
                  <div className="space-y-3">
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
                              className="w-full accent-[#A0522D]"
                            />
                          </div>
                        )}
                    </div>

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
                            <p className="mt-1 text-[10px] font-semibold text-[#E6CCB2]">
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
                        onClick={() => { const replayPartner = REAL_ESTATE_PARTNERS[(activeDeal.stageNumber - 1) % REAL_ESTATE_PARTNERS.length]; setPartnerSpotlight({ ...replayPartner, completedStage: activeDeal.stageNumber, promptType: "replay", replayStage: activeDeal.stageNumber }); }}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#8B4513] py-3.5 text-sm font-extrabold text-white shadow-lg"
                      >
                        {`Buyer Walked Away · Replay Stage ${activeDeal.stageNumber}`}
                      </button>
                    ) : (
                      <div className="space-y-2">
                        {currentRoundPrompts.map((choice) => (
                          <button
                            key={choice.id}
                            type="button"
                            onClick={() => !choice.locked && handleProgressiveReply(choice)}
                            disabled={!!choice.locked}
                            title={choice.locked ? "Locked: you must have verified the Title / C-of-O in an earlier decision." : undefined}
                            className={`w-full rounded-xl border p-3 text-left text-xs font-semibold transition ${choice.locked ? "cursor-not-allowed border-rose-500/30 bg-[#101827] text-slate-500" : "bg-[#162238] border-white/10 text-white hover:bg-[#1E2E4A]"}`}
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
                            className="flex-1 rounded-xl bg-[#0B1120] border border-white/10 px-3 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-[#D4A373]/45 focus:outline-none"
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

                {/* CARD 5: DEAL SETTLEMENT & AUTOPSY */}
                {cardStep === 5 && report && (
                  <div className="space-y-4">
                    <div
                      className={`flex items-center justify-between rounded-2xl p-4 border ${
                        report.passed
                          ? "bg-[#162238] border-[#34D399]/30"
                          : "bg-[#8B4513]/20 border-[#A0522D]/40"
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
                                : "text-[#D4A373]"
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

                    {!report.passed && (
                      <div className="rounded-2xl border border-rose-400/40 bg-rose-950/35 p-4 space-y-2">
                        <h3 className="text-sm font-extrabold text-rose-200">Why You Failed</h3>
                        <p className="text-xs leading-relaxed text-slate-100">
                          Your net result was {report.netProfit >= 0 ? "+" : "-"}${Math.abs(report.netProfit).toLocaleString()},
                          while the required target was +${report.targetProfit.toLocaleString()}.
                          {report.netProfit < report.targetProfit
                            ? " The deal did not generate enough net profit to meet the stage goal. Review the due-diligence choice, allocation, operating costs, closing costs, and any hidden-trap penalty before replaying."
                            : " The stage goal was not met; review the deal outcome and the Key Lesson below before replaying."}
                        </p>
                      </div>
                    )}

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
                        ? activeDeal.stageNumber < 30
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
          {/* PARTNERS TAB — FEATURED BRAND & PARTNER SUMMARIES               */}
          {/* ============================================================== */}
          {activeTab === "partners" && (
            <div className="flex flex-col">
              <AtmosphericHeader
                onOpenDictionary={handleOpenDictionary}
                unlockedTermsCount={unlockedDictionary.length}
                hasNewTerms={hasNewTerms}
                stageBadge={`Stage ${unlockedStage}/30`}
                greeting="Real Estate Partners"
                subtitle="Discover trusted real estate brands and opportunities."
                compact
              />
              <div className="space-y-5 px-4 pt-3 pb-5">
                {isAcademyLearner && (academyPartnerInfo?.partnerName || academyPartnerInfo?.partnerLogo || academyPartnerInfo?.brandImageUrl) && <div className="overflow-hidden rounded-2xl border-2 border-emerald-400/35 bg-gradient-to-br from-[#12365D] to-[#0B1120] p-4 shadow-xl">{(academyPartnerInfo.partnerLogo || academyPartnerInfo.brandImageUrl) && <img src={academyPartnerInfo.partnerLogo || academyPartnerInfo.brandImageUrl} alt={`${academyPartnerInfo.partnerName || academyBrandName} brand`} className="mb-3 h-16 w-full max-w-full object-contain"/>}<p className="text-[9px] font-extrabold uppercase tracking-[0.18em] text-emerald-300">{academyBrandName} featured partner</p><h3 className="mt-1 text-sm font-extrabold text-white">{academyPartnerInfo.partnerName || academyPartnerInfo.brandName || academyBrandName}</h3><p className="mt-2 text-xs leading-relaxed text-slate-300">{academyPartnerInfo.partnerDescription || `Discover ${academyPartnerInfo.partnerName || academyBrandName} and its learning opportunities.`}</p>{academyPartnerInfo.partnerUrl && <button type="button" onClick={()=>window.open(academyPartnerInfo.partnerUrl,"_blank","noopener,noreferrer")} className="mt-3 w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-extrabold text-[#0B1120]">{academyPartnerInfo.partnerCta || "Explore Partner"}</button>}</div>}
                <div className="grid grid-cols-4 gap-2">
                  {[{ id: "all", label: "All" }, { id: "developer", label: "Developers" }, { id: "property", label: "Property" }, { id: "land", label: "Land" }].map((category) => (
                    <button key={category.id} type="button" onClick={() => setPartnerCategory(category.id)} className={`rounded-full border px-2 py-2 text-[10px] font-extrabold ${partnerCategory === category.id ? "border-amber-400 bg-amber-400 text-[#0B1120]" : "border-white/15 bg-[#102B50] text-slate-200"}`}>
                      {category.label}
                    </button>
                  ))}
                </div>
                {(!isAcademyLearner || !(academyPartnerInfo?.partnerName || academyPartnerInfo?.partnerLogo || academyPartnerInfo?.brandImageUrl)) && (partnerCategory === "all" || REAL_ESTATE_PARTNERS[0].category === partnerCategory) ? (
                <section className="overflow-hidden rounded-3xl border-2 border-[#D4A373] bg-[#0B1120] shadow-xl">
                  <div className="relative">
                    <img
                      src={REAL_ESTATE_PARTNERS[0].image}
                      alt={`${REAL_ESTATE_PARTNERS[0].name} featured property`}
                      className="h-48 w-full object-cover"
                      loading="lazy"
                    />
                    <div className="absolute left-3 top-3 rounded-full bg-gradient-to-r from-amber-400 to-[#D97706] px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wide text-[#0B1120] shadow">
                      ★ Top Featured Partner
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120] via-transparent to-transparent" />
                  </div>
                  <div className="space-y-3 p-4">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#D4A373]">
                        {REAL_ESTATE_PARTNERS[0].tagline}
                      </p>
                      <h2 className="mt-1 text-xl font-extrabold text-white">
                        {REAL_ESTATE_PARTNERS[0].name}
                      </h2>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                        {REAL_ESTATE_PARTNERS[0].summary}
                      </p>
                      <p className="mt-2 text-[11px] text-sky-200">
                        <Icon name="building" className="mr-1 inline h-3.5 w-3.5 text-amber-400" />
                        {REAL_ESTATE_PARTNERS[0].locations}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => window.open(REAL_ESTATE_PARTNERS[0].website, "_blank", "noopener,noreferrer")}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-[#D97706] py-3 text-sm font-extrabold text-[#0B1120] shadow hover:brightness-110"
                    >
                      <Icon name="external" className="h-4 w-4" />
                      Explore Partner
                    </button>
                  </div>
                </section>
                ) : null}

                <section className="space-y-3">
                  <h2 className="flex items-center gap-2 text-lg font-extrabold text-white">
                    <span className="h-6 w-1 rounded-full bg-[#D4A373]" />
                    More Partners
                  </h2>
                  {REAL_ESTATE_PARTNERS.slice(1).filter((partner) => partnerCategory === "all" || partner.category === partnerCategory).map((partner) => (
                    <article
                      key={partner.id}
                      className="overflow-hidden rounded-2xl border border-sky-700/80 bg-gradient-to-br from-[#102B50] to-[#0B1120] shadow-lg"
                    >
                      <div className="flex items-stretch">
                        <img
                          src={partner.image}
                          alt={`${partner.name} property`}
                          className="w-24 shrink-0 object-cover"
                          loading="lazy"
                        />
                        <div className="min-w-0 flex-1 p-3">
                          <h3 className="text-sm font-extrabold text-white">
                            {partner.name}
                          </h3>
                          <p className="mt-1 text-[11px] leading-relaxed text-slate-200">
                            {partner.summary}
                          </p>
                          <p className="mt-1.5 text-[10px] text-sky-200">
                            {partner.locations}
                          </p>
                          <button
                            type="button"
                            onClick={() => window.open(partner.website, "_blank", "noopener,noreferrer")}
                            className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-amber-400 px-3 py-1.5 text-[10px] font-extrabold text-amber-300 hover:bg-amber-400/10"
                          >
                            <Icon name="external" className="h-3 w-3" />
                            Partner
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </section>
                <p className="rounded-xl border border-white/10 bg-[#0B1120] p-3 text-[10px] leading-relaxed text-slate-400">
                  Partner listings are promotional. You choose whether to visit an external partner website.
                </p>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 3: AVATAR PROFILE, EVOLUTION GRID & TEAM                   */}
          {/* ============================================================== */}
          {activeTab === "profile" && (
            <div className="flex flex-col">
              <AtmosphericHeader
                onOpenDictionary={handleOpenDictionary}
                unlockedTermsCount={unlockedDictionary.length}
                hasNewTerms={hasNewTerms}
                stageBadge={`Tier ${currentTier}/6`}
                greeting="Avatar & Career"
                subtitle={`${currentTierObj.avatarTitle} · ${passedStages.length}/30 Deals Closed`}
                compact
              />

              <div className="space-y-4 px-5 pt-2">
                <div className="rounded-2xl bg-[#162238] border border-white/10 p-4 space-y-3.5">
                  <div className="flex items-center gap-3.5">
                    <EvolvingAvatarSVG tier={currentTier} size={92} />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="inline-block rounded-full bg-[#34D399]/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#34D399]">
                          {currentTierObj.avatarTitle}
                        </span>
                        <span className="rounded-md bg-[#0B1120] px-2 py-0.5 text-[10px] font-extrabold text-[#D4A373]">
                          {"FULL ACCESS"}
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

                  <div className="rounded-xl bg-[#0B1120]/90 border border-white/10 p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#D4A373]">
                        Realo Account · {bracketTier} Bracket
                      </p>
                      <p className="text-[11px] text-slate-300 truncate mt-0.5">
                        {authUser?.email || "player@realo.app"} · Progress Saved
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="flex shrink-0 items-center gap-1.5 rounded-xl bg-[#8B4513]/20 border border-[#A0522D]/40 px-3 py-1.5 text-[10px] font-extrabold text-[#E6CCB2] hover:bg-[#8B4513] hover:text-white transition"
                    >
                      <Icon name="logout" className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>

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

                  <div className="grid grid-cols-3 gap-2 text-center pt-1">
                    <div className="rounded-xl bg-[#0B1120] p-2.5">
                      <p className="text-[10px] text-slate-400">Net Growth</p>
                      <p
                        className={`text-xs font-extrabold ${
                          netGrowthPct >= 0
                            ? "text-[#34D399]"
                            : "text-[#D4A373]"
                        }`}
                      >
                        {netGrowthPct >= 0 ? "+" : ""}
                        {netGrowthPct}%
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#0B1120] p-2.5">
                      <p className="text-[10px] text-slate-400">Bracket</p>
                      <p className="text-xs font-extrabold text-[#D4A373]">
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
                    <span className="text-[10px] font-bold text-[#D4A373]">
                      {`Tier ${currentTier}/6`}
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
                              isUnlocked ? "text-[#34D399]" : "text-[#D4A373]"
                            }`}
                          >
                            {isUnlocked ? "Unlocked ✓" : "Future Goal"}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#D4A373] font-semibold">
                          {previewObj.unlockTag}
                        </p>
                        <p className="text-[11px] text-slate-300 leading-relaxed">
                          {previewObj.summary}
                        </p>
                      </div>
                    );
                  })()}
                </section>

                <section className="rounded-2xl bg-[#162238] border border-white/10 p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white">
                      Your Support Team
                    </h3>
                    <span className="text-[10px] font-bold text-[#D4A373]">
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
                      className="rounded-xl bg-[#0B1120] px-3 py-1.5 text-[11px] font-bold text-[#D4A373] hover:text-white"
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
        {/* ============================================================== */}
        {/* VIRTUAL BANK TELLER         */}
        {/* ============================================================== */}
        {showBankTeller && (
          <div className="absolute inset-0 z-50 flex items-end justify-center bg-[#060911]/85 backdrop-blur-md">
            <div className="w-full max-w-md rounded-t-[36px] bg-[#0B1120]/95 backdrop-blur-2xl border-t border-[#34D399]/30 p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#34D399]/15 px-2.5 py-0.5 text-[10px] font-extrabold text-[#34D399]">
                    {"Virtual Capital · Add Funds Anytime"}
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
                      {"ADD TO VIRTUAL WALLET"}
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
            <div className="w-full max-w-sm rounded-3xl bg-[#0B1120]/95 border border-[#D4A373]/30 p-5 space-y-4 shadow-2xl">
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
                <strong className="text-[#D4A373]">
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
                    setShowBankTeller(true);
                  }}
                  className="w-full rounded-xl bg-gradient-to-r from-[#A0522D] to-[#6B3410] py-3 text-xs font-extrabold text-white"
                >
                  {"Open Virtual Bank Teller"}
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
                <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#8B4513]/25 text-[#D4A373]">
                  <Icon name="book" className="w-3.5 h-3.5" />
                </span>
                <div>
                  <h4 className="text-sm font-extrabold text-white">
                    {activeTermPopup.term}
                  </h4>
                  <span className="text-[10px] font-semibold text-slate-400">
                    {`Stage Unlocked · Tier ${activeTermPopup.tier}`}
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
            <p className="text-[11px] text-[#E6CCB2]">
              <strong>Example:</strong> {activeTermPopup.example}
            </p>
            <div className="rounded-2xl bg-[#8B4513]/20 border border-[#A0522D]/30 px-3 py-2 text-[11px] text-[#E6CCB2]">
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
                  <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#8B4513]/25 border border-[#A0522D]/35 text-[#D4A373]">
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
                          ? "bg-gradient-to-r from-[#A0522D] to-[#6B3410] text-white"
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
                  className="w-full rounded-2xl bg-white/[0.05] border border-white/10 pl-10 pr-3.5 py-2.5 text-xs text-white placeholder:text-slate-400 focus:border-[#D4A373]/45 focus:outline-none"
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
                      <span className="rounded-full bg-[#8B4513]/25 border border-[#A0522D]/35 px-2.5 py-0.5 text-[9px] font-bold text-[#E6CCB2]">
                        {`Stage Unlocked · Tier ${item.tier}`}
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
                    <p className="text-[11px] text-[#E6CCB2]">
                      <strong>Example:</strong> {item.example}
                    </p>
                    <div className="rounded-xl bg-[#8B4513]/20 border border-[#A0522D]/25 px-3 py-2 text-[11px] text-[#E6CCB2]">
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
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#D4A373]">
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

        {partnerSpotlight && (
          <div className="absolute inset-0 z-[60] flex items-center justify-center bg-[#060911]/90 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm overflow-hidden rounded-3xl border-2 border-[#D4A373] bg-[#0B1120] shadow-2xl">
              <div className="relative">
                <img
                  src={partnerSpotlight.image}
                  alt={`${partnerSpotlight.name} featured property`}
                  className="h-44 w-full object-cover"
                />
                <span className="absolute left-3 top-3 rounded-full bg-amber-400 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wide text-[#0B1120]">
                  {partnerSpotlight.promptType === "replay" ? `Stage ${partnerSpotlight.replayStage} Replay · Partner Information` : `Stage ${partnerSpotlight.completedStage} Complete · Partner Information`}
                </span>
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120] to-transparent" />
              </div>
              <div className="space-y-3 p-5">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#D4A373]">
                  {partnerSpotlight.tagline}
                </p>
                <h2 className="text-xl font-extrabold text-white">
                  {partnerSpotlight.name}
                </h2>
                <p className="text-sm leading-relaxed text-slate-200">
                  {partnerSpotlight.summary}
                </p>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Take a moment to check out our partner.</p>
                <div className="grid grid-cols-1 gap-2 pt-1">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => { setPartnerSpotlight(null); setActiveTab("partners"); }}
                      className="rounded-2xl border border-amber-400 py-3 text-xs font-extrabold text-amber-300"
                    >
                      View More
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const prompt = partnerSpotlight.promptType;
                        const stage = partnerSpotlight.replayStage || partnerSpotlight.completedStage;
                        setPartnerSpotlight(null);
                        if (prompt === "replay") openStage(stage, startingPath, unlockedStage);
                      }}
                      className="rounded-2xl bg-gradient-to-r from-amber-400 to-[#D97706] py-3 text-xs font-extrabold text-[#0B1120]"
                    >
                      {partnerSpotlight.promptType === "replay" ? `Replay Stage ${partnerSpotlight.replayStage}` : partnerSpotlight.completedStage < 30 ? `Next Stage ${partnerSpotlight.completedStage + 1}` : "Continue"}
                    </button>
                  </div>
                  {partnerSpotlight.academyPartner && partnerSpotlight.website && (
                    <button type="button" onClick={() => { window.open(partnerSpotlight.website, "_blank", "noopener,noreferrer"); setPartnerSpotlight(null); }} className="w-full rounded-2xl bg-emerald-500 py-3 text-xs font-extrabold text-[#0B1120]">{partnerSpotlight.cta || "Explore Partner"}</button>
                  )}
                  {partnerSpotlight.promptType !== "replay" && (
                    <button type="button" onClick={() => setPartnerSpotlight(null)} className="w-full py-1 text-[10px] font-semibold text-slate-500">Dismiss</button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* PERMANENTLY FIXED 4-ICON BOTTOM NAVIGATION BAR                 */}
        {/* ============================================================== */}
        <nav className="shrink-0 z-30 flex items-stretch justify-between gap-1 border-t px-2 py-2.5 bg-[#0B1120] border-white/10 text-white">
          {[
            { id: "home", label: "Home", icon: "home" },
            { id: "deal", label: "Deal Room", icon: "building" },
            { id: "partners", label: "Partners", icon: "building" },
            { id: "profile", label: "Profile", icon: "user" },
            ...(isCompanyManager ? [{ id: "management", label: "Management", icon: "settings" }] : []),
            ...(isEducationalAdmin ? [{ id: "educatorAdmin", label: "Educator Admin", icon: "graduation-cap" }] : []),
          ].map(({ id, label, icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => { if (id === "management" && isCompanyManager) { setActiveTab("management"); setScreen("companyManagement"); return; } if (id === "educatorAdmin" && isEducationalAdmin) { setActiveTab("educatorAdmin"); setScreen("educatorAdmin"); return; } setActiveTab(id); }}
                aria-label={label}
                aria-current={active ? "page" : undefined}
                className={`relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A373]/70 ${
                  id === "management"
                    ? `${active ? "border border-[#D4A373]/60 bg-gradient-to-b from-[#D4A373]/20 to-[#D4A373]/5 shadow-[0_0_12px_rgba(212,163,115,0.10)]" : "border border-[#D4A373]/25 bg-[#D4A373]/[0.04]"}`
                    : active ? "bg-white/[0.06]" : "border border-transparent"
                }`}
              >
                {id === "management" && (
                  <span className="absolute -top-1 right-1 h-1.5 w-1.5 rounded-full bg-[#D4A373] shadow-[0_0_6px_rgba(212,163,115,0.65)]" />
                )}
                <Icon
                  name={icon}
                  className={`h-5 w-5 shrink-0 transition-colors ${id === "management" ? "drop-shadow-[0_0_4px_rgba(212,163,115,0.25)]" : ""}`}
                  style={{ color: id === "management" ? "#D4A373" : active ? "#A0522D" : "#94A3B8" }}
                />
                <span
                  className={`max-w-full truncate text-[9px] sm:text-[10px] font-bold leading-tight ${
                    id === "management" ? "text-[#D4A373] tracking-[0.01em]" : active ? "text-[#D4A373]" : "text-slate-400"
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
