# Chrome CDP MCP Server

MCP server that lets Claude Code control your real Chrome browser -- navigate, click, fill forms, take screenshots, read console logs, manage tabs, and more. No browser extension needed.

Connects to Chrome via the [Chrome DevTools Protocol (CDP)](https://chromedevtools.github.io/devtools-protocol/) using Playwright. Uses your actual Chrome profile with all your bookmarks, extensions, and cookies.

## Quick Start

```bash
git clone https://github.com/rspeciale0519/chrome-cdp-mcp.git
cd chrome-cdp-mcp
npm install --legacy-peer-deps
```

Add to your Claude Code config (`~/.claude/settings.json`):

```json
{
  "mcpServers": {
    "chrome-browser": {
      "command": "npx",
      "args": ["tsx", "/path/to/chrome-cdp-mcp/src/index.ts"],
      "env": {
        "CHROME_PROFILE": "Default"
      }
    }
  }
}
```

Or add via CLI:

```bash
claude mcp add chrome-browser -- npx tsx /path/to/chrome-cdp-mcp/src/index.ts
```

Replace `/path/to/chrome-cdp-mcp` with the actual path where you cloned the repo.

## How It Works

1. Checks `localhost:9222` for a running Chrome instance with debugging enabled
2. If found, connects to it directly
3. If not, launches Chrome with `--remote-debugging-port=9222`
4. Auto-reconnects if the connection drops
5. Uses your real Chrome profile (same bookmarks, extensions, cookies)

No headless browser. No sandboxed instance. This is your actual Chrome.

## Tools (35)

### Navigation (4)

| Tool | Description |
|------|-------------|
| `navigate` | Go to a URL |
| `back` | Navigate back |
| `forward` | Navigate forward |
| `reload` | Reload the page |

### Interaction (9)

| Tool | Description |
|------|-------------|
| `click` | Click an element |
| `type` | Type text into an element |
| `fill_form` | Fill multiple form fields at once |
| `select_option` | Select a dropdown option |
| `press_key` | Press a keyboard key |
| `hover` | Hover over an element |
| `scroll` | Scroll the page or an element |
| `upload_file` | Upload a file to a file input |
| `handle_dialog` | Accept or dismiss a dialog |

### Reading (10)

| Tool | Description |
|------|-------------|
| `screenshot` | Take a screenshot of the page or element |
| `snapshot` | Get an accessibility snapshot of the page |
| `get_text` | Get text content of an element |
| `evaluate` | Execute JavaScript in the page |
| `console_messages` | Read browser console output |
| `network_requests` | Inspect network requests |
| `get_page_info` | Get page title, URL, and metadata |
| `get_attributes` | Get HTML attributes of an element |
| `get_computed_styles` | Get computed CSS styles of an element |
| `is_visible` | Check if an element is visible |

### State (4)

| Tool | Description |
|------|-------------|
| `get_cookies` | Read cookies for the current page |
| `set_cookie` | Set a cookie |
| `get_local_storage` | Read localStorage values |
| `set_local_storage` | Set localStorage values |

### Viewport (2)

| Tool | Description |
|------|-------------|
| `resize` | Resize the browser viewport |
| `emulate_device` | Emulate a mobile device |

### Tabs (2)

| Tool | Description |
|------|-------------|
| `list_tabs` | List all open tabs |
| `switch_tab` | Switch to a specific tab |

### Waiting (3)

| Tool | Description |
|------|-------------|
| `wait_for` | Wait for an element to appear |
| `wait_for_navigation` | Wait for a page navigation to complete |
| `wait_for_network_idle` | Wait for network activity to settle |

### Export (1)

| Tool | Description |
|------|-------------|
| `save_as_pdf` | Save the current page as a PDF |

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `CHROME_PATH` | Path to Chrome binary | Auto-detected |
| `CHROME_PROFILE` | Chrome profile directory name | `Default` |

## WSL2 Support

The server auto-detects WSL2 environments and handles everything:

- Finds Windows Chrome at `/mnt/c/Program Files/Google/Chrome/Application/chrome.exe`
- Translates profile paths to Windows format
- Auto-detects your Windows username

No extra configuration needed.

## Requirements

- Node.js 18+
- Chrome or Chromium browser
- [Claude Code](https://docs.anthropic.com/en/docs/claude-code)

## License

MIT
