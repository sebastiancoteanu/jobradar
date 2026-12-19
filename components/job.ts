export type Job = {
  id: string;
  source: string;
  url: string;
  location: string;
  schedule: string;
  observed: boolean;
  company: string;
  title: string;
  tech: string[];
  hours: number;
  publishedPay: string | null;
  salary: [number, number] | null;
  review: boolean;
  description: string;
  contract: string;
};
