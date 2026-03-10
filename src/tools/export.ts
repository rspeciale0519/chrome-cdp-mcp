import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { writeFile } from 'fs/promises';
import { getConnection } from '../chrome.js';

export function registerExportTools(server: McpServer): void {
  server.tool(
    'save_as_pdf',
    'Save the current page as a PDF file',
    {
      path: z.string().describe('File path to save the PDF'),
      format: z.string().optional().describe('Paper format (e.g. A4, Letter). Default: Letter'),
    },
    async ({ path, format }) => {
      if (!path.endsWith('.pdf')) {
        return { content: [{ type: 'text', text: 'Path must end with .pdf' }], isError: true };
      }
      const conn = await getConnection();
      const page = await conn.getActivePage();
      const pdfBuffer = await page.pdf({
        format: format ?? 'Letter',
        printBackground: true,
      });
      await writeFile(path, pdfBuffer);
      return {
        content: [{ type: 'text', text: `PDF saved to ${path}` }],
      };
    }
  );
}
