import { createRouter } from "next-connect";
import controller from "../../../../../infra/controller";
import loja from "../../../../../models/loja";

import session from "../../../../../models/session-loja";
import { NotFoundError } from "../../../../../infra/errors";

const router = createRouter();

router.get(getHandler);
router.patch(patchHandler);

export default router.handler(controller.errorHandlers);

async function getHandler(request, response) {
  const lojaname = request.query.storeName;
  const lojaFound = await loja.findOneByLojaname(lojaname);
  const { id, lojaname: name, email, created_at, updated_at } = lojaFound;
  return response
    .status(200)
    .json({ id, lojaname: name, email, created_at, updated_at });
}

async function patchHandler(request, response) {
  response.setHeader("Cache-Control", "no-store");
  const activeSession = await session.findOneValidByToken(
    request.cookies.session_id,
  );
  const owner = await loja.findOneById(activeSession.loja_id);
  if (
    owner.lojaname.toLowerCase() !==
    String(request.query.storeName).toLowerCase()
  ) {
    throw new NotFoundError({
      cause: null,
      message: "O lojaname informado não foi encontrado no sistema.",
      action: "Verifique se o lojaname está digitado corretamente.",
    });
  }

  const updated = await loja.update(owner.id, request.body);
  return response.status(200).json(loja.profile(updated));
}
