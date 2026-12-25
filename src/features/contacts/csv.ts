import { z } from "zod";

export const maxRows = 2500;
export const maxBytes = 10 * 1024 * 1024;
export const fields = {
  full_name: "Full name", company_name: "Company", title: "Designation", department: "Department",
  location: "Location", email: "Professional email", profile_url: "Profile URL", notes: "Notes",
} as const;
export type Field = keyof typeof fields;
export const fieldKeys = Object.keys(fields) as Field[];
export const updateFields = fieldKeys.filter((key) => key !== "email");
export const emptyContact = Object.fromEntries(fieldKeys.map(key => [key, ""])) as Record<Field, string>;
export type CsvRow = { line: number; cells: string[] };
export type Draft = { line: number; values: typeof emptyContact };
export type Duplicate = { id: string; revision: number; email_normalized: string; full_name: string | null };
export type Choice = { include?: boolean; updates?: Field[] };

const aliases: Record<Field, string[]> = {
  full_name: ["name", "fullname", "contactname", "person"],
  company_name: ["company", "companyname", "org", "organisation", "organization", "employer"],
  title: ["title", "jobtitle", "designation", "role", "position"],
  department: ["department", "team", "function"],
  location: ["location", "city", "cityregion", "region"],
  email: ["email", "emailaddress", "workemail", "workemailaddress", "professionalemail", "professionalemailaddress"],
  profile_url: ["linkedin", "linkedinurl", "profile", "profileurl", "url"],
  notes: ["notes", "note", "comments"],
};

export function suggestMapping(headers: string[]) {
  const used = new Set<Field>();
  return headers.map(header => {
    const normalized = header.toLowerCase().replace(/[^a-z0-9]/g, "");
    const match = fieldKeys.find(key => !used.has(key) && aliases[key].includes(normalized));
    if (match) used.add(match);
    return match ?? "";
  });
}

export function parseCsv(text: string) {
  const source = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const delimiter = (source.split("\n", 1)[0].replace(/"(?:[^"]|"")*"/g, "").match(/[,;\t]/g) ?? [])
    .reduce<Record<string, number>>((counts, char) => ({ ...counts, [char]: (counts[char] ?? 0) + 1 }), {});
  const separator = [",", ";", "\t"].sort((a, b) => (delimiter[b] ?? 0) - (delimiter[a] ?? 0))[0];
  const records: CsvRow[] = [];
  let cells: string[] = [];
  let value = "", state: "plain" | "quoted" | "closed" = "plain";
  let line = 1, start = 1;

  function finishCell() {
    cells.push(value.trim());
    if (cells.length > 100) throw new Error("Use a CSV with at most 100 columns.");
    value = "";
    state = "plain";
  }

  function finishRow() {
    finishCell();
    if (cells.some(Boolean)) records.push({ line: start, cells });
    if (records.length > maxRows + 1) throw new Error(`Use a CSV with at most ${maxRows.toLocaleString()} data rows.`);
    cells = [];
  }

  for (let index = 0; index < source.length; index++) {
    const char = source[index];
    if (state === "quoted") {
      if (char === '"' && source[index + 1] === '"') { value += '"'; index++; }
      else if (char === '"') state = "closed";
      else value += char;
    } else if (char === separator) finishCell();
    else if (char === "\n") { finishRow(); start = line + 1; }
    else if (state === "closed" && (char === " " || char === "\t")) continue;
    else if (state === "closed") throw new Error(`Check the quotes on CSV line ${line}.`);
    else if (char === '"' && !value) state = "quoted";
    else if (char === '"') throw new Error(`Check the quotes on CSV line ${line}.`);
    else value += char;
    if (char === "\n") line++;
  }
  if (state === "quoted") throw new Error(`A quoted value starting on line ${start} is unfinished.`);
  if (value || cells.length || state === "closed") finishRow();
  const [header, ...rows] = records;
  if (!header || !rows.length) throw new Error("Choose a CSV with a header and at least one contact row.");
  if (rows.some(row => row.cells.length > header.cells.length)) throw new Error("Some rows contain more columns than the header. Check your CSV and try again.");
  return { headers: header.cells, rows };
}

export function mapRows(rows: CsvRow[], map: (Field | "")[]): Draft[] {
  return rows.map(row => {
    const values = { ...emptyContact };
    map.forEach((field, index) => { if (field) values[field] = row.cells[index] ?? ""; });
    if (values.profile_url && !values.profile_url.includes("://") && /^[\w.-]+\.[a-z]{2,}(?:[/?#]|$)/i.test(values.profile_url)) {
      values.profile_url = "https://" + values.profile_url;
    }
    return { line: row.line, values };
  });
}

export const csvValues = z.object({
  full_name: z.string().trim().max(160), company_name: z.string().trim().max(160),
  title: z.string().trim().max(160), department: z.string().trim().max(100), location: z.string().trim().max(160),
  email: z.string().trim().max(254).pipe(z.union([z.literal(""), z.email()])),
  profile_url: z.string().trim().max(500).pipe(z.union([z.literal(""), z.url({ protocol: /^https?$/ })])),
  notes: z.string().trim().max(2000),
});

export function reviewRows(drafts: Draft[], matches: Duplicate[]) {
  const byEmail = new Map(matches.map(match => [match.email_normalized, match]));
  const seen = new Set<string>();
  return drafts.map((draft) => {
    const email = draft.values.email.trim().toLowerCase();
    const parsed = csvValues.safeParse(draft.values);
    const issue = parsed.error?.issues[0];
    const field = issue?.path[0] as Field | undefined;
    const invalid = issue ? `Check ${field ? fields[field].toLowerCase() : "this row"}.`
      : !draft.values.full_name.trim() && !email ? "Add a name or email." : "";
    const repeated = !invalid && !!email && seen.has(email);
    if (!invalid && email) seen.add(email);
    const duplicate = !invalid && !repeated ? byEmail.get(email) : undefined;
    return { ...draft, invalid, repeated, duplicate, status: invalid ? "Invalid" : repeated || duplicate ? "Duplicate" : "Ready" };
  });
}
