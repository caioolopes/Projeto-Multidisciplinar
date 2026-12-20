import { z } from "zod";

export const MAX_ACCOUNT_AMOUNT = 99999999.99;

const amountSchema = z
  .union([z.number(), z.string().trim()])
  .refine((value) => {
    const normalizedValue = String(value);

    return (
      /^\d+(?:\.\d{1,2})?$/.test(normalizedValue) &&
      Number.isFinite(Number(value)) &&
      Number(value) > 0 &&
      Number(value) <= MAX_ACCOUNT_AMOUNT
    );
  }, "O valor deve ser positivo, ter no máximo duas casas decimais e respeitar o limite do banco.")
  .transform(Number);

const statusSchema = z.enum(["PENDING", "PAID", "CANCELLED"]);

const accountFieldShape = {
  name: z.string().trim().min(1).max(150),
  amount: amountSchema,
  dueDate: z.iso.date().optional().nullable(),
  status: statusSchema,
};

export const accountFieldsSchema = z.object({
  ...accountFieldShape,
  status: statusSchema.default("PENDING"),
});

export const accountPatchSchema = z.object(accountFieldShape).partial();

export const accountIdSchema = z.uuid();
