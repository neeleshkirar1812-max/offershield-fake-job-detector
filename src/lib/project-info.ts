export interface TeamMember {
  name: string;
  initials: string;
  role: string;
  email?: string;
}

export const PROJECT_INFO = {
  appName: "OfferShield",
  projectTitle: "Project Topic 6 — Fake Job Offer Detector",
  groupName: "Team OfferShield • Group 6",
  tagline:
    "Protecting freshers and job seekers against registration-fee scams, spoofed offer letters, and fraudulent recruiter profiles.",
  contactEmail: "neelesh.kirar1812@gmail.com",
  liveUrl: "https://offershield-fake-job-detector.onrender.com",
  helplineNumber: "1930",
  cybercrimePortal: "https://cybercrime.gov.in",
  teamMembers: [
    {
      name: "Neelesh Kirar",
      initials: "NK",
      role: "Team Lead & Full-Stack Developer",
      email: "neelesh.kirar1812@gmail.com",
    },
    {
      name: "Pawan Patidar",
      initials: "PP",
      role: "Frontend & Scam Detection Developer",
    },
    {
      name: "Madiha Khan",
      initials: "MK",
      role: "Backend & QA Developer",
    },
  ] satisfies TeamMember[],
};
