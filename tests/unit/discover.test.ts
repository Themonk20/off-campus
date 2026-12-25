import { expect, test } from "vitest";
import { companyQuery } from "../../src/shared/discover";

test("accepts company names and canonicalizes LinkedIn company URLs", () => {
  expect(companyQuery(" Linear ")).toEqual({ name: "Linear", slug: "" });
  expect(companyQuery("www.linkedin.com/company/Northstar-Labs/?trk=test")).toEqual({ name: "northstar labs", slug: "northstar-labs" });
  expect(companyQuery("https://linkedin.com/in/example")).toBeNull();
  expect(companyQuery("https://linkedin.com.evil.example/company/example")).toBeNull();
});
