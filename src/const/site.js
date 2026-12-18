// Static content for the public site. Edit here, not inside components.
import principal from "@/assets/home/principal.webp";
import nodal from "@/assets/home/nodal.webp";
import jaseena from "@/assets/home/jaseena.webp";
import majid from "@/assets/home/majid.webp";
import { Jasim, Nafla, Fidha, Risha, Arshaque, Lana, Sahal, Rehan, Fida, Hanana, Hamna } from "@/assets/team";

export const contact = {
  email: "iedcemea@gmail.com",
  phone: "+91 96337 98513",
  phoneHref: "tel:+919633798513",
  address: ["EMEA College of Arts and Science", "Kondotty, Malappuram, Kerala"],
  college: "https://www.emeacollege.ac.in/",
};

// Kerala Startup Mission student registration portal.
export const ksumRegister = "https://innovate.startupmission.in/#/register";

export const navItems = [
  { label: "EMIRISE", to: "/emirise" },
  { label: "Events", to: "/events" },
  { label: "Team", to: "/team" },
  { label: "Entrepreneurs", to: "/entrepreneurs" },
  { label: "Reports", to: "/reports" },
  { label: "Contact", to: "/#contact", hash: true },
];

export const faculty = [
  {
    name: "Dr. Riyad A. M.",
    role: "Principal, EMEA College",
    image: principal,
  },
  {
    name: "Muhammed Faisal T",
    role: "Nodal Officer, IEDC",
    dept: "Assistant Professor, Department of Commerce",
    image: nodal,
    quote:
      "IEDC, EMEA College is your space to build. We provide the tools, mentorship, and launchpad to turn your ideas into real ventures. Let’s innovate and create impact, together.",
  },
  {
    name: "Dr. Jaseena PP",
    role: "Nodal Officer, IEDC",
    dept: "Assistant Professor, Department of Commerce",
    image: jaseena,
  },
  {
    name: "Majid KM",
    role: "Nodal Officer, IEDC",
    dept: "Assistant Professor, Department of Computer Science",
    image: majid,
  },
];

// Student leads shown on the home page. The full team lives in the `teams` table.
// 2026-27 execom. Names and roles follow the team poster; contact details are left off the site.
export const studentLeads = [
  { name: "Mohamed Jasim P", role: "CEO", image: Jasim },
  { name: "Fathima Nafla P", role: "CEO", image: Nafla },
  { name: "Fidha Sherin PK", role: "COO", image: Fidha },
  { name: "Fathima Risha A", role: "CTO", image: Risha },
  { name: "Muhammed Arshaque", role: "CMO", image: Arshaque },
  { name: "Lana Fathima KM", role: "CCO", image: Lana },
  { name: "Mohammed Sahal EK", role: "Community Lead", image: Sahal },
  { name: "Rehan Shabee", role: "CFO", image: Rehan },
  { name: "Fathima Fida CP", role: "Women Entrepreneurship Lead", image: Fida },
  { name: "Fathima Hanana", role: "Research Lead", image: Hanana },
  { name: "Hamna Salih Zubair", role: "Research Lead", image: Hamna },
];

export const pillars = [
  {
    title: "Vision",
    text: "To transform Kerala into a global hub of student-led innovation and sustainable entrepreneurship by empowering students to become job creators and bridging academia with industry.",
  },
  {
    title: "Mission",
    text: "To cultivate an innovation-driven and entrepreneurial mindset among students by providing platforms, mentorship, and resources to transform ideas into viable ventures through collaboration and hands-on programs.",
  },
  {
    title: "Objectives",
    text: "Promoting technology-driven startups through incubation, innovation, research, and strong industry collaboration.",
  },
  {
    title: "Functions",
    text: "Skill development, mentorship, industry exposure, entrepreneurship training, and hands-on programs like hackathons and innovation camps.",
  },
];

export const tracks = [
  {
    title: "Build sprints & hackathons",
    text: "Short, intense rounds where teams go from problem to working prototype.",
  },
  {
    title: "Workshops & bootcamps",
    text: "Hands-on sessions on product thinking, design, tech, marketing and finance.",
  },
  {
    title: "Founder talks",
    text: "Conversations with people who have started something, including what went wrong.",
  },
  {
    title: "Idea pitching",
    text: "Bring an idea, get honest feedback, and pitch it on stage at EMIRISE.",
  },
  {
    title: "Startup support",
    text: "Mentoring, and help reaching Kerala Startup Mission schemes, grants and incubators.",
  },
];

export const faqs = [
  {
    q: "What is IEDC?",
    a: "Innovation and Entrepreneurship Development Centres (IEDCs) are a Kerala Startup Mission programme run inside colleges. They give students a place to experiment, build prototypes and learn how to start ventures. IEDC EMEA is the centre at EMEA College, Kondotty.",
  },
  {
    q: "Who can join?",
    a: "Any student of EMEA College, from any department or year. You do not need to be a programmer or have a business plan. Curiosity and willingness to build are enough.",
  },
  {
    q: "How do I become a member?",
    a: "Register on the Kerala Startup Mission innovation portal and select EMEA College as your institution, then message us so we can add you to the community.",
  },
  {
    q: "I have an idea. What happens after I submit it?",
    a: "The IEDC team reads every submission. If it fits, we contact you to talk it through, connect you with a mentor, and point you to the right programme, event or support scheme.",
  },
  {
    q: "What support is available beyond the college?",
    a: "Through the IEDC network, Kerala Startup Mission offers student innovators mentoring, access to infrastructure, and schemes such as the Innovation Grant, Seed Fund and patent reimbursement, plus statewide events like the IEDC Summit. We help you find the right one and apply.",
  },
  {
    q: "Is my idea kept private?",
    a: "Submissions are only visible to the IEDC admin team. We do not publish ideas without the submitter's permission.",
  },
];
