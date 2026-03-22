#!/usr/bin/env node
import yargs from "yargs";
import { hideBin } from "yargs/helpers";
import ScanCommand from "./ScanCommand.mjs";
import AppStore from "./AppStore.mjs";

const commandList = ["scan"];

const appStore = new AppStore();
const yargsInstance = yargs(hideBin(process.argv));
const argv = yargsInstance.parse();
const command = argv._[0];

if (!command) {
  console.warn(`No command specified.`);
  process.exit(1);
}

if (!commandList.includes(command.toString())) {
  console.warn(`No command with name "${command.toString()}" found.`);
  process.exit(1);
}

const registerCommands = (appStore) => {
  commandList.forEach((cmd) => {
    switch (cmd) {
      case "scan":
        const scanCommand = new ScanCommand(
          "scan",
          "Scans the web for broken links",
          [
            {
              name: "url",
              required: true,
              aliases: ["u"],
              describe: "HTTPS URL of a web to be scanned for broken links",
              type: "string",
            },
            {
              name: "requestLimit",
              required: true,
              aliases: ["set-request-limit"],
              describe: "Delay in milliseconds between requests",
              type: "number",
            },
            {
              name: "notFoundUrl",
              required: false,
              aliases: ["set-not-found-url"],
              describe: "URL of the custom 404 page to detect broken links",
              type: "string",
            },
            {
              name: "followRedirects",
              required: false,
              aliases: ["set-follow-redirects"],
              describe: "Follow HTTP redirects when crawling",
              type: "boolean",
            },
            {
              name: "hitLimit",
              required: false,
              aliases: ["set-hit-limit"],
              describe: "Maximum number of pages to crawl",
              type: "number",
            },
            {
              name: "exportPath",
              required: false,
              aliases: ["export"],
              describe: "Writable directory path to export results as blinks_.json",
              type: "string",
            },
          ],
          "Usage: blinks -u <url> --set-request-limit <int(ms)> --set-follow-redirects <bool> --set-hit-limit <int> --export <path>",
        );
        scanCommand.register(yargsInstance, appStore);
        break;
      default:
        break;
    }
  });
};

registerCommands(appStore);
yargsInstance.help().parse(hideBin(process.argv));
