import type { NextApiRequest, NextApiResponse } from "next";
import { createRouter } from "next-connect";
import { prisma } from "../../../../../lib/prisma";
import controller from "../../../../../infra/controller";
import session from "../../../../../models/session";
import { NotFoundError, ValidationError } from "../../../../../infra/errors";
import {
  accountIdSchema,
  accountPatchSchema,
} from "../../../../../lib/validations/account";

const router = createRouter<NextApiRequest, NextApiResponse>();

router.patch(patchHandler);

export default router.handler(controller.errorHandlers);

// Atualiza uma conta específica (PATCH /api/v1/accounts-receivable/:id)
async function patchHandler(
  request: NextApiRequest,
  response: NextApiResponse,
) {
  // 1. Verifica se o usuário está logado
  const sessionObject = await session.findOneValidByToken(
    request.cookies.session_id,
  );

  // 2. Pega o ID que veio na URL
  const accountId = String(request.query.id);

  const idValidation = accountIdSchema.safeParse(accountId);

  if (!idValidation.success) {
    throw new ValidationError({
      cause: idValidation.error,
      message: "O id da conta a receber é inválido.",
      action: "Informe um UUID válido para a conta.",
    });
  }

  // 3. Pega os campos enviados no corpo (body) da requisição
  const validation = accountPatchSchema.safeParse(request.body);

  if (!validation.success) {
    throw new ValidationError({
      cause: validation.error,
      message: "Dados inválidos para atualizar a conta a receber.",
      action: "Verifique os campos informados e tente novamente.",
    });
  }

  // 4. Busca a conta garantindo que ela existe E pertence ao usuário logado
  const existingAccount = await prisma.contaReceber.findFirst({
    where: {
      id: idValidation.data,
      userId: sessionObject.user_id,
    },
  });

  if (!existingAccount) {
    throw new NotFoundError({
      cause: null,
      message: "Conta a receber não encontrada.",
      action: "Verifique o id informado e tente novamente.",
    });
  }

  // 5. Atualiza somente os campos que foram enviados
  const updatedAccount = await prisma.contaReceber.update({
    where: {
      id: existingAccount.id,
    },
    data: {
      ...(validation.data.name !== undefined
        ? { name: validation.data.name }
        : {}),
      ...(validation.data.amount !== undefined
        ? { amount: validation.data.amount }
        : {}),
      ...(validation.data.dueDate !== undefined
        ? {
            dueDate: validation.data.dueDate
              ? new Date(validation.data.dueDate)
              : null,
          }
        : {}),
      ...(validation.data.status !== undefined
        ? { status: validation.data.status }
        : {}),
    },
  });

  return response.status(200).json(updatedAccount);
}
interface Transacao {
  amount: number;
  status: string;
}

export function soma(transacoes: Transacao[]): number {
  let somaValoresReceber = 0;

  for (const item of transacoes) {
    if (item.status === "PENDENT") {
      somaValoresReceber += item.amount;
    }
  }

  return somaValoresReceber;
}
