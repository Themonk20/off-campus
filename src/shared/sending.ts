export const maxSendBatch = 20;

export type QueuedEmail = {
  id: string;
  batch_id: string;
  draft_id: string;
  revision: number;
  recipient_name: string | null;
  recipient_email: string;
  sender_email: string;
  subject: string;
  attachment: string | null;
  status: "queued" | "cancelled" | SendAttempt["status"];
  detail: string | null;
  created_at: string;
};

export type SendAttempt = {
  id: string;
  draft_id: string;
  revision: number;
  recipient_email: string;
  sender_email: string;
  subject: string;
  attachment: string | null;
  status: "sending" | "sent" | "failed" | "uncertain";
  detail: string | null;
  created_at: string;
};

export type ReadyEmail = {
  id: string;
  revision: number;
  name: string;
  email: string;
  subject: string;
  attachment: string | null;
};
