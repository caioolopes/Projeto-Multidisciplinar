import { createRouter } from "next-connect";
import controller from "../../../../infra/controller";
import loja from "../../../../models/loja";
import sessionloja from "../../../../models/session-loja";

const router = createRouter();

router.get(getHandler);

export default router.handler(controller.errorHandlers);

async function getHandler(request, response) {
  const sessionToken = request.cookies.session_id;

  const sessionObject = await sessionloja.findOneValidByToken(sessionToken);
  const renewedSessionObject = await sessionloja.renew(sessionObject.id);
  controller.setSessionCookie(renewedSessionObject.token, response);

  const lojaFound = await loja.findOneById(sessionObject.loja_id);

  response.setHeader(
    "Cache-Control",
    "no-store, no-cache, max-age=0, must-revalidate",
  );
  return response.status(200).json(loja.profile(lojaFound));
}
