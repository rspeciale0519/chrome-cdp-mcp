import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { getConnection } from '../chrome.js';

export function registerStateTools(server: McpServer): void {
  server.tool(
    'get_cookies',
    'Get browser cookies, optionally filtered by name',
    {
      name: z.string().optional().describe('Filter cookies by name'),
    },
    async ({ name }) => {
      const conn = await getConnection();
      const page = await conn.getActivePage();
      const cookies = await page.context().cookies();
      const filtered = name ? cookies.filter((c) => c.name === name) : cookies;
      return {
        content: [{ type: 'text', text: JSON.stringify(filtered, null, 2) }],
      };
    }
  );

  server.tool(
    'set_cookie',
    'Set a browser cookie',
    {
      name: z.string().describe('Cookie name'),
      value: z.string().describe('Cookie value'),
      domain: z.string().optional().describe('Cookie domain'),
      path: z.string().optional().describe('Cookie path (default: /)'),
    },
    async ({ name, value, domain, path }) => {
      const conn = await getConnection();
      const page = await conn.getActivePage();
      const url = page.url();
      let cookieDomain = domain;
      if (!cookieDomain) {
        try {
          cookieDomain = new URL(url).hostname;
        } catch {
          return { content: [{ type: 'text', text: 'Cannot set cookie: page URL is not valid' }], isError: true };
        }
        if (!cookieDomain) {
          return { content: [{ type: 'text', text: 'Cannot set cookie: page has no hostname' }], isError: true };
        }
      }
      await page.context().addCookies([
        {
          name,
          value,
          domain: cookieDomain,
          path: path ?? '/',
        },
      ]);
      return {
        content: [{ type: 'text', text: `Cookie "${name}" set on ${cookieDomain}` }],
      };
    }
  );

  server.tool(
    'get_local_storage',
    'Get localStorage values',
    {
      key: z.string().optional().describe('Specific key to get (returns all if omitted)'),
    },
    async ({ key }) => {
      const conn = await getConnection();
      const page = await conn.getActivePage();
      const result = await page.evaluate((k) => {
        if (k) {
          return { [k]: localStorage.getItem(k) };
        }
        const all: Record<string, string | null> = {};
        for (let i = 0; i < localStorage.length; i++) {
          const storageKey = localStorage.key(i);
          if (storageKey) {
            all[storageKey] = localStorage.getItem(storageKey);
          }
        }
        return all;
      }, key ?? null);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    }
  );

  server.tool(
    'set_local_storage',
    'Set a localStorage key-value pair',
    {
      key: z.string().describe('Storage key'),
      value: z.string().describe('Storage value'),
    },
    async ({ key, value }) => {
      const conn = await getConnection();
      const page = await conn.getActivePage();
      await page.evaluate(
        ({ k, v }) => localStorage.setItem(k, v),
        { k: key, v: value }
      );
      return {
        content: [{ type: 'text', text: `localStorage["${key}"] set` }],
      };
    }
  );
}
