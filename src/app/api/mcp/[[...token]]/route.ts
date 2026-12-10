import { createHash, timingSafeEqual } from "node:crypto";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createPostsServer } from "@/lib/mcp/posts-server";

/**
 * MCP endpoint (Streamable HTTP, stateless) for writing news posts with an AI
 * assistant. Tools live in src/lib/mcp/posts-server.ts.
 *
 * Auth is one shared secret, MCP_TOKEN (32+ characters), sent either as
 *   Authorization: Bearer <token>        → https://…/api/mcp   (Claude Code, Cursor, …)
 * or in the path, for clients that can't send headers:
 *   https://…/api/mcp/<token>            (claude.ai / ChatGPT custom connectors)
 * Without MCP_TOKEN set the endpoint does not exist. Rotating the token
 * disconnects every client.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const digest = (s: string) => createHash("sha256").update(s).digest();

function authorized(request: Request, pathToken: string | undefined): boolean {
  const secret = process.env.MCP_TOKEN ?? "";
  if (secret.length < 32) return false;
  const header = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim();
  const given = header || pathToken;
  return Boolean(given) && timingSafeEqual(digest(given!), digest(secret));
}

const json = (status: number, message: string) =>
  Response.json({ jsonrpc: "2.0", error: { code: -32001, message }, id: null }, { status, headers: { "Cache-Control": "no-store" } });

async function handle(request: Request, ctx: { params: Promise<{ token?: string[] }> }): Promise<Response> {
  const { token } = await ctx.params;
  if (!process.env.MCP_TOKEN || (token && token.length > 1)) return new Response("Not found", { status: 404 });
  if (!authorized(request, token?.[0])) return json(401, "Unauthorized");

  const server = createPostsServer();
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  try {
    const response = await transport.handleRequest(request);
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("X-Robots-Tag", "noindex");
    return response;
  } finally {
    void server.close();
  }
}

export { handle as GET, handle as POST, handle as DELETE };
