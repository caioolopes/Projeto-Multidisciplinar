import { version as uuidVersion } from "uuid";
import setCookieParser from "set-cookie-parser";
import orchestrator from "../../../../orchestrator";
import session from "../../../../../models/session-loja";
import database from "../../../../../infra/database";
import { beforeAll, describe, test, expect } from "vitest";

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
});

describe("GET /api/v1/loja", () => {
  describe("Default loja", () => {
    test("With valid session", async () => {
      const createdLoja = await orchestrator.createLoja({
        lojaname: "LojaWithValidSession",
      });

      const sessionObject = await orchestrator.createSessionLoja(createdLoja.id);

      const response = await fetch("http://localhost:3000/api/v1/loja", {
        headers: {
          Cookie: `session_id=${sessionObject.token}`,
        },
      });

      expect(response.status).toBe(200);

      const cacheControl = response.headers.get("Cache-Control");
      expect(cacheControl).toBe(
        "no-store, no-cache, max-age=0, must-revalidate",
      );

      const responseBody = await response.json();

      expect(responseBody).toEqual({
        id: createdLoja.id,
        lojaname: "LojaWithValidSession",
        email: createdLoja.email,
        created_at: createdLoja.created_at.toISOString(),
        updated_at: createdLoja.updated_at.toISOString(),
      });

      expect(uuidVersion(responseBody.id)).toBe(4);
      expect(Date.parse(responseBody.created_at)).not.toBeNaN();
      expect(Date.parse(responseBody.updated_at)).not.toBeNaN();

      // Session renewal assertions
      const renewedSessionObject = await session.findOneValidByToken(
        sessionObject.token,
      );

      expect(
        renewedSessionObject.expires_at > sessionObject.expires_at,
      ).toEqual(true);
      expect(
        renewedSessionObject.updated_at > sessionObject.updated_at,
      ).toEqual(true);

      // Set-Cookie assertions
      const parsedSetCookie = setCookieParser(response, {
        map: true,
      });

      expect(parsedSetCookie.session_id).toEqual({
        name: "session_id",
        value: sessionObject.token,
        maxAge: session.EXPIRATION_IN_MILLISECONDS / 1000,
        path: "/",
        httpOnly: true,
      });
    });

    test("With halfway-expired session", async () => {
      const createdLoja = await orchestrator.createLoja({
        lojaname: "LojaWithHalfwayExpiredSession",
      });

      const sessionObject = await orchestrator.createSessionLoja(createdLoja.id);
      // Define meia validade no banco, que também é quem valida e renova sessões.
      await database.query({
        text: `UPDATE loja_sessions SET expires_at = NOW() + INTERVAL '15 days' WHERE id = $1;`,
        values: [sessionObject.id],
      });

      const response = await fetch("http://localhost:3000/api/v1/loja", {
        headers: {
          cookie: `session_id=${sessionObject.token}`,
        },
      });

      expect(response.status).toBe(200);

      const responseBody = await response.json();

      expect(responseBody).toEqual({
        id: createdLoja.id,
        lojaname: "LojaWithHalfwayExpiredSession",
        email: createdLoja.email,
        created_at: createdLoja.created_at.toISOString(),
        updated_at: createdLoja.updated_at.toISOString(),
      });

      expect(uuidVersion(responseBody.id)).toBe(4);
      expect(Date.parse(responseBody.created_at)).not.toBeNaN();
      expect(Date.parse(responseBody.updated_at)).not.toBeNaN();

      // Session renewal assertions
      const renewedSessionObject = await session.findOneValidByToken(
        sessionObject.token,
      );

      expect(
        renewedSessionObject.expires_at > sessionObject.expires_at,
      ).toEqual(true);
      expect(
        renewedSessionObject.updated_at > sessionObject.updated_at,
      ).toEqual(true);

      // Set‑Cookie assertions
      const parsedSetCookie = setCookieParser(response, {
        map: true,
      });

      expect(parsedSetCookie.session_id).toEqual({
        name: "session_id",
        value: sessionObject.token,
        maxAge: session.EXPIRATION_IN_MILLISECONDS / 1000,
        path: "/",
        httpOnly: true,
      });
    });

    test("With nonexistent session", async () => {
      const nonexistentToken =
        "f0b62a5ff97ae607701ceeee2e3c4987c4b9debb534410e2444f9eb2288b6e3b90158a71d086e31eabef9b36cbb549e1";

      const response = await fetch("http://localhost:3000/api/v1/loja", {
        headers: {
          cookie: `session_id=${nonexistentToken}`,
        },
      });

      expect(response.status).toBe(401);

      const responseBody = await response.json();

      expect(responseBody).toEqual({
        name: "UnauthorizedError",
        message: "Loja não possui sessão ativa.",
        action: "Verifique se esta loja está logada e tente novamente.",
        status_code: 401,
      });
    });

    test("With expired session", async () => {
      const createdLoja = await orchestrator.createLoja({
        lojaname: "LojaWithExpiredSession",
      });

      const sessionObject = await orchestrator.createSessionLoja(createdLoja.id);
      // A API usa NOW() no PostgreSQL; expira a sessão usando esse mesmo relógio.
      await database.query({
        text: `UPDATE loja_sessions SET expires_at = NOW() - INTERVAL '1 second' WHERE id = $1;`,
        values: [sessionObject.id],
      });

      const response = await fetch("http://localhost:3000/api/v1/loja", {
        headers: {
          Cookie: `session_id=${sessionObject.token}`,
        },
      });

      expect(response.status).toBe(401);

      const responseBody = await response.json();

      expect(responseBody).toEqual({
        name: "UnauthorizedError",
        message: "Loja não possui sessão ativa.",
        action: "Verifique se esta loja está logada e tente novamente.",
        status_code: 401,
      });
    });
  });
});
