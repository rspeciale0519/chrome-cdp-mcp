import type { Page, Browser, BrowserContext } from 'playwright';

export interface ChromeConnection {
  browser: Browser;
  context: BrowserContext;
  getActivePage(): Promise<Page>;
  disconnect(): Promise<void>;
  isConnected(): boolean;
}

export interface ChromeConfig {
  port: number;
  chromePath?: string;
  profileName: string;
  windowsUsername?: string;
}

export interface ConsoleEntry {
  type: string;
  text: string;
  timestamp: number;
  url?: string;
  lineNumber?: number;
}

export interface NetworkEntry {
  url: string;
  method: string;
  status: number;
  resourceType: string;
  duration: number;
  size: number;
}

export interface PageInfo {
  url: string;
  title: string;
  meta: Record<string, string>;
}
