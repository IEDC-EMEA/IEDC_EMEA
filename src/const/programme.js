// Content rules shared by the public programme page and the admin Programmes page.

export const emirise = {
  name: "EMIRISE",
  tagline: "Entrepreneurs Meet for Idea Revamp, Innovation & Start-up at EMEA",
  about:
    "Flagship program of EMEA College of Arts and Science, Kondotty. The programme aims to promote entrepreneurial culture by bringing together successful entrepreneurs, industry experts, women entrepreneurs, innovators and aspiring student entrepreneurs. It provides a platform for sharing experiences, presenting innovative business ideas, networking and exploring start-up opportunities. EMIRISE Series seeks to inspire the next generation of entrepreneurs and transform innovative ideas into successful ventures.",
};

/**
 * Section templates an admin can add to a programme page. `kind` decides extra content:
 * speakers/partners/alumni show the people added for that edition. Every section can carry a button link (registration, application, abstract...).
 */
export const sectionPresets = [
  { kind: "summit", title: "EMIRISE Summit", hint: "Annual entrepreneurs' summit details." },
  { kind: "award", title: "Entrepreneurs' Award", hint: "Award categories, eligibility and how to apply." },
  { kind: "entrepreneurs", title: "Meet the Entrepreneurs", hint: "Profiles, interviews and success stories.", link_label: "Meet the entrepreneurs", link_url: "/entrepreneurs" },
  { kind: "speakers", title: "Our Speakers", hint: "Industry leaders, mentors and resource persons." },
  { kind: "partners", title: "Industry Partnership", hint: "Organisations supporting this edition." },
  { kind: "alumni", title: "Alumni Participation", hint: "Alumni taking part this year." },
  { kind: "iic", title: "Institution Innovation Council", hint: "About the Institution Innovation Council." },
  { kind: "abstract", title: "Abstract", hint: "Abstract details and submission link." },
  { kind: "custom", title: "New section", hint: "Anything else." },
];

export const sectionKindLabel = Object.fromEntries(sectionPresets.map((p) => [p.kind, p.title]));

/** Sections whose content comes from the people list, and the list kind they use. */
export const sectionPeopleKind = { speakers: "speaker", partners: "partner", alumni: "alumni" };

export const peopleKinds = [
  { value: "speaker", label: "Speakers", roleHint: "Founder, Acme Ltd" },
  { value: "partner", label: "Industry partners", roleHint: "Sponsor, mentor partner..." },
  { value: "alumni", label: "Alumni", roleHint: "Batch, current company" },
];

export const registrationOptions = [
  { value: "auto", label: "Open until the event ends", help: "The Register button shows while there is a registration link, and hides by itself once the event ends. Best for most events." },
  { value: "open", label: "Always open", help: "The Register button always shows, even after the event (needs a registration link)." },
  { value: "coming_soon", label: "Opens soon", help: "Shows 'Registration opens soon' with no button. Switch it later." },
  { value: "closed", label: "Closed", help: "Shows 'Registration closed' with no button." },
];
