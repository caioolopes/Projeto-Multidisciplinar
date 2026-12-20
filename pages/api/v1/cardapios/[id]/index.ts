import type { NextApiRequest, NextApiResponse } from "next";
import { createRouter } from "next-connect";
import { prisma } from "../../../../../lib/prisma";
import controller from "../../../../../infra/controller";
import session from "../../../../../models/session";
import storeSession from "../../../../../models/session-loja";
import {
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from "../../../../../infra/errors";

const router = createRouter<NextApiRequest, NextApiResponse>();
router.get(getHandler);
router.patch(patchHandler);
router.delete(deleteHandler);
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

async function findItem(id: string) {
  const item = await prisma.cardapio.findUnique({ where: { id } });
  if (!item) {
    throw new NotFoundError({
      cause: null,
      message: "Item do cardápio não encontrado.",
      action: "Verifique o id informado e tente novamente.",
    });
  }
  return item;
}

async function getHandler(request: NextApiRequest, response: NextApiResponse) {
  const authenticated = await authenticate(request);
  const item = await findItem(String(request.query.id || ""));
  if (
    authenticated.type === "loja" &&
    item.lojaId !== authenticated.session.loja_id
  ) {
    throw new NotFoundError({
      cause: null,
      message: "Item do cardápio não encontrado.",
      action: "Verifique o id informado e tente novamente.",
    });
  }
  return response.status(200).json(item);
}

async function patchHandler(
  request: NextApiRequest,
  response: NextApiResponse,
) {
  const authenticated = await authenticate(request);
  if (authenticated.type !== "loja") {
    throw new UnauthorizedError({
      cause: null,
      message: "Somente a loja pode alterar o cardápio.",
      action: "Entre com a conta da loja para continuar.",
    });
  }
  const id = String(request.query.id || "");
  const existing = await findItem(id);
  if (
    authenticated.type === "loja" &&
    existing.lojaId !== authenticated.session.loja_id
  ) {
    throw new NotFoundError({
      cause: null,
      message: "Item do cardápio não encontrado.",
      action: "Verifique o id informado e tente novamente.",
    });
  }
  const body = request.body || {};
  const allowed = ["name", "description", "price", "stock", "status"];
  if (
    !Object.keys(body).length ||
    Object.keys(body).some((key) => !allowed.includes(key))
  ) {
    throw new ValidationError({
      cause: null,
      message: "Dados inválidos para atualizar o item do cardápio.",
      action: "Informe apenas nome, descrição, preço, estoque ou status.",
    });
  }
  const data = {
    ...(body.name !== undefined ? { name: String(body.name) } : {}),
    ...(body.description !== undefined
      ? { description: body.description ? String(body.description) : null }
      : {}),
    ...(body.price !== undefined ? { price: Number(body.price) } : {}),
    ...(body.stock !== undefined ? { stock: Number(body.stock) } : {}),
    ...(body.status !== undefined ? { status: body.status } : {}),
  };
  return response
    .status(200)
    .json(await prisma.cardapio.update({ where: { id }, data }));
}

async function deleteHandler(
  request: NextApiRequest,
  response: NextApiResponse,
) {
  const authenticated = await authenticate(request);
  if (authenticated.type !== "loja") {
    throw new UnauthorizedError({
      cause: null,
      message: "Somente a loja pode excluir itens do cardápio.",
      action: "Entre com a conta da loja para continuar.",
    });
  }
  const id = String(request.query.id || "");
  const existing = await findItem(id);
  if (
    authenticated.type === "loja" &&
    existing.lojaId !== authenticated.session.loja_id
  ) {
    throw new NotFoundError({
      cause: null,
      message: "Item do cardápio não encontrado.",
      action: "Verifique o id informado e tente novamente.",
    });
  }
  await prisma.cardapio.delete({ where: { id } });
  return response.status(204).end();
}
