// Graft demo data — a made-up firm. Everything lives in memory (and this browser), nothing is sent anywhere.
(function () {
  var D0 = new Date(); D0.setHours(0, 0, 0, 0);
  function day(n) { var d = new Date(D0); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
  function at(n, hm) { return day(n) + "T" + hm; }

  var G = {
    biz: { name: "Valley Spark & Heat", town: "Barry, Vale of Glamorgan", phone: "01446 000 123", email: "hello@valleyspark.example", vat: true, labour_rate: 55, markup: 20 },
    depts: [
      { id: "elec", name: "Electrical", col: "#f59e0b" },
      { id: "heat", name: "Plumbing & heating", col: "#3b82f6" },
      { id: "build", name: "Building", col: "#10b981" }
    ],
    team: [
      { id: "u1", name: "Gareth Morgan", role: "owner", dept: null, title: "Owner", phone: "07700 900101", tickets: [] },
      { id: "u2", name: "Sian Price", role: "manager", dept: "heat", title: "Heating manager", phone: "07700 900102", tickets: [{ n: "Gas Safe", exp: day(210) }] },
      { id: "u3", name: "Bethan Lloyd", role: "office", dept: null, title: "Office & accounts", phone: "07700 900103", tickets: [] },
      { id: "u4", name: "Rhys Evans", role: "engineer", dept: "elec", title: "Electrician", phone: "07700 900104", van: "v1", skills: ["elec"], tickets: [{ n: "18th Edition", exp: day(400) }, { n: "ECS card", exp: day(22) }] },
      { id: "u5", name: "Tom Hughes", role: "engineer", dept: "heat", title: "Gas engineer", phone: "07700 900105", van: "v2", skills: ["heat", "gas"], tickets: [{ n: "Gas Safe", exp: day(160) }, { n: "Unvented", exp: day(-3) }] },
      { id: "u6", name: "Dai Jenkins", role: "engineer", dept: "build", title: "Builder", phone: "07700 900106", van: "v3", skills: ["build"], tickets: [{ n: "CSCS", exp: day(600) }] },
      { id: "u7", name: "Ffion Rees", role: "engineer", dept: "elec", title: "Apprentice electrician", phone: "07700 900107", van: "v1", skills: ["elec"], tickets: [{ n: "CSCS", exp: day(300) }] }
    ],
    vans: [
      { id: "v1", reg: "CK72 VSH", name: "Van 1", driver: "u4", src: "tracker", mot: day(95), service: day(40), miles: 48211, today: 23, mpg: 38 },
      { id: "v2", reg: "CK21 HTH", name: "Van 2", driver: "u5", src: "phone", mot: day(12), service: day(180), miles: 71904, today: 41, mpg: 34 },
      { id: "v3", reg: "WN19 BLD", name: "Van 3", driver: "u6", src: "tracker", mot: day(220), service: day(-6), miles: 102330, today: 12, mpg: 29 }
    ],
    customers: [
      { id: "c1", name: "Mrs Anne Davies", phone: "07700 900201", email: "anne@example.com", addr: "14 Romilly Road, Barry CF62 6AZ", type: "Home", notes: "Small dog, very friendly. Park on drive.", assets: [{ n: "Boiler: Worcester Greenstar 30i", d: "Fitted 2019 in the kitchen cupboard. Last serviced by us in March.", warranty: day(400) }, { n: "Consumer unit", d: "Hager 10-way, RCBOs. EICR passed 2023." }] },
      { id: "c2", name: "Seaview Lettings", phone: "01446 000 555", email: "jobs@seaview.example", addr: "Office: 3 Vere Street, Barry CF63 2HX", type: "Landlord", notes: "24 properties. Send certificates to compliance@." },
      { id: "c3", name: "Mr Owen Thomas", phone: "07700 900203", email: "owen@example.com", addr: "7 Porthkerry Road, Rhoose CF62 3HE", type: "Home", notes: "" },
      { id: "c4", name: "The Old Bakery Café", phone: "01446 000 777", email: "hi@oldbakery.example", addr: "22 High Street, Barry CF62 7EA", type: "Business", notes: "Only before 9am or after 4pm." },
      { id: "c5", name: "Mrs Carys Walsh", phone: "07700 900205", email: "carys@example.com", addr: "31 Lakeside, Barry CF62 5SS", type: "Home", notes: "", assets: [{ n: "Boiler: Baxi 600 Combi", d: "Fitted 2012. Quoted for a new Worcester (Q223).", warranty: day(-40) }] },
      { id: "c6", name: "Dinas Powys Rugby Club", phone: "029 2000 0888", email: "sec@dprfc.example", addr: "Murch Field, Dinas Powys CF64 4QE", type: "Business", notes: "Key holder: Alan 07700 900299", assets: [{ n: "Main distribution board", d: "Plant room behind the bar. 3-phase supply." }] }
    ],
    jobs: [
      { id: "J1041", cust: "c1", dept: "heat", title: "Annual boiler service", type: "Service", who: "u5", start: at(0, "08:30"), mins: 60, status: "done", value: 85, gas: true,
        mats: [{ n: "Boiler service kit", q: 1, cost: 12, from: "van" }], kit: ["Flue gas analyser", "Manometer"], cert: "Boiler service" },
      { id: "J1042", cust: "c2", dept: "elec", title: "EICR – 12 Plymouth Road (flat 2)", type: "Certificate", who: "u4", start: at(0, "09:00"), mins: 180, status: "progress", value: 160,
        mats: [{ n: "Blanking plates", q: 2, cost: 1.2, from: "van" }], kit: ["Multifunction tester", "Socket tester", "Lock-off kit"], cert: "EICR" },
      { id: "J1043", cust: "c4", dept: "elec", title: "Replace emergency lighting", type: "Install", who: "u7", start: at(0, "07:00"), mins: 120, status: "done", value: 420,
        mats: [{ n: "LED emergency bulkhead 3hr", q: 6, cost: 24.5, from: "order" }, { n: "3-core 1.5mm cable (m)", q: 20, cost: 0.62, from: "van" }], kit: ["Ladders 3m", "SDS drill"], cert: "Minor works" },
      { id: "J1044", cust: "c3", dept: "build", title: "Kitchen wall knock-through", type: "Building", who: "u6", start: at(0, "08:00"), mins: 480, status: "progress", value: 2350,
        mats: [{ n: "Steel lintel 2.4m", q: 1, cost: 145, from: "order" }, { n: "Acrows", q: 4, cost: 0, from: "yard" }, { n: "Plasterboard 12.5mm", q: 6, cost: 9.4, from: "order" }], kit: ["Acrow props x4", "Dust sheets", "Skip booked"], cert: null },
      { id: "J1045", cust: "c5", dept: "heat", title: "Leaking radiator valve", type: "Repair", who: "u5", start: at(0, "11:00"), mins: 60, status: "booked", value: 95,
        mats: [{ n: "TRV valve set 15mm", q: 1, cost: 14.8, from: "van" }], kit: ["Pipe freezer"], cert: null },
      { id: "J1046", cust: "c6", dept: "elec", title: "Floodlight not working", type: "Repair", who: null, start: at(0, "14:00"), mins: 120, status: "booked", value: 180,
        mats: [], kit: ["Cherry picker (hire)", "Multifunction tester"], cert: null },
      { id: "J1047", cust: "c2", dept: "heat", title: "Gas safety check – 4 Broad Street", type: "Certificate", who: null, start: at(0, "15:00"), mins: 45, status: "booked", value: 65, gas: true,
        mats: [], kit: ["Flue gas analyser", "Manometer"], cert: "Gas safety (CP12)" },
      { id: "J1048", cust: "c1", dept: "elec", title: "Extra double socket in lounge", type: "Install", who: "u4", start: at(0, "14:00"), mins: 90, status: "booked", value: 140,
        mats: [{ n: "Double socket white", q: 1, cost: 4.2, from: "van" }, { n: "2.5mm T&E (m)", q: 8, cost: 0.95, from: "van" }, { n: "Back box 35mm", q: 1, cost: 0.8, from: "van" }], kit: ["SDS drill", "Multifunction tester"], cert: "Minor works" },
      { id: "J1049", cust: "c4", dept: "heat", title: "Fit new water heater", type: "Install", who: "u5", start: at(1, "08:00"), mins: 240, status: "booked", value: 690,
        mats: [{ n: "Undersink water heater 10L", q: 1, cost: 210, from: "order" }], kit: ["Pipe freezer", "Press-fit tool"], cert: null },
      { id: "J1050", cust: "c2", dept: "elec", title: "EICR – 9 Holton Road", type: "Certificate", who: "u4", start: at(1, "09:00"), mins: 180, status: "booked", value: 160, mats: [], kit: ["Multifunction tester"], cert: "EICR" },
      { id: "J1051", cust: "c3", dept: "build", title: "Make good & plaster", type: "Building", who: "u6", start: at(2, "08:00"), mins: 480, status: "booked", value: 650, mats: [{ n: "Multi-finish 25kg", q: 3, cost: 9.9, from: "order" }], kit: ["Mixing paddle", "Hawk & trowel"], cert: null },
      { id: "J1039", cust: "c5", dept: "elec", title: "Consumer unit upgrade", type: "Install", who: "u4", start: at(-2, "08:00"), mins: 420, status: "invoiced", value: 780, mats: [{ n: "Consumer unit 10-way RCBO", q: 1, cost: 238, from: "order" }], kit: ["Multifunction tester"], cert: "EIC" },
      { id: "J1036", cust: "c6", dept: "heat", title: "Clubhouse shower mixer", type: "Repair", who: "u5", start: at(-6, "10:00"), mins: 120, status: "paid", value: 240, mats: [], kit: [], cert: null }
    ],
    enquiries: [
      { id: "E301", name: "Lowri Bevan", phone: "07700 900311", addr: "Sully", dept: "elec", text: "Need an EV charger fitted on the drive. Tesla Model 3.", at: at(-0.2, "21:14"), photos: 2 },
      { id: "E302", name: "Mark Ellis", phone: "07700 900312", addr: "Barry Island", dept: "heat", urgent: true, text: "No heating or hot water since last night – boiler showing F1.", at: at(0, "06:52"), photos: 1 }
    ],
    quotes: [
      { id: "Q220", cust: "c1", title: "Bathroom: new shower & extractor", dept: "heat", status: "sent", opts: [{ n: "Good", d: "Electric shower and a standard extractor fan", t: 720 }, { n: "Better", d: "Thermostatic bar shower and a timer fan", t: 1012, rec: true }, { n: "Best", d: "Rainfall mixer shower, humidity-sensing fan and new tiling around the shower", t: 1490 }], sent: day(-3), lines: [{ d: "Labour – plumber (1.5 days)", q: 12, p: 55 }, { d: "Thermostatic bar shower", q: 1, p: 189 }, { d: "Extractor fan + timer", q: 1, p: 68 }, { d: "Electrical connection", q: 1, p: 95 }] },
      { id: "Q221", cust: "c4", title: "Rewire café kitchen", dept: "elec", status: "accepted", sent: day(-8), lines: [{ d: "Labour – 2 electricians (3 days)", q: 48, p: 55 }, { d: "Cable, containment & fittings", q: 1, p: 860 }, { d: "Testing & EIC", q: 1, p: 120 }] },
      { id: "Q222", cust: "c3", title: "Garden room base", dept: "build", status: "draft", sent: null, lines: [{ d: "Labour (3 days, 2 people)", q: 48, p: 38 }, { d: "Concrete & mesh", q: 1, p: 540 }] },
      { id: "Q223", cust: "c5", title: "Combi boiler swap (Worcester 4000)", dept: "heat", status: "sent", sent: day(-1), lines: [{ d: "Worcester Bosch 4000 30kW + 10yr warranty", q: 1, p: 1650 }, { d: "Labour – 1 day", q: 8, p: 55 }, { d: "Flush, filter & controls", q: 1, p: 290 }] },
      { id: "Q219", cust: "c6", title: "Clubhouse floodlight upgrade", dept: "elec", status: "accepted", sent: day(-16), lines: [{ d: "LED floodlights x6", q: 6, p: 210 }, { d: "Labour & access tower", q: 1, p: 980 }] },
      { id: "Q217", cust: "c3", title: "Loft conversion wiring", dept: "elec", status: "declined", sent: day(-21), lines: [{ d: "First & second fix", q: 1, p: 2400 }] }
    ],
    invoices: [
      { id: "INV-2087", cust: "c5", job: "J1039", amount: 936, issued: day(-2), due: day(12), status: "sent" },
      { id: "INV-2085", cust: "c6", job: "J1036", amount: 288, issued: day(-6), due: day(8), status: "paid", paid: day(-1) },
      { id: "INV-2079", cust: "c2", job: null, amount: 1530, issued: day(-38), due: day(-8), status: "overdue", chased: 1 },
      { id: "INV-2081", cust: "c4", job: null, amount: 420, issued: day(-20), due: day(-5), status: "overdue", chased: 0 },
      { id: "INV-2084", cust: "c1", job: null, amount: 102, issued: day(-9), due: day(5), status: "paid", paid: day(-7) }
    ],
    certs: [
      { id: "CP-5521", type: "Gas safety (CP12)", cust: "c2", site: "4 Broad Street", issued: day(-352), due: day(13), by: "u5" },
      { id: "EICR-311", type: "EICR", cust: "c2", site: "12 Plymouth Road (flat 1)", issued: day(-1800), due: day(25), by: "u4", result: "Satisfactory" },
      { id: "BS-902", type: "Boiler service", cust: "c3", site: "7 Porthkerry Road", issued: day(-340), due: day(25), by: "u5" },
      { id: "EIC-118", type: "EIC", cust: "c5", site: "31 Lakeside", issued: day(-2), due: day(3650), by: "u4" },
      { id: "MW-640", type: "Minor works", cust: "c4", site: "22 High Street", issued: day(0), due: null, by: "u7" }
    ],
    stock: [
      { n: "2.5mm T&E (m)", where: "v1", q: 34, min: 25, cost: 0.95 },
      { n: "Double socket white", where: "v1", q: 3, min: 5, cost: 4.2 },
      { n: "Back box 35mm", where: "v1", q: 12, min: 6, cost: 0.8 },
      { n: "TRV valve set 15mm", where: "v2", q: 2, min: 4, cost: 14.8 },
      { n: "Boiler service kit", where: "v2", q: 6, min: 3, cost: 12 },
      { n: "15mm copper (3m)", where: "v2", q: 9, min: 6, cost: 11.5 },
      { n: "Multi-finish 25kg", where: "yard", q: 14, min: 6, cost: 9.9 },
      { n: "Acrow props", where: "yard", q: 8, min: 4, cost: 0 }
    ],

    plans: [
      { id: "p1", name: "Boiler care", price: 9, per: "a month", count: 26, col: "#3b82f6", includes: ["Annual boiler service", "Gas safety check", "10% off repairs", "Priority call-outs"] },
      { id: "p2", name: "Landlord compliance", price: 15, per: "a property a month", count: 41, col: "#f59e0b", includes: ["Gas safety (CP12) every year", "EICR every 5 years", "Smoke & CO alarm checks", "Certificates sent to you and the tenants"] },
      { id: "p3", name: "Home care", price: 19, per: "a month", count: 12, col: "#10b981", includes: ["Boiler service", "Electrical safety check", "Free call-outs", "15% off all work"] }
    ],
    members: [
      { cust: "c1", plan: "p1", since: day(-340), next: day(25) }, { cust: "c3", plan: "p3", since: day(-120), next: day(60) },
      { cust: "c2", plan: "p2", since: day(-700), next: day(13), qty: 24 }, { cust: "c5", plan: "p1", since: day(-30), next: day(335) }
    ],
    notices: [
      { job: "J1039", kind: "Part P (building regs)", what: "Consumer unit upgrade, 31 Lakeside", done: day(-2), due: day(28), status: "todo" },
      { job: "J1043", kind: "Part P (building regs)", what: "Emergency lighting, 22 High Street", done: day(0), due: day(30), status: "na", why: "Commercial premises – not notifiable" },
      { job: "J1034", kind: "Gas Safe install notification", what: "Boiler swap, 9 Holton Road", done: day(-12), due: day(18), status: "done" }
    ],
    project: { job: "J1044",
      stages: [{ n: "Deposit", pct: 25, status: "paid" }, { n: "Steel in, wall out", pct: 35, status: "due" }, { n: "Making good & plaster", pct: 30, status: "later" }, { n: "Snagging & handover (retention)", pct: 10, status: "later" }],
      vars: [{ d: "Extra double socket on the new wall", amt: 85, status: "approved" }, { d: "Move radiator 600mm to the left", amt: 240, status: "waiting" }],
      snags: [{ d: "Touch up paint above the lintel", done: false }, { d: "Refit skirting by the door", done: true }, { d: "Clean out dust from kitchen cupboards", done: false }] },
    properties: [
      { cust: "c2", addr: "4 Broad Street", cp12: day(13), eicr: day(900), alarms: day(40) },
      { cust: "c2", addr: "12 Plymouth Road (flat 1)", cp12: day(160), eicr: day(25), alarms: day(160) },
      { cust: "c2", addr: "12 Plymouth Road (flat 2)", cp12: day(210), eicr: day(0), alarms: day(210) },
      { cust: "c2", addr: "9 Holton Road", cp12: day(-4), eicr: day(1400), alarms: day(-4) },
      { cust: "c2", addr: "27 Windsor Road", cp12: day(300), eicr: day(1100), alarms: day(300) }
    ],
    times: [["Mon", "07:58", "16:41", 8.2], ["Tue", "08:05", "17:20", 8.75], ["Wed", "07:50", "15:55", 7.6], ["Thu", "08:02", "—", null]],
    suppliers: ["Electrical wholesaler", "Plumbers' merchant", "Builders' merchant"],
    revenue: [21400, 19800, 24100, 26300, 23900, 28700],
    reviews: [
      { n: "Anne D.", r: 5, t: "Rhys was brilliant, explained everything and left the place spotless.", at: day(-2), job: "Annual boiler service" },
      { n: "Seaview Lettings", r: 5, t: "Certificates came through the same day. Makes our life so much easier.", at: day(-6), job: "EICR" },
      { n: "Owen T.", r: 4, t: "Good job, turned up a bit late but kept me updated by text.", at: day(-11), job: "Outside lights" },
      { n: "Carys W.", r: 5, t: "Fixed the leak first time. Would recommend.", at: day(-19), job: "Leak under sink" }
    ],
    complaints: [{ id: "K1", cust: "c3", text: "Outside light flickering again since last week.", at: day(-1), status: "open" }]
  };
  window.GDATA = G; window.GDAY = day;
})();
