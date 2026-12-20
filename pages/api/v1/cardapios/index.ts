import type { NextApiRequest, NextApiResponse } from "next";
import { createRouter } from "next-connect";
import { prisma } from "../../../../lib/prisma";
import controller from "../../../../infra/controller";
import session from "../../../../models/session";
import storeSession from "../../../../models/session-loja";
import { ValidationError } from "../../../../infra/errors";

const router = createRouter<NextApiRequest, NextApiResponse>();
router.get(getHandler);
router.post(postHandler);
export default router.handler(controller.errorHandlers);

async function authenticate(request: NextApiRequest) {
  try {
    return {
      type: "cliente" as const,
      session: await session.findOneValidByToken(request.cookies.session_id),
    };
  } catch {
    return {
      type: "loja" as const,
      session: await storeSession.findOneValidByToken(
        request.cookies.session_id,
      ),
    };
  }
}

async function getHandler(request: NextApiRequest, response: NextApiResponse) {
  const authenticated = await authenticate(request);
  const lojaId =
    authenticated.type === "loja"
      ? authenticated.session.loja_id
      : String(request.query.lojaId || "");
  if (!lojaId) {
    throw new ValidationError({
      cause: null,
      message: "A loja é obrigatória.",
      action: "Informe o id da loja.",
    });
  }
  return response.status(200).json(
    await prisma.cardapio.findMany({
      where: { lojaId },
      orderBy: { name: "asc" },
    }),
  );
}

async function postHandler(request: NextApiRequest, response: NextApiResponse) {
  const authenticated = await authenticate(request);
  const { lojaId, name, description, price, stock, status } =
    request.body || {};
  const requestedStoreId =
    authenticated.type === "loja" ? authenticated.session.loja_id : lojaId;
  if (!requestedStoreId || !name || price === undefined) {
    throw new ValidationError({
      cause: null,
      message: "Dados incompletos para criar o item.",
      action: "Informe loja, nome e preço.",
    });
  }
  const item = await prisma.cardapio.create({
    data: {
      lojaId: String(requestedStoreId),
      name: String(name),
      description: description ? String(description) : null,
      price: Number(price),
      stock: Number(stock || 0),
      status: status || "INDISPONIVEL",
    },
  });
  return response.status(201).json(item);
}
