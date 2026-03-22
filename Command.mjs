class Command {
  name = null;
  description = null;
  yargsOptions = [];
  usage = null;
  appStore = null;

  /**
   * @param {string} name
   * @param {string} description
   * @param {Array<object>} options
   * @param {string} usage
   */
  constructor(name, description, options, usage) {
    this.setName(name);
    this.setDescription(description);
    this.setYargsOptions(options);
    this.setUsage(usage);
  }

  /**
   * invoke() has to be overriden
   */
  invoke(argv) {}

  register(yargsInstance, appStore) {
    this.appStore = appStore;

    const commandInstance = this;
    yargsInstance.command(
      this.name,
      this.description,
      function (yargs) {
        commandInstance.yargsOptions.forEach((opt) => {
          yargs.option(opt.name, {
            alias: opt.aliases,
            describe: opt.describe,
            demandOption: opt.required,
            type: opt.type,
          });
        });

        return yargs.fail(function (msg) {
          console.error(commandInstance.usage);
          process.exit(1);
        });
      },
      function (argv) {
        commandInstance.invoke(argv);
      },
    );
  }

  /**
   *
   * @param {string} name
   * @param {boolean} required
   * @param {Array<string>} aliases
   */
  createYargsOption(name, required = false, aliases = []) {
    let r = aliases.reverse();
    r.push(name);

    if (required) {
      return "<" + r.join("|") + ">";
    }

    return "[" + r.reverse().join("|") + "]";
  }

  /**
   * @param {string} name
   */
  setName(name) {
    this.name = name;
  }

  /**
   * @returns {string} The name of the command
   */
  getName() {
    return this.name;
  }

  /**
   * @param {string} usage
   */
  setUsage(usage) {
    this.usage = usage;
  }

  /**
   * @returns {string} The usage of the command
   */
  getUsage() {
    return this.usage;
  }

  /**
   * @param {string} description
   */
  setDescription(description) {
    this.description = description;
  }

  /**
   * @returns {string} The name of the command
   */
  getDescription() {
    return this.description;
  }

  /**
   * @param {Array<object>} options
   */
  setYargsOptions(options) {
    const parsedOptions = [];

    options.forEach((option) => {
      if (!option || !option.name) {
        console.warn(`Incorrect use of setYargsOptions().`);
        process.exit(1);
      }

      parsedOptions.push({
        name: option.name,
        required: option.required ?? false,
        aliases: option.aliases ?? [],
        describe: option.describe ?? "",
        type: option.type ?? "string",
      });
    });

    this.yargsOptions = parsedOptions;
  }

  /**
   * @returns {object} The yargs option
   */
  getYargsOptions() {
    return this.yargsOptions;
  }
}

export default Command;
