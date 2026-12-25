import { randomUUID } from "node:crypto";

export function mailbox(value: string) {
  return /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(value) && value.length <= 254;
}

function foldBase64(data: Buffer) {
  return data.toString("base64").match(/.{1,76}/g)?.join("\r\n") ?? "";
}

function encodeSubject(subject: string) {
  const words: string[] = [];
  let chunk = "";
  for (const character of subject.trim()) {
    if (Buffer.byteLength(chunk + character) > 39) {
      words.push(chunk);
      chunk = "";
    }
    chunk += character;
  }
  if (chunk) words.push(chunk);
  return words.map(word => `=?UTF-8?B?${Buffer.from(word).toString("base64")}?=`).join("\r\n ");
}

export function gmailMessage(from: string, to: string, subject: string, body: string, attachment?: { filename: string; pdf: Buffer }) {
  if (!mailbox(from) || !mailbox(to)) throw new Error("Invalid email address");
  const boundary = `outreach-${randomUUID()}`;
  const text = ["Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64", "", foldBase64(Buffer.from(body))];
  const lines = [
    `From: <${from}>`, `To: <${to}>`, `Subject: ${encodeSubject(subject)}`,
    `Date: ${new Date().toUTCString()}`, "MIME-Version: 1.0",
  ];
  if (attachment) {
    const name = attachment.filename.replace(/[^a-z0-9._ -]/gi, "_").slice(0, 120) || "resume.pdf";
    lines.push(`Content-Type: multipart/mixed; boundary="${boundary}"`, "", `--${boundary}`, ...text, `--${boundary}`,
      "Content-Type: application/pdf", `Content-Disposition: attachment; filename="${name}"`,
      "Content-Transfer-Encoding: base64", "", foldBase64(attachment.pdf), `--${boundary}--`, "");
  } else {
    lines.push(...text, "");
  }
  return Buffer.from(lines.join("\r\n")).toString("base64url");
}
