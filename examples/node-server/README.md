# apt.js MCP App: Node server example

A minimal MCP server (stdio) with one tool, `echo`, whose result is shown in the apt.js MCP App
template (`dist/mcp-app.html`). The UI is a single HTML file: no bundler, no build.

```sh
cd examples/node-server
npm install
node server.js   # speaks MCP over stdio; add it to an MCP Apps host as a stdio server
```

- `registerAppResource` serves the template as `ui://apt/app.html` with the MIME type `text/html;profile=mcp-app`.
- `registerAppTool` links the `echo` tool to that view through `_meta.ui.resourceUri`.
- In the host, call the `echo` tool: the app shows the structured result, can run the tool again, and can post a message to the chat.

A server in Python, Go or any other language does the same: return the HTML string from `resources/read`, and set `_meta.ui.resourceUri` on the tool.
