import { describe, expect, it } from "vitest";
import { mapRows, parseCsv, reviewRows, suggestMapping } from "../../src/features/contacts/csv";

describe("contact CSV import", () => {
  it("maps aliases, preserves quoted commas and multiline fields, and records source lines", () => {
    const { headers, rows } = parseCsv('\uFEFFFull Name,Org,Work Email,Notes\r\n"Lee, Kim",Example,lee@example.com,"Line 1\r\nLine ""2"""\r\nPat,Acme,pat@example.com,\r\n');
    const drafts = mapRows(rows, suggestMapping(headers));
    expect(drafts.map(row => row.line)).toEqual([2, 4]);
    expect(drafts[0].values).toMatchObject({ full_name: "Lee, Kim", company_name: "Example", notes: 'Line 1\nLine "2"' });
  });

  it("distinguishes existing contacts, repeats, malformed emails, and name-only rows", () => {
    const { headers, rows } = parseCsv("Name;Email\nKim;KIM@example.com\nKim;kim@example.com\nRae;broken\nPat;");
    const result = reviewRows(mapRows(rows, suggestMapping(headers)), [
      { id: "existing", revision: 2, email_normalized: "kim@example.com", full_name: "Kim" },
    ]);
    expect(result.map(row => row.status)).toEqual(["Duplicate", "Duplicate", "Invalid", "Ready"]);
    expect(result[0].duplicate?.revision).toBe(2);
    expect(result[1].repeated).toBe(true);
  });

  it("rejects unterminated quotes and rows wider than the header", () => {
    expect(() => parseCsv('Name,Email\n"Unfinished')).toThrow(/unfinished/);
    expect(() => parseCsv("Name\nTaylor,unexpected")).toThrow(/more columns/);
  });
});
