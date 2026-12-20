import orchestrator from "../../../../orchestrator";
import { beforeAll, describe, test, expect } from "vitest";

beforeAll(async () => {
  await orchestrator.waitForAllServices();
});

describe("GET /api/v1/status", () => {
  describe("Anonymous user", () => {
    test("Retrieving current system status", async () => {
      const response = await fetch("http://localhost:3000/api/v1/status");
      expect(response.status).toBe(200);

      const responseBody = await response.json();

      const parsedUpdatedAt = new Date(responseBody.updated_at).toISOString();
      expect(responseBody.updated_at).toEqual(parsedUpdatedAt);

      expect(responseBody.dependencies.database.version).toMatch(/^\d+(?:\.\d+)+/);
      expect(responseBody.dependencies.database.max_connections).toBeGreaterThan(0);
      expect(
        responseBody.dependencies.database.opened_connections,
      ).toBeGreaterThanOrEqual(1);
    });
  });
});
