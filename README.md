# blinks-cli

A CLI tool for scanning websites and detecting broken links.

## Installation

```bash
npm install
npm link
```

> `npm link` makes the `blinks` command available globally on your system.

## Usage

```bash
blinks scan --url <url> --set-request-limit <ms> [options]
```

### Required flags

| Flag | Alias | Description |
|------|-------|-------------|
| `--url` | `-u` | HTTPS URL of the website to scan |
| `--set-request-limit` | `--requestLimit` | Delay in milliseconds between requests |

### Optional flags

| Flag | Alias | Description |
|------|-------|-------------|
| `--set-not-found-url` | `--notFoundUrl` | URL of a custom 404 page to detect broken links |
| `--set-follow-redirects` | `--followRedirects` | Follow HTTP redirects when crawling |
| `--set-hit-limit` | `--hitLimit` | Maximum number of pages to crawl |
| `--export` | `--exportPath` | Directory path to export results as `blinks_.json` |

### Example

```bash
blinks scan -u https://example.com --set-request-limit 500 --set-hit-limit 100 --export ./results
```
