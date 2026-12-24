import React, { useEffect, useMemo, useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform
} from "framer-motion";
import {
  ArrowUpRight,
  BrainCircuit,
  Code2,
  Database,
  Download,
  Github,
  Layers3,
  Mail,
  Map,
  Menu,
  MessageSquareText,
  Phone,
  Route,
  ServerCog,
  ShieldCheck,
  Sparkles,
  X
} from "lucide-react";

const navItems = [
  { label: "Home", href: "#home" },
  { label: "About", href: "#about" },
  { label: "Solutions", href: "#solutions" },
  { label: "Projects", href: "#projects" },
  { label: "Skills", href: "#skills" },
  { label: "Contact", href: "#contact" }
];

const currentSkills = {
  Frontend: ["React", "Tailwind CSS", "JavaScript", "Responsive UI", "Framer Motion"],
  Backend: ["Django", "Node.js", "Express.js", "Kotlin", "REST APIs", "JWT Auth"],
  Database: ["PostgreSQL", "MongoDB", "MySQL", "SQLite"],
  "Tools & APIs": ["Gemini API", "Render", "Postman", "GitHub", "Email Automation"]
};

const learningSkills = ["Rust", "Angular", "TypeScript", "Next.js", "Docker", "Advanced AI Workflows", "Cloud Deployment"];

const proofPoints = [
  ["7", "ranked projects", "Architecture-led work across AI, backend systems, and automation."],
  ["AI", "workflow automation", "CRM features for scoring, follow-ups, and summaries."],
  ["Full", "product ownership", "From database and APIs to UI, deployment, and polish."]
];

const solutions = [
  {
    title: "Lead and CRM systems",
    body: "For businesses losing customers inside Excel sheets, WhatsApp chats, and untracked follow-ups.",
    result: "Clear pipeline, assignments, dashboards, and automation.",
    icon: BrainCircuit
  },
  {
    title: "Admin dashboards",
    body: "For owners who need to see sales, revenue, team activity, and operational status quickly.",
    result: "Dense, readable dashboards with practical metrics.",
    icon: Database
  },
  {
    title: "Asset and inventory tools",
    body: "For teams managing equipment, products, documents, or internal resources manually.",
    result: "Structured records, statuses, ownership, and search.",
    icon: Layers3
  },
  {
    title: "Safety and location apps",
    body: "For products that need maps, route decisions, reports, and location-aware user flows.",
    result: "Route logic, reporting, and mobile-friendly interfaces.",
    icon: ShieldCheck
  },
  {
    title: "Business automation",
    body: "For repetitive messages, proposal writing, email flows, imports, and manual admin work.",
    result: "AI-assisted outputs and workflow shortcuts.",
    icon: Sparkles
  },
  {
    title: "Client-ready web apps",
    body: "For ideas that need to become usable, deployed, and understandable products.",
    result: "Clean frontend, strong backend, and deployment support.",
    icon: ServerCog
  }
];

const projects = [
  {
    rank: "01",
    title: "Khetri",
    label: "Evidence-Aware Smart Farming",
    icon: BrainCircuit,
    visual: "image",
    image: "/khetri.png",
    fit: "contain",
    stack: ["React + TypeScript", "Express", "MongoDB", "FastAPI + ONNX", "React Native"],
    description:
      "Khetri turns farm context into explainable daily decisions for crop choice, irrigation, crop health, weather, and market signals. I helped shape a layered architecture: React web and Expo mobile clients share an Express API and MongoDB domain model, while a FastAPI + ONNX service runs crop-health inference. Decision engines preserve evidence, confidence, freshness, and offline-safe behaviour instead of presenting opaque AI outputs.",
    links: [
      { label: "View GitHub", href: "https://github.com/Devbysahilsingh/HackInMotion-RICR-HIM-1096", primary: true }
    ]
  },
  {
    rank: "02",
    title: "BuildFlow CRM",
    label: "AI CRM for Construction",
    icon: BrainCircuit,
    visual: "image",
    image: "/buildflow-thumbnail.png",
    stack: ["React", "Django REST", "PostgreSQL", "FastAPI AI", "Celery + Redis"],
    description:
      "I designed BuildFlow around the lead lifecycle: import, assignment, scoring, follow-up, site visit, proposal, and conversion. A React client consumes Django REST APIs backed by PostgreSQL, while a separate FastAPI service handles Gemini-powered scoring and drafting; Celery and Redis keep email work off the request path.",
    links: [
      { label: "Try the live demo", href: "https://buildflow-crm.nature-care-backend.workers.dev/demo", primary: true },
      { label: "30-second tour", href: "/demo/buildflow/index.html" },
      { label: "View GitHub", href: "https://github.com/krishAI04/contsruction-CRM-Website" }
    ]
  },
  {
    rank: "03",
    title: "Assetra",
    label: "Asset Management System",
    icon: Layers3,
    visual: "image",
    image: "/assetra-thumbnail.png",
    stack: ["Django", "Django REST Framework", "Kotlin", "SQLite", "OpenAPI"],
    description:
      "Assetra is a firm-scoped estate and asset-management workflow. I structured it around a Django core domain for clients, beneficiaries, assets, documents, approvals, and audit logs, then exposed the same system through server-rendered operations screens and documented REST APIs. I also used Kotlin in the project work.",
    links: [
      { label: "Try the live demo", href: "https://assetra-beta-two.vercel.app/demo/", primary: true },
      { label: "30-second tour", href: "/demo/assetra/index.html" },
      { label: "View GitHub", href: "https://github.com/krishAI04/assetra" }
    ]
  },
  {
    rank: "04",
    title: "ShECURE",
    label: "Women Safety Platform",
    icon: ShieldCheck,
    visual: "image",
    image: "/shecure-thumbnail.png",
    stack: ["React", "Node.js", "MongoDB", "OSRM", "k-NN"],
    description:
      "Rather than optimize only for distance, ShECURE scores the safety of candidate routes. OSRM supplies route options; the system maps streets to data-driven safety estimates using a k-nearest-neighbours model, averages route scores, and keeps user feedback separate as a transparent confidence signal.",
    links: [
      { label: "View GitHub", href: "https://github.com/krishAI04/Women-safety", primary: true }
    ]
  },
  {
    rank: "05",
    title: "Product Browser",
    label: "Scalable Product Discovery",
    icon: Database,
    visual: "image",
    image: "/product.png",
    fit: "contain",
    stack: ["PostgreSQL", "Search", "Scalability"],
    description:
      "A product-browsing project focused on how catalog data should be modeled, queried, and surfaced as the collection grows. The core approach is a PostgreSQL-backed browsing experience designed around reliable filtering, predictable data access, and room to scale.",
    links: []
  },
  {
    rank: "06",
    title: "AQI Route",
    label: "Pollution-Aware Mobile Routing",
    icon: Route,
    visual: "image",
    image: "/aqi route.png",
    fit: "contain",
    stack: ["Django", "OSMnx", "NetworkX", "Expo", "React Native"],
    description:
      "AQI Route compares paths by pollution exposure, not only distance. I separated routing and place APIs into a Django backend using OSMnx and NetworkX, then connected an Expo React Native client for GPS-led navigation and route choices on mobile.",
    links: [
      { label: "View GitHub", href: "https://github.com/krishAI04/AQI-route-final", primary: true }
    ]
  },
  {
    rank: "07",
    title: "Payment Slip",
    label: "Excel-to-PDF Business Automation",
    icon: MessageSquareText,
    visual: "image",
    image: "/payment slip.png",
    fit: "contain",
    stack: ["React", "FastAPI", "Excel Parsing", "PDF", "ZIP Export"],
    description:
      "A session-only utility that turns FORM-XVII workbooks into downloadable payment slips. The API validates employee rows, identifies work-order sections, generates one PDF page per employee, groups them by work order, and returns a single ZIP without retaining uploaded data.",
    links: [
      { label: "View GitHub", href: "https://github.com/krishAI04/payment-slip", primary: true }
    ]
  }
];

const workflow = [
  ["01", "Client Problem", "Understand where work is getting slow, scattered, or hard to measure."],
  ["02", "Business Flow", "Turn that problem into a simple workflow users can actually follow."],
  ["03", "Data & Logic", "Design the database, rules, permissions, and APIs behind the product."],
  ["04", "Clean Interface", "Build screens that make the next action obvious instead of confusing."],
  ["05", "Automation", "Add AI, email, maps, imports, or dashboards only where they reduce real effort."],
  ["06", "Deploy & Improve", "Ship the product, test the important paths, and refine what users touch most."]
];

const timeline = [
  {
    time: "2024 - Present",
    title: "Full-stack project ownership",
    body: "Built BuildFlow CRM, Assetra, and Shecure across Django, React, Node.js, PostgreSQL, MongoDB, AI workflows, APIs, and deployed web products."
  },
  {
    time: "Hackathons",
    title: "Fast adaptation under pressure",
    body: "Won a college hackathon with Shecure by turning a safety problem into a working route and reporting product under time pressure."
  },
  {
    time: "Freelance",
    title: "Client and creator workflows",
    body: "Worked through Upwork on YouTube/content operations, scriptwriting, production support, and client communication."
  }
];

const roles = ["CRMs that track every lead.", "dashboards owners understand.", "tools that replace spreadsheets.", "AI features that save manual effort.", "apps clients can actually use."];

// Tall blocks appear as soon as they scroll into view. Waiting for a share of the block (like 18%)
// keeps it hidden for good on phones, where a long section never fits that much on screen.
const IN_VIEW = { once: true, amount: "some", margin: "0px 0px -80px 0px" };

const sectionVariants = {
  hidden: { opacity: 0, y: 36 },
  visible: { opacity: 1, y: 0 }
};

const staggerParent = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.09
    }
  }
};

const staggerChild = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0 }
};

function useTypewriter(items) {
  const [index, setIndex] = useState(0);
  const [subIndex, setSubIndex] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion) {
      setSubIndex(items[0].length);
      return undefined;
    }

    const current = items[index];
    const doneTyping = !deleting && subIndex === current.length;
    const doneDeleting = deleting && subIndex === 0;
    const delay = doneTyping ? 1500 : deleting ? 42 : 78;

    const timer = window.setTimeout(() => {
      if (doneTyping) {
        setDeleting(true);
        return;
      }
      if (doneDeleting) {
        setDeleting(false);
        setIndex((currentIndex) => (currentIndex + 1) % items.length);
        return;
      }
      setSubIndex((value) => value + (deleting ? -1 : 1));
    }, delay);

    return () => window.clearTimeout(timer);
  }, [deleting, index, items, reduceMotion, subIndex]);

  return items[index].slice(0, subIndex);
}

function useActiveSection() {
  const [active, setActive] = useState("home");

  useEffect(() => {
    const sections = navItems
      .map((item) => document.querySelector(item.href))
      .filter(Boolean);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target?.id) setActive(visible.target.id);
      },
      { rootMargin: "-35% 0px -55% 0px", threshold: [0, 0.2, 0.6] }
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  return active;
}

function Section({ id, eyebrow, title, children, className = "" }) {
  return (
    <motion.section
      id={id}
      className={`section-pad container-page scroll-mt-24 ${className}`}
      variants={sectionVariants}
      initial="hidden"
      whileInView="visible"
      viewport={IN_VIEW}
      transition={{ duration: 0.65, ease: [0.2, 1, 0.3, 1] }}
    >
      {(eyebrow || title) && (
        <div className="mb-10 max-w-3xl">
          {eyebrow && <p className="label-caps mb-3 text-primary-strong">{eyebrow}</p>}
          {title && <h2 className="font-display text-3xl font-semibold text-on-surface md:text-4xl">{title}</h2>}
        </div>
      )}
      {children}
    </motion.section>
  );
}

function Navbar() {
  const [open, setOpen] = useState(false);
  const active = useActiveSection();

  const close = () => setOpen(false);

  return (
    <nav className="fixed left-0 top-0 z-50 w-full border-b border-white/10 bg-background/70 backdrop-blur-xl">
      <div className="container-page flex h-16 items-center justify-between">
        <a className="font-display text-lg font-bold tracking-tight text-on-surface focus-ring" href="#home" onClick={close}>
          Krish Yadav
        </a>

        <div className="hidden items-center gap-6 md:flex">
          {navItems.map((item) => {
            const isActive = active === item.href.slice(1);
            return (
              <a
                key={item.href}
                className={`label-caps border-b-2 pb-1 transition ${
                  isActive ? "border-primary-strong text-primary-strong" : "border-transparent text-on-surface-variant hover:text-primary"
                }`}
                href={item.href}
              >
                {item.label}
              </a>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          <a
            className="hidden items-center gap-2 rounded-lg bg-primary px-4 py-2 font-code text-xs font-semibold uppercase tracking-[0.08em] text-on-primary shadow-glow transition hover:opacity-90 sm:inline-flex"
            href="/Krish_Yadav_CV.pdf"
            download
          >
            <Download size={16} />
            Resume
          </a>
          <button
            className="focus-ring inline-flex rounded-lg border border-white/10 bg-white/5 p-2 text-on-surface md:hidden"
            type="button"
            aria-label="Toggle navigation"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            className="border-t border-white/10 bg-background/95 px-gutter py-4 backdrop-blur-xl md:hidden"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
          >
            <div className="flex flex-col gap-3">
              {navItems.map((item) => (
                <a
                  key={item.href}
                  className="label-caps rounded-lg px-3 py-2 text-on-surface-variant transition hover:bg-white/5 hover:text-primary"
                  href={item.href}
                  onClick={close}
                >
                  {item.label}
                </a>
              ))}
              <a
                className="mt-1 inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 font-code text-xs font-semibold uppercase tracking-[0.08em] text-on-primary"
                href="/Krish_Yadav_CV.pdf"
                download
                onClick={close}
              >
                <Download size={16} />
                Download Resume
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}

function HeroVisual() {
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const y = useTransform(scrollYProgress, [0, 0.35], [0, reduceMotion ? 0 : -28]);
  const rotate = useTransform(scrollYProgress, [0, 0.35], [0, reduceMotion ? 0 : 2]);

  return (
    <motion.div style={{ y, rotate }} className="relative mx-auto w-full max-w-lg">
      <div className="absolute -inset-6 rounded-[2rem] bg-primary-strong/10 blur-3xl" />
      <motion.div
        className="glass-card top-light relative overflow-hidden rounded-2xl p-5"
        animate={reduceMotion ? {} : { y: [0, -8, 0] }}
        transition={{ repeat: Infinity, duration: 7, ease: "easeInOut" }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-primary-strong/16 via-transparent to-secondary/10" />
        <div className="relative mb-5 flex items-center justify-between border-b border-white/10 pb-4">
          <div>
            <p className="label-caps text-primary-strong">Client workflow</p>
            <h3 className="mt-1 font-display text-xl font-semibold text-on-surface">From chaos to system</h3>
          </div>
          <div className="rounded-lg border border-secondary/30 bg-secondary/10 px-3 py-1 font-code text-xs text-secondary">Live</div>
        </div>
        <div className="relative grid gap-3">
          {[
            ["Messy leads", "Excel, calls, WhatsApp, ads"],
            ["Smart workflow", "Assignment, status, follow-up"],
            ["Owner clarity", "Revenue, conversion, team output"]
          ].map(([title, body], index) => (
            <motion.div
              key={title}
              className="rounded-xl border border-white/10 bg-background/65 p-4"
              initial={false}
              animate={reduceMotion ? {} : { x: [0, index === 1 ? 8 : -6, 0] }}
              transition={{ repeat: Infinity, duration: 6 + index, ease: "easeInOut" }}
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-strong/12 font-code text-sm text-primary-strong">
                  0{index + 1}
                </div>
                <div>
                  <h4 className="font-display text-base font-semibold text-on-surface">{title}</h4>
                  <p className="text-sm text-on-surface-variant">{body}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
        <div className="relative mt-5 grid grid-cols-3 gap-3">
          {["CRM", "AI", "Deploy"].map((item) => (
            <div key={item} className="rounded-lg border border-primary-strong/15 bg-primary-strong/8 px-3 py-2 text-center font-code text-xs text-primary-strong">
              {item}
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}

function Hero() {
  const typed = useTypewriter(roles);

  return (
    <section id="home" className="container-page flex min-h-[92dvh] scroll-mt-24 flex-col items-center gap-12 pb-16 pt-32 md:flex-row md:gap-14 md:pb-20 md:pt-24">
      <motion.div
        className="flex-1"
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.75, ease: [0.2, 1, 0.3, 1] }}
      >
        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary-strong/25 bg-primary-strong/10 px-3 py-1.5">
          <Sparkles size={15} className="text-primary-strong" />
          <span className="label-caps text-primary-strong">Full-stack developer for practical business apps</span>
        </div>
        <h1 className="max-w-4xl font-display text-4xl font-bold leading-tight text-on-surface md:text-6xl">
          I turn messy business workflows into <span className="text-primary">clean web apps</span>
        </h1>
        <p className="mt-5 min-h-8 font-code text-base text-on-surface-variant md:text-lg">
          I build <span className="text-primary-strong">{typed}</span>
          <span className="ml-1 inline-block h-5 border-r-2 border-primary-strong align-[-3px]" />
        </p>
        <p className="mt-5 max-w-2xl text-base leading-7 text-outline md:text-lg">
          I help clients replace scattered spreadsheets, manual follow-ups, and confusing admin work with fast, usable systems: CRMs, dashboards, automation tools, safety apps, and asset platforms.
        </p>
        <div className="mt-7 grid max-w-2xl grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {["Live deployed apps", "AI workflow features", "Frontend + backend", "Client-ready UI"].map((item) => (
            <span key={item} className="rounded border border-white/10 bg-white/[0.04] px-3 py-1.5 font-code text-xs text-on-surface-variant">
              {item}
            </span>
          ))}
        </div>
        <div className="mt-8 flex flex-col gap-4 sm:flex-row">
          <a
            className="focus-ring inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3 font-display text-sm font-semibold text-on-primary shadow-glow transition hover:opacity-90"
            href="#contact"
          >
            Discuss a Web App
            <ArrowUpRight size={18} />
          </a>
          <a
            className="glass-card glass-card-hover focus-ring inline-flex items-center justify-center gap-2 rounded-lg px-6 py-3 font-display text-sm font-semibold text-on-surface"
            href="#projects"
          >
            Explore Projects
            <ArrowUpRight size={18} />
          </a>
        </div>
      </motion.div>
      <div className="flex-1">
        <HeroVisual />
      </div>
    </section>
  );
}

function ProofStrip() {
  return (
    <motion.section
      className="container-page pb-16 pt-2 md:pb-20"
      variants={staggerParent}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.3 }}
    >
      <div className="grid overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl md:grid-cols-3">
        {proofPoints.map(([value, label, body], index) => (
          <motion.div key={label} className={`p-5 md:p-6 ${index > 0 ? "border-t border-white/10 md:border-l md:border-t-0" : ""}`} variants={staggerChild}>
            <div className="mb-2 font-display text-2xl font-semibold text-primary-strong md:text-3xl">{value}</div>
            <h3 className="mb-2 font-display text-lg font-semibold text-on-surface">{label}</h3>
            <p className="leading-7 text-outline">{body}</p>
          </motion.div>
        ))}
      </div>
    </motion.section>
  );
}

function About() {
  return (
    <Section id="about" eyebrow="About" title="I focus on the problem before the stack.">
      <div className="grid gap-10 md:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-5 text-lg leading-8 text-on-surface-variant">
          <p>
            I am a B.Tech CSE student at Jagran Lakecity University, Bhopal, building full-stack products around real workflows. I start with the decision a user needs to make or the task a team needs to finish, then design the data, backend rules, and interface to support it.
          </p>
          <p>
            My work spans AI-assisted CRM automation, firm-scoped asset workflows, safety scoring, pollution-aware routing, and document automation. I enjoy owning the complete path from problem framing and system architecture to a clear interface. I am also actively learning Rust and have used Kotlin alongside my web-stack work.
          </p>
        </div>
        <motion.div className="grid gap-4 sm:grid-cols-2" variants={staggerParent} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.35 }}>
          {[
            ["Full Stack", "Building complete flows from database to interface.", Layers3, "text-primary-strong"],
            ["Backend First", "Prioritizing data shape, APIs, and reliable logic.", ServerCog, "text-secondary"],
            ["Fast Learner", "Comfortable adapting to new tools when the product needs it.", Sparkles, "text-tertiary"]
          ].map(([title, body, Icon, color], index) => (
            <motion.div
              key={title}
              className={`glass-card glass-card-hover top-light rounded-xl p-5 ${index === 2 ? "sm:col-span-2" : ""}`}
              variants={staggerChild}
            >
              <Icon className={`mb-4 ${color}`} size={28} />
              <h3 className="mb-2 font-display text-xl font-semibold text-on-surface">{title}</h3>
              <p className="leading-7 text-outline">{body}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </Section>
  );
}

function Solutions() {
  return (
    <Section id="solutions" eyebrow="Solutions" title="Problems I can solve for clients.">
      <div className="mb-8 max-w-3xl text-lg leading-8 text-on-surface-variant">
        I am strongest when the project has a real workflow behind it: leads to manage, records to organize, reports to show, or repeated work that should be automated.
      </div>
      <motion.div
        className="grid gap-5 md:grid-cols-2 lg:grid-cols-3"
        variants={staggerParent}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.16 }}
      >
        {solutions.map(({ title, body, result, icon: Icon }, index) => (
          <motion.article
            key={title}
            className="glass-card glass-card-hover top-light group rounded-2xl p-6"
            variants={staggerChild}
            whileHover={{ y: -8 }}
            transition={{ duration: 0.25 }}
          >
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl border border-primary-strong/25 bg-primary-strong/10">
              <Icon className={index % 2 === 0 ? "text-primary-strong" : "text-secondary"} size={25} />
            </div>
            <h3 className="mb-3 font-display text-xl font-semibold text-on-surface">{title}</h3>
            <p className="mb-4 leading-7 text-on-surface-variant">{body}</p>
            <div className="rounded-lg border border-secondary/20 bg-secondary/8 px-3 py-2 font-code text-xs leading-5 text-secondary">
              Outcome: {result}
            </div>
          </motion.article>
        ))}
      </motion.div>
    </Section>
  );
}

function Skills() {
  return (
    <Section id="skills" eyebrow="Skills" title="The stack I use to turn ideas into products.">
      <motion.div
        className="grid gap-5 md:grid-cols-2 lg:grid-cols-4"
        variants={staggerParent}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
      >
        {Object.entries(currentSkills).map(([group, skills], index) => {
          const icons = [Code2, ServerCog, Database, Map];
          const Icon = icons[index] || Code2;
          return (
            <motion.div key={group} className="glass-card glass-card-hover top-light rounded-2xl p-6 text-center" variants={staggerChild}>
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-primary-strong/30 bg-primary-strong/10">
                <Icon className="text-primary-strong" size={30} />
              </div>
              <h3 className="mb-5 font-display text-xl font-semibold text-on-surface">{group}</h3>
              <div className="flex flex-wrap justify-center gap-2">
                {skills.map((skill) => (
                  <span key={skill} className="neon-badge">
                    {skill}
                  </span>
                ))}
              </div>
            </motion.div>
          );
        })}
      </motion.div>
      <div className="glass-card top-light mt-6 rounded-2xl p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="label-caps mb-2 text-secondary">Learning / exploring</p>
            <p className="max-w-2xl text-on-surface-variant">
              These are technologies I am actively open to applying next as projects grow more complex and production-focused.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {learningSkills.map((skill) => (
              <span key={skill} className="rounded border border-secondary/30 bg-secondary/10 px-2.5 py-1 font-code text-xs text-secondary">
                {skill}
              </span>
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}

function Workflow() {
  return (
    <Section eyebrow="Workflow" title="From abstract problem to working product.">
      <motion.div className="relative grid gap-4 md:grid-cols-3" variants={staggerParent} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }}>
        <div className="pointer-events-none absolute left-0 top-1/2 hidden h-px w-full bg-primary-strong/15 md:block" />
        {workflow.map(([number, title, body]) => (
          <motion.div key={number} className="glass-card glass-card-hover top-light relative rounded-xl p-5 text-center" variants={staggerChild}>
            <div className="mb-2 font-code text-2xl font-semibold text-primary-strong">{number}</div>
            <h3 className="mb-2 font-display text-xl font-semibold text-on-surface">{title}</h3>
            <p className="leading-7 text-outline">{body}</p>
          </motion.div>
        ))}
      </motion.div>
    </Section>
  );
}

function ProjectPreview({ project }) {
  if (project.visual === "image") {
    return (
      <div className="relative h-full w-full overflow-hidden bg-[radial-gradient(circle_at_28%_20%,rgba(56,189,248,0.16),transparent_18rem),linear-gradient(135deg,rgba(10,15,18,0.96),rgba(5,8,22,1))] p-3">
        <img
          className={`h-full w-full rounded-xl border border-white/10 shadow-glow-soft transition duration-700 group-hover:scale-[1.035] ${
            project.fit === "contain" ? "object-contain" : "object-cover object-top"
          }`}
          src={project.image}
          alt={`${project.title} project preview`}
          loading="lazy"
          decoding="async"
        />
      </div>
    );
  }

  return (
    <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_40%_30%,rgba(56,189,248,0.24),transparent_18rem),linear-gradient(135deg,rgba(15,20,24,1),rgba(5,8,22,1))] p-6">
      <div className="w-full max-w-sm space-y-4">
        <div className="flex items-center justify-between">
          <span className="font-code text-xs text-primary-strong">{project.label}</span>
          <project.icon className="text-secondary" size={26} />
        </div>
        {project.visual === "route" && (
          <div className="relative h-32 rounded-xl border border-primary-strong/20 bg-white/[0.03]">
            <div className="absolute left-7 top-8 h-16 w-48 rounded-full border-2 border-primary-strong/70 border-l-transparent border-t-transparent" />
            <div className="absolute bottom-7 right-10 h-3 w-3 rounded-full bg-secondary shadow-glow" />
            <div className="absolute left-9 top-7 h-3 w-3 rounded-full bg-primary-strong shadow-glow" />
          </div>
        )}
        {project.visual === "grievance" && (
          <div className="space-y-2 rounded-xl border border-primary-strong/20 bg-white/[0.03] p-4">
            <div className="h-2 w-4/5 rounded bg-primary-strong/40" />
            <div className="h-2 w-3/5 rounded bg-secondary/40" />
            <div className="mt-4 grid grid-cols-3 gap-2">
              <div className="h-12 rounded bg-primary-strong/15" />
              <div className="h-12 rounded bg-secondary/15" />
              <div className="h-12 rounded bg-tertiary/15" />
            </div>
          </div>
        )}
        {project.visual === "assetra" && (
          <div className="rounded-xl border border-primary-strong/20 bg-white/[0.03] p-4">
            <div className="mb-4 flex items-end gap-2">
              {[48, 80, 56, 104, 70].map((height) => (
                <div key={height} className="w-full rounded-t bg-primary-strong/40" style={{ height }} />
              ))}
            </div>
            <div className="h-2 w-2/3 rounded bg-outline-variant" />
          </div>
        )}
        {project.visual === "blog" && (
          <div className="rounded-xl border border-primary-strong/20 bg-white/[0.03] p-4">
            <div className="mb-3 h-4 w-2/3 rounded bg-primary-strong/35" />
            <div className="space-y-2">
              <div className="h-2 rounded bg-outline-variant" />
              <div className="h-2 w-5/6 rounded bg-outline-variant" />
              <div className="h-2 w-3/5 rounded bg-outline-variant" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Projects() {
  return (
    <Section id="projects" eyebrow="Selected work" title="Projects ranked by technical signal.">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <p className="max-w-2xl text-on-surface-variant">
          Each project explains the problem, architecture, and engineering decision behind it. You can use BuildFlow and Assetra right now with sample data, no login needed. Short on time? Watch the 30-second tour.
        </p>
        <a className="label-caps inline-flex items-center gap-2 text-primary-strong hover:underline" href="https://github.com/krishAI04" target="_blank" rel="noreferrer">
          See all on GitHub
          <ArrowUpRight size={16} />
        </a>
      </div>
      <motion.div className="grid gap-6 md:grid-cols-2" variants={staggerParent} initial="hidden" whileInView="visible" viewport={IN_VIEW}>
        {projects.map((project, index) => (
          <motion.article
            key={project.title}
            className={`glass-card glass-card-hover group overflow-hidden rounded-2xl ${index === 0 ? "md:col-span-2" : ""}`}
            variants={staggerChild}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            initial={{ opacity: 0, y: 30, scale: 0.98 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55, delay: index * 0.06, ease: [0.2, 1, 0.3, 1] }}
          >
            <div className={`grid ${index === 0 ? "md:grid-cols-[1.05fr_0.95fr]" : ""}`}>
              <div className={`relative overflow-hidden ${index === 0 ? "min-h-72 md:h-full md:min-h-[420px]" : "h-72"}`}>
                <ProjectPreview project={project} />
                <div className="absolute inset-0 bg-gradient-to-t from-surface via-transparent to-transparent opacity-75" />
              </div>
              <div className="p-6">
                <div className="mb-4 flex items-start justify-between gap-4">
                  <div>
                    <p className="label-caps mb-2 text-primary-strong">{project.rank} — {project.label}</p>
                    <h3 className="font-display text-2xl font-semibold text-on-surface">{project.title}</h3>
                    <p className="mt-2 font-code text-xs text-secondary">Architecture-led project</p>
                  </div>
                  <project.icon className="shrink-0 text-primary-strong" size={26} />
                </div>
                <p className="mb-5 leading-7 text-on-surface-variant">{project.description}</p>
                <div className="mb-5 flex flex-wrap gap-2">
                  {project.stack.map((tech) => (
                    <span className="neon-badge" key={tech}>
                      {tech}
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap gap-3">
                  {project.links.map((link) => (
                    <a
                      className={`focus-ring inline-flex items-center gap-2 rounded-lg px-4 py-2 font-code text-xs font-semibold uppercase tracking-[0.08em] transition ${
                        link.primary
                          ? "bg-primary text-on-primary shadow-glow hover:opacity-90"
                          : "border border-secondary/30 bg-secondary/10 text-secondary hover:border-primary/50 hover:text-primary"
                      }`}
                      href={link.href}
                      target="_blank"
                      rel="noreferrer"
                      key={link.label}
                    >
                      {link.label}
                      <ArrowUpRight size={16} />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </motion.article>
        ))}
      </motion.div>
    </Section>
  );
}

function Mindset() {
  return (
    <Section eyebrow="Mindset" title="What clients can expect from my work.">
      <motion.div className="grid gap-5 md:grid-cols-3" variants={staggerParent} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }}>
        <motion.div className="glass-card glass-card-hover top-light rounded-2xl p-7 md:col-span-2" variants={staggerChild}>
          <h3 className="mb-3 font-display text-2xl font-semibold text-primary-strong">Problem ownership</h3>
          <p className="text-lg leading-8 text-outline">
            I like owning the path from first client problem to working product: understanding the workflow, shaping the data, building the screens, and checking whether the final result saves time or improves clarity.
          </p>
        </motion.div>
        <motion.div className="glass-card glass-card-hover top-light rounded-2xl p-7 text-center" variants={staggerChild}>
          <ServerCog className="mx-auto mb-4 text-secondary" size={44} />
          <h3 className="font-display text-xl font-semibold text-on-surface">Reliable logic</h3>
        </motion.div>
        <motion.div className="glass-card glass-card-hover top-light rounded-2xl p-7 text-center" variants={staggerChild}>
          <Sparkles className="mx-auto mb-4 text-tertiary" size={44} />
          <h3 className="font-display text-xl font-semibold text-on-surface">Adaptability</h3>
        </motion.div>
        <motion.div className="glass-card glass-card-hover top-light rounded-2xl p-7 md:col-span-2" variants={staggerChild}>
          <h3 className="mb-3 font-display text-2xl font-semibold text-secondary">Client-friendly delivery</h3>
          <p className="text-lg leading-8 text-outline">
            My freelance background helps me communicate clearly, work with deadlines, and present software in a way that makes sense to non-technical clients too.
          </p>
        </motion.div>
      </motion.div>
    </Section>
  );
}

function Experience() {
  return (
    <Section id="experience" eyebrow="Experience" title="The evolution so far.">
      <div className="relative mx-auto max-w-3xl">
        <div className="absolute left-4 top-0 h-full w-px border-l border-dashed border-primary-strong/25 md:left-1/2" />
        <div className="space-y-8">
          {timeline.map((item, index) => (
            <motion.div
              key={item.title}
              className={`relative grid gap-5 md:grid-cols-2 ${index % 2 === 1 ? "md:[&>*:last-child]:col-start-1 md:[&>*:last-child]:row-start-1" : ""}`}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ duration: 0.55, delay: index * 0.08 }}
            >
              <div className={`pl-12 md:pl-0 ${index % 2 === 0 ? "md:pr-10 md:text-right" : "md:col-start-2 md:pl-10"}`}>
                <span className="label-caps text-outline">{item.time}</span>
              </div>
              <div className="absolute left-2.5 top-1 h-4 w-4 rounded-full border-4 border-background bg-primary-strong shadow-glow md:left-1/2 md:-translate-x-1/2" />
              <div className={`glass-card glass-card-hover top-light rounded-xl p-5 ${index % 2 === 0 ? "md:pl-10" : "md:pr-10 md:text-right"}`}>
                <h3 className="mb-2 font-display text-xl font-semibold text-primary-strong">{item.title}</h3>
                <p className="leading-7 text-outline">{item.body}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </Section>
  );
}

function Contact() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const mailHref = useMemo(() => {
    const subject = encodeURIComponent(`Portfolio contact from ${form.name || "visitor"}`);
    const body = encodeURIComponent(`Name: ${form.name}\nEmail: ${form.email}\n\n${form.message}`);
    return `mailto:krish39yadav@gmail.com?subject=${subject}&body=${body}`;
  }, [form]);

  return (
    <Section id="contact" eyebrow="Contact" title="Have a workflow that needs a web app?">
      <div className="grid gap-10 md:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-5">
          <p className="text-lg leading-8 text-on-surface-variant">
            Send me the problem, the current workflow, and what you want users to do. I can help turn it into a practical web app plan or working build.
          </p>
          {[
            [Mail, "Email", "krish39yadav@gmail.com", "mailto:krish39yadav@gmail.com", "text-primary-strong"],
            [Phone, "Phone", "+91 9039208734", "tel:+919039208734", "text-secondary"],
            [Github, "GitHub", "github.com/krishAI04", "https://github.com/krishAI04", "text-tertiary"],
            [ArrowUpRight, "LinkedIn", "linkedin.com/in/krish-yadav-65a519277", "https://www.linkedin.com/in/krish-yadav-65a519277", "text-primary"]
          ].map(([Icon, label, value, href, color]) => (
            <a key={label} className="glass-card glass-card-hover flex items-center gap-4 rounded-xl p-4" href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer">
              <Icon className={color} size={24} />
              <span>
                <span className="label-caps block text-outline">{label}</span>
                <span className="break-all text-on-surface">{value}</span>
              </span>
            </a>
          ))}
        </div>
        <form
          className="glass-card top-light rounded-2xl p-6"
          onSubmit={(event) => {
            event.preventDefault();
            window.location.href = mailHref;
          }}
        >
          <div className="grid gap-5">
            <label className="block">
              <span className="label-caps mb-2 block text-outline">Full name</span>
              <input
                className="focus-ring w-full rounded-lg border border-white/10 bg-surface-card px-4 py-3 text-on-surface"
                type="text"
                placeholder="Your name"
                value={form.name}
                onChange={(event) => setForm((value) => ({ ...value, name: event.target.value }))}
              />
            </label>
            <label className="block">
              <span className="label-caps mb-2 block text-outline">Email address</span>
              <input
                className="focus-ring w-full rounded-lg border border-white/10 bg-surface-card px-4 py-3 text-on-surface"
                type="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={(event) => setForm((value) => ({ ...value, email: event.target.value }))}
              />
            </label>
            <label className="block">
              <span className="label-caps mb-2 block text-outline">Message</span>
              <textarea
                className="focus-ring min-h-36 w-full resize-y rounded-lg border border-white/10 bg-surface-card px-4 py-3 text-on-surface"
                placeholder="How can I help?"
                value={form.message}
                onChange={(event) => setForm((value) => ({ ...value, message: event.target.value }))}
              />
            </label>
            <button className="focus-ring inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3 font-display text-sm font-semibold text-on-primary shadow-glow transition hover:opacity-90" type="submit">
              Start the Conversation
              <Mail size={18} />
            </button>
          </div>
        </form>
      </div>
    </Section>
  );
}

function Footer() {
  return (
    <footer className="container-page flex flex-col items-center justify-between gap-5 border-t border-white/10 py-10 text-center md:flex-row md:text-left">
      <div>
        <p className="font-display text-xl font-semibold text-on-surface">Krish Yadav</p>
        <p className="text-on-surface-variant">Full Stack Developer | Bhopal, India</p>
      </div>
      <p className="text-sm text-outline">Built with React, Tailwind CSS, and Framer Motion.</p>
      <div className="flex gap-4">
        <a className="label-caps text-on-surface-variant transition hover:text-primary" href="https://github.com/krishAI04" target="_blank" rel="noreferrer">
          GitHub
        </a>
        <a className="label-caps text-on-surface-variant transition hover:text-primary" href="https://www.linkedin.com/in/krish-yadav-65a519277" target="_blank" rel="noreferrer">
          LinkedIn
        </a>
        <a className="label-caps text-on-surface-variant transition hover:text-primary" href="mailto:krish39yadav@gmail.com">
          Email
        </a>
      </div>
    </footer>
  );
}

export default function App() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 100, damping: 30, restDelta: 0.001 });

  return (
    <div className="min-h-screen text-on-surface">
      <motion.div className="fixed left-0 top-0 z-[60] h-1 origin-left bg-primary-strong" style={{ scaleX }} />
      <Navbar />
      <main>
        <Hero />
        <ProofStrip />
        <About />
        <Solutions />
        <Projects />
        <Skills />
        <Workflow />
        <Mindset />
        <Experience />
        <Contact />
      </main>
      <Footer />
    </div>
  );
}
