import { version as uuidVersion } from "uuid";
import orchestrator from "../../../../../orchestrator";
import loja from "../../../../../../models/loja";
import password from "../../../../../../models/password";
import { beforeAll, describe, test, expect } from "vitest";

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
});

describe("PATCH /api/v1/lojas/[lojaname]", () => {
  describe("Profile access", () => {
    test("Requires an active session", async () => {
      const response = await fetch(
        "http://localhost:3000/api/v1/lojas/LojaInexistente",
        {
          method: "PATCH",
        },
      );

      expect(response.status).toBe(401);
    });

    test("With duplicated 'lojaname'", async () => {
      await orchestrator.createLoja({
        lojaname: "user1",
      });

      const owner = await orchestrator.createLoja({
        lojaname: "user2",
      });

      const response = await fetch("http://localhost:3000/api/v1/lojas/user2", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: `session_id=${(await orchestrator.createSessionLoja(owner.id)).token}`,
        },
        body: JSON.stringify({
          lojaname: "user1",
        }),
      });

      expect(response.status).toBe(400);

      const responseBody = await response.json();

      expect(responseBody).toEqual({
        name: "ValidationError",
        message: "O lojaname informado já está sendo utilizado.",
        action: "Utilize outro lojaname para realizar esta operação.",
        status_code: 400,
      });
    });

    test("With duplicated 'email'", async () => {
      await orchestrator.createLoja({
        email: "email1@curso.dev",
      });

      const createdLoja2 = await orchestrator.createLoja({
        email: "email2@curso.dev",
      });

      const response = await fetch(
        `http://localhost:3000/api/v1/lojas/${createdLoja2.lojaname}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Cookie: `session_id=${(await orchestrator.createSessionLoja(createdLoja2.id)).token}`,
          },
          body: JSON.stringify({
            email: "email1@curso.dev",
          }),
        },
      );

      expect(response.status).toBe(400);

      const responseBody = await response.json();

      expect(responseBody).toEqual({
        name: "ValidationError",
        message: "O email informado já está sendo utilizado.",
        action: "Utilize outro email para realizar esta operação.",
        status_code: 400,
      });
    });

    test("With unique 'lojaname'", async () => {
      const createdLoja = await orchestrator.createLoja({});

      const response = await fetch(
        `http://localhost:3000/api/v1/lojas/${createdLoja.lojaname}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Cookie: `session_id=${(await orchestrator.createSessionLoja(createdLoja.id)).token}`,
          },
          body: JSON.stringify({
            lojaname: "uniqueUser2",
          }),
        },
      );

      expect(response.status).toBe(200);

      const responseBody = await response.json();

      expect(responseBody).toEqual({
        id: responseBody.id,
        lojaname: "uniqueUser2",
        email: createdLoja.email,
        created_at: responseBody.created_at,
        updated_at: responseBody.updated_at,
      });

      expect(uuidVersion(responseBody.id)).toBe(4);
      expect(Date.parse(responseBody.created_at)).not.toBeNaN();
      expect(Date.parse(responseBody.updated_at)).not.toBeNaN();

      expect(responseBody.updated_at > responseBody.created_at).toBe(true);
    });

    test("With unique 'email'", async () => {
      const createdLoja = await orchestrator.createLoja({});

      const response = await fetch(
        `http://localhost:3000/api/v1/lojas/${createdLoja.lojaname}`,

        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Cookie: `session_id=${(await orchestrator.createSessionLoja(createdLoja.id)).token}`,
          },
          body: JSON.stringify({
            email: "uniqueEmail2@curso.dev",
          }),
        },
      );

      expect(response.status).toBe(200);

      const responseBody = await response.json();

      expect(responseBody).toEqual({
        id: responseBody.id,
        lojaname: createdLoja.lojaname,
        email: "uniqueEmail2@curso.dev",
        created_at: responseBody.created_at,
        updated_at: responseBody.updated_at,
      });

      expect(uuidVersion(responseBody.id)).toBe(4);
      expect(Date.parse(responseBody.created_at)).not.toBeNaN();
      expect(Date.parse(responseBody.updated_at)).not.toBeNaN();

      expect(responseBody.updated_at > responseBody.created_at).toBe(true);
    });

    test("With new 'password'", async () => {
      const createdLoja = await orchestrator.createLoja({
        password: "newPassword1",
      });

      const response = await fetch(
        `http://localhost:3000/api/v1/lojas/${createdLoja.lojaname}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Cookie: `session_id=${(await orchestrator.createSessionLoja(createdLoja.id)).token}`,
          },
          body: JSON.stringify({
            password: "newPassword2",
          }),
        },
      );

      expect(response.status).toBe(200);

      const responseBody = await response.json();

      expect(responseBody).toEqual({
        id: responseBody.id,
        lojaname: createdLoja.lojaname,
        email: createdLoja.email,
        created_at: responseBody.created_at,
        updated_at: responseBody.updated_at,
      });

      expect(uuidVersion(responseBody.id)).toBe(4);
      expect(Date.parse(responseBody.created_at)).not.toBeNaN();
      expect(Date.parse(responseBody.updated_at)).not.toBeNaN();

      expect(responseBody.updated_at > responseBody.created_at).toBe(true);

      const lojaInDatabase = await loja.findOneByLojaname(createdLoja.lojaname);
      const correctPasswordMatch = await password.compare(
        "newPassword2",
        lojaInDatabase.password,
      );

      const incorrectPasswordMatch = await password.compare(
        "newPassword1",
        lojaInDatabase.password,
      );

      expect(correctPasswordMatch).toBe(true);
      expect(incorrectPasswordMatch).toBe(false);
    });
  });
});
