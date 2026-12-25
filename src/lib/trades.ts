// Kinds of technician and the jobs each is usually sent on, from UAE job adverts and service
// lists (Dec 2026). Used to suggest a role, a description and job titles; everything can be
// changed or typed freely. Shared with the browser: no server-only imports here.

export type TradeJob = {
  title: string;
  steps: string[]; // a short checklist, put in the job's instructions
};
export type Trade = {
  id: string;
  role: string; // suggested as the person's role
  kind: string; // the kind of work, for the list on a new job
  match: RegExp; // roles typed in the company's own words
  about: string;
  related?: string[]; // systems the same person often does too
  jobs: TradeJob[];
};

export const ABOUT_MAX = 800; // characters in a description

const job = (title: string, ...steps: string[]): TradeJob => ({ title, steps });

// Order matters for roles that fit two: "Fire alarm and ELV" is fire, "CCTV and IT" is CCTV.
export const TRADES: Trade[] = [
  {
    id: "fire",
    role: "Fire alarm technician",
    kind: "Fire alarm and fire fighting",
    match: /\bfire\b|sprinkler|\bfm ?200\b|smoke detector/i,
    about: "Fire alarm panels, detectors, sprinklers, pumps and extinguishers. Installation, testing and yearly contracts.",
    jobs: [
      job("Fire alarm quarterly service", "Tell the building before testing", "Clean and test the detectors, call points and sounders", "Check the panel, batteries and faults", "Fill in the service report"),
      job("Fire alarm panel fault", "Photo of the panel message", "Find the loop or device with the fault", "Fix it and reset the panel"),
      job("Smoke detector replacement", "Match the type and address", "Replace and test it from the panel"),
      job("Fire pump check", "Check pressure, valves and gauges", "Test run the pumps", "Leave the pumps on automatic"),
      job("Sprinkler and hose reel check", "Look for leaks and blocked heads", "Test the hose reels", "Photo of the gauges"),
      job("Fire extinguisher service", "Check pressure, seal and date", "Take away the ones to refill", "Put new tags on"),
      job("Emergency and exit light test", "Test on battery", "List the lights that failed"),
      job("FM200 system service", "Isolate the release before work", "Check cylinder pressure and the panel", "Put it back to normal and take a photo"),
      job("Fire alarm testing and commissioning", "Test every device", "Check the links to lifts, doors and AC", "Get the test sheet signed"),
      job("Civil Defence inspection visit", "Have the contract and reports ready", "Walk the site with the inspector", "Write down every comment"),
    ],
  },
  {
    id: "elv",
    role: "ELV technician",
    kind: "ELV (all systems)",
    match: /\belv\b|extra.?low|low (current|voltage)|structured cabling|fib(er|re)|\bsira\b/i,
    about: "CCTV, access control, gate barriers, lighting control, audio video and structured cabling.",
    related: ["cctv", "access", "gate", "lighting", "av"],
    jobs: [
      job("Site survey", "Walk the site with the customer", "Mark the device positions on the plan", "Measure the cable routes", "Photos of the panels, ceilings and risers", "Write down power, network and access needs"),
      job("Cable pulling", "Check the route and containment", "Pull and label both ends", "Photos before the ceiling is closed"),
      job("Containment and conduit work", "Check the drawing", "Fix the trays, trunking or conduit", "Photos of the finished route"),
      job("Cable termination and labelling", "Terminate and dress the cables", "Label the rack and the outlets", "Photo of the finished rack"),
      job("Cable testing (Fluke)", "Test every point", "Save the results", "List the points that failed"),
      job("Testing and commissioning", "Test every system with the customer", "Fix the snags", "Get the test sheet signed"),
      job("Handover and training", "Give the drawings, passwords and manuals to the customer", "Show the users how it works", "Get the handover signed"),
      job("ELV AMC visit", "Check every system in the contract", "Clean the equipment", "Write down what needs replacing"),
      job("SIRA inspection visit", "Check camera views and storage first", "Walk the site with the inspector", "Write down every comment"),
    ],
  },
  {
    id: "cctv",
    role: "CCTV technician",
    kind: "CCTV",
    match: /cctv|camera|surveillance|\bnvr\b/i,
    about: "IP and analogue cameras, recorders and remote viewing. Installation, faults and yearly contracts.",
    jobs: [
      job("CCTV site survey", "Ask which areas they need to see", "Mark the camera positions on the plan", "Measure the cable routes", "Photos of each view"),
      job("CCTV installation", "Fix and aim the cameras", "Set up recording and check the storage days", "Show the customer how to view it", "Photo of every camera view"),
      job("Camera offline", "Check power, cable and network", "Fix or replace the part", "Check live view and recording"),
      job("Recorder (NVR) fault", "Check the disks, time and storage", "Save the settings before changes", "Play back an old recording"),
      job("Camera cleaning and adjusting", "Clean the lens and housing", "Correct the angle", "Photos of the views after"),
      job("CCTV remote viewing setup", "Set it up on the customer's phone", "Change the default passwords", "Test it on mobile data"),
      job("CCTV footage backup", "Get the request approved first", "Export the right date and time", "Check that the file plays"),
      job("CCTV AMC visit", "Clean the cameras", "Check recording, time and storage", "Write down what needs replacing"),
    ],
  },
  {
    id: "access",
    role: "Access control technician",
    kind: "Access control and intercom",
    match: /access control|intercom|door lock|biometric|time attendance|turnstile/i,
    about: "Card, fingerprint and face readers, magnetic locks, turnstiles and intercoms.",
    jobs: [
      job("Access control site survey", "List every door and who uses it", "Check the door type and frame", "Photos of each door and the power"),
      job("Access control installation", "Fit the reader, lock and exit button", "Add the cards or fingerprints", "Test the door, also with the power off"),
      job("Door not opening or locking", "Check the lock, reader and power", "Fix it and test ten times"),
      job("Magnetic lock replacement", "Match the holding force", "Align the plate", "Test the emergency release"),
      job("Add or remove users", "Get the list from the customer", "Test each new card", "Delete the old ones"),
      job("Time attendance machine setup", "Set the date and time", "Add the staff", "Test the report"),
      job("Intercom installation", "Fit the door and indoor units", "Test the call, picture and door release"),
      job("Turnstile service", "Clean and grease it", "Test the readers and the emergency drop"),
      job("Access control AMC visit", "Test every door and reader", "Test the backup batteries", "Test the release with the fire alarm"),
    ],
  },
  {
    id: "gate",
    role: "Gate barrier technician",
    kind: "Gate barriers",
    match: /gate|barrier|bollard|\banpr\b|parking system/i,
    about: "Boom barriers, sliding and swing gates, long-range readers and number plate cameras.",
    jobs: [
      job("Gate barrier site survey", "Measure the lane and arm length", "Check the base, power and cable route", "Photos from both sides"),
      job("Gate barrier installation", "Close the lane safely", "Fix the barrier and set the arm", "Test the loops and safety sensors"),
      job("Barrier not opening or closing", "Check power, motor and control board", "Check the loop and photocell", "Test with a car"),
      job("Barrier arm replacement", "Match the length", "Balance the spring", "Test the speed and stop"),
      job("Loop detector repair", "Test the loop", "Photos before and after cutting", "Test with a car"),
      job("Long-range reader and tags", "Set the reading distance", "Add the tags", "Test with a moving car"),
      job("Number plate camera (ANPR) setup", "Aim for the plate, day and night", "Add the plates", "Test entry and exit"),
      job("Sliding or swing gate repair", "Make the gate safe first", "Check the track, hinges and motor", "Test the safety edge"),
      job("Gate barrier AMC visit", "Clean and grease it", "Align the photocells", "Test the sensors, remotes and safety stop"),
    ],
  },
  {
    id: "lighting",
    role: "Lighting control technician",
    kind: "Lighting control and smart home",
    match: /light(ing)? control|\bknx\b|\bdali\b|lutron|dynalite|crestron|control4|smart home|home automation|dimm(er|ing)/i,
    about: "KNX, DALI and Lutron lighting, dimming, curtains and smart homes.",
    jobs: [
      job("Lighting control site survey", "Count the circuits and keypads", "Photos of the panel and switch positions", "Write down the scenes they want"),
      job("Lighting control panel wiring", "Switch off and lock the supply", "Wire and label the modules", "Test before power on", "Photo of the panel"),
      job("Keypad and sensor installation", "Check the position with the customer", "Fit and address each one", "Test it"),
      job("Lighting control programming", "Save the old program first", "Set the groups and dimming", "Give the customer a backup"),
      job("Lighting scene setting", "Set each scene with the customer in the room", "Label the keypads"),
      job("Lights not responding or flickering", "Check the driver, module and bus", "Fix it and test every scene"),
      job("Curtain and blind control", "Set the open and close limits", "Test from the keypad and the app"),
      job("Smart home app setup", "Set it up on the customer's phones", "Show them how to use it"),
      job("Lighting control testing and commissioning", "Test every circuit, keypad and sensor", "Get the test sheet signed"),
      job("Lighting control AMC visit", "Test the scenes, sensors and timers", "Check the panel for heat", "Save a new backup"),
    ],
  },
  {
    id: "av",
    role: "Audio video technician",
    kind: "Audio video",
    match: /audio|\bav\b|\ba\/v\b|video|sound system|speaker|projector|led (screen|wall)|\biptv\b|smatv|public address/i,
    about: "Meeting rooms, screens, projectors, speakers, microphones and TV systems.",
    jobs: [
      job("Audio video site survey", "Measure the room and the viewing distance", "Check power, network and wall strength", "Photos of the walls and ceiling"),
      job("Screen or video wall installation", "Check the wall and fix the bracket", "Hide the cables", "Test every input"),
      job("Projector installation", "Mount and align it", "Set the focus and picture shape", "Test it with a laptop"),
      job("Speaker and amplifier installation", "Check the zones", "Set the volume in each area", "Test music and microphone"),
      job("Meeting room setup", "Fit the camera, microphone and screen", "Make a test call", "Show the users how it works"),
      job("Video conference problem", "Check the camera, microphone and network", "Make a test call with the user"),
      job("No sound or picture", "Check the source, cable and input", "Fix it and test with the user"),
      job("Audio video rack wiring", "Wire and label it", "Check the cooling", "Photo of the finished rack"),
      job("Public address and background music", "Test every zone", "Test the link with the fire alarm"),
      job("TV system (IPTV or SMATV)", "Check the signal at each point", "Tune the channels"),
      job("Event audio video support", "Set up and test before the guests arrive", "Stay until the end", "Count the equipment"),
      job("Audio video AMC visit", "Clean the filters and lenses", "Test every room", "Write down what needs replacing"),
    ],
  },
  {
    id: "it",
    role: "IT technician",
    kind: "IT support and networks",
    match: /\bit\b|\bict\b|network|computer|laptop|printer|server|help ?desk|desktop support|field engineer/i,
    about: "Computers, printers, Wi-Fi, servers and firewalls. Office visits, setups and repairs.",
    jobs: [
      job("IT support visit", "Ask the users what is wrong", "Fix it and test with the user", "Write down what you changed"),
      job("Internet or Wi-Fi problem", "Check the router, switch and cables", "Test the speed in each room", "Write down what fixed it"),
      job("Wi-Fi access point installation", "Fix and connect the access points", "Test the signal in every room"),
      job("Printer setup or repair", "Test print from each computer", "Test scanning"),
      job("New computer setup", "Move the files and email", "Install the printer and programs", "Check with the user"),
      job("Server maintenance", "Check the backups and free space", "Check updates and alerts", "Photo of the rack"),
      job("Firewall or router setup", "Save the old settings first", "Test the internet, VPN and phones"),
      job("Network rack tidy and labelling", "Photo before", "Label and dress the cables", "Photo after"),
      job("Office move", "Label everything before you disconnect it", "Set up and test every desk"),
      job("IT site survey", "Count the users, points and devices", "Photos of the rack and the internet box", "Write down what is needed"),
      job("IT AMC visit", "Check backups, antivirus and updates", "Check the printers and Wi-Fi", "List the problems found"),
    ],
  },
  {
    id: "ac",
    role: "AC technician",
    kind: "AC and cooling",
    match: /\bac\b|\ba\/c\b|hvac|air.?con|chiller|refrigerat|\bfcu\b|cooling/i,
    about: "Split, ducted, FCU and package units. Servicing, repairs, duct cleaning and installation.",
    jobs: [
      job("AC service", "Clean the filters, coil and blower", "Clear the drain line", "Check the gas pressure and amps", "Photo of the temperature after"),
      job("AC not cooling", "Check the thermostat, filters and fan", "Check for gas leaks", "Fix it and measure the temperature"),
      job("AC water leak", "Clear the drain line and tray", "Check the insulation", "Run it and check it is dry"),
      job("AC gas leak and refill", "Find and fix the leak first", "Vacuum, refill and write down the pressure"),
      job("AC duct cleaning", "Cover the furniture", "Photos inside the duct before and after"),
      job("AC coil deep cleaning", "Cover the area", "Photos of the coil before and after"),
      job("Split AC installation", "Check the position with the customer", "Install, vacuum and test", "Check the drain"),
      job("FCU repair or replacement", "Close the chilled water valves first", "Replace the part and check for leaks"),
      job("Thermostat replacement", "Match the type", "Fit it and test cooling and fan"),
      job("AC site survey", "Measure the rooms", "Photos of the units, ducts and power", "Write down the sizes needed"),
      job("Chiller check", "Write down pressures and temperatures", "Listen for noise and look for leaks"),
    ],
  },
  {
    id: "electrical",
    role: "Electrician",
    kind: "Electrical",
    match: /electric|wiring|lighting/i,
    about: "DB panels, wiring, lights, sockets and fault finding. Villas, flats and offices.",
    jobs: [
      job("Power trip or no power", "Find the circuit that trips", "Fix the fault before resetting", "Test everything on that circuit"),
      job("DB panel check", "Tighten the connections", "Test the breakers and the earth leakage", "Label the circuits", "Photo of the panel"),
      job("Breaker replacement", "Switch off and lock the supply", "Match the size", "Test after"),
      job("Light fitting or replacement", "Switch off the circuit", "Fit and test it"),
      job("Socket or switch repair", "Switch off the circuit", "Replace and test it"),
      job("New wiring point", "Agree the position", "Photo before closing the wall", "Test it"),
      job("Water heater electrical check", "Test the element, thermostat and earth"),
      job("Electrical safety inspection", "Test the earthing and the breakers", "Photos of anything unsafe", "Write the list of repairs"),
      job("Electrical site survey", "Write down the loads and panel sizes", "Photos of the panel and routes"),
    ],
  },
  {
    id: "plumbing",
    role: "Plumber",
    kind: "Plumbing",
    match: /plumb|drainage|sanitary|water heater/i,
    about: "Leaks, drains, water heaters, pumps and bathroom fittings. Repairs and installation.",
    jobs: [
      job("Water leak repair", "Close the valve", "Find where it comes from", "Fix it and check it stays dry"),
      job("Leak detection", "Check the meter with everything closed", "Test each line", "Mark the place and take a photo"),
      job("Blocked drain", "Clear the line", "Run water and check", "Photo after"),
      job("Water heater replacement", "Switch off the power and water", "Fit the new heater and safety valve", "Test hot water"),
      job("Water pump repair or replacement", "Check the pressure and the float", "Test run it", "Leave it on automatic"),
      job("Tap or mixer replacement", "Match the fitting", "Check for leaks"),
      job("Toilet repair", "Fix the flush or the seal", "Test it several times"),
      job("Bathroom fitting installation", "Agree the position", "Fit, seal and test"),
      job("Plumbing inspection", "Check the taps, traps, tank and pump", "Write the list of repairs"),
    ],
  },
  {
    id: "pest",
    role: "Pest control technician",
    kind: "Pest control",
    match: /pest|termite|fumigat/i,
    about: "Cockroaches, ants, bed bugs, rodents and termites. Homes, shops and restaurants.",
    jobs: [
      job("Pest control treatment", "Ask about children, pets and allergies", "Treat the areas agreed", "Tell the customer how long to stay out"),
      job("Bed bug treatment", "Check the beds and sofas", "Treat them and book the second visit"),
      job("Rodent control", "Find the entry points", "Place and number the boxes", "Photo of each box"),
      job("Termite treatment", "Photos of the damage", "Treat the agreed line"),
      job("Pest inspection", "Photos of any signs", "Write down the cause and the plan"),
      job("Monthly pest control visit", "Check the traps and boxes", "Treat where needed", "Get the visit report signed"),
    ],
  },
  {
    id: "outdoor",
    role: "Pool and garden technician",
    kind: "Pool and garden",
    match: /pool|garden|landscap|irrigation/i,
    about: "Swimming pools, irrigation and gardens. Weekly visits and repairs.",
    jobs: [
      job("Pool cleaning", "Test the water", "Vacuum and clean the skimmers", "Photo after"),
      job("Pool pump or filter repair", "Check the pressure and leaks", "Clean or replace the part", "Test run it"),
      job("Garden maintenance", "Trim, cut and clear", "Take the waste away", "Photos before and after"),
      job("Irrigation repair", "Test every line", "Fix the leaks and check the timer"),
      job("Landscaping site survey", "Measure the area", "Photos and the customer's wishes"),
    ],
  },
  {
    id: "cleaning",
    role: "Cleaner",
    kind: "Cleaning",
    match: /clean|housekeep|janitor/i,
    about: "Homes, offices and buildings. Deep cleaning, tanks, windows and move-in cleaning.",
    jobs: [
      job("Regular cleaning", "Follow the customer's list", "Photos after"),
      job("Deep cleaning", "Photos before", "Kitchen, bathrooms, inside cabinets", "Photos after"),
      job("Move-in or move-out cleaning", "Photos before", "Check with the customer room by room"),
      job("Water tank cleaning", "Close the inlet and empty the tank", "Clean and disinfect it", "Photos inside before and after", "Put the date sticker on"),
      job("Sofa or carpet cleaning", "Test a small hidden spot first", "Tell the customer the drying time"),
      job("Window or facade cleaning", "Check the access and safety lines first", "Photos after"),
      job("After-construction cleaning", "Photos before", "Remove the dust, paint and glue", "Photos after"),
      job("Kitchen hood and duct cleaning", "Cover the kitchen", "Photos inside before and after"),
    ],
  },
  {
    id: "fitout",
    role: "Fit-out technician",
    kind: "Fit-out, painting and carpentry",
    match: /fit.?out|paint|gypsum|carpent|joiner|til(e|ing|er)|mason|ceiling|floor(ing)?|civil|construction/i,
    about: "Gypsum, painting, tiles, joinery and finishing. New fit-outs and repairs.",
    jobs: [
      job("Site measurement", "Measure every wall and opening", "Photos of each room", "Write down the power and water points"),
      job("Gypsum partition or ceiling", "Check the wiring and pipes are finished first", "Photos before closing", "Photos after"),
      job("Painting", "Cover the floor and furniture", "Fill and sand first", "Photos after"),
      job("Tiling", "Check the levels", "Photos before the grout", "Photos after"),
      job("Door or cabinet installation", "Check the sizes before cutting", "Fit it and adjust the hinges"),
      job("Waterproofing", "Clean and dry the area", "Do the water test and take a photo"),
      job("Snagging inspection", "Go room by room", "A photo of every snag", "Send the list"),
      job("Snag fixing", "Take the snag list with you", "A photo of every item fixed"),
      job("Final handover", "Walk round with the customer", "Give the keys and papers", "Get the handover signed"),
    ],
  },
  {
    id: "handyman",
    role: "Handyman",
    kind: "General maintenance",
    match: /handy|multi.?(skill|technic)|maintenance|\bmep\b|facilit|general technic/i,
    about: "Small repairs: electrical, plumbing, doors, painting and hanging.",
    jobs: [
      job("AMC visit (villa or flat)", "AC, plumbing and electrical checks", "Fix the small things", "List what needs a quote"),
      job("Handyman visit", "Follow the customer's list", "Photos after"),
      job("TV or shelf mounting", "Check for wires and pipes first", "Agree the height", "Clean up"),
      job("Furniture assembly", "Check the parts first", "Take the packing away"),
      job("Door or lock repair", "Test every key"),
      job("Property inspection", "Photos of each room", "Write down every fault"),
      job("Emergency call-out", "Make it safe first", "Photos before and after", "Write down what still has to be done"),
    ],
  },
  {
    id: "security",
    role: "Security guard",
    kind: "Security",
    match: /guard|security officer|patrol|watchman/i,
    about: "Site guarding, patrols and visitor checks.",
    jobs: [
      job("Guard shift", "Take the handover from the last guard", "Write down every visitor and event"),
      job("Patrol round", "Check the doors, lights and fire exits", "Photos of anything wrong"),
      job("Event security", "Report to the event manager", "Check your post and radio"),
      job("Site security check", "Walk the fence and gates", "Write down the weak points"),
    ],
  },
  {
    id: "delivery",
    role: "Driver",
    kind: "Delivery and installation",
    match: /driver|deliver|courier|rider/i,
    about: "Deliveries, collections and simple installations. Own licence.",
    jobs: [
      job("Delivery", "Check the items before you leave", "Photo of the items delivered"),
      job("Delivery and installation", "Check the space first", "Install and test it", "Take the packing away"),
      job("Collection or return", "Photos of the condition", "Count the items with the customer"),
      job("Material delivery to site", "Call the site supervisor on arrival", "Get the delivery note signed"),
    ],
  },
  {
    id: "sales",
    role: "Sales executive",
    kind: "Sales and client visits",
    match: /sales|merchandis|account manager|business develop/i,
    about: "Client visits, quotes and follow-ups.",
    jobs: [
      job("Client meeting", "Write down what they need", "Agree the next step and date"),
      job("Site visit for a quote", "Measure and take photos", "Write down the scope"),
      job("Follow-up visit", "Bring the quote", "Write down the answer"),
      job("Shop visit", "Photo of the display", "Check the stock"),
    ],
  },
];

export const tradeById = (id: string) => TRADES.find((t) => t.id === id);

/** The trade a typed role belongs to: "CCTV Installer" → ELV. */
export function tradeFor(role: string): Trade | undefined {
  const text = role.trim();
  if (!text) return undefined;
  return TRADES.find((t) => t.role.toLowerCase() === text.toLowerCase()) ?? TRADES.find((t) => t.match.test(text));
}

// The company's kind of work (presets.ts) → where a new job's ideas start.
const BY_INDUSTRY: Record<string, string> = {
  maintenance: "handyman",
  cleaning: "cleaning",
  security: "security",
  construction: "fitout",
  delivery: "delivery",
  it: "it",
  sales: "sales",
};
export const tradeForIndustry = (industry: string) => tradeById(BY_INDUSTRY[industry] ?? "");

// The jobs someone does are kept as the last line of their description, "Jobs: a, b", so they
// stay readable and editable by hand.
const JOBS_LINE = /(?:^|\n)Jobs: ?([^\n]*)\s*$/;

export function listedJobs(about: string): string[] {
  const line = about.match(JOBS_LINE)?.[1] ?? "";
  // Titles have commas in none of the lists above.
  return line.split(",").map((s) => s.trim()).filter(Boolean);
}

export const withoutJobs = (about: string) => about.replace(JOBS_LINE, "").trimEnd();

export function toggleJob(about: string, title: string): string {
  const now = listedJobs(about);
  const next = now.includes(title) ? now.filter((t) => t !== title) : [...now, title];
  const text = withoutJobs(about);
  return next.length ? `${text}${text ? "\n" : ""}Jobs: ${next.join(", ")}` : text;
}

/** The jobs in a description that are on our lists, whichever trade they belong to. */
export function knownJobs(about: string): TradeJob[] {
  const all = TRADES.flatMap((t) => t.jobs);
  return listedJobs(about).flatMap((title) => all.find((j) => j.title === title) ?? []);
}

export const checklist = (j: TradeJob) => j.steps.map((s) => `• ${s}`).join("\n");
