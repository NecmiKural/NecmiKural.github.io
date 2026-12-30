// What the page is arranged by: one section per skill, with its colours, a few sentences on the work
// behind it, and the projects that show it. The facts are the ones in the CV the site serves.

export interface Skill {
  id: string;
  name: string;
  // Two colours at a time. The dark scheme swaps them.
  ground: string;
  ink: string;
  lead: string;
  text: string[];
  tools: string;
  projects: string[];
}

export const INTRO = "Based in New Zealand, with commercial experience since 2021.";
// For search results, link previews and the structured data.
export const SUMMARY = "Software engineer in New Zealand. Back ends in C# and .NET, web and mobile apps, AI systems and machine learning.";

export const SKILLS: Skill[] = [
  {
    id: "backend", name: "Backend", ground: "#cfe0f8", ink: "#12306f",
    lead: "I build back ends in C# and .NET. For the past year I have been the only developer of a partner-management platform for forex brokers.",
    text: ["It runs on ASP.NET Core, with live updates and scheduled jobs. I am moving its databases from SQL Server to PostgreSQL."],
    tools: "C#, ASP.NET Core, Entity Framework Core, Dapper, SQL Server, PostgreSQL, SignalR, Hangfire, Java",
    projects: ["m365-copilot-proxy"],
  },
  {
    id: "mobile", name: "Mobile", ground: "#fad2dc", ink: "#74133a",
    lead: "I have shipped three Flutter apps to Google Play, two of them also to the App Store, as the only mobile developer.",
    text: ["One of them runs on iOS, Android and watch from a single codebase. Before that, I built the screens of a crypto-exchange app in a team of three."],
    tools: "Flutter, Dart, Riverpod, GetX, Firebase, Keycloak",
    projects: ["nunchi", "flutter-base"],
  },
  {
    id: "web", name: "Web", ground: "#dcefa6", ink: "#2b4708",
    lead: "I work in React, Next.js and Vue. Right now I am rebuilding a portal from Vue to Next.js, page by page, with end-to-end tests on both versions.",
    text: [],
    tools: "TypeScript, React, Next.js, Vue 3, Playwright, HTML, CSS",
    projects: ["sofra"],
  },
  {
    id: "ai", name: "AI", ground: "#dfd5fa", ink: "#40217f",
    lead: "I build tool-calling agents and retrieval systems, and measure them with evaluations that replay from recorded runs.",
    text: [],
    tools: "Python, MCP, PostgreSQL, pgvector, evaluations, prompt-injection testing",
    projects: ["provenance-tiered-rag", "bank-reconciliation-agent", "mcp-code-mode"],
  },
  {
    id: "machine-learning", name: "Machine learning", ground: "#c3ebe6", ink: "#0a4a4a",
    lead: "A Postgraduate Diploma in Computer Science with Master of AI coursework, completed with Distinction at the University of Waikato.",
    text: ["At work, I have analysed spectroscopy, fruit-quality and weather data in Python for a horticultural data company."],
    tools: "Python, PyTorch, scikit-learn, pandas, SciPy, WEKA",
    projects: [
      "birdclef-2026-audio-classification", "cell-culture-classification", "streaming-ensemble-classifier", "knn-data-streams",
      "transit-peak-hour-drift-detection", "bivariate-circular-split-trees", "oblivious-decision-tables-mdl", "research-writing-samples",
    ],
  },
  {
    id: "infrastructure", name: "Infrastructure", ground: "#ffe57a", ink: "#463a00",
    lead: "What I write, I also ship, on Linux with Docker and nginx.",
    text: ["The tools here are my own. One moves traffic between two versions of an app, and two hand work from one coding agent to another."],
    tools: "Docker, nginx, Linux, Envoy, CI/CD, Google Cloud, Rust",
    projects: ["crossfade", "onerig", "copass"],
  },
];
// The two sections after the skills.
export const TRY = { id: "try", name: "Try it", ground: "#dde1e8", ink: "#1f2836", lead: "Working things you can open in the browser now." };
export const ABOUT = {
  id: "about", name: "About", ground: "#ffffff", ink: "#000000",
  lead: "A chemistry degree from Istanbul, commercial software since 2021, and a postgraduate diploma in computer science from Waikato.",
  work: [
    ["Software Developer", "ARN Fintech, 2024 to present"],
    ["Analyst (casual)", "Horticultural data company, June to October 2026"],
    ["Mobile Developer", "Alnus Yatirim, 2022 to 2023"],
    ["Web Developer and Team Lead", "Nist Group, 2021 to 2022"],
  ],
  study: [
    ["Postgraduate Diploma, Computer Science", "University of Waikato, 2026"],
    ["BSc, Chemistry", "Istanbul University, 2024"],
  ],
};
export const PARTS = [...SKILLS, TRY, ABOUT];

// Pictures this site holds itself, by project: taken from the project's own demo.
export const SHOTS: Record<string, { file: string; width: number; height: number; alt: string; caption: string }> = {
  nunchi: {
    file: "nunchi.png", width: 780, height: 1560,
    alt: "Phone screenshot of Nunchi: the top half is upside down and in Korean, for the person across the table, and the bottom half shows the same conversation in English",
    caption: "One phone between two people. The top half faces the other person. A scripted demo conversation.",
  },
};
