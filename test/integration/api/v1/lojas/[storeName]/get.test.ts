import { version as uuidVersion } from "uuid";
import orchestrator from "../../../../../orchestrator";
import { beforeAll, describe, test, expect } from "vitest";
beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
});

describe("GET /api/v1/lojas/[lojaname]", () => {
  describe("Anonymous user", () => {
    test("With exact case match", async () => {
      await orchestrator.createLoja({
        lojaname: "test",
        email: "test@curso.dev",
        password: "senha123",
      });

      const response = await fetch(
        "http://localhost:3000/api/v1/lojas/test",
      );

      expect(response.status).toBe(200);

      const responseBody = await response.json();

      expect(responseBody).toEqual({
        id: responseBody.id,
        lojaname: "test",
        email: "test@curso.dev",
        created_at: responseBody.created_at,
        updated_at: responseBody.updated_at,
      });

      expect(uuidVersion(responseBody.id)).toBe(4);
      expect(Date.parse(responseBody.created_at)).not.toBeNaN();
      expect(Date.parse(responseBody.updated_at)).not.toBeNaN();
    });

    test("With case mismatch", async () => {
      await orchestrator.createLoja({
        lojaname: "CaseDiferente",
        email: "casediferente@curso.dev",
        password: "senha123",
      });

      const response = await fetch(
        "http://localhost:3000/api/v1/lojas/casediferente",
      );

      expect(response.status).toBe(200);

      const responseBody = await response.json();

      expect(responseBody).toEqual({
        id: responseBody.id,
        lojaname: "CaseDiferente",
        email: "casediferente@curso.dev",
        created_at: responseBody.created_at,
        updated_at: responseBody.updated_at,
      });

      expect(uuidVersion(responseBody.id)).toBe(4);
      expect(Date.parse(responseBody.created_at)).not.toBeNaN();
      expect(Date.parse(responseBody.updated_at)).not.toBeNaN();
    });

    test("With nonexistent lojaname", async () => {
      const response = await fetch(
        "http://localhost:3000/api/v1/lojas/LojaInexistente",
      );

      expect(response.status).toBe(404);

      const responseBody = await response.json();

      expect(responseBody).toEqual({
        name: "NotFoundError",
        message: "O lojaname informado não foi encontrado no sistema.",
        action: "Verifique se o lojaname está digitado corretamente.",
        status_code: 404,
      });
    });
  });
});
