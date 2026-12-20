import { createRouter } from "next-connect";
import controller from "../../../../../infra/controller";
import user from "../../../../../models/user";

import session from "../../../../../models/session";
import { NotFoundError } from "../../../../../infra/errors";

const router = createRouter();

router.get(getHandler);
router.patch(patchHandler);

export default router.handler(controller.errorHandlers);

async function getHandler(request, response) {
  const username = request.query.username;
  const userFound = await user.findOneByUsername(username);
  const { id, username: name, created_at, updated_at } = userFound;
  return response
    .status(200)
    .json({ id, username: name, created_at, updated_at });
}

async function patchHandler(request, response) {
  response.setHeader("Cache-Control", "no-store");
  const activeSession = await session.findOneValidByToken(
    request.cookies.session_id,
  );
  const owner = await user.findOneById(activeSession.user_id);
  if (
    owner.username.toLowerCase() !==
    String(request.query.username).toLowerCase()
  ) {
    throw new NotFoundError({
      cause: null,
      message: "O username informado não foi encontrado no sistema.",
      action: "Verifique se o username está digitado corretamente.",
    });
  }

  const updated = await user.update(owner.id, request.body);
  return response.status(200).json(user.profile(updated));
}
