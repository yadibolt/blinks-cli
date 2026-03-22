import { Box, Text } from "ink";
import Spinner from "ink-spinner";
import React from "react";

const ScanStatus = ({
  linksGathered = 0,
  brokenLinks = 0,
  requests = 0,
  hitLimit = null,
  currentUrl = "",
  phase = "Fetching",
}) => {
  return React.createElement(
    Box,
    { flexDirection: "column" },
    React.createElement(
      Text,
      null,
      React.createElement(Text, { bold: true }, "Unique links gathered"),
      ": ",
      React.createElement(Text, { color: "cyan" }, linksGathered),
      "  |  ",
      React.createElement(Text, { bold: true }, "Broken links"),
      ": ",
      React.createElement(
        Text,
        { color: brokenLinks > 0 ? "red" : "green" },
        brokenLinks,
      ),
      "  |  ",
      React.createElement(Text, { bold: true }, "Requests"),
      ": ",
      React.createElement(Text, { color: "cyan" }, requests),
      " / ",
      React.createElement(Text, { color: "cyan" }, hitLimit ?? "\u221e"),
    ),
    currentUrl
      ? React.createElement(
          Box,
          { gap: 1 },
          React.createElement(Spinner, { type: "dots" }),
          React.createElement(
            Text,
            null,
            phase + " ",
            React.createElement(Text, { color: "yellow" }, currentUrl),
          ),
        )
      : null,
  );
};

export default ScanStatus;
