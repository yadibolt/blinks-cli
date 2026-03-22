import { Box, Text } from "ink";
import React from "react";

const HighlightedSnippet = ({ snippet, url, href }) => {
  const lines = snippet.split("\n");
  const pathname = (() => {
    try {
      return new URL(url).pathname;
    } catch {
      return null;
    }
  })();

  return React.createElement(
    Box,
    { flexDirection: "column" },
    ...lines.map((line, i) => {
      const candidates = [url, href, pathname].filter(Boolean);
      const match = candidates.find((c) => line.includes(c)) ?? null;
      const idx = match ? line.indexOf(match) : -1;

      if (idx === -1) {
        return React.createElement(Text, { key: i, dimColor: true }, line);
      }

      // links that are not highlighted should be replaced with "..."
      // to prevent wasteful, long responses in the CLI
      const sanitized = line.replace(
        /(href|src|data-src)="([^"]*)"/g,
        (full, attr, val) => (val === match ? full : `${attr}="..."`),
      );
      const sanitizedIdx = sanitized.indexOf(match);

      return React.createElement(
        Text,
        { key: i },
        React.createElement(
          Text,
          { dimColor: true },
          sanitized.slice(0, sanitizedIdx),
        ),
        React.createElement(Text, { color: "yellow", bold: true }, match),
        React.createElement(
          Text,
          { dimColor: true },
          sanitized.slice(sanitizedIdx + match.length),
        ),
      );
    }),
  );
};

const ScanResults = ({ results = [] }) => {
  if (results.length === 0) {
    return React.createElement(
      Text,
      { color: "green" },
      "No broken links found.",
    );
  }

  return React.createElement(
    Box,
    { flexDirection: "column" },
    ...results.map((result, i) =>
      React.createElement(
        Box,
        { key: i, flexDirection: "column", marginBottom: 1 },
        React.createElement(
          Text,
          null,
          React.createElement(Text, { bold: true }, `Link: ${i + 1}`),
          " / ",
          React.createElement(Text, { color: "red" }, result.url),
        ),
        React.createElement(
          Text,
          null,
          React.createElement(Text, { bold: true }, "Link source: "),
          React.createElement(Text, { color: "cyan" }, result.foundOn),
        ),
        React.createElement(Text, { bold: true }, "Snippet:"),
        React.createElement(HighlightedSnippet, {
          snippet: result.snippet,
          url: result.url,
          href: result.href,
        }),
      ),
    ),
  );
};

export default ScanResults;
