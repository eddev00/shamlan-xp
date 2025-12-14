import { useState, useRef, useEffect, useCallback } from "react";
import { useWindows } from "../../../contexts/WindowContext";
import { baseCommands } from "../../../config/cmdConfig";
import { fetchCmdCommands, type CustomCmdCommand } from "../../../services/sanityService";
import "./CMD.css";

type CMDProps = {
  windowId: string;
};

type CommandOutput = {
  type: "command" | "output" | "error";
  text: string;
};

function CMD({ windowId }: CMDProps) {
  const { closeWindow } = useWindows();
  const [currentPath, setCurrentPath] = useState("C:\\");
  const [output, setOutput] = useState<CommandOutput[]>([
    {
      type: "output",
      text: "Shamlan's XP [Version 5.1.2600]\n(C) Inspired by Microsoft Windows XP\n\nType 'help' for a list of commands.\nPress ENTER/RETURN to execute commands.\n\n",
    },
  ]);
  const [input, setInput] = useState("");
  const [customCommands, setCustomCommands] = useState<Record<string, CustomCmdCommand>>({});
  const inputRef = useRef<HTMLInputElement>(null);
  const outputRef = useRef<HTMLDivElement>(null);

  // Load custom commands from Sanity on mount
  useEffect(() => {
    fetchCmdCommands().then((commands) => {
      const commandsMap: Record<string, CustomCmdCommand> = {};
      commands.forEach((cmd) => {
        commandsMap[cmd.command.toLowerCase()] = cmd;
      });
      setCustomCommands(commandsMap);
    });
  }, []);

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

  // Generate help text including base and custom commands
  const generateHelpText = useCallback((): string => {
    let helpText = "For more information on a specific command, type HELP command-name\n";
    
    // Add base commands
    const baseCommandList = Object.values(baseCommands)
      .map((cmd) => {
        const name = cmd.name.toUpperCase().padEnd(14);
        return `${name}${cmd.description}`;
      })
      .join("\n");
    
    helpText += baseCommandList;
    
    // Add custom commands if any
    const customCommandList = Object.values(customCommands)
      .map((cmd) => {
        const name = cmd.command.toUpperCase().padEnd(14);
        const desc = cmd.description || "Custom command";
        return `${name}${desc}`;
      })
      .join("\n");
    
    if (customCommandList) {
      helpText += "\n" + customCommandList;
    }
    
    return helpText;
  }, [customCommands]);

  // Execute command with support for base and custom commands
  const executeCommandWithHelp = useCallback((cmd: string) => {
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

    // Handle help command specially to include custom commands
    if (command === "help") {
      addOutput("output", generateHelpText());
      addOutput("output", "");
      return;
    }

    // Handle special commands that need component state
    if (command === "cls" || command === "clear") {
      setOutput([]);
      return;
    }

    if (command === "exit") {
      closeWindow(windowId);
      return;
    }

    // Check for custom command first (custom commands can override base commands)
    if (customCommands[command]) {
      const customCmd = customCommands[command];
      addOutput("output", customCmd.response);
      addOutput("output", "");
      return;
    }

    // Check for base command
    if (baseCommands[command]) {
      const baseCmd = baseCommands[command];
      const result = baseCmd.handler(args, currentPath);
      
      if (result.newPath) {
        setCurrentPath(result.newPath);
      }
      
      addOutput(result.type, result.text);
      addOutput("output", "");
      return;
    }

    // Command not found
    addOutput(
      "error",
      `'${command}' is not recognized as an internal or external command,\noperable program or batch file.`
    );
    addOutput("output", "");
  }, [currentPath, customCommands, closeWindow, windowId, generateHelpText]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      executeCommandWithHelp(input);
      setInput("");
    } else if (e.key === "Escape") {
      setInput("");
    }
  };

  // Refocus input when clicking anywhere in the CMD container
  const handleContainerClick = useCallback(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <div className="cmd-container" onClick={handleContainerClick}>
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
