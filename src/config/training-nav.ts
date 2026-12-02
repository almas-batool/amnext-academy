// Training menu — all categories use local Academy pages with amnext.tech content

export type TrainingLink = {
  label: string;
  href: string;
  external?: boolean;
};

export type TrainingCategory = {
  label: string;
  items: TrainingLink[];
};

export const TRAINING_NAV: TrainingCategory[] = [
  {
    label: "DevOps & Scripting",
    items: [
      {
        label: "DevOps with AI Automation (AWS/Azure + Python)",
        href: "/training/devops-with-ai-automation-aws-azure-python",
      },
      {
        label: "Site Reliability Engineering (SRE) (DevOps + Full Stack)",
        href: "/training/site-reliability-engineering-sre-devops-full-stack",
      },
      {
        label: "Scripting Expert: Python & Shell",
        href: "/training/scripting-expert-python-shell",
      },
      {
        label: "Scripting Expert: Python & PowerShell",
        href: "/training/scripting-expert-python-powershell",
      },
      {
        label: "Scripting Expert: Python & Shell & PowerShell",
        href: "/training/scripting-expert-python-shell-powershell",
      },
    ],
  },
  {
    label: "Audit & Security",
    items: [
      {
        label: "CISA + CISM : One-to-One",
        href: "/training/cisa-cism-one-to-one",
      },
      {
        label: "CISA + CISM: Group Batch (Fees Included)",
        href: "/training/cisa-cism-group-batch-fees-included",
      },
      {
        label: "CISA + CISM: Group Batch (Fees Excluded)",
        href: "/training/cisa-cism-group-batch-fees-excluded",
      },
    ],
  },
  {
    label: "Project Management",
    items: [
      {
        label: "6-Month one-to-one Expert Track(PMP, PSM, Safe, ITIL)",
        href: "/training/6-month-one-to-one-expert-track-pmp-psm-safe-itil",
      },
      {
        label: "3-Month Batch Fast-Track (PMP, PSM, Safe, POPM, ITIL)",
        href: "/training/3-month-batch-fast-track-pmp-psm-safe-popm-itil",
      },
    ],
  },
  {
    label: "AI & Machine Learning",
    items: [
      {
        label: "Master AI + ML + Gen AI(4-Month)",
        href: "/training/master-ai-ml-gen-ai-4-month",
      },
      {
        label: "Advanced AI Specialist (1-Month Intensive)",
        href: "/training/advanced-ai-specialist-1-month-intensive",
      },
      {
        label: "Machine Learning Specialist (1-Month Intensive)",
        href: "/training/machine-learning-specialist-1-month-intensive",
      },
      {
        label: "Generative AI & Prompting (1-Month Intensive)",
        href: "/training/generative-ai-prompting-1-month-intensive",
      },
    ],
  },
  {
    label: "Forward Deployed Engineer",
    items: [
      {
        label: "Forward Deployed Engineer One-to-One(9-Month)",
        href: "/training/forward-deployed-engineer-9-month-one-to-one",
      },
      {
        label: "Forward Deployed Engineer Batch(9-Month)",
        href: "/training/forward-deployed-engineer-9-month-batch",
      },
    ],
  },
];
