/* ==========================================================================
   LearnSphere — Application Data Store
   Pure JavaScript arrays & objects used to dynamically render courses,
   subscription plans, and FAQs across pages.
   ========================================================================== */

const COURSES_DATA = [
  {
    id: "web-fullstack",
    title: "Modern Web Development Bootcamp",
    category: "Web Development",
    level: "Beginner",
    duration: "24 Hours",
    lessons: 18,
    instructor: "Ananya Sharma",
    rating: "4.9",
    summary:
      "Master semantic HTML5, responsive CSS3 Grid & Flexbox, and interactive Vanilla JavaScript from scratch.",
    modules: [
      "Module 1: Semantic HTML5 & Accessibility",
      "Module 2: CSS3 Box Model, Flexbox & Grid Layouts",
      "Module 3: JavaScript DOM Manipulation & Events",
      "Module 4: Browser Storage (localStorage) & Capstone"
    ]
  },
  {
    id: "js-algorithms",
    title: "JavaScript Data Structures & Logic",
    category: "Web Development",
    level: "Intermediate",
    duration: "18 Hours",
    lessons: 14,
    instructor: "Rohan Mehta",
    rating: "4.8",
    summary:
      "Build problem-solving speed with arrays, stacks, queues, recursion, and clean ES6+ coding patterns.",
    modules: [
      "Module 1: Time Complexity & Big-O Basics",
      "Module 2: Arrays, Objects & Hash Maps",
      "Module 3: Recursion & Searching Algorithms",
      "Module 4: Asynchronous JS & Promises"
    ]
  },
  {
    id: "python-data",
    title: "Python & Data Science Foundations",
    category: "Data Science",
    level: "Beginner",
    duration: "28 Hours",
    lessons: 22,
    instructor: "Dr. Kabir Verma",
    rating: "4.9",
    summary:
      "Analyze real-world datasets, clean messy tables, and create insightful charts using Python.",
    modules: [
      "Module 1: Python Syntax & Control Flow",
      "Module 2: Working with Tabular Data",
      "Module 3: Exploratory Data Analysis",
      "Module 4: Predictive Modeling Mini-Project"
    ]
  },
  {
    id: "ml-applied",
    title: "Applied Machine Learning Lab",
    category: "Data Science",
    level: "Advanced",
    duration: "32 Hours",
    lessons: 25,
    instructor: "Meera Nair",
    rating: "4.7",
    summary:
      "Train supervised and unsupervised models, tune hyperparameters, and evaluate real metrics.",
    modules: [
      "Module 1: Regression & Classification Pipelines",
      "Module 2: Decision Trees & Ensembles",
      "Module 3: Clustering & Dimensionality Reduction",
      "Module 4: Model Evaluation & Deployment Concepts"
    ]
  },
  {
    id: "ui-ux-systems",
    title: "UI/UX Design & Wireframing Systems",
    category: "UI/UX Design",
    level: "Beginner",
    duration: "16 Hours",
    lessons: 12,
    instructor: "Sanya Kapoor",
    rating: "4.8",
    summary:
      "Learn color hierarchy, typography, user flows, and responsive component systems for web apps.",
    modules: [
      "Module 1: Visual Hierarchy & Typography",
      "Module 2: Color Contrast & Accessibility",
      "Module 3: User Journey Mapping",
      "Module 4: High-Fidelity Design Critique"
    ]
  },
  {
    id: "cloud-devops",
    title: "Cloud Computing & DevOps Essentials",
    category: "Cloud & AI",
    level: "Intermediate",
    duration: "20 Hours",
    lessons: 16,
    instructor: "Vikram Joshi",
    rating: "4.8",
    summary:
      "Understand Linux basics, CI/CD pipelines, container concepts, and scalable cloud architecture.",
    modules: [
      "Module 1: Cloud Service Models (IaaS, PaaS, SaaS)",
      "Module 2: Networking, DNS & HTTPS",
      "Module 3: Automation & Continuous Integration",
      "Module 4: Monitoring & Reliability Engineering"
    ]
  }
];

const PLANS_DATA = [
  {
    id: "starter",
    name: "Starter Learner",
    monthlyPrice: 12,
    annualPrice: 9,
    description: "Great for students exploring one skill track at a relaxed pace.",
    featured: false,
    features: [
      "Access to 15+ foundational courses",
      "Interactive module progress tracker",
      "Community discussion access",
      "Completion certificates"
    ]
  },
  {
    id: "pro",
    name: "Pro All-Access",
    monthlyPrice: 24,
    annualPrice: 18,
    description: "Unlimited learning across all tracks with live mentor reviews.",
    featured: true,
    features: [
      "Unlimited access to all 50+ courses",
      "Guided career roadmaps & projects",
      "Weekly live mentor Q&A sessions",
      "Verified skill certificates",
      "Offline downloadable study notes"
    ]
  },
  {
    id: "campus",
    name: "Campus / Team",
    monthlyPrice: 49,
    annualPrice: 39,
    description: "Built for study groups, university cohorts, and engineering teams.",
    featured: false,
    features: [
      "Up to 5 learner seats included",
      "Everything in Pro All-Access",
      "Shared cohort progress dashboard",
      "Dedicated project evaluation",
      "Priority email & chat support"
    ]
  }
];

const FAQ_DATA = [
  {
    question: "How does the LearnSphere subscription model work?",
    answer:
      "Instead of buying individual courses one by one, a single monthly or annual subscription unlocks unlimited access to structured tracks, hands-on projects, and verified certificates."
  },
  {
    question: "Can I switch between Monthly and Annual billing later?",
    answer:
      "Yes! You can upgrade, downgrade, or switch billing cycles at any time from your Learner Dashboard. Annual plans automatically save 25% compared to monthly billing."
  },
  {
    question: "Where is my enrolled course and subscription data stored?",
    answer:
      "Since this web application runs strictly on client-side HTML, CSS, and JavaScript, your active plan, bookmarked courses, and lesson checklists are saved locally in your browser via localStorage."
  },
  {
    question: "Do I get a certificate after completing a learning track?",
    answer:
      "Yes. All paid subscription tiers include verifiable completion certificates once you complete all modules in a course."
  },
  {
    question: "Is there a student discount or promo code available?",
    answer:
      "Yes! You can apply promo code LEARN20 on the Plans & Pricing page to get an extra 20% off your selected subscription."
  }
];
