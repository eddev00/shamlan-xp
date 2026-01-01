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
ASSOC          Displays or modifies file extension associations.
ATTRIB         Displays or changes file attributes.
CD             Displays the name of or changes the current directory.
CLS            Clears the screen.
COPY           Copies one or more files to another location.
DATE           Displays or sets the date.
DEL            Deletes one or more files.
DIR            Displays a list of files and subdirectories in a directory.
ECHO           Displays messages, or turns command echoing on or off.
EXIT           Quits the CMD.EXE program (command interpreter).
HELP           Provides Help information for Windows commands.
MD             Creates a directory.
MOVE           Moves one or more files from one directory to another.
PATH           Displays or sets a search path for executable files.
REN            Renames a file.
RD             Removes a directory.
TIME           Displays or sets the system time.
TYPE           Displays the contents of a text file.
VER            Displays the Windows version.
VOL            Displays a disk volume label and serial number.`,
    }),
  },

  cls: {
    name: "cls",
    description: "Clears the screen.",
    handler: () => ({ type: "output", text: "" }),
  },

  clear: {
    name: "clear",
    description: "Clears the screen.",
    handler: () => ({ type: "output", text: "" }),
  },

  exit: {
    name: "exit",
    description: "Quits the CMD.EXE program (command interpreter).",
    handler: () => ({ type: "output", text: "" }),
  },

  cd: {
    name: "cd",
    description: "Displays the name of or changes the current directory.",
    handler: (args, currentPath) => {
      if (!args) {
        return { type: "output", text: currentPath };
      }

      const targetPath = args.trim();
      let newPath = currentPath;

      // Simulated file system structure
      const fileSystem: Record<string, string[]> = {
        "C:\\": ["WINDOWS", "Program Files", "Documents and Settings"],
        "C:\\WINDOWS": ["system32", "Temp"],
        "C:\\Program Files": ["Common Files"],
        "C:\\Documents and Settings": ["Administrator"],
      };

      if (targetPath.includes(":")) {
        // Absolute path
        newPath = targetPath;
      } else if (targetPath === "..") {
        // Go up one level
        const parts = currentPath.split("\\").filter((p) => p);
        if (parts.length > 1) {
          parts.pop();
          newPath = parts.join("\\") + "\\";
        }
      } else if (targetPath === "\\") {
        // Root of current drive
        newPath = currentPath.split(":")[0] + ":\\";
      } else {
        // Relative path
        const normalized = currentPath.endsWith("\\")
          ? currentPath + targetPath
          : currentPath + "\\" + targetPath;
        if (fileSystem[normalized] || fileSystem[normalized + "\\"]) {
          newPath = normalized.endsWith("\\") ? normalized : normalized + "\\";
        }
      }

      if (fileSystem[newPath] || newPath.match(/^[A-Z]:\\$/)) {
        return { type: "output", text: newPath, newPath };
      } else {
        return { type: "error", text: "The system cannot find the path specified." };
      }
    },
  },

  dir: {
    name: "dir",
    description: "Displays a list of files and subdirectories in a directory.",
    handler: (args, currentPath) => {
      // Simulated file system structure
      const fileSystem: Record<string, string[]> = {
        "C:\\": ["WINDOWS", "Program Files", "Documents and Settings"],
        "C:\\WINDOWS": ["system32", "Temp"],
        "C:\\Program Files": ["Common Files"],
        "C:\\Documents and Settings": ["Administrator"],
      };

      const dirPath = args ? args.trim() : currentPath;
      let dirListing = "";

      if (dirPath && dirPath !== currentPath) {
        let fullPath = dirPath;
        if (!dirPath.includes(":")) {
          fullPath = currentPath.endsWith("\\")
            ? currentPath + dirPath
            : currentPath + "\\" + dirPath;
          if (!fullPath.endsWith("\\")) fullPath += "\\";
        }

        if (!fileSystem[fullPath] && !fullPath.match(/^[A-Z]:\\$/)) {
          return { type: "error", text: `Invalid path: ${dirPath}` };
        }
      }

      const items = fileSystem[currentPath] || [];
      const fileCount = items.length;
      const dirCount = items.filter((item) =>
        fileSystem[currentPath + item + "\\"]
      ).length;

      dirListing += ` Volume in drive ${currentPath[0]} is System\n`;
      dirListing += ` Volume Serial Number is 1234-5678\n\n`;
      dirListing += ` Directory of ${currentPath}\n\n`;

      // Add parent directory
      if (currentPath !== "C:\\") {
        dirListing += `<DIR>          .\n`;
        dirListing += `<DIR>          ..\n`;
      }

      // Add directories and files
      items.forEach((item) => {
        const isDir = !!fileSystem[currentPath + item + "\\"];
        if (isDir) {
          dirListing += `<DIR>          ${item}\n`;
        } else {
          dirListing += `              ${item}\n`;
        }
      });

      dirListing += `\n       ${fileCount} File(s)`;
      dirListing += `\n       ${dirCount} Dir(s)`;

      return { type: "output", text: dirListing };
    },
  },

  echo: {
    name: "echo",
    description: "Displays messages, or turns command echoing on or off.",
    handler: (args) => {
      if (!args) {
        return { type: "output", text: "ECHO is on." };
      }
      return { type: "output", text: args };
    },
  },

  ver: {
    name: "ver",
    description: "Displays the Windows version.",
    handler: () => ({
      type: "output",
      text: "Shamlan's XP [Version 5.1.2600]",
    }),
  },

  vol: {
    name: "vol",
    description: "Displays a disk volume label and serial number.",
    handler: (_args, currentPath) => ({
      type: "output",
      text: ` Volume in drive ${currentPath[0]} is System\n Volume Serial Number is 1234-5678`,
    }),
  },

  date: {
    name: "date",
    description: "Displays or sets the date.",
    handler: () => {
      const date = new Date();
      return {
        type: "output",
        text: `The current date is: ${date.toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
          year: "numeric",
        })}\nEnter new date: (mm-dd-yy) `,
      };
    },
  },

  time: {
    name: "time",
    description: "Displays or sets the system time.",
    handler: () => {
      const time = new Date();
      return {
        type: "output",
        text: `The current time is: ${time.toLocaleTimeString("en-US", {
          hour12: true,
        })}\nEnter new time: `,
      };
    },
  },

  md: {
    name: "md",
    description: "Creates a directory.",
    handler: (args) => {
      if (!args) {
        return { type: "error", text: "The syntax of the command is incorrect." };
      }
      return { type: "output", text: "" };
    },
  },

  mkdir: {
    name: "mkdir",
    description: "Creates a directory.",
    handler: (args) => {
      if (!args) {
        return { type: "error", text: "The syntax of the command is incorrect." };
      }
      return { type: "output", text: "" };
    },
  },

  type: {
    name: "type",
    description: "Displays the contents of a text file.",
    handler: (args) => {
      if (!args) {
        return { type: "error", text: "The syntax of the command is incorrect." };
      }
      return { type: "error", text: "The system cannot find the file specified." };
    },
  },
};

















