// database.js - Data Source for Exchange Buddy

const ExchangeDatabase = {
  universities: [
    {
      id: "uc_berkeley",
      name: "University of California, Berkeley",
      country: "USA",
      location: "Berkeley, California",
      creditSystem: "Semester Credits",
      creditRatioDescription: "1 Semester Credit = 1.33 NUS MCs (Standard 3 Credit Course = 4 MCs / 4 Credit Course = 5 MCs)",
      convertCredits: (partnerCredits) => {
        // Standard NUS credit mapping rules for UC Berkeley:
        // 3 credits -> 4 MCs, 4 credits -> 5 MCs, 1:1.33 conversion
        return Math.round(partnerCredits * 1.33);
      },
      visaType: "USA (J-1 Exchange Visitor Visa)",
      googleSearchQuery: "US+J1+student+visa+application+Singapore+embassy"
    },
    {
      id: "ucl",
      name: "University College London",
      country: "UK",
      location: "London, United Kingdom",
      creditSystem: "UCL Credits / ECTS",
      creditRatioDescription: "15 UCL Credits = 7.5 ECTS = 4 NUS MCs (1 ECTS = 0.8 NUS MCs)",
      convertCredits: (partnerCredits) => {
        // If they enter UCL credits (typical module is 15 credits, which is 7.5 ECTS)
        // If value is >= 15, assume it is UCL Credits, else if small (e.g. 5, 7.5), assume ECTS
        if (partnerCredits >= 15) {
          return Math.round(partnerCredits * (4 / 15));
        } else {
          return Math.round(partnerCredits * 0.8);
        }
      },
      visaType: "UK (Student Visa)",
      googleSearchQuery: "UK+student+visa+application+CAS+Singapore"
    },
    {
      id: "snu",
      name: "Seoul National University",
      country: "South Korea",
      location: "Seoul, South Korea",
      creditSystem: "SNU Credits",
      creditRatioDescription: "1 SNU Credit = 1 NUS MC (1:1 ratio)",
      convertCredits: (partnerCredits) => {
        return partnerCredits; // 1:1
      },
      visaType: "South Korea (D-2-6 Exchange Student Visa)",
      googleSearchQuery: "South+Korea+D2-6+student+visa+Singapore+embassy"
    },
    {
      id: "utokyo",
      name: "University of Tokyo",
      country: "Japan",
      location: "Tokyo, Japan",
      creditSystem: "UTokyo Credits",
      creditRatioDescription: "1 UTokyo Credit = 2 NUS MCs (1:2 ratio)",
      convertCredits: (partnerCredits) => {
        return partnerCredits * 2;
      },
      visaType: "Japan (College Student Visa)",
      googleSearchQuery: "Japan+college+student+visa+COE+Singapore"
    },
    {
      id: "tum",
      name: "Technical University of Munich",
      country: "Germany",
      location: "Munich, Germany",
      creditSystem: "ECTS Credits",
      creditRatioDescription: "1 ECTS = 0.8 NUS MCs (Standard 5 ECTS = 4 MCs)",
      convertCredits: (partnerCredits) => {
        return Math.round(partnerCredits * 0.8);
      },
      visaType: "Germany (National Visa / Schengen Study)",
      googleSearchQuery: "Germany+student+visa+blocked+account+Fintiba+Singapore"
    },
    {
      id: "nthu",
      name: "National Tsing Hua University",
      country: "Taiwan",
      location: "Hsinchu, Taiwan",
      creditSystem: "Taiwan Credits",
      creditRatioDescription: "1 NTHU Credit = 1 NUS MC (1:1 ratio)",
      convertCredits: (partnerCredits) => {
        return partnerCredits; // 1:1 conversion
      },
      visaType: "Taiwan (Visitor Visa for Exchange Students)",
      googleSearchQuery: "Taiwan+visitor+visa+exchange+student+Singapore+TECO"
    }
  ],

  nusModules: [
    { code: "CS1010", title: "Programming Methodology", credits: 4, department: "Computer Science" },
    { code: "CS2030", title: "Programming Methodology II", credits: 4, department: "Computer Science" },
    { code: "CS2040", title: "Data Structures and Algorithms", credits: 4, department: "Computer Science" },
    { code: "CS2100", title: "Computer Organisation", credits: 4, department: "Computer Science" },
    { code: "CS2102", title: "Database Systems", credits: 4, department: "Computer Science" },
    { code: "CS2103T", title: "Software Engineering", credits: 4, department: "Computer Science" },
    { code: "CS3230", title: "Design and Analysis of Algorithms", credits: 4, department: "Computer Science" },
    { code: "CS3243", title: "Introduction to Artificial Intelligence", credits: 4, department: "Computer Science" },
    { code: "MA1521", title: "Calculus for Computing", credits: 4, department: "Mathematics" },
    { code: "MA1522", title: "Linear Algebra for Computing", credits: 4, department: "Mathematics" }
  ],

  preApprovedMappings: [
    // UC Berkeley
    {
      universityId: "uc_berkeley",
      partnerCode: "CS61A",
      partnerTitle: "Structure and Interpretation of Computer Programs",
      partnerCredits: 4,
      nusCode: "CS1010",
      nusTitle: "Programming Methodology",
      nusCredits: 5,
      mappingType: "Major Core",
      similarity: 95
    },
    {
      universityId: "uc_berkeley",
      partnerCode: "CS61B",
      partnerTitle: "Data Structures",
      partnerCredits: 4,
      nusCode: "CS2040",
      nusTitle: "Data Structures and Algorithms",
      nusCredits: 5,
      mappingType: "Major Core",
      similarity: 92
    },
    {
      universityId: "uc_berkeley",
      partnerCode: "CS61C",
      partnerTitle: "Machine Structures",
      partnerCredits: 4,
      nusCode: "CS2100",
      nusTitle: "Computer Organisation",
      nusCredits: 5,
      mappingType: "Major Core",
      similarity: 88
    },
    {
      universityId: "uc_berkeley",
      partnerCode: "CS170",
      partnerTitle: "Efficient Algorithms and Intractable Problems",
      partnerCredits: 4,
      nusCode: "CS3230",
      nusTitle: "Design and Analysis of Algorithms",
      nusCredits: 5,
      mappingType: "Major Core",
      similarity: 90
    },
    {
      universityId: "uc_berkeley",
      partnerCode: "CS186",
      partnerTitle: "Introduction to Database Systems",
      partnerCredits: 4,
      nusCode: "CS2102",
      nusTitle: "Database Systems",
      nusCredits: 5,
      mappingType: "Major Elective",
      similarity: 87
    },
    // UCL
    {
      universityId: "ucl",
      partnerCode: "COMP0002",
      partnerTitle: "Software Engineering",
      partnerCredits: 15,
      nusCode: "CS2103T",
      nusTitle: "Software Engineering",
      nusCredits: 4,
      mappingType: "Major Core",
      similarity: 94
    },
    {
      universityId: "ucl",
      partnerCode: "COMP0005",
      partnerTitle: "Algorithms",
      partnerCredits: 15,
      nusCode: "CS2040",
      nusTitle: "Data Structures and Algorithms",
      nusCredits: 4,
      mappingType: "Major Core",
      similarity: 89
    },
    {
      universityId: "ucl",
      partnerCode: "COMP0023",
      partnerTitle: "Database and Information Management Systems",
      partnerCredits: 15,
      nusCode: "CS2102",
      nusTitle: "Database Systems",
      nusCredits: 4,
      mappingType: "Major Elective",
      similarity: 91
    },
    // SNU
    {
      universityId: "snu",
      partnerCode: "M1522.000900",
      partnerTitle: "Data Structures",
      partnerCredits: 3,
      nusCode: "CS2040",
      nusTitle: "Data Structures and Algorithms",
      nusCredits: 3,
      mappingType: "Major Core",
      similarity: 90
    },
    {
      universityId: "snu",
      partnerCode: "4190.310",
      partnerTitle: "Database Systems",
      partnerCredits: 3,
      nusCode: "CS2102",
      nusTitle: "Database Systems",
      nusCredits: 3,
      mappingType: "Major Elective",
      similarity: 88
    },
    {
      universityId: "snu",
      partnerCode: "4190.203",
      partnerTitle: "Software Engineering",
      partnerCredits: 3,
      nusCode: "CS2103T",
      nusTitle: "Software Engineering",
      nusCredits: 3,
      mappingType: "Major Core",
      similarity: 93
    },
    // UTokyo
    {
      universityId: "utokyo",
      partnerCode: "EE3410",
      partnerTitle: "Algorithms and Data Structures",
      partnerCredits: 2,
      nusCode: "CS2040",
      nusTitle: "Data Structures and Algorithms",
      nusCredits: 4,
      mappingType: "Major Core",
      similarity: 89
    },
    {
      universityId: "utokyo",
      partnerCode: "EE3420",
      partnerTitle: "Database Systems",
      partnerCredits: 2,
      nusCode: "CS2102",
      nusTitle: "Database Systems",
      nusCredits: 4,
      mappingType: "Major Elective",
      similarity: 86
    },
    // TUM
    {
      universityId: "tum",
      partnerCode: "IN0007",
      partnerTitle: "Fundamentals of Algorithms and Data Structures",
      partnerCredits: 5,
      nusCode: "CS2040",
      nusTitle: "Data Structures and Algorithms",
      nusCredits: 4,
      mappingType: "Major Core",
      similarity: 91
    },
    {
      universityId: "tum",
      partnerCode: "IN0008",
      partnerTitle: "Fundamentals of Databases",
      partnerCredits: 5,
      nusCode: "CS2102",
      nusTitle: "Database Systems",
      nusCredits: 4,
      mappingType: "Major Elective",
      similarity: 93
    },
    {
      universityId: "tum",
      partnerCode: "IN0006",
      partnerTitle: "Introduction to Software Engineering",
      partnerCredits: 5,
      nusCode: "CS2103T",
      nusTitle: "Software Engineering",
      nusCredits: 4,
      mappingType: "Major Core",
      similarity: 92
    },
    {
      universityId: "nthu",
      partnerCode: "CS 3120",
      partnerTitle: "Introduction to Algorithms",
      partnerCredits: 3,
      nusCode: "CS3230",
      nusTitle: "Design and Analysis of Algorithms",
      nusCredits: 4,
      mappingType: "Major Core",
      similarity: 90
    },
    {
      universityId: "nthu",
      partnerCode: "CS 4411",
      partnerTitle: "Database Management Systems",
      partnerCredits: 3,
      nusCode: "CS2102",
      nusTitle: "Database Systems",
      nusCredits: 4,
      mappingType: "Major Core",
      similarity: 92
    }
  ],

  visaTemplates: {
    USA: {
      timelineMonths: 3,
      checklist: [
        { id: "v1", text: "Receive Host University Admission Letter & DS-2019 Form", completed: false },
        { id: "v2", text: "Pay SEVIS I-901 Fee ($220 USD) & print receipt", completed: false },
        { id: "v3", text: "Complete DS-160 Online Nonimmigrant Visa Application Form", completed: false },
        { id: "v4", text: "Create profile on US Visa Scheduling Portal & pay MRV Application Fee ($185 USD)", completed: false },
        { id: "v5", text: "Schedule Biometric appointment & Embassy Interview appointment in Singapore", completed: false },
        { id: "v6", text: "Gather required physical documents (Passport, DS-2019, Financial Proof, Photo)", completed: false },
        { id: "v7", text: "Attend interview at US Embassy Singapore (Napier Road)", completed: false },
        { id: "v8", text: "Retrieve passport with J-1 Visa stamp within 3-5 working days", completed: false }
      ]
    },
    UK: {
      timelineMonths: 3,
      checklist: [
        { id: "v1", text: "Receive official Confirmation of Acceptance for Studies (CAS) from Host University", completed: false },
        { id: "v2", text: "Prepare financial evidence (bank statements showing funds held for 28 consecutive days)", completed: false },
        { id: "v3", text: "Fill online UK Student Visa application form", completed: false },
        { id: "v4", text: "Pay Immigration Health Surcharge (IHS) fee online", completed: false },
        { id: "v5", text: "Pay UK Student Visa Application Fee", completed: false },
        { id: "v6", text: "Book biometric appointment at UK Visa Application Centre (VFS Global, Anson Road, Singapore)", completed: false },
        { id: "v7", text: "Upload scanned copies of required documents to VFS portal", completed: false },
        { id: "v8", text: "Attend VFS appointment for biometric scan (fingerprints + photo)", completed: false },
        { id: "v9", text: "Receive decision email and collect passport with entry vignette", completed: false }
      ]
    },
    "South Korea": {
      timelineMonths: 1.5,
      checklist: [
        { id: "v1", text: "Get Certificate of Admission (CoA) and Business Registration Certificate from Korean Uni", completed: false },
        { id: "v2", text: "Prepare financial proof (Singapore bank statement showing balance >= SGD $15,000 to $20,000 depending on school)", completed: false },
        { id: "v3", text: "Complete Visa Application Form with 1 passport-sized photo (white background)", completed: false },
        { id: "v4", text: "Prepare academic certificates / NUS enrollment letters (in English)", completed: false },
        { id: "v5", text: "Visit Embassy of the Republic of Korea in Singapore (Belgravia/Newton area) during morning walk-in submission hours", completed: false },
        { id: "v6", text: "Pay Visa Application Fee in cash (approx. SGD $80 - $120 for single entry)", completed: false },
        { id: "v7", text: "Track application online on the Korea Visa Portal website", completed: false },
        { id: "v8", text: "Download and print digital Visa Grant Notice once approved (passports are returned on submission or not kept)", completed: false }
      ]
    },
    Japan: {
      timelineMonths: 4,
      checklist: [
        { id: "v1", text: "Submit Certificate of Eligibility (COE) application documents to Japanese Host University", completed: false },
        { id: "v2", text: "Wait for COE to be processed by Immigration Services Agency of Japan (takes 2-3 months)", completed: false },
        { id: "v3", text: "Receive original physical COE or Electronic COE by post/email from Japan", completed: false },
        { id: "v4", text: "Fill up Japan Visa Application Form with glued passport photo", completed: false },
        { id: "v5", text: "Book submission appointment at Japan Visa Application Centre (VFS Global Singapore)", completed: false },
        { id: "v6", text: "Submit passport, COE, application form, and letter of acceptance", completed: false },
        { id: "v7", text: "Pay VFS service fee & visa fee", completed: false },
        { id: "v8", text: "Collect passport with College Student Visa printed inside (takes ~5 working days)", completed: false }
      ]
    },
    Germany: {
      timelineMonths: 2.5,
      checklist: [
        { id: "v1", text: "Receive Admission Letter (Zulassungsbescheid) from German Host University", completed: false },
        { id: "v2", text: "Open a Blocked Bank Account (Sperrkonto) via official providers (Fintiba, Expatrio, Coracle)", completed: false },
        { id: "v3", text: "Transfer required living costs (approx. €934/month, total ~€5,604 for 1 semester) to Blocked Account", completed: false },
        { id: "v4", text: "Obtain Blocked Account Confirmation Letter (Sperrbestätigung)", completed: false },
        { id: "v5", text: "Get health insurance certificate valid in Germany (travel health insurance or student public health insurance)", completed: false },
        { id: "v6", text: "Book National Visa Appointment online at the German Embassy Singapore website (slots open 12 weeks ahead)", completed: false },
        { id: "v7", text: "Prepare 2 copies of visa application forms, declarations, passport, letters, and biometric photos", completed: false },
        { id: "v8", text: "Attend visa interview at German Embassy Singapore (Raffles Place) and pay fee (€75, payable in SGD)", completed: false },
        { id: "v9", text: "Collect passport with Schengen D-Visa label printed inside", completed: false }
      ]
    },
    Taiwan: {
      timelineMonths: 2.0,
      checklist: [
        { id: "v1", text: "Receive official Acceptance Letter from NTHU", completed: false },
        { id: "v2", text: "Prepare financial proof & Enrollment Letter from NUS", completed: false },
        { id: "v3", text: "Complete online Taiwan Visa Application Form on BOCA website", completed: false },
        { id: "v4", text: "Gather physical documents (Acceptance letter, photos, passport)", completed: false },
        { id: "v5", text: "Book submission appointment at Taipei Representative Office in Singapore (MTower)", completed: false },
        { id: "v6", text: "Submit documents in person at Taipei Representative Office", completed: false },
        { id: "v7", text: "Pay Visa Application Fee in cash (approx. SGD $65 - $130)", completed: false },
        { id: "v8", text: "Collect passport with approved Taiwan Visitor Visa stamp (takes ~3-5 working days)", completed: false }
      ]
    }
  },

  culturalGuides: {
    USA: {
      greeting: "Hello, Hi, or Hey are standard. A firm handshake and eye contact are expected in professional settings.",
      etiquette: [
        "Tipping is mandatory: Leave 15% to 20% for table service, taxi drivers, and bartenders.",
        "Sales tax is NOT included in the listed price of items; it is added at the cash register.",
        "Pedestrians have right of way at crosswalks, but look out for traffic. Use jaywalking crossing zones.",
        "Small talk is highly common: Cashiers and strangers will ask 'How are you today?' but a brief 'Good, how are you?' is standard."
      ],
      transport: "Except for cities like New York, San Francisco, or Boston, public transit can be limited. Host universities usually offer free campus shuttle bus systems. Get Amtrak or student bus vouchers (FlixBus, Greyhound) for inter-city travel.",
      survival: [
        "Emergency number: 911.",
        "US mobile networks use different frequency bands; verify your phone's compatibility.",
        "Get a student bank account with Chase, Bank of America, or Wells Fargo for fee-free transactions.",
        "Always carry government ID (passport or state ID) as checking age (21+) for entry to venues is strict."
      ]
    },
    UK: {
      greeting: "Hi, Hello, or a simple 'Alright?' are standard. Shaking hands is normal upon first meeting.",
      etiquette: [
        "Queueing (lining up) is a sacred social rule. Never cut a queue.",
        "Saying 'Please', 'Thank you', and 'Sorry' is frequent and expected.",
        "Pub culture is central. Standard practice is buying drinks in 'rounds' for the group.",
        "In escalators (especially London Tube), stand on the right side, keep left clear for walking."
      ],
      transport: "Highly accessible. Get a 16-25 Railcard for 1/3 off train tickets nationwide. In London, link your Railcard to an Oyster Card at a tube station to save on off-peak underground travel. Tap with contactless cards.",
      survival: [
        "Emergency number: 999 or 112.",
        "Buy a 'Tesco Meal Deal' (sandwich + snack + drink for ~£3-4) for a quick budget lunch.",
        "Register with a local GP (General Practitioner) via the NHS surcharge you paid during visa application.",
        "Always carry an umbrella or water-resistant jacket; weather changes rapidly."
      ]
    },
    "South Korea": {
      greeting: "Annyeonghaseyo (안녕하세요) with a polite bow. Use both hands to shake hands when initiated by an elder.",
      etiquette: [
        "Take off your shoes when entering homes, temple halls, and traditional restaurants.",
        "Use both hands when giving or receiving objects (money, cards, drinks, gifts) as a sign of respect.",
        "Wait for the eldest person at the table to start eating before you begin your meal.",
        "Do not leave chopsticks sticking straight up in a bowl of rice (it resembles a funeral ritual)."
      ],
      transport: "Extremely efficient. Purchase a T-Money card at any convenience store. It works on all subways, buses, and taxis nationwide. Transfer discounts are automatic if tapped within 30 minutes. Use Naver Map or KakaoMap instead of Google Maps (which has limited navigation in Korea).",
      survival: [
        "Emergency numbers: 112 (Police), 119 (Fire/Ambulance), 1339 (Medical Help with English translation).",
        "Daiso is the go-to shop for cheap housing supplies, while Olive Young is the ultimate health/beauty store.",
        "Food delivery apps (Yogiyo, Baemin) are popular, but require a local phone number or Korean credit card. Shuttle App works with English and foreign cards.",
        "Garbage sorting (recycling, food waste, general waste) is strictly regulated and requires custom district bags."
      ]
    },
    Japan: {
      greeting: "Konnichiwa (こんにちは) with a bow. Bowing deeper shows more respect. Avoid handshakes unless initiated.",
      etiquette: [
        "Tipping is strictly not practiced and can be seen as confusing or insulting. Leave no change.",
        "Do not eat or drink while walking on the street. Consume snacks near vending machines or store fronts.",
        "Escalator rules: Stand on the left in Tokyo; stand on the right in Osaka. Watch others to follow local flow.",
        "Keep trash in your bag; public trash bins are extremely rare due to safety policies."
      ],
      transport: "Punctual and extensive. Buy a Suica or Pasmo card (or add a digital card to Apple/Google Wallet) for seamless transit tap-ins. Download the Japan Travel by NAVITIME app. JR Pass is useful if planning bullet train trips, but calculate costs beforehand.",
      survival: [
        "Emergency numbers: 110 (Police), 119 (Fire/Ambulance).",
        "Convenience stores (Konbini: 7-Eleven, Lawson, FamilyMart) are exceptional for high-quality, budget-friendly meals, ATM cash withdrawals, and ticketing services.",
        "Japan is still moderately cash-heavy, particularly in temples, local restaurants, and older shops. Keep physical coins.",
        "Download Google Translate and its offline language packs to read menus/signs using camera translation."
      ]
    },
    Germany: {
      greeting: "Guten Tag or Hallo. A firm handshake with eye contact is standard. In southern regions like Bavaria, 'Servus' or 'Grüß Gott' is common.",
      etiquette: [
        "Quiet Hours (Ruhezeit) are legally enforced, especially on Sundays and between 10 PM to 6 AM. No loud noises (drilling, vacuuming, laundry).",
        "Sundays are rest days; almost all shops, pharmacies, and supermarkets are closed. Plan grocery shopping on Saturdays.",
        "Be strictly on time. Arriving even 5 minutes late to meetings, appointments, or classes is considered rude.",
        "Direct communication is valued. Germans prefer honesty over sugarcoated feedback."
      ],
      transport: "Purchase the Deutschland-Ticket (D-Ticket) if staying for multiple months. For €49/month, it grants unlimited travel on all local public transit (trams, buses, subways) and regional trains across Germany (excludes high-speed ICE/IC trains). Download the DB Navigator app.",
      survival: [
        "Emergency numbers: 110 (Police), 112 (Fire/Ambulance).",
        "Participate in the Pfand system: Bottles/cans have a deposit (8c to 25c). Return them to supermarket reverse vending machines to get your deposit refund.",
        "Cash is widely used in small bakeries, cafes, and kiosks. Look for 'Nur Bargeld' (Cash Only) signs.",
        "Tap water (Leitungswasser) is perfectly safe to drink. In restaurants, you must pay for water; specify 'Stilles Wasser' (still) or 'Sprudel' (sparkling)."
      ]
    },
    Taiwan: {
      greeting: "Ni Hao (Hello) is standard. A polite nod or slight bow is common, and business cards are exchanged with both hands.",
      etiquette: [
        "Never stick your chopsticks vertically into a bowl of rice; it resembles incense sticks used for the deceased.",
        "Always stand on the right side of the escalator, keeping the left side clear for people walking.",
        "Eating or drinking is strictly prohibited inside the MRT stations and trains.",
        "Garbage trucks play classical music (like Fur Elise). You must bring your trash out to throw it directly into the truck."
      ],
      transport: "Extremely convenient. Get an EasyCard (Yo-Yo Card) for public transit (MRT, buses, YouBike) and convenience stores. The MRT (metro) is fast and clean, and Taiwan High Speed Rail (THSR) connects the west coast quickly.",
      survival: [
        "Emergency numbers: 110 (Police), 119 (Fire/Ambulance).",
        "Keep your receipt (Unified Invoice)! Every receipt has lottery numbers, and winning numbers are drawn every two months.",
        "Convenience stores (7-Eleven, FamilyMart) are hubs: you can print documents, pay bills, buy tickets, and send packages there.",
        "Taiwan is prone to earthquakes and typhoons. Familiarize yourself with campus evacuation policies."
      ]
    }
  }
};

// Export to window object for browser access
if (typeof window !== "undefined") {
  window.ExchangeDatabase = ExchangeDatabase;
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = ExchangeDatabase;
}
