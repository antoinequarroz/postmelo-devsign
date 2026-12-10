/**
 * DevSign's MCP server ("Streamable HTTP" transport, stateless, JSON answers).
 *
 *   claude mcp add --transport http devsign https://devsign.postmelo.ch/api/mcp \
 *     --header "Authorization: Bearer dsn_…"
 *
 * The token is made in Réglages → Claude and belongs to one person.
 */
import { tokenUser, type User } from "@/server/db";
import { TOOLS, ToolError } from "@/server/mcp";

export const dynamic = "force-dynamic";

const PROTOCOL_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];

type Message = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> };

const result = (id: Message["id"], value: unknown) => ({ jsonrpc: "2.0", id, result: value });
const failure = (id: Message["id"], code: number, message: string) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });

function unauthorized(message: string) {
  return Response.json(failure(null, -32001, message), { status: 401, headers: { "WWW-Authenticate": 'Bearer realm="devsign", error="invalid_token"' } });
}

function handle(msg: Message, user: User) {
  switch (msg.method) {
    case "initialize": {
      const asked = String(msg.params?.protocolVersion ?? "");
      return result(msg.id, {
        protocolVersion: PROTOCOL_VERSIONS.includes(asked) ? asked : PROTOCOL_VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "devsign", title: "DevSign by PostMelo", version: "1.0.0" },
        instructions:
          "DevSign est l'atelier de design de la suite PostMelo : des fichiers faits de calques (cadres, rectangles, ellipses, textes, lignes, images). Lis get_design_system avant de dessiner, puis list_files ou create_file. Pose un cadre (frame) par écran, puis son contenu avec add_layers et frame_id. Ce que tu écris apparaît en direct chez la personne qui a le fichier ouvert : rends-lui le lien du fichier.",
      });
    }
    case "ping":
      return result(msg.id, {});
    case "tools/list":
      return result(msg.id, {
        tools: TOOLS.map((t) => ({ name: t.name, title: t.title, description: t.description, inputSchema: t.inputSchema, annotations: { readOnlyHint: t.readOnly, destructiveHint: t.destructive ?? false, openWorldHint: false } })),
      });
    case "tools/call": {
      const tool = TOOLS.find((t) => t.name === msg.params?.name);
      if (!tool) return failure(msg.id, -32602, `Outil inconnu : ${String(msg.params?.name)}`);
      try {
        const value = tool.run(user, (msg.params?.arguments as Record<string, unknown>) ?? {});
        return result(msg.id, { content: [{ type: "text", text: JSON.stringify(value) }], structuredContent: value });
      } catch (e) {
        const known = e instanceof ToolError;
        if (!known) console.error(`[mcp] ${tool.name}`, e);
        return result(msg.id, { content: [{ type: "text", text: known ? e.message : "Impossible pour le moment." }], isError: true });
      }
    }
    default:
      return failure(msg.id, -32601, `Méthode inconnue : ${msg.method}`);
  }
}

export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  if (!token) return unauthorized("Jeton manquant : crée-en un dans DevSign, Réglages → Claude.");
  const user = tokenUser(token);
  if (!user) return unauthorized("Jeton inconnu ou révoqué.");

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json(failure(null, -32700, "JSON invalide"), { status: 400 });
  }
  const batch = Array.isArray(body);
  const responses = [];
  for (const msg of (batch ? body : [body]) as Message[]) {
    // Notifications (no id) expect no answer.
    if (msg?.id === undefined || msg.id === null) continue;
    responses.push(handle(msg, user));
  }
  if (!responses.length) return new Response(null, { status: 202 });
  return Response.json(batch ? responses : responses[0]);
}

// No stream opened by the server: everything goes through POST.
export const GET = () => new Response(null, { status: 405, headers: { Allow: "POST" } });
export const DELETE = GET;
