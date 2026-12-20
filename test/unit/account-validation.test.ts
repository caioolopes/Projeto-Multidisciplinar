import { describe, expect, test } from "vitest";
import {
  accountFieldsSchema,
  accountIdSchema,
  accountPatchSchema,
} from "../../lib/validations/account";

const validAccount = {
  name: "Fornecedor de Madeira",
  amount: 1500.5,
  dueDate: "2026-12-10",
  status: "PENDING",
};

describe("account validation", () => {
  test("accepts a valid account and defaults status", () => {
    const result = accountFieldsSchema.safeParse({
      name: validAccount.name,
      amount: validAccount.amount,
      dueDate: validAccount.dueDate,
    });

    expect(result.success).toBe(true);
    if (result.success) expect(result.data.status).toBe("PENDING");
  });

  test.each([-1, 10.123, 100000000, "not-a-number"])(
    "rejects invalid amount %s",
    (amount) => {
      expect(
        accountFieldsSchema.safeParse({ ...validAccount, amount }).success,
      ).toBe(false);
    },
  );

  test("rejects invalid name, date and status", () => {
    expect(
      accountFieldsSchema.safeParse({
        ...validAccount,
        name: "   ",
        dueDate: "2026-99-99",
        status: "UNKNOWN",
      }).success,
    ).toBe(false);
  });

  test("allows a partial update without requiring omitted fields", () => {
    expect(accountPatchSchema.safeParse({ amount: "25.50" })).toMatchObject({
      success: true,
      data: { amount: 25.5 },
    });
  });

  test.each(["not-a-uuid", "", "123"])("rejects invalid UUIDs: %s", (id) => {
    expect(accountIdSchema.safeParse(id).success).toBe(false);
  });

  test("accepts a UUID", () => {
    expect(
      accountIdSchema.safeParse("550e8400-e29b-41d4-a716-446655440000").success,
    ).toBe(true);
  });
});
