import type { NextApiRequest, NextApiResponse } from "next";
import { createRouter } from "next-connect";
import controller from "../../../../infra/controller";
import session from "../../../../models/session";
import loja from "../../../../models/loja";

const router = createRouter<NextApiRequest, NextApiResponse>();

router.get(getHandler);

export default router.handler(controller.errorHandlers);

async function getHandler(request: NextApiRequest, response: NextApiResponse) {
  await session.findOneValidByToken(request.cookies.session_id);
  const lojas = await loja.findAll();
  response.setHeader("Cache-Control", "no-store");
  return response.status(200).json(lojas);
}
