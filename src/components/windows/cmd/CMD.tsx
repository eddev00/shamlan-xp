import { useState, useRef, useEffect, useCallback } from "react";
import { useWindows } from "../../../contexts/WindowContext";
import "./CMD.css";

type CMDProps = {
  windowId: string;
};

type CommandOutput = {
  type: "command" | "output" | "error";
  text: string;
};

// Simulated file system structure
const fileSystem: Record<string, string[]> = {
  "C:\\": ["WINDOWS", "Program Files", "Documents and Settings"],
  "C:\\WINDOWS": ["system32", "Temp"],
  "C:\\Program Files": ["Common Files"],
  "C:\\Documents and Settings": ["Administrator"],
};

function CMD({ windowId }: CMDProps) {
  const { closeWindow } = useWindows();
  const [currentPath, setCurrentPath] = useState("C:\\");
  const [output, setOutput] = useState<CommandOutput[]>([
    {
      type: "output",
      text: "Microsoft Windows XP [Version 5.1.2600]\n(C) Copyright 1985-2001 Microsoft Corp.\n\n",
    },
  ]);
  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const outputRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [output, scrollToBottom]);

  useEffect(() => {
    // Focus input when window is focused
    const handleFocus = () => {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    };
    handleFocus();
  }, []);

  const addOutput = (type: CommandOutput["type"], text: string) => {
    setOutput((prev) => [...prev, { type, text }]);
  };

  const executeCommand = (cmd: string) => {
    const trimmedCmd = cmd.trim();
    if (!trimmedCmd) {
      addOutput("output", "");
      return;
    }

    // Add command to output
    addOutput("command", `${currentPath}>${trimmedCmd}`);

    const parts = trimmedCmd.split(/\s+/);
    const command = parts[0].toLowerCase();
    const args = parts.slice(1).join(" ");

    switch (command) {
      case "help":
        addOutput(
          "output",
          `For more information on a specific command, type HELP command-name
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
VOL            Displays a disk volume label and serial number.`
        );
        break;

      case "cls":
      case "clear":
        setOutput([]);
        break;

      case "exit":
        closeWindow(windowId);
        break;

      case "cd":
        if (!args) {
          addOutput("output", currentPath);
          break;
        }
        const targetPath = args.trim();
        let newPath = currentPath;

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
          setCurrentPath(newPath);
          addOutput("output", newPath);
        } else {
          addOutput("error", `The system cannot find the path specified.`);
        }
        break;

      case "dir":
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
            addOutput("error", `Invalid path: ${dirPath}`);
            break;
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
        addOutput("output", dirListing);
        break;

      case "echo":
        if (!args) {
          addOutput("output", "ECHO is on.");
        } else {
          addOutput("output", args);
        }
        break;

      case "ver":
        addOutput(
          "output",
          `Microsoft Windows XP [Version 5.1.2600]`
        );
        break;

      case "vol":
        addOutput(
          "output",
          ` Volume in drive ${currentPath[0]} is System\n Volume Serial Number is 1234-5678`
        );
        break;

      case "date":
        const date = new Date();
        addOutput(
          "output",
          `The current date is: ${date.toLocaleDateString("en-US", {
            weekday: "short",
            month: "short",
            day: "numeric",
            year: "numeric",
          })}\nEnter new date: (mm-dd-yy) `
        );
        break;

      case "time":
        const time = new Date();
        addOutput(
          "output",
          `The current time is: ${time.toLocaleTimeString("en-US", {
            hour12: true,
          })}\nEnter new time: `
        );
        break;

      case "md":
      case "mkdir":
        if (!args) {
          addOutput("error", "The syntax of the command is incorrect.");
        } else {
          addOutput("output", "");
          // In a real implementation, we'd add to fileSystem
        }
        break;

      case "type":
        if (!args) {
          addOutput("error", "The syntax of the command is incorrect.");
        } else {
          addOutput("error", `The system cannot find the file specified.`);
        }
        break;

      default:
        addOutput(
          "error",
          `'${command}' is not recognized as an internal or external command,\noperable program or batch file.`
        );
        break;
    }

    addOutput("output", "");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      executeCommand(input);
      setInput("");
    } else if (e.key === "Escape") {
      setInput("");
    }
  };

  return (
    <div className="cmd-container">
      <div className="cmd-output" ref={outputRef}>
        {output.map((item, index) => (
          <div key={index} className={`cmd-line cmd-${item.type === "command" ? "command" : item.type === "error" ? "error" : "output"}`}>
            {item.text.split("\n").map((line, lineIndex, lines) => (
              <span key={lineIndex}>
                {line}
                {lineIndex < lines.length - 1 && <br />}
              </span>
            ))}
          </div>
        ))}
        <div className="cmd-input-line">
          <span className="cmd-prompt">{currentPath}&gt;</span>
          <input
            ref={inputRef}
            type="text"
            className="cmd-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
            spellCheck={false}
            autoComplete="off"
          />
        </div>
      </div>
    </div>
  );
}

export default CMD;

