export const maxAiDrafts = 20;
export const objectives = { chat: "Informational chat", referral: "Referral request", opportunity: "Explore opportunities" } as const;
export const tones = { warm: "Warm and concise", direct: "Direct and professional" } as const;
export type Recipient = { id: string; full_name: string | null; email: string | null; title: string | null; company_name: string | null; suppressed: boolean; verification_state: string };
export type Attachment = { id: string; filename: string; version_no: number };
export type ResumeOption = { id: string; label: string; current: Attachment | null };
export type Draft = {
  id: string; contact_id: string; resume_id: string | null; version_id: string | null;
  subject: string; body: string; objective: keyof typeof objectives; tone: keyof typeof tones; instructions: string;
  reviewed_at: string | null; reviewed_email: string | null; revision: number;
  recipient: Recipient; attachment: Attachment | null;
};

export function reviewIssue(draft: Draft, resumes: ResumeOption[]) {
  if (draft.recipient.suppressed) return "Do not contact";
  if (!draft.recipient.email) return "Missing recipient email";
  if (draft.recipient.verification_state === "invalid") return "Invalid recipient email";
  if (!draft.subject.trim() || !draft.body.trim()) return "Missing subject or message";
  if (draft.resume_id && (!draft.attachment || !resumes.some(file => file.id === draft.resume_id))) return "Attachment unavailable";
  return "";
}

export function isReviewed(draft: Draft, resumes: ResumeOption[]) {
  return !!draft.reviewed_at && draft.reviewed_email === draft.recipient.email && !reviewIssue(draft, resumes);
}
