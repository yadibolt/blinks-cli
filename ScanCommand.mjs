import * as parse5 from "parse5";
import { writeFileSync, accessSync, statSync, constants } from "fs";
import { join, resolve } from "path";
import Command from "./Command.mjs";
import Renderer from "./Renderer.mjs";
import ScanResults from "./ScanResults.mjs";
import ScanStatus from "./ScanStatus.mjs";

class ScanCommand extends Command {
  /**
   * @param {string} name
   * @param {string} description
   * @param {string} option
   * @param {string} alias
   * @param {string} describe
   */
  constructor(name, description, options, usage) {
    super(name, description, options, usage);
  }

  invoke(argv) {
    // validate & set base url of the website
    if (!this.validateUrl(argv.url)) {
      console.warn("The provided url is not valid.");
      process.exit(1);
    }

    const parsedUrl = this.parseUrl(argv.url);
    this.appStore.setBaseUrl(parsedUrl);

    // validate & set the request limit (in ms)
    if (isNaN(argv.requestLimit) || argv.requestLimit < 0) {
      console.warn(
        "The request limit has to be a positive number in milliseconds",
      );
      process.exit(1);
    }

    this.appStore.setRequestLimit(argv.requestLimit);

    // validate & set the page not found url if specified
    if (argv.notFoundUrl) {
      if (!this.validateUrl(argv.notFoundUrl)) {
        console.warn("The provided url is not valid.");
        process.exit(1);
      }

      const parsedNotFoundUrl = this.parseUrl(argv.notFoundUrl);
      this.appStore.setNotFoundUrl(parsedNotFoundUrl);
    }

    // validate & set the maximum number of requests if provided
    if (argv.hitLimit) {
      if (isNaN(argv.hitLimit) || argv.hitLimit <= 0) {
        console.warn(
          "The maximum number of requests has to be a positive number higher than 0",
        );
        process.exit(1);
      }

      this.appStore.setHitLimit(argv.hitLimit);
    }

    // set the follow redirect option if specified
    // since the default is 'false' we can proceed setting this option
    // only if the value is true
    if (argv.followRedirects) {
      this.appStore.setFollowRedirects(argv.followRedirects);
    }

    // validate & set export path if provided
    if (argv.exportPath) {
      if (typeof argv.exportPath !== "string" || !argv.exportPath.trim()) {
        console.warn("The export path must be a non-empty string.");
        process.exit(1);
      }
      const exportPath = resolve(argv.exportPath.trim());
      try {
        const stat = statSync(exportPath);
        if (!stat.isDirectory()) {
          console.warn(`The export path must be a directory: ${exportPath}`);
          process.exit(1);
        }
        accessSync(exportPath, constants.W_OK);
      } catch (err) {
        if (err.code === "ENOENT") {
          console.warn(`The export path does not exist: ${exportPath}`);
        } else if (!err.code) {
          // re-throw unexpected errors (not our own process.exit)
          throw err;
        } else {
          console.warn(`The export path is not writable: ${exportPath}`);
        }
        process.exit(1);
      }
      this.appStore.setExportPath(exportPath);
    }

    // all required options are parsed
    // we can begin the scan
    this.beginScan();
  }

  parseUrl(url) {
    // try to create a new url from the input
    try {
      const parsed = new URL(url);
      return parsed;
    } catch {
      return null;
    }
  }

  validateUrl(url) {
    try {
      // https is a required protocol for scanning,
      // else returning false
      const parsed = new URL(url);
      if (parsed.protocol !== "https:") return false;

      const domainPattern = /^(([a-zA-Z0-9-]+)\.)?[a-zA-Z0-9-]+\.[a-zA-Z]{2,}$/;
      if (!domainPattern.test(parsed.hostname)) return false;

      return true;
    } catch {
      return false;
    }
  }

  async beginScan() {
    // get the store data
    const baseUrl = this.appStore.baseUrl.href;
    const notFoundUrl = this.appStore.notFoundUrl?.href;
    const hitLimit = this.appStore.hitLimit;
    const requestLimit = this.appStore.requestLimit;

    const visited = new Set();
    // queue is being populated during the scan, we always start at the base url
    // provided by the cli arg
    const queue = [baseUrl];
    const results = [];
    const urlStatus = new Map();

    // ink renderer (so it looks better :D)
    // https://www.npmjs.com/package/ink
    const renderer = new Renderer();
    renderer.start(ScanStatus, {
      linksGathered: 0,
      brokenLinks: 0,
      requests: 0,
      hitLimit: hitLimit ?? null,
      currentUrl: "",
      phase: "Fetching",
    });

    while (queue.length > 0) {
      // we respect the hit limit provided by the cli args
      if (hitLimit && visited.size >= hitLimit) break;

      const url = queue.shift();
      if (visited.has(url)) continue; // skip if the url already visited
      visited.add(url);

      // real time cli updates — fetching phase
      renderer.update({
        linksGathered: visited.size,
        brokenLinks: results.filter((r) => r.broken === true).length,
        requests: visited.size,
        hitLimit: hitLimit ?? null,
        currentUrl: url,
        phase: "Fetching",
      });

      try {
        const response = await this.getPageContent(url);
        const broken = this.isBroken(response, notFoundUrl);
        urlStatus.set(url, broken);

        results.forEach((r) => {
          if (r.url === url) r.broken = broken;
        });

        if (!broken && !response.error) {
          // real time cli updates — parsing phase
          renderer.update({
            linksGathered: visited.size,
            brokenLinks: results.filter((r) => r.broken === true).length,
            requests: visited.size,
            hitLimit: hitLimit ?? null,
            currentUrl: url,
            phase: "Parsing",
          });

          const links = this.extractLinks(response.body, url, baseUrl);
          for (const link of links) {
            if (!visited.has(link.url)) queue.push(link.url);
            link.broken = urlStatus.get(link.url) ?? null;
            results.push(link);
          }
        }
      } catch {
        // unexpected error, mark as broken and continue
        urlStatus.set(url, true);
        results.forEach((r) => {
          if (r.url === url) r.broken = true;
        });
      }

      if (requestLimit > 0 && queue.length > 0) {
        await new Promise((resolve) => setTimeout(resolve, requestLimit));
      }
    }

    const brokenResults = results.filter((r) => r.broken === true);

    const exportPath = this.appStore.exportPath;
    if (exportPath) {
      try {
        const output = {
          scannedUrl: baseUrl,
          exportedAt: new Date().toISOString(),
          brokenLinks: brokenResults.map(({ url, foundOn, snippet }) => ({
            url,
            foundOn,
            snippet,
          })),
        };
        writeFileSync(join(exportPath, "blinks_.json"), JSON.stringify(output, null, 2));
      } catch (err) {
        console.warn(`Failed to export results: ${err.message}`);
      }
    }

    renderer.stop();
    renderer.start(ScanResults, { results: brokenResults });
    renderer.stop();
  }

  isBroken(response, notFoundUrl) {
    if (response.error) return true;
    if (response.status === 404) return true;
    if (notFoundUrl && response.url === notFoundUrl) return true;
    return false;
  }

  extractLinks(html, pageUrl, baseUrl) {
    try {
      const lines = html.split("\n");
      // https://www.npmjs.com/package/parse5
      const document = parse5.parse(html, { sourceCodeLocationInfo: true });
      const links = [];

      // RangeError: Maximum call stack size exceeded
      // using stack instead
      const stack = [document];

      while (stack.length > 0) {
        const node = stack.pop();

        if (node.nodeName === "a") {
          const hrefAttr = node.attrs?.find((a) => a.name === "href");
          if (hrefAttr) {
            const resolved = this.resolveUrl(hrefAttr.value, pageUrl, baseUrl);
            if (resolved && node.sourceCodeLocation) {
              const line = node.sourceCodeLocation.startLine;
              const start = Math.max(0, line - 3);
              const end = Math.min(lines.length, line + 2);
              links.push({
                url: resolved,
                href: hrefAttr.value,
                foundOn: pageUrl,
                snippet: lines.slice(start, end).join("\n"),
              });
            }
          }
        }

        if (node.childNodes) {
          for (let i = node.childNodes.length - 1; i >= 0; i--) {
            stack.push(node.childNodes[i]);
          }
        }
      }
      return links;
    } catch {
      return [];
    }
  }

  resolveUrl(href, pageUrl, baseUrl) {
    if (!href) return null;

    const stripped = href.split("#")[0].split("?")[0];
    if (!stripped) return null;

    // skip non-navigable protocols
    if (/^(mailto|javascript|tel|data|ftp):/i.test(stripped)) return null;

    try {
      let resolved;
      if (stripped.startsWith("//")) {
        // protocol-relative URL — assume https
        resolved = new URL("https:" + stripped);
      } else {
        // resolve relative URLs against the current page URL
        resolved = new URL(stripped, pageUrl);
      }

      // only return same-domain links
      const base = new URL(baseUrl);
      if (resolved.hostname !== base.hostname) return null;

      return resolved.origin + resolved.pathname;
    } catch {
      return null;
    }
  }

  async getPageContent(url, retries = 3) {
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        const response = await fetch(url, {
          method: "GET",
          redirect: this.appStore.followRedirects ? "follow" : "manual",
          signal: AbortSignal.timeout(10000),
        });

        const body = await response.text();

        return {
          ok: response.ok,
          status: response.status,
          statusText: response.statusText,
          body,
          redirected: response.redirected,
          url: response.url,
          error: null,
        };
      } catch (err) {
        if (attempt < retries) {
          await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
          continue;
        }
        return {
          ok: false,
          status: 0,
          statusText: err.message,
          body: "",
          redirected: false,
          url,
          error: err.message,
        };
      }
    }
  }
}

export default ScanCommand;
