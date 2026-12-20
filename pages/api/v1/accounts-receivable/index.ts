import type { NextApiRequest, NextApiResponse } from "next";
import { createRouter } from "next-connect";
import { prisma } from "../../../../lib/prisma";
import controller from "../../../../infra/controller";
import session from "../../../../models/session";
import { NotFoundError, ValidationError } from "../../../../infra/errors";
import {
  accountFieldsSchema,
  accountIdSchema,
  accountPatchSchema,
} from "../../../../lib/validations/account";

const router = createRouter<NextApiRequest, NextApiResponse>();

router.post(postHandler);
router.get(getHandler);
router.patch(patchHandler);
router.delete(deleteHandler);

export default router.handler(controller.errorHandlers);

// Cria uma nova conta a receber (POST /api/v1/accounts-receivable)
async function postHandler(request: NextApiRequest, response: NextApiResponse) {
  const sessionObject = await session.findOneValidByToken(
    request.cookies.session_id,
  );

  const { name, amount, dueDate, status } = request.body;

  const validation = accountFieldsSchema.safeParse({
    name,
    amount,
    dueDate,
    status,
  });

  if (!validation.success) {
    throw new ValidationError({
      cause: validation.error,
      message: "Dados inválidos para criar a conta a receber.",
      action: "Verifique os campos informados e tente novamente.",
    });
  }

  const result = await createAccountReceivable({
    userId: sessionObject.user_id,
    ...validation.data,
    amount: validation.data.amount!,
  });

  return response.status(200).json({
    status: 200,
    message: "Solicitação processada com sucesso",
    data: result,
  });
}

// Lista todas as contas a receber do usuário (GET /api/v1/accounts-receivable)
async function getHandler(request: NextApiRequest, response: NextApiResponse) {
  const sessionObject = await session.findOneValidByToken(
    request.cookies.session_id,
  );

  const result = await prisma.contaReceber.findMany({
    where: {
      userId: sessionObject.user_id,
    },
    orderBy: {
      dueDate: "asc",
    },
  });

  return response.status(200).json(result);
}

async function patchHandler(
  request: NextApiRequest,
  response: NextApiResponse,
) {
  const sessionObject = await session.findOneValidByToken(
    request.cookies.session_id,
  );
  const id = String(request.query.id || request.body?.id || "");

  if (!id) {
    throw new ValidationError({
      cause: null,
      message: "O id da conta a receber é obrigatório.",
      action: "Informe o id da conta a receber que deseja atualizar.",
    });
  }

  const idValidation = accountIdSchema.safeParse(id);

  if (!idValidation.success) {
    throw new ValidationError({
      cause: idValidation.error,
      message: "O id da conta a receber é inválido.",
      action: "Informe um UUID válido para a conta.",
    });
  }

  const existingAccount = await prisma.contaReceber.findFirst({
    where: { id: idValidation.data, userId: sessionObject.user_id },
  });

  if (!existingAccount) {
    throw new NotFoundError({
      cause: null,
      message: "Conta a receber não encontrada.",
      action: "Verifique o id informado e tente novamente.",
    });
  }

  const validation = accountPatchSchema.safeParse(request.body);

  if (!validation.success) {
    throw new ValidationError({
      cause: validation.error,
      message: "Dados inválidos para atualizar a conta a receber.",
      action: "Verifique os campos informados e tente novamente.",
    });
  }

  const { name, amount, dueDate, status } = validation.data;
  const result = await prisma.contaReceber.update({
    where: { id: idValidation.data },
    data: {
      ...(name !== undefined ? { name } : {}),
      ...(amount !== undefined ? { amount } : {}),
      ...(dueDate !== undefined
        ? { dueDate: dueDate ? new Date(dueDate) : null }
        : {}),
      ...(status !== undefined ? { status } : {}),
    },
  });

  return response.status(200).json(result);
}

async function deleteHandler(
  request: NextApiRequest,
  response: NextApiResponse,
) {
  const sessionObject = await session.findOneValidByToken(
    request.cookies.session_id,
  );
  const id = String(request.query.id || request.body?.id || "");

  if (!id) {
    throw new ValidationError({
      cause: null,
      message: "O id da conta a receber é obrigatório.",
      action: "Informe o id da conta a receber que deseja excluir.",
    });
  }

  const existingAccount = await prisma.contaReceber.findFirst({
    where: { id, userId: sessionObject.user_id },
  });

  if (!existingAccount) {
    throw new NotFoundError({
      cause: null,
      message: "Conta a receber não encontrada.",
      action: "Verifique o id informado e tente novamente.",
    });
  }

  await prisma.contaReceber.delete({ where: { id } });

  return response.status(200).json({
    message: "Conta a receber excluída com sucesso.",
  });
}

interface CreateAccountReceivableInput {
  userId: string;
  name: string;
  amount: number;
  dueDate?: string | Date | null;
  status?: "PENDING" | "PAID" | "CANCELLED";
}

export async function createAccountReceivable(
  data: CreateAccountReceivableInput,
) {
  return prisma.contaReceber.create({
    data: {
      userId: data.userId,
      name: data.name,
      amount: data.amount,
      dueDate: data.dueDate ? new Date(data.dueDate) : null,
      status: data.status ?? "PENDING",
    },
  });
}
