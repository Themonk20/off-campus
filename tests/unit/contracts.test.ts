import { expect, test } from "vitest";
import { listQuery, pilotLimits, sendRequest } from "../../src/shared/contracts";

const id = "00000000-0000-4000-8000-000000000001";
const valid = { approvalIds: [id], requestKey: "demo", confirmed: true };

test("accepts a confirmed request", () => {
  expect(sendRequest.parse(valid)).toEqual(valid);
});

test.each([{ confirmed: false }, { userId: id }, { approvalIds: [id, id] },
  { approvalIds: [] }, { requestKey: " " }])("rejects %j", change => {
  expect(sendRequest.safeParse({ ...valid, ...change }).success).toBe(false);
});

test("applies pilot and pagination bounds", () => {
  expect(pilotLimits.parse({}).dailySends).toBe(10);
  expect(pilotLimits.safeParse({ dailySends: 21 }).success).toBe(false);
  expect(listQuery.parse({}).limit).toBe(25);
  expect(listQuery.safeParse({ limit: "51" }).success).toBe(false);
});
