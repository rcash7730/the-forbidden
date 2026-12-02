export type Article = {
  slug: string;
  category: string;
  title: string;
  summary: string;
  body: string;
};

export type Tool = {
  slug: string;
  name: string;
  category: string;
  tagline: string;
  description: string;
  install: string;
  commands: { cmd: string; desc: string }[];
  tips: string[];
};

export type Command = {
  category: string;
  cmd: string;
  desc: string;
  example?: string;
};

export type Scenario = {
  slug: string;
  title: string;
  objective: string;
  difficulty: string;
  xp: number;
  duration: string;
  category: string;
  steps: string[];
  hints: string[];
  success_criteria: string;
};

export const ARTICLES: Article[] = [
  {
    slug: "networking-fundamentals",
    category: "Networking",
    title: "Networking Fundamentals",
    summary: "A conceptual overview of how devices communicate across networks.",
    body: `**Layers and protocols**

Network communication is commonly described in layers. The physical and link layers move data across a local medium; the network layer routes packets between networks; and the transport and application layers provide communication services to software.

**Addressing and naming**

IP addresses identify network interfaces for packet delivery. DNS maps human-readable names to network records, while routing determines how packets travel between networks.

**Common application concepts**

HTTP transfers web content. TLS protects many application connections with encryption and server identity checks. Email and file-sharing protocols have their own conventions and security considerations.

**Safe practice**

Learn these concepts with diagrams, documentation, or a network you own or have explicit permission to study. Prefer secure protocols, keep network software updated, and avoid sending sensitive information over untrusted connections.`,
  },
  {
    slug: "security-and-privacy-basics",
    category: "Security Basics",
    title: "Security and Privacy Basics",
    summary: "Practical habits for protecting your own accounts and devices.",
    body: `**Protect accounts**

Use unique passwords, store them in a reputable password manager, and enable multi-factor authentication where available. Review account recovery options and sign-in notifications periodically.

**Protect devices**

Install operating-system and application updates from trusted sources. Use a screen lock, review app permissions, and remove software you no longer use.

**Protect information**

Keep more than one backup of important files, and check that you can restore from a backup. Be cautious with unexpected links and attachments; confirm sensitive requests through a separate trusted channel.

**Respond thoughtfully**

If you suspect an account or device is compromised, use the provider's official recovery process, change affected credentials from a trusted device, and contact the relevant support team.`,
  },
  {
    slug: "git-github-workflow",
    category: "Development",
    title: "Git & GitHub Survival Kit",
    summary: "A safe, repeatable workflow for tracking and reviewing software changes.",
    body: `**Keep work reviewable**

Use version control to record changes in small, clearly described steps. Review the diff before saving a change, and use a separate branch when work needs review before merging.

**Collaborate safely**

Pull requests make it easier to discuss changes, run checks, and keep a clear history. Verify the destination repository and branch before publishing work.

**Protect secrets**

Do not add passwords, private keys, or access tokens to source control. Use ignored local configuration files for development-only values, and rotate a credential if it is accidentally exposed.`,
  },
];

export const TOOLS: Tool[] = [];
export const COMMANDS: Command[] = [];
export const SCENARIOS: Scenario[] = [];

export const OFFLINE_QUIZ = [
  {
    question: "What is the main purpose of using layers to describe network communication?",
    options: [
      "To make every device use the same address",
      "To separate communication responsibilities into understandable parts",
      "To remove the need for software updates",
      "To guarantee that every connection is private",
    ],
    correct_option: 1,
    explanation: "Layering helps describe how separate parts of communication work together.",
  },
  {
    question: "What does DNS primarily help an application do?",
    options: [
      "Encrypt every file on a device",
      "Create a backup of browser history",
      "Map a readable domain name to network records",
      "Verify a user's password",
    ],
    correct_option: 2,
    explanation: "DNS provides records that help locate services by name.",
  },
  {
    question: "Which practice best reduces the impact of a reused password?",
    options: [
      "Change the username weekly",
      "Use a unique password for each account",
      "Disable account notifications",
      "Store passwords in an unprotected note",
    ],
    correct_option: 1,
    explanation: "Unique passwords prevent one exposed credential from unlocking other accounts.",
  },
  {
    question: "Why should important backups be tested?",
    options: [
      "To make the original files smaller",
      "To avoid installing security updates",
      "To disable multi-factor authentication",
      "To confirm that files can actually be restored",
    ],
    correct_option: 3,
    explanation: "A backup is useful only if it can be restored when needed.",
  },
  {
    question: "What is a sensible response to an unexpected request for sensitive information?",
    options: [
      "Reply immediately to avoid delay",
      "Forward it to all contacts",
      "Verify it through a separate trusted channel",
      "Turn off device updates",
    ],
    correct_option: 2,
    explanation: "A separate trusted channel can help confirm whether the request is legitimate.",
  },
];
