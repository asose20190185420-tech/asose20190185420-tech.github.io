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

// --- Maintenance CLI ---
const MINI_CAT = [
  "  /\\_/\\",
  " ( ^.^ )  meow! ~♡",
  "  > ^ <",
].join("\n");

const COMMANDS = {
  help: () =>
    [
      "Available commands:",
      "  help     - show this message",
      "  peek     - open Dipanshu's introduction page",
      "  pspsps   - summon the terminal cat",
      "  status   - check maintenance status",
      "  whoami   - display site owner",
      "  theme    - cycle phosphor color (green | amber | cyan)",
      "  clear    - clear terminal output",
    ].join("\n"),
  status: () => "503 Service Unavailable — scheduled maintenance in progress.",
  whoami: () =>
    "Dipanshu Negi — IITM BS Data Science (Term 1) | Pauri Garhwal, Uttarakhand",
  ls: () => "index.html  intro.html  styles.css  script.js  README.md",
  date: () => new Date().toString(),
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

    const [cmd, arg] = raw.toLowerCase().split(/\s+/);

    if (cmd === "clear") {
      cliOutput.innerHTML = "";
      return;
    }

    if (cmd === "peek" || cmd === "intro") {
      appendOutput(raw, "Opening intro.html...");
      window.location.href = "intro.html";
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
