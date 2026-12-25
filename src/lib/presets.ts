// Kinds of work the company can pick when it sets up the app. Each one fills in sensible
// starting answers: what the team is called, how close to the pin a check-in must be, and
// which proof steps a new job asks for. Everything stays editable, per job and in Settings.
// Shared with the browser (the welcome form), so no server-only imports here.

export type JobDefaults = {
  requireSelfie: boolean;
  requireWorkPhotos: boolean;
  requireNotes: boolean;
  requireCustomerCode: boolean;
  requireSignature: boolean;
  requireLeavePhoto: boolean;
};

export type Preset = {
  id: string;
  label: string;
  example: string;
  member: string; // what one person on the team is called, e.g. "Technician"
  radius: number; // metres
  steps: JobDefaults;
};

const steps = (on: (keyof JobDefaults)[]): JobDefaults => ({
  requireSelfie: on.includes("requireSelfie"),
  requireWorkPhotos: on.includes("requireWorkPhotos"),
  requireNotes: on.includes("requireNotes"),
  requireCustomerCode: on.includes("requireCustomerCode"),
  requireSignature: on.includes("requireSignature"),
  requireLeavePhoto: on.includes("requireLeavePhoto"),
});

export const PRESETS: Preset[] = [
  {
    id: "maintenance",
    label: "Maintenance and repair",
    example: "AC, plumbing, electrical, appliances",
    member: "Technician",
    radius: 150,
    steps: steps(["requireWorkPhotos", "requireNotes", "requireSignature", "requireLeavePhoto"]),
  },
  {
    id: "cleaning",
    label: "Cleaning",
    example: "Homes, offices, deep cleans",
    member: "Cleaner",
    radius: 150,
    steps: steps(["requireSelfie", "requireWorkPhotos", "requireLeavePhoto"]),
  },
  {
    id: "security",
    label: "Security",
    example: "Guards, patrols, site watch",
    member: "Guard",
    radius: 200,
    steps: steps(["requireSelfie", "requireNotes", "requireLeavePhoto"]),
  },
  {
    id: "construction",
    label: "Construction and fit-out",
    example: "Sites, installs, inspections",
    member: "Site worker",
    radius: 300,
    steps: steps(["requireWorkPhotos", "requireNotes", "requireLeavePhoto"]),
  },
  {
    id: "delivery",
    label: "Delivery and installation",
    example: "Drop-offs, setups, collections",
    member: "Driver",
    radius: 100,
    steps: steps(["requireWorkPhotos", "requireCustomerCode", "requireSignature"]),
  },
  {
    id: "it",
    label: "IT and tech support",
    example: "On-site support, networks, CCTV",
    member: "Technician",
    radius: 150,
    steps: steps(["requireNotes", "requireCustomerCode", "requireSignature", "requireLeavePhoto"]),
  },
  {
    id: "sales",
    label: "Sales and client visits",
    example: "Field sales, merchandising, audits",
    member: "Field rep",
    radius: 150,
    steps: steps(["requireSelfie", "requireNotes", "requireLeavePhoto"]),
  },
  {
    id: "other",
    label: "Something else",
    example: "Any work done at a customer's site",
    member: "Worker",
    radius: 150,
    steps: steps(["requireLeavePhoto"]),
  },
];

export const DEFAULT_STEPS: JobDefaults = PRESETS[PRESETS.length - 1].steps;

export function presetById(id: string | null | undefined): Preset | undefined {
  return PRESETS.find((p) => p.id === id);
}

/** "Technician" -> "Technicians", "Site worker" -> "Site workers". */
export function plural(word: string): string {
  if (/[^aeiou]y$/i.test(word)) return word.slice(0, -1) + "ies";
  if (/(s|x|z|ch|sh)$/i.test(word)) return word + "es";
  return word + "s";
}

/** "a technician", "an engineer". */
export function withArticle(word: string): string {
  return `${/^[aeiou]/i.test(word) ? "an" : "a"} ${word}`;
}

export const RADIUS_CHOICES = [
  { value: 100, label: "100 m: a single shop or flat" },
  { value: 150, label: "150 m: a house or building" },
  { value: 200, label: "200 m: a compound or mall" },
  { value: 300, label: "300 m: a large site" },
  { value: 500, label: "500 m: a very large site" },
];
