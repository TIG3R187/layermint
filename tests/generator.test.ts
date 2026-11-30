// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { createGenerator } from "../packages/generator/server.mjs";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";

const servers: Server[] = [];
afterEach(async () => {
  await Promise.all(
    servers
      .splice(0)
      .map(
        (server) =>
          new Promise<void>((resolve) => server.close(() => resolve())),
      ),
  );
});
async function start(options = {}) {
  const server = createGenerator(options);
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}
const headers = {
  origin: "http://127.0.0.1:5173",
  "content-type": "application/json",
};
const body = {
  instruction: "Make the heading bigger",
  mode: "redesign",
  context: { selector: "body", structure: "<h1>Hello</h1>" },
  currentCss: "h1{color:green}",
};
describe("the optional local generator", () => {
  it("blocks unapproved origins without calling the provider", async () => {
    const mock = vi.fn();
    const url = await start({ env: {}, fetchImpl: mock });
    const response = await fetch(`${url}/generate`, {
      method: "POST",
      headers: { ...headers, origin: "https://evil.test" },
      body: JSON.stringify(body),
    });
    expect(response.status).toBe(403);
    expect(mock).not.toHaveBeenCalled();
  });
  it("reports missing keys and validates request shapes", async () => {
    const url = await start({ env: {} });
    expect((await fetch(`${url}/health`, { headers })).status).toBe(200);
    expect(
      (await fetch(`${url}/generate`, { method: "POST", headers, body: "{}" }))
        .status,
    ).toBe(400);
    expect(
      (
        await fetch(`${url}/generate`, {
          method: "POST",
          headers,
          body: JSON.stringify(body),
        })
      ).status,
    ).toBe(503);
  });
  it("passes selected context to the provider and accepts only validated CSS", async () => {
    const mock = vi
      .fn()
      .mockResolvedValue(
        new Response(
          JSON.stringify({
            content: [
              {
                type: "tool_use",
                name: "emit_css",
                input: {
                  css: "h1{font-size:42px}",
                  explanation: "Larger headings.",
                },
              },
            ],
          }),
          { status: 200 },
        ),
      );
    const url = await start({
      env: { ANTHROPIC_API_KEY: "test-key" },
      fetchImpl: mock,
    });
    const response = await fetch(`${url}/generate`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
    expect(response.status).toBe(200);
    expect((await response.json()).css).toBe("h1{font-size:42px}");
    const sent = JSON.parse(mock.mock.calls[0][1].body);
    expect(JSON.parse(sent.messages[0].content).selectedElement).toEqual(
      body.context,
    );
  });
  it("rejects a provider response with resource-loading CSS and enforces its local budget", async () => {
    const mock = vi
      .fn()
      .mockResolvedValue(
        new Response(
          JSON.stringify({
            content: [
              {
                type: "tool_use",
                name: "emit_css",
                input: {
                  css: "h1{background:url(https://evil.test)}",
                  explanation: "No.",
                },
              },
            ],
          }),
          { status: 200 },
        ),
      );
    const url = await start({
      env: { ANTHROPIC_API_KEY: "test-key", LAYERMINT_DAILY_LIMIT: "1" },
      fetchImpl: mock,
    });
    expect(
      (
        await fetch(`${url}/generate`, {
          method: "POST",
          headers,
          body: JSON.stringify(body),
        })
      ).status,
    ).toBe(422);
    expect(
      (
        await fetch(`${url}/generate`, {
          method: "POST",
          headers,
          body: JSON.stringify(body),
        })
      ).status,
    ).toBe(429);
    expect(mock).toHaveBeenCalledTimes(1);
  });
});
