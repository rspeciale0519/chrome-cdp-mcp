import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { getConnection, getConsoleLogs, getNetworkLogs, clearConsoleLogs, clearNetworkLogs } from '../chrome.js';

export function registerReadingTools(server: McpServer): void {
  server.tool(
    'screenshot',
    'Take a screenshot of the page or a specific element',
    {
      selector: z.string().optional().describe('CSS selector to screenshot (default: full page)'),
      fullPage: z.boolean().optional().describe('Capture full scrollable page (default: false)'),
    },
    async ({ selector, fullPage }) => {
      const conn = await getConnection();
      const page = await conn.getActivePage();
      let buffer: Buffer;
      if (selector) {
        buffer = await page.locator(selector).screenshot();
      } else {
        buffer = await page.screenshot({ fullPage: fullPage ?? false });
      }
      return {
        content: [{ type: 'image', data: buffer.toString('base64'), mimeType: 'image/png' }],
      };
    }
  );

  server.tool(
    'snapshot',
    'Get the accessibility tree snapshot of the page',
    async () => {
      const conn = await getConnection();
      const page = await conn.getActivePage();
      const snapshot = await page.locator('body').ariaSnapshot();
      return {
        content: [{ type: 'text', text: snapshot }],
      };
    }
  );

  server.tool(
    'get_text',
    'Get the text content of an element',
    { selector: z.string().describe('CSS selector of the element') },
    async ({ selector }) => {
      const conn = await getConnection();
      const page = await conn.getActivePage();
      const text = await page.locator(selector).textContent();
      return {
        content: [{ type: 'text', text: text ?? '' }],
      };
    }
  );

  server.tool(
    'evaluate',
    'Execute JavaScript in the browser and return the result',
    { script: z.string().describe('JavaScript code to execute') },
    async ({ script }) => {
      const conn = await getConnection();
      const page = await conn.getActivePage();
      const result: unknown = await page.evaluate(script);
      const output = typeof result === 'string' ? result : JSON.stringify(result, null, 2);
      return {
        content: [{ type: 'text', text: output ?? 'undefined' }],
      };
    }
  );

  server.tool(
    'console_messages',
    'Get captured browser console messages',
    {
      clear: z.boolean().optional().describe('Clear messages after retrieving (default: false)'),
    },
    async ({ clear }) => {
      const logs = getConsoleLogs();
      const result = JSON.stringify(logs, null, 2);
      if (clear) {
        clearConsoleLogs();
      }
      return {
        content: [{ type: 'text', text: result }],
      };
    }
  );

  server.tool(
    'network_requests',
    'Get captured network request logs',
    {
      clear: z.boolean().optional().describe('Clear logs after retrieving (default: false)'),
    },
    async ({ clear }) => {
      const logs = getNetworkLogs();
      const result = JSON.stringify(logs, null, 2);
      if (clear) {
        clearNetworkLogs();
      }
      return {
        content: [{ type: 'text', text: result }],
      };
    }
  );

  server.tool(
    'get_page_info',
    'Get current page URL, title, and meta tags',
    async () => {
      const conn = await getConnection();
      const page = await conn.getActivePage();
      const info = await page.evaluate(() => {
        const metaTags: Record<string, string> = {};
        document.querySelectorAll('meta').forEach((meta) => {
          const name = meta.getAttribute('name') || meta.getAttribute('property') || '';
          const content = meta.getAttribute('content') || '';
          if (name && content) {
            metaTags[name] = content;
          }
        });
        return {
          url: window.location.href,
          title: document.title,
          meta: metaTags,
        };
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(info, null, 2) }],
      };
    }
  );

  server.tool(
    'get_attributes',
    'Get all HTML attributes of an element',
    { selector: z.string().describe('CSS selector of the element') },
    async ({ selector }) => {
      const conn = await getConnection();
      const page = await conn.getActivePage();
      const attrs = await page.locator(selector).first().evaluate((el) => {
        const result: Record<string, string> = {};
        for (const attr of el.attributes) {
          result[attr.name] = attr.value;
        }
        return result;
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(attrs, null, 2) }],
      };
    }
  );

  server.tool(
    'get_computed_styles',
    'Get computed CSS styles of an element',
    {
      selector: z.string().describe('CSS selector of the element'),
      properties: z.array(z.string()).optional().describe('Specific CSS properties to get'),
    },
    async ({ selector, properties }) => {
      const conn = await getConnection();
      const page = await conn.getActivePage();
      const styles = await page.locator(selector).first().evaluate(
        (el, props) => {
          const computed = window.getComputedStyle(el);
          const result: Record<string, string> = {};
          if (props && props.length > 0) {
            for (const prop of props) {
              result[prop] = computed.getPropertyValue(prop);
            }
          } else {
            for (const prop of computed) {
              result[prop] = computed.getPropertyValue(prop);
            }
          }
          return result;
        },
        properties ?? []
      );
      return {
        content: [{ type: 'text', text: JSON.stringify(styles, null, 2) }],
      };
    }
  );

  server.tool(
    'is_visible',
    'Check if an element is visible on the page',
    { selector: z.string().describe('CSS selector of the element') },
    async ({ selector }) => {
      const conn = await getConnection();
      const page = await conn.getActivePage();
      const visible = await page.locator(selector).first().isVisible();
      return {
        content: [{ type: 'text', text: String(visible) }],
      };
    }
  );
}
