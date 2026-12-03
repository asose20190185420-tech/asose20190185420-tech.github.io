const THEMES = ["green", "amber", "cyan"];
let themeIndex = 0;

const body = document.body;
const themeToggle = document.getElementById("theme-toggle");
const cliForm = document.getElementById("cli-form");
const cliInput = document.getElementById("cli-input");
const cliOutput = document.getElementById("cli-output");
const yearEl = document.getElementById("year");

yearEl.textContent = new Date().getFullYear();

function setTheme(name) {
  const idx = THEMES.indexOf(name);
  if (idx === -1) return false;
  themeIndex = idx;
  body.dataset.theme = name;
  themeToggle.textContent = `theme: ${name}`;
  return true;
}

themeToggle.addEventListener("click", () => {
  themeIndex = (themeIndex + 1) % THEMES.length;
  setTheme(THEMES[themeIndex]);
});

const COMMANDS = {
  help: () =>
    [
      "Available commands:",
      "  help     - show this message",
      "  status   - check maintenance status",
      "  whoami   - display site owner",
      "  theme    - cycle phosphor color (green | amber | cyan)",
      "  clear    - clear terminal output",
    ].join("\n"),
  status: () => "503 Service Unavailable — scheduled maintenance in progress.",
  whoami: () => "asose20190185420-tech (https://github.com/asose20190185420-tech)",
  ls: () => "index.html  styles.css  script.js  README.md",
  date: () => new Date().toString(),
};

function appendOutput(cmd, response) {
  const cmdLine = document.createElement("div");
  cmdLine.className = "cli-entry-cmd";
  cmdLine.innerHTML = `<span class="prompt">guest@site:~$</span> `;
  cmdLine.appendChild(document.createTextNode(cmd));

  const resLine = document.createElement("div");
  resLine.className = "cli-entry-res";
  resLine.textContent = response;

  cliOutput.appendChild(cmdLine);
  cliOutput.appendChild(resLine);
}

cliForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const raw = cliInput.value.trim();
  cliInput.value = "";
  if (!raw) return;

  const [cmd, arg] = raw.toLowerCase().split(/\s+/);

  if (cmd === "clear") {
    cliOutput.innerHTML = "";
    return;
  }

  if (cmd === "theme") {
    if (arg && setTheme(arg)) {
      appendOutput(raw, `Switched phosphor theme to '${arg}'.`);
    } else if (!arg) {
      themeToggle.click();
      appendOutput(raw, `Switched phosphor theme to '${THEMES[themeIndex]}'.`);
    } else {
      appendOutput(raw, `Unknown theme '${arg}'. Try: green, amber, cyan.`);
    }
    return;
  }

  const handler = COMMANDS[cmd];
  const response = handler
    ? handler()
    : `command not found: ${cmd}. Type 'help' for available commands.`;

  appendOutput(raw, response);
});
