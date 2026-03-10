import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { getConnection, setActivePage } from '../chrome.js';

export function registerTabsTools(server: McpServer): void {
  server.tool(
    'list_tabs',
    'List all open browser tabs',
    async () => {
      const conn = await getConnection();
      const contexts = conn.browser.contexts();
      const tabs: { index: number; url: string; title: string }[] = [];
      let index = 0;
      for (const ctx of contexts) {
        for (const page of ctx.pages()) {
          tabs.push({
            index,
            url: page.url(),
            title: await page.title(),
          });
          index++;
        }
      }
      return {
        content: [{ type: 'text', text: JSON.stringify(tabs, null, 2) }],
      };
    }
  );

  server.tool(
    'switch_tab',
    'Switch to a specific browser tab by index',
    { index: z.number().describe('Tab index (from list_tabs)') },
    async ({ index }) => {
      const conn = await getConnection();
      const contexts = conn.browser.contexts();
      let current = 0;
      for (const ctx of contexts) {
        for (const page of ctx.pages()) {
          if (current === index) {
            await page.bringToFront();
            setActivePage(page);
            return {
              content: [{ type: 'text', text: `Switched to tab ${index}: ${page.url()}` }],
            };
          }
          current++;
        }
      }
      return {
        content: [{ type: 'text', text: `Tab index ${index} not found. Total tabs: ${current}` }],
        isError: true,
      };
    }
  );
}
