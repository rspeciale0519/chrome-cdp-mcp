import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { getConnection } from '../chrome.js';

export function registerWaitingTools(server: McpServer): void {
  server.tool(
    'wait_for',
    'Wait for an element to reach a specific state',
    {
      selector: z.string().describe('CSS selector to wait for'),
      state: z.enum(['attached', 'detached', 'visible', 'hidden']).optional()
        .describe('State to wait for (default: visible)'),
      timeout: z.number().optional().describe('Timeout in milliseconds (default: 30000)'),
    },
    async ({ selector, state, timeout }) => {
      const conn = await getConnection();
      const page = await conn.getActivePage();
      await page.locator(selector).waitFor({
        state: state ?? 'visible',
        timeout: timeout ?? 30000,
      });
      return {
        content: [{ type: 'text', text: `Element ${selector} is ${state ?? 'visible'}` }],
      };
    }
  );

  server.tool(
    'wait_for_navigation',
    'Wait for the page to finish loading',
    {
      timeout: z.number().optional().describe('Timeout in milliseconds (default: 30000)'),
    },
    async ({ timeout }) => {
      const conn = await getConnection();
      const page = await conn.getActivePage();
      await page.waitForLoadState('domcontentloaded', { timeout: timeout ?? 30000 });
      return {
        content: [{ type: 'text', text: `Navigation complete: ${page.url()}` }],
      };
    }
  );

  server.tool(
    'wait_for_network_idle',
    'Wait for network activity to settle',
    {
      timeout: z.number().optional().describe('Timeout in milliseconds (default: 30000)'),
    },
    async ({ timeout }) => {
      const conn = await getConnection();
      const page = await conn.getActivePage();
      await page.waitForLoadState('networkidle', { timeout: timeout ?? 30000 });
      return {
        content: [{ type: 'text', text: `Network idle: ${page.url()}` }],
      };
    }
  );
}
