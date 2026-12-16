// Content rules shared by the public programme page and the admin Programmes page.

export const emirise = {
  name: "EMIRISE",
  tagline: "Entrepreneurs Meet for Idea Revamp, Innovation & Start-up at EMEA",
  about:
    "Flagship program of EMEA College of Arts and Science, Kondotty. The programme aims to promote entrepreneurial culture by bringing together successful entrepreneurs, industry experts, women entrepreneurs, innovators and aspiring student entrepreneurs. It provides a platform for sharing experiences, presenting innovative business ideas, networking and exploring start-up opportunities. EMIRISE Series seeks to inspire the next generation of entrepreneurs and transform innovative ideas into successful ventures.",
};

/** Headings for the people lists on the public page. */
export const peopleKinds = [
  { value: "speaker", label: "Speakers", heading: "Our speakers", roleHint: "Founder, Acme Ltd" },
  { value: "partner", label: "Industry partners", heading: "Industry partners", roleHint: "Sponsor, mentor partner..." },
  { value: "alumni", label: "Alumni", heading: "Alumni taking part", roleHint: "Batch, current company" },
];

export const registrationOptions = [
  { value: "auto", label: "Open until the event ends", help: "The Register button shows while there is a registration link, and hides by itself once the event ends. Best for most events." },
  { value: "open", label: "Always open", help: "The Register button always shows, even after the event (needs a registration link)." },
  { value: "coming_soon", label: "Opens soon", help: "Shows 'Registration opens soon' with no button. Switch it later." },
  { value: "closed", label: "Closed", help: "Shows 'Registration closed' with no button." },
];
