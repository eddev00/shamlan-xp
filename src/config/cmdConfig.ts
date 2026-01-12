/**
 * Base CMD commands configuration
 * These are the default commands that come with the CMD window
 */

export type CommandHandler = (args: string, currentPath: string) => {
  type: "output" | "error";
  text: string;
  newPath?: string; // Optional new path for commands like 'cd'
};

export type BaseCommand = {
  name: string;
  description: string;
  handler: CommandHandler;
};

/**
 * Base commands that are always available
 */
export const baseCommands: Record<string, BaseCommand> = {
  help: {
    name: "help",
    description: "Provides Help information for Windows commands.",
    handler: () => ({
      type: "output",
      text: `For more information on a specific command, type HELP command-name
Type 'help' to see available commands.`,
    }),
  },
};






















