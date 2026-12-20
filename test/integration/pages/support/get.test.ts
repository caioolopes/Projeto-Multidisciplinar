import { beforeAll, describe, expect, test } from "vitest";
import orchestrator from "../../../orchestrator";

beforeAll(async () => {
  await orchestrator.waitForAllServices();
});

describe("GET /support", () => {
  test("renders the support route and its configured or fallback state", async () => {
    const response = await fetch("http://localhost:3000/support");

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");

    const responseBody = await response.text();
    expect(responseBody).toContain("Suporte");
    expect(
      responseBody.includes("Canal de suporte indisponível") ||
        responseBody.includes("Fale com o suporte"),
    ).toBe(true);
  });
});
