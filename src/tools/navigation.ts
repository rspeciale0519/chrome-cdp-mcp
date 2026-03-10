import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { getConnection } from '../chrome.js';

export function registerNavigationTools(server: McpServer): void {
  server.tool(
    'navigate',
    'Navigate to a URL in the browser',
    { url: z.string().describe('The URL to navigate to') },
    async ({ url }) => {
      const conn = await getConnection();
      const page = await conn.getActivePage();
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
      const title = await page.title();
      return {
        content: [{ type: 'text', text: JSON.stringify({ url: page.url(), title }) }],
      };
    }
  );

  server.tool(
    'back',
    'Navigate back in browser history',
    async () => {
      const conn = await getConnection();
      const page = await conn.getActivePage();
      await page.goBack({ waitUntil: 'domcontentloaded' });
      return {
        content: [{ type: 'text', text: JSON.stringify({ url: page.url() }) }],
      };
    }
  );

  server.tool(
    'forward',
    'Navigate forward in browser history',
    async () => {
      const conn = await getConnection();
      const page = await conn.getActivePage();
      await page.goForward({ waitUntil: 'domcontentloaded' });
      return {
        content: [{ type: 'text', text: JSON.stringify({ url: page.url() }) }],
      };
    }
  );

  server.tool(
    'reload',
    'Reload the current page',
    async () => {
      const conn = await getConnection();
      const page = await conn.getActivePage();
      await page.reload();
      return {
        content: [{ type: 'text', text: JSON.stringify({ url: page.url() }) }],
      };
    }
  );
}
