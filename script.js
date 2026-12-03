const THEMES = ["green", "amber", "cyan"];
const THEME_STORAGE_KEY = "site-terminal-theme";
const PURR_STORAGE_KEY = "site-cat-purrs";
let themeIndex = 0;

const body = document.body;
const themeToggle = document.getElementById("theme-toggle");
const cliForm = document.getElementById("cli-form");
const cliInput = document.getElementById("cli-input");
const cliOutput = document.getElementById("cli-output");
const yearEl = document.getElementById("year");

if (yearEl) {
  yearEl.textContent = new Date().getFullYear();
}

function setTheme(name) {
  const idx = THEMES.indexOf(name);
  if (idx === -1) return false;
  themeIndex = idx;
  body.dataset.theme = name;
  if (themeToggle) {
    themeToggle.textContent = `theme: ${name}`;
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, name);
  } catch {
    // Ignore storage errors in restricted contexts.
  }
  return true;
}

try {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  if (savedTheme) setTheme(savedTheme);
} catch {
  // Ignore storage errors.
}

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    themeIndex = (themeIndex + 1) % THEMES.length;
    setTheme(THEMES[themeIndex]);
  });
}

// --- Hidden-Route Maintenance CLI ---
const MINI_CAT = [
  "  /\\_/\\",
  " ( ^.^ )  meow~ try 'ls -a' or 'cd .intro'",
  "  > ^ <",
].join("\n");

const ROUTES = {
  peek: "intro.html",
  intro: "intro.html",
  ".intro": "intro.html",
  "intro.html": "intro.html",
  projects: "projects.html",
  ".projects": "projects.html",
  "projects.html": "projects.html",
};

const FILES = {
  "readme.md":
    "Dipanshu Negi's corner of the web.\nLooks under maintenance from the outside. Try 'ls -a' or 'cat maintenance.log'.",
  "maintenance.log": [
    "[INFO] 503 facade active on /",
    "[WARN] /intro.html is still mounted",
    "[WARN] /projects.html is still mounted",
    "[HINT] run 'cd .intro' or 'cd .projects' to enter",
  ].join("\n"),
};

const COMMANDS = {
  help: () =>
    [
      "Available commands:",
      "  help     - show this message",
      "  status   - check maintenance status",
      "  whoami   - display site owner",
      "  ls       - list directory contents",
      "  cat      - read a file (e.g. 'cat maintenance.log')",
      "  cd       - change directory",
      "  find     - search mounted paths",
      "  theme    - cycle phosphor color (green | amber | cyan)",
      "  clear    - clear terminal output",
    ].join("\n"),
  status: () =>
    "503 Service Unavailable — maintenance facade active. (Some hidden routes remain mounted.)",
  whoami: () =>
    "Dipanshu Negi — IITM BS Data Science (Term 1) | Pauri Garhwal, Uttarakhand",
  date: () => new Date().toString(),
  find: () => "./index.html\n./intro.html\n./projects.html",
  cat: () => MINI_CAT,
  meow: () => MINI_CAT,
  pspsps: () => MINI_CAT,
};

function appendOutput(cmd, response) {
  if (!cliOutput) return;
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

if (cliForm && cliInput) {
  cliForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const raw = cliInput.value.trim();
    cliInput.value = "";
    if (!raw) return;

    const parts = raw.toLowerCase().split(/\s+/);
    const cmd = parts[0];
    const arg = parts[1];

    if (cmd === "clear") {
      cliOutput.innerHTML = "";
      return;
    }

    // Direct route shortcuts
    if (cmd === "peek" || cmd === "intro" || cmd === "projects") {
      const target = ROUTES[cmd];
      appendOutput(raw, `Opening ${target}...`);
      window.location.href = target;
      return;
    }

    if (cmd === "cd" || cmd === "open") {
      if (!arg) {
        appendOutput(raw, `usage: ${cmd} <directory>`);
        return;
      }
      const target = ROUTES[arg.replace(/\/$/, "")];
      if (target) {
        appendOutput(raw, `Mounting ${target}...`);
        window.location.href = target;
      } else {
        appendOutput(raw, `${cmd}: ${arg}: No such file or directory`);
      }
      return;
    }

    if (cmd === "ls" || cmd === "dir") {
      if (arg && arg.includes("a")) {
        appendOutput(raw, ".intro/   .projects/   .neko   README.md   maintenance.log");
      } else {
        appendOutput(raw, "README.md   maintenance.log");
      }
      return;
    }

    if (cmd === "cat" && arg) {
      if (FILES[arg]) {
        appendOutput(raw, FILES[arg]);
      } else if (ROUTES[arg]) {
        appendOutput(raw, `Opening ${ROUTES[arg]}...`);
        window.location.href = ROUTES[arg];
      } else {
        appendOutput(raw, `cat: ${arg}: No such file`);
      }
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
}

// --- Interactive Cat Widget (intro.html) ---
const catStage = document.getElementById("cat-stage");
const catArt = document.getElementById("cat-art");
const catSpeech = document.getElementById("cat-speech");
const purrCounter = document.getElementById("purr-counter");

if (catStage && catArt && catSpeech && purrCounter) {
  const CAT_POSES = {
    idle: [
      "  /\\_/\\  \n ( o.o ) \n  > ^ <  \n /|   |\\ \n(_|   |_)",
      "  /\\_/\\  \n ( -.- ) \n  > ^ <  \n /|   |\\ \n(_|   |_)",
    ],
    pet: "  /\\_/\\  \n ( ^ω^ ) ♡\n  > ^ <  \n /|   |\\ \n(_|   |_)",
    feed: "  /\\_/\\  \n ( ≧◡≦ ) 🐟\n  > ω <  \n /|   |\\ \n(_|   |_)",
    nap: "  /\\_/\\  zZ\n ( -.- ) z\n  > ^ <  \n /|   |\\ \n(___.___)",
  };

  const SPEECHES = {
    pet: ["prrrrrr~ ♡", "mrrp! *happy tail*", "nya~ more pets!", "*purrs loudly*"],
    feed: ["*nom nom* tuna!", "10/10 snack", "meow! thanks hooman"],
    nap: ["zzz... dreaming of fish", "*curls into a loaf*", "do not disturb... zzz"],
  };

  let purrs = 0;
  try {
    purrs = Number(localStorage.getItem(PURR_STORAGE_KEY)) || 0;
  } catch {
    purrs = 0;
  }
  purrCounter.textContent = `purrs: ${purrs}`;

  let idleTimer = null;
  let blinkIdx = 0;

  function triggerCat(action) {
    const lines = SPEECHES[action] || SPEECHES.pet;
    const line = lines[Math.floor(Math.random() * lines.length)];

    catArt.textContent = CAT_POSES[action] || CAT_POSES.pet;
    catSpeech.textContent = line;

    if (action === "pet" || action === "feed") {
      purrs += 1;
      purrCounter.textContent = `purrs: ${purrs}`;
      try {
        localStorage.setItem(PURR_STORAGE_KEY, String(purrs));
      } catch {
        // Ignore storage errors.
      }
    }

    catStage.classList.remove("is-purring");
    void catStage.offsetWidth;
    catStage.classList.add("is-purring");

    clearTimeout(idleTimer);
    if (action !== "nap") {
      idleTimer = setTimeout(() => {
        catArt.textContent = CAT_POSES.idle[0];
      }, 2400);
    }
  }

  catStage.addEventListener("click", () => triggerCat("pet"));

  document.querySelectorAll("[data-cat-action]").forEach((btn) => {
    btn.addEventListener("click", () => {
      triggerCat(btn.dataset.catAction);
    });
  });

  // Subtle idle blink every few seconds when awake
  setInterval(() => {
    if (catArt.textContent === CAT_POSES.idle[0] || catArt.textContent === CAT_POSES.idle[1]) {
      blinkIdx = (blinkIdx + 1) % 2;
      catArt.textContent = CAT_POSES.idle[blinkIdx];
    }
  }, 2600);
}
