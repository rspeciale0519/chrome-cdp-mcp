import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { registerNavigationTools } from './tools/navigation.js';
import { registerInteractionTools } from './tools/interaction.js';
import { registerReadingTools } from './tools/reading.js';
import { registerStateTools } from './tools/state.js';
import { registerViewportTools } from './tools/viewport.js';
import { registerTabsTools } from './tools/tabs.js';
import { registerWaitingTools } from './tools/waiting.js';
import { registerExportTools } from './tools/export.js';

const server = new McpServer({
  name: 'chrome-cdp-mcp',
  version: '1.0.0',
});

registerNavigationTools(server);
registerInteractionTools(server);
registerReadingTools(server);
registerStateTools(server);
registerViewportTools(server);
registerTabsTools(server);
registerWaitingTools(server);
registerExportTools(server);

const transport = new StdioServerTransport();
await server.connect(transport);
