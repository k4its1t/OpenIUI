#!/usr/bin/env node
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import {
  registerAppResource,
  registerAppTool,
  RESOURCE_MIME_TYPE,
} from "@modelcontextprotocol/ext-apps/server";
import { z } from "zod";
import { instructions, summarize } from "./core.js";
const uri = "ui://openiui/view.html";
const html =
  typeof OPENIUI_WIDGET === "string"
    ? OPENIUI_WIDGET
    : readFileSync(new URL("./widget.html", import.meta.url), "utf8");
function makeServer() {
  const server = new McpServer({ name: "openiui", version: "0.4.0" });
  registerAppResource(
    server,
    "OpenIUI",
    uri,
    { mimeType: RESOURCE_MIME_TYPE },
    async () => ({
      contents: [
        {
          uri,
          mimeType: RESOURCE_MIME_TYPE,
          text: html,
          _meta: { ui: { csp: { connectDomains: [], resourceDomains: [] } } },
        },
      ],
    }),
  );
  registerAppTool(
    server,
    "render_ui",
    {
      title: "OpenIUI",
      description:
        "Create interactive diagrams, simulations, custom local JS mini apps, calculators, forms or charts. Pass a complete spec object. " +
        instructions,
      inputSchema: {
        spec: z
          .object({
            version: z.literal(1),
            palette: z
              .object({
                accent: z.string().regex(/^#[A-Fa-f0-9]{6}$/),
                tint: z
                  .string()
                  .regex(/^#[A-Fa-f0-9]{6}$/)
                  .optional(),
                series: z
                  .array(z.string().regex(/^#[A-Fa-f0-9]{6}$/))
                  .min(1)
                  .max(8)
                  .optional(),
              })
              .strict()
              .optional(),
            blocks: z.array(z.record(z.string(), z.unknown())).min(1).max(80),
          })
          .strict(),
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false,
      },
      _meta: { ui: { resourceUri: uri } },
    },
    async ({ spec }) => {
      try {
        return {
          content: [{ type: "text", text: summarize(spec) }],
          structuredContent: { spec },
        };
      } catch (e) {
        return { isError: true, content: [{ type: "text", text: e.message }] };
      }
    },
  );
  return server;
}
if (!process.argv.includes("--http"))
  await makeServer().connect(new StdioServerTransport());
else {
  const port = Number(process.env.PORT ?? 8787);
  const http = createServer(async (req, res) => {
    const p = http.address().port;
    if (
      !["127.0.0.1:" + p, "localhost:" + p].includes(req.headers.host) ||
      (req.headers.origin &&
        req.headers.origin !== "http://" + req.headers.host)
    ) {
      res.writeHead(403).end();
      return;
    }
    if (req.url !== "/mcp") {
      res.writeHead(404).end();
      return;
    }
    if (req.method !== "POST") {
      res.writeHead(405, { Allow: "POST" }).end();
      return;
    }
    const server = makeServer(),
      transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
        enableJsonResponse: true,
      });
    res.on("close", () => server.close().catch(() => {}));
    try {
      await server.connect(transport);
      await transport.handleRequest(req, res);
    } catch {
      if (!res.headersSent) res.writeHead(500);
      res.end();
    }
  });
  http.listen(port, "127.0.0.1", () =>
    console.error("http://127.0.0.1:" + http.address().port + "/mcp"),
  );
}
