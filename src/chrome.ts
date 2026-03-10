// /home/rob/dev/chrome-cdp-mcp/src/chrome.ts
import { chromium, type Browser, type Page } from 'playwright';
import { execSync, spawn } from 'child_process';
import type { ChromeConnection, ChromeConfig, ConsoleEntry, NetworkEntry } from './types.js';

const DEFAULT_CONFIG: ChromeConfig = {
  port: 9222,
  profileName: process.env.CHROME_PROFILE || 'Default',
};

const consoleLogs: ConsoleEntry[] = [];
const networkLogs: NetworkEntry[] = [];
const MAX_LOG_ENTRIES = 1000;
const listenedPages = new WeakSet<Page>();
let activePage: Page | null = null;

export function setActivePage(page: Page): void {
  activePage = page;
}

export function getConsoleLogs(): ConsoleEntry[] {
  return consoleLogs;
}

export function getNetworkLogs(): NetworkEntry[] {
  return networkLogs;
}

export function clearConsoleLogs(): void {
  consoleLogs.length = 0;
}

export function clearNetworkLogs(): void {
  networkLogs.length = 0;
}

function detectWindowsUsername(): string {
  try {
    const result = execSync('cmd.exe /c "echo %USERNAME%"', { encoding: 'utf-8' });
    return result.trim();
  } catch {
    return 'User';
  }
}

function isWSL(): boolean {
  try {
    const release = execSync('uname -r', { encoding: 'utf-8' });
    return release.toLowerCase().includes('wsl') || release.toLowerCase().includes('microsoft');
  } catch {
    return false;
  }
}

function findChromeBinary(): string {
  if (process.env.CHROME_PATH) {
    return process.env.CHROME_PATH;
  }

  if (isWSL()) {
    const windowsPaths = [
      '/mnt/c/Program Files/Google/Chrome/Application/chrome.exe',
      '/mnt/c/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    ];
    for (const p of windowsPaths) {
      try {
        execSync(`test -f "${p}"`, { stdio: 'ignore' });
        return p;
      } catch {
        continue;
      }
    }
  }

  const linuxBinaries = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'];
  for (const bin of linuxBinaries) {
    try {
      execSync(`which ${bin}`, { stdio: 'ignore' });
      return bin;
    } catch {
      continue;
    }
  }

  throw new Error('Chrome not found. Set CHROME_PATH env var or install Chrome.');
}

function buildProfilePath(config: ChromeConfig): string {
  if (isWSL()) {
    const username = config.windowsUsername || detectWindowsUsername();
    return `C:\\Users\\${username}\\AppData\\Local\\Google\\Chrome\\User Data`;
  }
  const home = process.env.HOME || '/home/user';
  return `${home}/.config/google-chrome`;
}

async function isChromeRunningWithDebugging(port: number): Promise<boolean> {
  try {
    const response = await fetch(`http://127.0.0.1:${port}/json/version`);
    return response.ok;
  } catch {
    return false;
  }
}

async function launchChrome(config: ChromeConfig): Promise<void> {
  const binary = findChromeBinary();
  const profilePath = buildProfilePath(config);

  const args = [
    `--remote-debugging-port=${config.port}`,
    `--user-data-dir=${profilePath}`,
    `--profile-directory=${config.profileName}`,
    '--no-first-run',
    '--no-default-browser-check',
  ];

  const child = spawn(binary, args, {
    detached: true,
    stdio: 'ignore',
  });
  child.unref();

  const maxWait = 15000;
  const pollInterval = 500;
  const start = Date.now();
  while (Date.now() - start < maxWait) {
    if (await isChromeRunningWithDebugging(config.port)) {
      return;
    }
    await new Promise((r) => setTimeout(r, pollInterval));
  }
  throw new Error(`Chrome did not start within ${maxWait / 1000}s on port ${config.port}`);
}

function setupPageListeners(page: Page): void {
  if (listenedPages.has(page)) return;
  listenedPages.add(page);

  page.on('console', (msg) => {
    consoleLogs.push({
      type: msg.type(),
      text: msg.text(),
      timestamp: Date.now(),
      url: page.url(),
    });
    if (consoleLogs.length > MAX_LOG_ENTRIES) consoleLogs.splice(0, consoleLogs.length - MAX_LOG_ENTRIES);
  });

  page.on('requestfinished', async (request) => {
    try {
      const response = request.response ? await request.response() : null;
      const timing = request.timing();
      networkLogs.push({
        url: request.url(),
        method: request.method(),
        status: response?.status() ?? 0,
        resourceType: request.resourceType(),
        duration: timing?.responseEnd ?? 0,
        size: (await response?.body().catch(() => null))?.length ?? 0,
      });
      if (networkLogs.length > MAX_LOG_ENTRIES) networkLogs.splice(0, networkLogs.length - MAX_LOG_ENTRIES);
    } catch {
      // Ignore errors from detached pages
    }
  });
}

let connection: { browser: Browser; config: ChromeConfig } | null = null;

export async function getConnection(
  overrides?: Partial<ChromeConfig>
): Promise<ChromeConnection> {
  const config: ChromeConfig = { ...DEFAULT_CONFIG, ...overrides };

  if (connection?.browser?.isConnected()) {
    return buildConnection(connection.browser);
  }

  const isRunning = await isChromeRunningWithDebugging(config.port);
  if (!isRunning) {
    await launchChrome(config);
  }

  const cdpUrl = `http://127.0.0.1:${config.port}`;
  const browser = await chromium.connectOverCDP(cdpUrl);
  connection = { browser, config };

  return buildConnection(browser);
}

function buildConnection(browser: Browser): ChromeConnection {
  return {
    browser,
    context: browser.contexts()[0]!,

    async getActivePage(): Promise<Page> {
      if (activePage && !activePage.isClosed()) {
        setupPageListeners(activePage);
        return activePage;
      }

      const contexts = browser.contexts();
      if (contexts.length === 0) {
        throw new Error('No browser contexts available');
      }

      const ctx = contexts[0]!;
      const pages = ctx.pages();

      if (pages.length === 0) {
        const page = await ctx.newPage();
        setupPageListeners(page);
        return page;
      }

      const page = pages[pages.length - 1]!;
      setupPageListeners(page);

      return page;
    },

    async disconnect(): Promise<void> {
      if (browser.isConnected()) {
        await browser.close();
      }
      connection = null;
    },

    isConnected(): boolean {
      return browser.isConnected();
    },
  };
}
