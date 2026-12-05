export interface TeamMember {
  name: string;
  role: string;
  githubHandle: string;
  githubUrl: string;
  email?: string;
}

export const PROJECT_INFO = {
  appName: "OfferShield",
  projectTitle: "Project Topic 6 — Fake Job Offer Detector",
  groupName: "Team OfferShield (Group 6)",
  tagline:
    "Protecting freshers and job seekers against registration-fee scams, spoofed offer letters, and fraudulent recruiter profiles.",
  contactEmail: "neelesh.kirar1812@gmail.com",
  githubRepoUrl:
    "https://github.com/neeleshkirar1812-max/offershield-fake-job-detector",
  liveUrl: "https://offershield-fake-job-detector.onrender.com",
  helplineNumber: "1930",
  cybercrimePortal: "https://cybercrime.gov.in",
  teamMembers: [
    {
      name: "Neelesh Kirar",
      role: "Team Lead & Full-Stack Developer",
      githubHandle: "neeleshkirar1812-max",
      githubUrl: "https://github.com/neeleshkirar1812-max",
      email: "neelesh.kirar1812@gmail.com",
    },
    {
      name: "Pawan Patidar",
      role: "Developer & Collaborator",
      githubHandle: "pawanpatidar97",
      githubUrl: "https://github.com/pawanpatidar97",
    },
    {
      name: "Madiha Khan",
      role: "Developer & Collaborator",
      githubHandle: "Madihaaakhann",
      githubUrl: "https://github.com/Madihaaakhann",
    },
  ] satisfies TeamMember[],
};
