export const defaultTeam = [
  {
    name: "Lesty Cordova",
    role: "CEO",
    image: "/images/pages/lesty.webp",
    href: "/lesty-cordova",
    summary: "",
    strengths: []
  },
  {
    name: "Cristine Cabezas",
    role: "Head of Administration",
    image: "/images/optimized/cris4.webp",
    href: "/cristine-cabezas",
    summary: "Bringing precision, warmth and dependable coordination to every client relationship and every detail behind the scenes.",
    strengths: ["Organizational excellence", "Client support", "Clear communication", "Practical problem-solving"]
  },
  {
    name: "Mamerto Adao",
    role: "Facilities Inspection Officer",
    image: "/images/optimized/mame.webp",
    href: "/mamerto-adao",
    summary: "Protecting property standards through attentive inspections, practical expertise and a meticulous eye for detail.",
    strengths: ["Detailed inspections", "Quality assurance", "Maintenance assessment", "Technical reporting"]
  },
  {
    name: "Mary Joy Mendoza",
    role: "FM Operations Manager",
    image: "/images/optimized/joy1.webp",
    href: "/mary-joy-mendoza",
    summary: "Guiding facilities operations with calm leadership, responsive coordination and an unwavering focus on service quality.",
    strengths: ["Facilities operations", "Vendor coordination", "Team leadership", "Service delivery"]
  },
  {
    name: "William Galang",
    role: "Senior Property Manager",
    image: "/images/optimized/will.webp",
    href: "/william-galang",
    summary: "Combining technical understanding and operational discipline to deliver consistently well-managed properties.",
    strengths: ["Operational leadership", "Preventive maintenance", "Process optimization", "Contractor management"]
  },
  {
    name: "Rosewell Sangco",
    role: "Property Manager",
    image: "/images/optimized/rose1.webp",
    href: "/rosewell-sangco",
    summary: "",
    strengths: []
  },
  {
    name: "Carl Manalang",
    role: "Property Manager",
    image: "/images/optimized/car.webp",
    href: "/carl-manalang",
    summary: "",
    strengths: []
  }
];

export type TeamMember = (typeof defaultTeam)[number];
