// A minimal MCP server that ships an apt.js MCP App.
// The UI is one HTML file (dist/mcp-app.html, apt.js inlined): no bundler, no build.
import { readFileSync } from 'node:fs';
import { McpServer } from '@modelcontextprotocol/server';
import { StdioServerTransport } from '@modelcontextprotocol/server/stdio';
import { registerAppTool, registerAppResource, RESOURCE_MIME_TYPE } from '@modelcontextprotocol/ext-apps/server';
import { z } from 'zod';

const html = readFileSync(new URL('../../dist/mcp-app.html', import.meta.url), 'utf8');
const uri = 'ui://apt/app.html';
const server = new McpServer({ name: 'apt-mcp-example', version: '1.0.0' });

// The view: the host reads this resource and renders it in a sandboxed iframe.
registerAppResource(server, 'apt app', uri, { description: 'apt.js MCP App' },
  async () => ({ contents: [{ uri, mimeType: RESOURCE_MIME_TYPE, text: html }] }));

// The tool: _meta.ui.resourceUri tells the host which view shows its result.
registerAppTool(server, 'echo', {
  title: 'Echo',
  description: 'Echoes the text back, shown in the apt.js app',
  inputSchema: { text: z.string() },
  _meta: { ui: { resourceUri: uri } },
}, async ({ text }) => ({
  content: [{ type: 'text', text: 'You said: ' + text }],
  structuredContent: { text, length: text.length, at: new Date().toISOString() },
}));

await server.connect(new StdioServerTransport());
