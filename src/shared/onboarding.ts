export const onboardingSteps = ["about", "preferences", "resumes", "ready"] as const;
export type OnboardingStep = typeof onboardingSteps[number];

export const baseRoles = ["Product", "Data & Analytics", "Engineering", "Strategy & Consulting", "Operations", "Design", "Marketing", "Other"];
export const careerStages = ["University student", "Recent graduate", "Early-career professional (1–3 years)", "Exploring a new career path"] as const;
export const resumeCategories = {
  product: "Product Management",
  data: "Data & Analytics",
  engineering: "Engineering",
  strategy: "Strategy & Consulting",
  general: "General / Unassigned",
} as const;

export const resumeSizeLimit = 10 * 1024 * 1024;

export type ProfileDraft = {
  full_name: string;
  professional_email: string;
  education: { institution: string } | null;
  experience: { stage: string } | null;
  graduation_year: number | null;
  resumes_reviewed_at: string | null;
  onboarding_completed_at: string | null;
};

export type PreferenceDraft = {
  target_roles: string[];
  preferred_industries: string[];
  preferred_locations: string[];
  relocation: string | null;
};

export type ResumeDraft = {
  id: string;
  label: string;
  category: keyof typeof resumeCategories;
  created_at: string;
  current: { size_bytes: number } | null;
};

export function onboardingHref(step: OnboardingStep) {
  return step === "about" ? "/onboarding?step=about" : `/onboarding?step=${step}`;
}
