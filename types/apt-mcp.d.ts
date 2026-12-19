// Type definitions for apt-mcp.js: $.mcp(), an MCP Apps view client for apt.js.
// Protocol: @modelcontextprotocol/ext-apps, version 2026-01-26.
import type { AptStatic } from './apt';

export interface McpImplementation { name: string; version: string; title?: string }

export interface McpContentBlock { type: string; text?: string; [key: string]: unknown }

export interface McpToolResult {
  content?: McpContentBlock[];
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
  [key: string]: unknown;
}

export interface McpHostContext {
  theme?: 'light' | 'dark';
  displayMode?: string;
  toolInfo?: { id?: string | number; tool: { name: string; [key: string]: unknown } };
  [key: string]: unknown;
}

export interface McpInitializeResult {
  protocolVersion: string;
  hostInfo: McpImplementation;
  hostCapabilities: Record<string, unknown>;
  hostContext: McpHostContext;
  [key: string]: unknown;
}

export interface McpHandlers {
  'ui/notifications/tool-input': { arguments?: Record<string, unknown> };
  'ui/notifications/tool-input-partial': { arguments?: Record<string, unknown> };
  'ui/notifications/tool-result': McpToolResult;
  'ui/notifications/tool-cancelled': { reason?: string };
  'ui/notifications/host-context-changed': McpHostContext;
  'ui/resource-teardown': Record<string, unknown>;
}

export interface McpApp {
  /** Resolves with the host's initialize result once the handshake is done. */
  ready: Promise<McpInitializeResult>;
  /** Host context, kept up to date by host-context-changed. The theme is also applied as
   *  <html data-theme="light|dark">. */
  context: McpHostContext;
  /** Handles a host notification or request; a request's result is the handler's return value. */
  on<K extends keyof McpHandlers>(method: K, handler: (params: McpHandlers[K]) => unknown): McpApp;
  on(method: string, handler: (params: any) => unknown): McpApp;
  /** Sends a JSON-RPC request to the host; rejects with the JSON-RPC error. */
  request<T = any>(method: string, params?: Record<string, unknown>): Promise<T>;
  /** Sends a JSON-RPC notification to the host. */
  notify(method: string, params?: Record<string, unknown>): void;
  /** tools/call through the host, to the MCP server. */
  callTool(name: string, args?: Record<string, unknown>): Promise<McpToolResult>;
  /** ui/message: adds a user message to the conversation. */
  message(text: string): Promise<{ isError?: boolean }>;
  /** ui/open-link: asks the host to open a URL. */
  openLink(url: string): Promise<{ isError?: boolean }>;
}

export type McpConnect = (appInfo: McpImplementation, appCapabilities?: Record<string, unknown>) => McpApp;

declare module './apt' {
  interface AptStatic { mcp: McpConnect }
}

declare const mcp: McpConnect;
export default mcp;
