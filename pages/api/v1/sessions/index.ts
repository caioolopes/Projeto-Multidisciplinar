import { createRouter } from "next-connect";
import controller from "../../../../infra/controller";
import authentication from "../../../../models/authentication";
import session from "../../../../models/session";

const router = createRouter();

router.post(postHandler);
router.delete(deleteHandler);

export default router.handler(controller.errorHandlers);

async function postHandler(request, response) {
  const userInputValues = request.body;

  const authenticatedUser = await authentication.getAuthenticatedUser(
    userInputValues.email,
    userInputValues.password,
  );

  const newSession = await session.create(authenticatedUser.id);

  controller.setSessionCookie(newSession.token, response);

  const { id, user_id, expires_at, created_at, updated_at } = newSession;
  response.setHeader("Cache-Control", "no-store");
  return response
    .status(201)
    .json({ id, user_id, expires_at, created_at, updated_at });
}

async function deleteHandler(request, response) {
  const sessionToken = request.cookies.session_id;
  const sessionObject = await session.findOneValidByToken(sessionToken);

  const expiredSession = await session.expireById(sessionObject.id);
  controller.clearSessionCookie(response);

  const { id, user_id, expires_at, created_at, updated_at } = expiredSession;
  response.setHeader("Cache-Control", "no-store");
  return response
    .status(200)
    .json({ id, user_id, expires_at, created_at, updated_at });
}
