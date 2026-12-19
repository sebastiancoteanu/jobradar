export type Job = {
  id: string;
  company: string;
  title: string;
  tech: string[];
  hours: number;
  salary: [number, number] | null;
  review: boolean;
  description: string;
  contract: string;
};
export const demo: Job[] = [
  {
    id: "orbit",
    company: "Orbit Labs",
    title: "Senior Full-Stack Engineer",
    tech: ["React", "TypeScript", "Node.js", "PostgreSQL"],
    hours: 2,
    salary: [130, 165],
    contract: "CIM",
    review: false,
    description:
      "Vei dezvolta platforma de analiză a datelor, de la interfețe pentru rapoarte interactive până la servicii de export asincron. Vei lucra direct cu echipa de produs pentru a îmbunătăți performanța rapoartelor mari.",
  },
  {
    id: "fold",
    company: "Foldworks",
    title: "Senior Product Engineer",
    tech: ["React", "TypeScript", "Go"],
    hours: 5,
    salary: [120, 150],
    contract: "B2B",
    review: false,
    description:
      "Vei construi un editor colaborativ pentru echipe distribuite. Vei proiecta interacțiunile din browser și API-urile pentru sincronizare în timp real.",
  },
  {
    id: "wave",
    company: "Wavegrid",
    title: "Senior Software Engineer",
    tech: ["Go", "ClickHouse", "Temporal"],
    hours: 8,
    salary: [110, 145],
    contract: "CIM",
    review: false,
    description:
      "Vei optimiza ingestia de evenimente și procesarea fluxurilor de date pentru o platformă de observabilitate.",
  },
  {
    id: "peak",
    company: "Peakline",
    title: "Senior Frontend Engineer",
    tech: ["React", "TypeScript", "GraphQL"],
    hours: 14,
    salary: [95, 135],
    contract: "CIM",
    review: false,
    description:
      "Vei dezvolta o bibliotecă de componente accesibile și ecrane de administrare pentru clienți enterprise.",
  },
  {
    id: "hex",
    company: "Hexnest",
    title: "Full-Stack Engineer III",
    tech: ["Vue", "Node.js", "PostgreSQL"],
    hours: 26,
    salary: null,
    contract: "B2B",
    review: true,
    description:
      "Vei implementa un sistem de facturare și reconciliere pentru companii cu mai multe entități juridice.",
  },
  {
    id: "box",
    company: "Boxloom",
    title: "Senior Backend Engineer",
    tech: ["Go", "Redis", "Temporal"],
    hours: 39,
    salary: [140, 175],
    contract: "B2B",
    review: false,
    description:
      "Vei construi servicii distribuite pentru procesarea comenzilor și vei îmbunătăți mecanismele de recuperare după erori.",
  },
];
