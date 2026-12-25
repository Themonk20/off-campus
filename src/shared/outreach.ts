export const outcomes = {
  replied: "Replied",
  referred: "Referred",
  interview: "Interview scheduled",
  rejected: "Rejected",
  do_not_contact: "Do not contact",
} as const;

export type OutreachOutcome = keyof typeof outcomes;
export type OutreachEmail = {
  id: string;
  recipient_email: string;
  sender_email: string;
  subject: string;
  attachment: string | null;
  created_at: string;
  finished_at: string | null;
  outcome: OutreachOutcome | null;
  follow_up_on: string | null;
  name: string | null;
  company: string | null;
};

export function followUpDue(email: OutreachEmail, today: string) {
  return email.outcome === null && email.follow_up_on !== null && email.follow_up_on <= today;
}
