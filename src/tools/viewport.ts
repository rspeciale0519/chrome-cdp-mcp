import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { getConnection } from '../chrome.js';

interface DeviceProfile {
  width: number;
  height: number;
  deviceScaleFactor: number;
  isMobile: boolean;
}

const DEVICES: Record<string, DeviceProfile> = {
  'iphone-12': { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true },
  'iphone-14': { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true },
  'iphone-14-pro-max': { width: 430, height: 932, deviceScaleFactor: 3, isMobile: true },
  'ipad': { width: 820, height: 1180, deviceScaleFactor: 2, isMobile: true },
  'ipad-pro': { width: 1024, height: 1366, deviceScaleFactor: 2, isMobile: true },
  'pixel-7': { width: 412, height: 915, deviceScaleFactor: 2.625, isMobile: true },
  'galaxy-s21': { width: 360, height: 800, deviceScaleFactor: 3, isMobile: true },
  'desktop-hd': { width: 1920, height: 1080, deviceScaleFactor: 1, isMobile: false },
  'desktop-4k': { width: 3840, height: 2160, deviceScaleFactor: 1, isMobile: false },
  'laptop': { width: 1366, height: 768, deviceScaleFactor: 1, isMobile: false },
};

export function registerViewportTools(server: McpServer): void {
  server.tool(
    'resize',
    'Resize the browser viewport',
    {
      width: z.number().describe('Viewport width in pixels'),
      height: z.number().describe('Viewport height in pixels'),
    },
    async ({ width, height }) => {
      const conn = await getConnection();
      const page = await conn.getActivePage();
      await page.setViewportSize({ width, height });
      return {
        content: [{ type: 'text', text: `Viewport resized to ${width}x${height}` }],
      };
    }
  );

  server.tool(
    'emulate_device',
    'Emulate a specific device viewport',
    {
      device: z.string().describe(
        `Device name: ${Object.keys(DEVICES).join(', ')}`
      ),
    },
    async ({ device }) => {
      const profile = DEVICES[device];
      if (!profile) {
        return {
          content: [{ type: 'text', text: `Unknown device "${device}". Available: ${Object.keys(DEVICES).join(', ')}` }],
          isError: true,
        };
      }
      const conn = await getConnection();
      const page = await conn.getActivePage();
      await page.setViewportSize({ width: profile.width, height: profile.height });
      return {
        content: [{
          type: 'text',
          text: `Emulating ${device}: ${profile.width}x${profile.height} @${profile.deviceScaleFactor}x${profile.isMobile ? ' (mobile)' : ''}`,
        }],
      };
    }
  );
}
