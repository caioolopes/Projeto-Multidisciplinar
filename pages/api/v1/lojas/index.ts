import { createRouter } from "next-connect";
import controller from "../../../../infra/controller";
import loja from "../../../../models/loja";

const router = createRouter();

router.post(postHandler);

export default router.handler(controller.errorHandlers);

async function postHandler(request, response) {
  const userInputValues = request.body;
  const newLoja = await loja.create(userInputValues);
  return response.status(201).json(loja.profile(newLoja));
}
