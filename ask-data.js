// Content for the "Ask me anything" chat. Edit the questions and answers here;
// ask.js only reads this file.
window.ASK_DATA = {
  limit: 3,
  intro: "Hi, I'm Shani.\nLet's talk design, AI, and everything in between",
  questions: [
    { id: "wix", q: "What did you work on at Wix?", keywords: ["wix", "work on", "own", "role", "job", "checkout", "agent"],
      a: "At Wix, I worked on eCommerce experiences, focusing on Cart & Checkout. I owned the UX of an AI-powered Checkout recommendations feature, taking it from concept to launch across the Wix ecosystem.",
      link: { label: "See the case study", href: "checkout-agent.html" } },
    { id: "ai", q: "How do you bring AI into design?", keywords: ["ai", "agent", "llm", "bring", "design for", "artificial", "claude"],
      a: "I see AI as a creative partner and a way to explore ideas faster. I use tools like Claude Code to experiment, build prototypes, explore design systems, and turn ideas into working experiences." },
    { id: "enjoy", q: "What do you enjoy outside of design?", keywords: ["enjoy", "outside of design", "hobby", "hobbies", "free time", "travel", "traveling", "music", "photography", "culture", "fun"],
      a: "I love traveling, listening to music, photography, and exploring different cultures. I believe inspiration can be found everywhere, and that the world around us constantly offers new perspectives on design." },
    { id: "build", q: "What are you building outside of work?", keywords: ["build", "building", "outside", "code", "side", "lucid", "app"],
      a: "I'm always exploring new ideas and building things on my own. Lately, I've been experimenting with AI-powered projects and finding new ways to connect design, technology, and creativity.",
      link: { label: "See Lucid", href: "dream-journal.html" } },
    { id: "process", q: "How do you approach a design challenge?", keywords: ["approach", "challenge", "process", "research", "how do you work"],
      a: "I start by understanding the problem and the people behind it. From there, I explore different directions, prototype, and iterate until the experience feels simple, intuitive, and meaningful." }
  ]
};
