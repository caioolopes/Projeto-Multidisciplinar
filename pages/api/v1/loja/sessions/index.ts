import { createRouter } from "next-connect";
import controller from "../../../../../infra/controller";
import loja from "../../../../../models/loja";
import password from "../../../../../models/password";
import session from "../../../../../models/session-loja";
import { UnauthorizedError } from "../../../../../infra/errors";

const router = createRouter();
router.post(postHandler);
router.delete(deleteHandler);
export default router.handler(controller.errorHandlers);

async function postHandler(request, response) {
  let lojaFound;
  try {
    lojaFound = await loja.findOneByEmail(request.body?.email);
    if (!(await password.compare(request.body?.password, lojaFound.password))) {
      throw new Error("Senha não confere.");
    }
  } catch (error) {
    throw new UnauthorizedError({
      cause: error,
      message: "Dados de acesso da loja não conferem.",
      action: "Verifique o email e a senha da loja.",
    });
  }
  const newSession = await session.create(lojaFound.id);
  controller.setSessionCookie(newSession.token, response);
  response.setHeader("Cache-Control", "no-store");
  return response
    .status(201)
    .json({ id: newSession.id, loja_id: newSession.loja_id });
}

async function deleteHandler(request, response) {
  const current = await session.findOneValidByToken(request.cookies.session_id);
  const expired = await session.expireById(current.id);
  controller.clearSessionCookie(response);
  return response.status(200).json(expired);
}
