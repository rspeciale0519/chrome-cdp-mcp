import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { getConnection } from '../chrome.js';

export function registerInteractionTools(server: McpServer): void {
  server.tool(
    'click',
    'Click an element by CSS selector or text content',
    { selector: z.string().describe('CSS selector or text content to click') },
    async ({ selector }) => {
      const conn = await getConnection();
      const page = await conn.getActivePage();
      const isCssSelector = /^[.#\[\w]/.test(selector);
      if (isCssSelector) {
        await page.click(selector, { timeout: 5000 });
      } else {
        await page.getByText(selector, { exact: false }).click({ timeout: 5000 });
      }
      return {
        content: [{ type: 'text', text: `Clicked "${selector}"` }],
      };
    }
  );

  server.tool(
    'type',
    'Type text into an input element',
    {
      selector: z.string().describe('CSS selector of the input element'),
      text: z.string().describe('Text to type'),
      clear: z.boolean().optional().describe('Clear existing text first (default true)'),
    },
    async ({ selector, text, clear }) => {
      const conn = await getConnection();
      const page = await conn.getActivePage();
      if (clear !== false) {
        await page.fill(selector, text);
      } else {
        await page.type(selector, text);
      }
      return {
        content: [{ type: 'text', text: `Typed into ${selector}` }],
      };
    }
  );

  server.tool(
    'fill_form',
    'Fill multiple form fields at once',
    {
      fields: z.array(
        z.object({
          selector: z.string().describe('CSS selector of the field'),
          value: z.string().describe('Value to fill'),
        })
      ).describe('Array of {selector, value} pairs'),
    },
    async ({ fields }) => {
      const conn = await getConnection();
      const page = await conn.getActivePage();
      for (const field of fields) {
        await page.fill(field.selector, field.value);
      }
      return {
        content: [{ type: 'text', text: `Filled ${fields.length} form fields` }],
      };
    }
  );

  server.tool(
    'select_option',
    'Select an option from a dropdown',
    {
      selector: z.string().describe('CSS selector of the select element'),
      value: z.string().describe('Value to select'),
    },
    async ({ selector, value }) => {
      const conn = await getConnection();
      const page = await conn.getActivePage();
      await page.selectOption(selector, value);
      return {
        content: [{ type: 'text', text: `Selected "${value}" in ${selector}` }],
      };
    }
  );

  server.tool(
    'press_key',
    'Press a keyboard key',
    {
      key: z.string().describe('Key to press (e.g. Enter, Tab, ArrowDown)'),
      selector: z.string().optional().describe('CSS selector to focus before pressing'),
    },
    async ({ key, selector }) => {
      const conn = await getConnection();
      const page = await conn.getActivePage();
      if (selector) {
        await page.press(selector, key);
      } else {
        await page.keyboard.press(key);
      }
      return {
        content: [{ type: 'text', text: `Pressed key: ${key}` }],
      };
    }
  );

  server.tool(
    'hover',
    'Hover over an element',
    { selector: z.string().describe('CSS selector to hover over') },
    async ({ selector }) => {
      const conn = await getConnection();
      const page = await conn.getActivePage();
      await page.hover(selector);
      return {
        content: [{ type: 'text', text: `Hovered over: ${selector}` }],
      };
    }
  );

  server.tool(
    'scroll',
    'Scroll the page or a specific element',
    {
      selector: z.string().optional().describe('CSS selector to scroll into view'),
      direction: z.enum(['up', 'down']).optional().describe('Scroll direction (default: down)'),
      pixels: z.number().optional().describe('Number of pixels to scroll (default: 500)'),
    },
    async ({ selector, direction, pixels }) => {
      const conn = await getConnection();
      const page = await conn.getActivePage();
      if (selector) {
        await page.locator(selector).scrollIntoViewIfNeeded();
        return {
          content: [{ type: 'text', text: `Scrolled ${selector} into view` }],
        };
      }
      const dy = (direction === 'up' ? -1 : 1) * (pixels ?? 500);
      await page.mouse.wheel(0, dy);
      return {
        content: [{ type: 'text', text: `Scrolled ${direction ?? 'down'} ${Math.abs(dy)}px` }],
      };
    }
  );

  server.tool(
    'upload_file',
    'Upload a file to a file input element',
    {
      selector: z.string().describe('CSS selector of the file input'),
      filePath: z.string().describe('Absolute path to the file to upload'),
    },
    async ({ selector, filePath }) => {
      const conn = await getConnection();
      const page = await conn.getActivePage();
      await page.setInputFiles(selector, filePath);
      return {
        content: [{ type: 'text', text: `Uploaded ${filePath} to ${selector}` }],
      };
    }
  );

  server.tool(
    'handle_dialog',
    'Set up a handler for the next browser dialog (alert, confirm, prompt)',
    {
      action: z.enum(['accept', 'dismiss']).describe('Whether to accept or dismiss the dialog'),
      promptText: z.string().optional().describe('Text to enter for prompt dialogs'),
    },
    async ({ action, promptText }) => {
      const conn = await getConnection();
      const page = await conn.getActivePage();
      page.once('dialog', async (dialog) => {
        if (action === 'accept') {
          await dialog.accept(promptText);
        } else {
          await dialog.dismiss();
        }
      });
      return {
        content: [{ type: 'text', text: `Dialog handler set: will ${action}` }],
      };
    }
  );
}
