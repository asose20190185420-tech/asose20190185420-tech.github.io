const DARK_THEMES = ["amber", "green", "cyan", "monokai", "catppuccin", "dracula", "nord", "gruvbox"];
const LIGHT_THEMES_LIST = ["light", "latte", "paper"];
const THEMES = [...DARK_THEMES, ...LIGHT_THEMES_LIST];
const THEME_STORAGE_KEY = "site-terminal-theme";
const PURR_STORAGE_KEY = "site-cat-purrs";
const USED_CODES_KEY = "site-used-visitor-codes";
const REVOKED_CODES_KEY = "site-revoked-visitor-codes";
let themeIndex = 0;

const WORKER_URL = (window.VAULT_CONFIG?.workerUrl || "").replace(/\/+$/, "");

const LIGHT_THEMES = new Set(LIGHT_THEMES_LIST);
const body = document.body;
const rootEl = document.documentElement;
const themeToggle = document.getElementById("theme-toggle");
const themeLabel = document.getElementById("theme-label");
const themeSelect = document.getElementById("theme-select");
const themeModeBtn = document.getElementById("theme-mode-btn");
const cliForm = document.getElementById("cli-form");
const cliInput = document.getElementById("cli-input");
const cliOutput = document.getElementById("cli-output");
const yearEl = document.getElementById("year");

let lastDarkTheme = "amber";
let lastLightTheme = "light";

if (yearEl) {
  yearEl.textContent = new Date().getFullYear();
}

function setTheme(name) {
  const idx = THEMES.indexOf(name);
  if (idx === -1) return false;
  themeIndex = idx;
  rootEl.dataset.theme = name;
  body.dataset.theme = name;

  const isLight = LIGHT_THEMES.has(name);
  if (isLight) {
    lastLightTheme = name;
  } else {
    lastDarkTheme = name;
  }

  if (themeToggle) {
    themeToggle.textContent = `theme: ${name}`;
  }
  if (themeLabel) {
    themeLabel.textContent = `theme: ${name}`;
  }
  if (themeSelect) {
    const list = isLight ? LIGHT_THEMES_LIST : DARK_THEMES;
    const currentOpts = Array.from(themeSelect.options).map((o) => o.value);
    if (currentOpts.length !== list.length || currentOpts[0] !== list[0]) {
      themeSelect.innerHTML = list
        .map((t) => `<option value="${t}">theme: ${t}</option>`)
        .join("");
    }
    themeSelect.value = name;
  }
  if (themeModeBtn) {
    themeModeBtn.textContent = isLight ? "☾" : "☀";
    themeModeBtn.title = isLight ? "Switch to dark theme" : "Switch to light theme";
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
  if (savedTheme) {
    setTheme(savedTheme);
  } else if (window.matchMedia?.("(prefers-color-scheme: light)").matches) {
    setTheme("light");
  } else {
    setTheme("amber");
  }
} catch {
  // Ignore storage errors.
}

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    themeIndex = (themeIndex + 1) % THEMES.length;
    setTheme(THEMES[themeIndex]);
  });
}

if (themeSelect) {
  themeSelect.addEventListener("change", () => {
    setTheme(themeSelect.value);
  });
}

if (themeModeBtn) {
  themeModeBtn.addEventListener("click", () => {
    const current = rootEl.dataset.theme || "green";
    setTheme(LIGHT_THEMES.has(current) ? lastDarkTheme : lastLightTheme);
  });
}

if (cliInput) {
  document.addEventListener("keydown", (event) => {
    const tag = document.activeElement?.tagName;
    if (event.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
      event.preventDefault();
      cliInput.focus();
    } else if (event.key === "Escape" && document.activeElement === cliInput) {
      cliInput.blur();
    }
  });
}

// --- OS Window Controls & Clock ---
const osClock = document.getElementById("os-clock");
if (osClock) {
  const updateClock = () => {
    const now = new Date();
    osClock.textContent = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };
  updateClock();
  setInterval(updateClock, 15000);
}

const terminalWin = document.querySelector(".terminal");
if (terminalWin && !document.body.classList.contains("os-mode")) {
  let winX = 0;
  let winY = 0;
  const applyWinPos = () => {
    terminalWin.style.transform = winX || winY ? `translate3d(${winX}px, ${winY}px, 0)` : "";
  };

  document.querySelectorAll("[data-win]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const action = btn.dataset.win;
      if (action === "minimize") {
        terminalWin.classList.toggle("is-minimized");
      } else if (action === "maximize") {
        terminalWin.classList.remove("is-minimized");
        terminalWin.classList.toggle("is-maximized");
        winX = 0;
        winY = 0;
        terminalWin.style.width = "";
        terminalWin.style.height = "";
        applyWinPos();
      } else if (action === "reset") {
        terminalWin.classList.remove("is-minimized", "is-maximized");
        winX = 0;
        winY = 0;
        terminalWin.style.width = "";
        terminalWin.style.height = "";
        applyWinPos();
        if (cliOutput) cliOutput.innerHTML = "";
      }
    });
  });

  const bar = terminalWin.querySelector(".terminal-bar");
  if (bar) {
    bar.addEventListener("dblclick", (e) => {
      if (e.target.closest("button, select, input, a")) return;
      terminalWin.classList.remove("is-minimized");
      terminalWin.classList.toggle("is-maximized");
      winX = 0;
      winY = 0;
      applyWinPos();
    });

    bar.addEventListener("pointerdown", (e) => {
      if (window.innerWidth <= 680 || e.button !== 0) return;
      if (e.target.closest("button, select, option, input, a")) return;
      const startX = e.clientX - winX;
      const startY = e.clientY - winY;
      bar.classList.add("is-dragging");
      bar.setPointerCapture(e.pointerId);

      const onMove = (ev) => {
        winX = ev.clientX - startX;
        winY = ev.clientY - startY;
        applyWinPos();
      };
      const onUp = () => {
        bar.classList.remove("is-dragging");
        bar.removeEventListener("pointermove", onMove);
        bar.removeEventListener("pointerup", onUp);
        bar.removeEventListener("pointercancel", onUp);
      };
      bar.addEventListener("pointermove", onMove);
      bar.addEventListener("pointerup", onUp);
      bar.addEventListener("pointercancel", onUp);
    });
  }

  const resizeHandle = document.getElementById("win-resize-handle");
  if (resizeHandle) {
    resizeHandle.addEventListener("pointerdown", (e) => {
      if (window.innerWidth <= 680 || e.button !== 0) return;
      e.preventDefault();
      const rect = terminalWin.getBoundingClientRect();
      const startX = e.clientX;
      const startY = e.clientY;
      const startW = rect.width;
      const startH = rect.height;
      resizeHandle.setPointerCapture(e.pointerId);

      const onMove = (ev) => {
        const nextW = Math.max(340, Math.min(window.innerWidth * 0.96, startW + (ev.clientX - startX)));
        const nextH = Math.max(240, Math.min(window.innerHeight * 0.92, startH + (ev.clientY - startY)));
        terminalWin.style.maxWidth = "none";
        terminalWin.style.width = `${Math.round(nextW)}px`;
        terminalWin.style.height = `${Math.round(nextH)}px`;
      };
      const onUp = () => {
        resizeHandle.removeEventListener("pointermove", onMove);
        resizeHandle.removeEventListener("pointerup", onUp);
        resizeHandle.removeEventListener("pointercancel", onUp);
      };
      resizeHandle.addEventListener("pointermove", onMove);
      resizeHandle.addEventListener("pointerup", onUp);
      resizeHandle.addEventListener("pointercancel", onUp);
    });
  }
}

const footerRats = document.getElementById("footer-rats");
if (footerRats) {
  const RAT_SPEECHES = ["*squeak!*", "*sniff sniff*", "*nibbles cheese*", "*scurries*"];
  let ratIdx = 0;
  footerRats.addEventListener("click", () => {
    ratIdx = (ratIdx + 1) % RAT_SPEECHES.length;
    const raw = RAT_SPEECHES[ratIdx];
    const leftPad = Math.floor((16 - raw.length) / 2);
    const msg = " ".repeat(leftPad) + raw + " ".repeat(16 - raw.length - leftPad);
    footerRats.textContent = `  __QQ                    QQ__\n~(_)_"> ${msg} <"_(_)~`;
  });
}

// --- Terminal CLI ---
const MINI_CAT = [
  "  /\\_/\\",
  " ( ^.^ )  meow~ type 'intro' to visit neko.sh",
  "  > ^ <",
].join("\n");

const FISH_TRUCK = [
  "    ____________________________________",
  "   |  ><>   <><   ><>   ><>   <><   ><> |_______",
  "   |    <><   ><>   TUNA EXPRESS  ><>   | /\\_/\\ \\",
  "   |  ><>   ><>   ><>   ><>   <><   ><> |( ^.^ )|",
  "   |____________________________________|_______|",
  "     (O)(O)                      (O)(O)    (O)",
  "  *beep beep* emergency fish delivery for neko!",
].join("\n");

const ROUTES = {
  home: "index.html",
  "~": "index.html",
  "..": "index.html",
  peek: "intro.html",
  intro: "intro.html",
  ".intro": "intro.html",
  "intro.html": "intro.html",
  projects: "projects.html",
  ".projects": "projects.html",
  "projects.html": "projects.html",
  admin: "admin.html",
  ".admin": "admin.html",
  "admin.html": "admin.html",
};

const FILES = {
  "readme.md":
    "Dipanshu Negi's personal terminal site.\nType 'intro' for about & neko, 'projects' for builds, or 'theme <name>' to switch themes.",
  ".neko": FISH_TRUCK,
  neko: FISH_TRUCK,
};

const COMMANDS = {
  help: () =>
    [
      "Available commands:",
      "  intro     - open about & neko page",
      "  projects  - open projects page",
      "  quit      - return to home terminal",
      `  theme     - switch theme (${THEMES.join(" | ")})`,
      "  whoami    - display site owner",
      "  ls        - list sections",
      "  fish      - special delivery",
      "  clear     - clear terminal output",
    ].join("\n"),
  status: () =>
    "Site online — type 'intro' or 'projects' to explore.",
  whoami: () =>
    "Dipanshu Negi — IITM BS Data Science (Term 1) | Pauri Garhwal, Uttarakhand",
  date: () => new Date().toString(),
  find: () => "./index.html\n./intro.html\n./projects.html",
  cat: () => MINI_CAT,
  meow: () => MINI_CAT,
  pspsps: () => MINI_CAT,
  goog: () => "  /\\_/\\\n ( O_O )  goog\n  > ^ <",
  fish: () => FISH_TRUCK,
  tuna: () => FISH_TRUCK,
  truck: () => FISH_TRUCK,
  semitruck: () => FISH_TRUCK,
  delivery: () => FISH_TRUCK,
};

function appendOutput(cmd, response) {
  if (!cliOutput) return;
  cliOutput.innerHTML = "";
  const promptLabel = cliForm?.querySelector("label")?.textContent || "guest@site:~$";
  const cmdLine = document.createElement("div");
  cmdLine.className = "cli-entry-cmd";
  cmdLine.innerHTML = `<span class="prompt"></span> `;
  cmdLine.querySelector(".prompt").textContent = promptLabel;
  cmdLine.appendChild(document.createTextNode(cmd));

  const resLine = document.createElement("div");
  resLine.className = "cli-entry-res";
  resLine.textContent = response;

  cliOutput.appendChild(cmdLine);
  cliOutput.appendChild(resLine);
}

if (cliForm && cliInput) {
  const cmdHistory = [];
  let historyIdx = 0;

  const terminalBody = document.getElementById("terminal-body");
  if (terminalBody) {
    terminalBody.addEventListener("click", (event) => {
      if (event.target.closest("a, button, input, form, details, summary, select")) return;
      if (window.getSelection()?.toString()) return;
      cliInput.focus();
    });
  }

  const acPopup = document.getElementById("cli-ac-popup");
  const CMD_META = [
    { name: "help", desc: "list available commands" },
    { name: "home", desc: "focus home window" },
    { name: "projects", desc: "open projects window" },
    { name: "notepad", desc: "open notes.txt" },
    { name: "calc", desc: "open calculator" },
    { name: "cats", desc: "open cat image gallery" },
    { name: "theme", desc: "switch color theme", hasArg: true },
    { name: "pet", desc: "pet neko.sh" },
    { name: "feed", desc: "feed neko.sh" },
    { name: "nap", desc: "put neko.sh to sleep" },
    { name: "fish", desc: "special tuna delivery" },
    { name: "whoami", desc: "about Dipanshu Negi" },
    { name: "ls", desc: "list sections" },
    { name: "cat", desc: "read a file", hasArg: true },
    { name: "cd", desc: "navigate to section", hasArg: true },
    { name: "clear", desc: "clear terminal output" },
  ];

  let acItems = [];
  let acIndex = 0;

  function closeAutocomplete() {
    acItems = [];
    acIndex = 0;
    if (acPopup) {
      acPopup.classList.remove("is-open");
      acPopup.innerHTML = "";
    }
  }

  function getCompletions(rawVal) {
    const trimmed = rawVal.trimStart();
    if (!trimmed) return [];
    const hasSpace = /\s/.test(trimmed);

    if (!hasSpace) {
      const prefix = trimmed.toLowerCase();
      return CMD_META
        .filter((c) => c.name.startsWith(prefix))
        .map((c) => ({
          insert: c.name + (c.hasArg ? " " : ""),
          label: c.name,
          desc: c.desc,
        }));
    }

    const [cmdPart, ...rest] = trimmed.toLowerCase().split(/\s+/);
    const argPrefix = rest[0] || "";
    if (cmdPart === "theme") {
      return THEMES
        .filter((t) => t.startsWith(argPrefix))
        .map((t) => ({
          insert: `theme ${t}`,
          label: t,
          desc: LIGHT_THEMES.has(t) ? "light theme" : "dark theme",
        }));
    }
    if (cmdPart === "cat") {
      return Object.keys(FILES)
        .filter((f) => f.startsWith(argPrefix))
        .map((f) => ({ insert: `cat ${f}`, label: f, desc: "file" }));
    }
    if (cmdPart === "cd" || cmdPart === "open") {
      return ["home", "projects", "admin"]
        .filter((r) => r.startsWith(argPrefix))
        .map((r) => ({ insert: `${cmdPart} ${r}`, label: r, desc: "route" }));
    }
    return [];
  }

  function renderAutocomplete() {
    if (!acPopup) return;
    acItems = getCompletions(cliInput.value);
    if (!acItems.length) {
      closeAutocomplete();
      return;
    }
    if (acIndex >= acItems.length) acIndex = 0;
    acPopup.innerHTML = acItems
      .map(
        (item, idx) =>
          `<button type="button" class="cli-ac-item${idx === acIndex ? " is-selected" : ""}" data-ac-idx="${idx}" role="option" aria-selected="${idx === acIndex}">` +
          `<span class="cli-ac-name">${item.label}</span>` +
          `<span class="cli-ac-desc">${item.desc}</span>` +
          `</button>`
      )
      .join("");
    acPopup.classList.add("is-open");

    acPopup.querySelectorAll(".cli-ac-item").forEach((el) => {
      el.addEventListener("mousedown", (ev) => {
        ev.preventDefault();
        const chosen = acItems[Number(el.dataset.acIdx)];
        if (chosen) {
          cliInput.value = chosen.insert;
          cliInput.focus();
          renderAutocomplete();
        }
      });
    });
  }

  cliInput.addEventListener("input", () => {
    acIndex = 0;
    renderAutocomplete();
  });

  cliInput.addEventListener("blur", () => {
    setTimeout(closeAutocomplete, 120);
  });

  cliInput.addEventListener("keydown", (event) => {
    if (event.key === "Tab") {
      event.preventDefault();
      if (!acItems.length) renderAutocomplete();
      if (acItems.length) {
        const chosen = acItems[acIndex] || acItems[0];
        cliInput.value = chosen.insert;
        acIndex = 0;
        renderAutocomplete();
      }
      return;
    }

    if (event.key === "Escape" && acItems.length) {
      event.preventDefault();
      closeAutocomplete();
      return;
    }

    if (acItems.length && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
      event.preventDefault();
      if (event.key === "ArrowUp") {
        acIndex = (acIndex - 1 + acItems.length) % acItems.length;
      } else {
        acIndex = (acIndex + 1) % acItems.length;
      }
      renderAutocomplete();
      return;
    }

    if (event.key === "ArrowUp" && cmdHistory.length > 0) {
      event.preventDefault();
      historyIdx = Math.max(0, historyIdx - 1);
      cliInput.value = cmdHistory[historyIdx] || "";
    } else if (event.key === "ArrowDown" && cmdHistory.length > 0) {
      event.preventDefault();
      historyIdx = Math.min(cmdHistory.length, historyIdx + 1);
      cliInput.value = historyIdx < cmdHistory.length ? cmdHistory[historyIdx] : "";
    }
  });

  cliForm.addEventListener("submit", (event) => {
    event.preventDefault();
    closeAutocomplete();
    const raw = cliInput.value.trim();
    cliInput.value = "";
    if (!raw) return;

    cmdHistory.push(raw);
    historyIdx = cmdHistory.length;

    const parts = raw.toLowerCase().split(/\s+/);
    const cmd = parts[0];
    const arg = parts[1];

    if (cmd === "clear") {
      cliOutput.innerHTML = "";
      return;
    }

    if ((cmd === "home" || cmd === "projects" || cmd === "notepad" || cmd === "calc" || cmd === "cats") && typeof window.openOsApp === "function") {
      window.openOsApp(cmd);
      appendOutput(raw, `Opened ${cmd}.app`);
      return;
    }

    if (cmd === "quit" || cmd === "close" || cmd === "exit" || cmd === "back" || cmd === "home") {
      appendOutput(raw, "Returning to ~/home...");
      window.location.href = "index.html";
      return;
    }

    if (cmd === "peek" || cmd === "intro" || cmd === "projects" || cmd === "admin") {
      const target = ROUTES[cmd];
      appendOutput(raw, `Opening ${target}...`);
      window.location.href = target;
      return;
    }

    if ((cmd === "pet" || cmd === "feed" || cmd === "nap") && typeof window.triggerSiteCat === "function") {
      window.triggerSiteCat(cmd);
      appendOutput(raw, `neko.sh: ${cmd} executed!`);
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
      appendOutput(raw, "intro/   projects/   neko   README.md");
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
        appendOutput(raw, `Switched theme to '${arg}'.`);
      } else if (!arg) {
        themeIndex = (themeIndex + 1) % THEMES.length;
        setTheme(THEMES[themeIndex]);
        appendOutput(raw, `Switched theme to '${THEMES[themeIndex]}'.`);
      } else {
        appendOutput(raw, `Unknown theme '${arg}'. Try: ${THEMES.join(", ")}.`);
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
const catFx = document.getElementById("cat-fx");
const catSpeech = document.getElementById("cat-speech");
const purrCounter = document.getElementById("purr-counter");

if (catStage && catArt && catSpeech && purrCounter) {
  const CAT_POSES = {
    idle: [
      "   /\\_/\\   \n  ( o.o )  \n   > ^ <   \n  /  |  \\_ \n (___|____)",
      "   /\\_/\\   \n  ( -.- )  \n   > ^ <   \n  /  |  \\_ \n (___|____)",
    ],
    pet: "   /\\_/\\   \n  ( ^.^ )  \n   > ^ <   \n  /  |  \\_ \n (___|____)",
    feed: "   /\\_/\\   \n  ( ^o^ )  \n   > ^ <   \n  /  |  \\_ \n (___|____)",
    nap: "           \n   /\\_/\\   \n  ( -.- )  \n  (  _  )  \n (_______) ",
  };

  const CAT_FX = {
    pet: "♥",
    feed: "><>",
    nap: "zZ",
  };

  const SPEECHES = {
    pet: ["prrrrrr~ <3", "zero thoughts, max bandwidth", "nya~ more pets!", "*purrs loudly*"],
    feed: ["*nom nom* tuna!", "10/10 snack", "barely compiled, fully fed"],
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
  const actionBtns = document.querySelectorAll("[data-cat-action]");

  function setActiveBtn(action) {
    actionBtns.forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.catAction === action);
    });
  }

  function triggerCat(action) {
    const lines = SPEECHES[action] || SPEECHES.pet;
    const line = lines[Math.floor(Math.random() * lines.length)];

    catArt.textContent = CAT_POSES[action] || CAT_POSES.pet;
    if (catFx) {
      catFx.textContent = CAT_FX[action] || "";
    }
    catSpeech.textContent = line;
    setActiveBtn(action);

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
        if (catFx) {
          catFx.textContent = "";
        }
        setActiveBtn("");
      }, 2400);
    }
  }

  catStage.addEventListener("click", () => triggerCat("pet"));
  window.triggerSiteCat = triggerCat;

  actionBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      triggerCat(btn.dataset.catAction);
    });
  });

  setInterval(() => {
    if (catArt.textContent === CAT_POSES.idle[0] || catArt.textContent === CAT_POSES.idle[1]) {
      blinkIdx = (blinkIdx + 1) % 2;
      catArt.textContent = CAT_POSES.idle[blinkIdx];
    }
  }, 2600);
}

// --- Web Crypto Vault Helpers (local fallback) ---
function readList(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeList(key, arr) {
  try {
    localStorage.setItem(key, JSON.stringify(arr));
  } catch {
    // Ignore storage errors.
  }
}

function b64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

function bytesToB64(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

async function sha256Bytes(text) {
  const data = new TextEncoder().encode(text);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return new Uint8Array(buf);
}

async function sha256Hex(text) {
  const bytes = await sha256Bytes(text);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function decryptAesCbc(ivB64, ctB64, keyBytes) {
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "AES-CBC" }, false, ["decrypt"]);
  const plainBuf = await crypto.subtle.decrypt(
    { name: "AES-CBC", iv: b64ToBytes(ivB64) },
    key,
    b64ToBytes(ctB64)
  );
  return new Uint8Array(plainBuf);
}

async function encryptAesCbc(plainBytes, keyBytes) {
  const iv = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "AES-CBC" }, false, ["encrypt"]);
  const cipherBuf = await crypto.subtle.encrypt({ name: "AES-CBC", iv }, key, plainBytes);
  return {
    iv: bytesToB64(iv),
    ct: bytesToB64(new Uint8Array(cipherBuf)),
  };
}

// --- Safe Visitor Code Unlock (intro.html) ---
const unlockForm = document.getElementById("visitor-unlock-form");
const unlockInput = document.getElementById("visitor-code-input");
const unlockStatus = document.getElementById("unlock-status");
const dobValueEl = document.getElementById("dob-value");
const schoolValueEl = document.getElementById("school-value");
const schoolEduMetaEl = document.getElementById("school-edu-meta");

if (unlockForm && unlockInput && unlockStatus) {
  unlockForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const code = unlockInput.value.trim().toUpperCase();
    unlockStatus.className = "unlock-status";

    if (!code) {
      unlockStatus.textContent = "Please enter a visitor code.";
      unlockStatus.classList.add("is-err");
      return;
    }

    // 1) Global Cloudflare Worker mode
    if (WORKER_URL) {
      try {
        unlockStatus.textContent = "Verifying code...";
        const res = await fetch(`${WORKER_URL}/unlock`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code }),
        });
        const data = await res.json();
        if (!res.ok) {
          unlockStatus.textContent = data.error || "Unlock failed.";
          unlockStatus.classList.add("is-err");
          return;
        }

        if (dobValueEl) dobValueEl.textContent = data.profile.dob || "—";
        if (schoolValueEl) schoolValueEl.textContent = data.profile.schoolAddress || "—";
        if (schoolEduMetaEl) schoolEduMetaEl.textContent = data.profile.schoolAddress || "—";

        unlockInput.value = "";
        unlockInput.disabled = true;
        unlockForm.querySelector("button").disabled = true;
        unlockStatus.textContent = `Unlocked with ${data.label}. Code burned globally.`;
        unlockStatus.classList.add("is-ok");
      } catch {
        unlockStatus.textContent = "Could not reach verification server.";
        unlockStatus.classList.add("is-err");
      }
      return;
    }

    // 2) Local encrypted vault.js fallback
    if (!window.SITE_VAULT) return;
    try {
      const codeHash = await sha256Hex(code);
      const entry = window.SITE_VAULT.visitors[codeHash];
      if (!entry) {
        unlockStatus.textContent = "Invalid visitor code.";
        unlockStatus.classList.add("is-err");
        return;
      }

      const used = readList(USED_CODES_KEY);
      const revoked = readList(REVOKED_CODES_KEY);

      if (revoked.includes(codeHash)) {
        unlockStatus.textContent = "This visitor code has been revoked.";
        unlockStatus.classList.add("is-err");
        return;
      }

      if (used.includes(codeHash)) {
        unlockStatus.textContent = "This visitor code was already used once in this browser.";
        unlockStatus.classList.add("is-err");
        return;
      }

      const wrapKey = await sha256Bytes(`visitor:${code}`);
      const masterKey = await decryptAesCbc(entry.iv, entry.ct, wrapKey);
      const payloadBytes = await decryptAesCbc(
        window.SITE_VAULT.payload.iv,
        window.SITE_VAULT.payload.ct,
        masterKey
      );
      const profile = JSON.parse(new TextDecoder().decode(payloadBytes));

      if (dobValueEl) dobValueEl.textContent = profile.dob;
      if (schoolValueEl) schoolValueEl.textContent = profile.schoolAddress;
      if (schoolEduMetaEl) schoolEduMetaEl.textContent = profile.schoolAddress;

      used.push(codeHash);
      writeList(USED_CODES_KEY, used);

      unlockInput.value = "";
      unlockInput.disabled = true;
      unlockForm.querySelector("button").disabled = true;
      unlockStatus.textContent = `Unlocked with ${entry.label}. Code burned for this browser.`;
      unlockStatus.classList.add("is-ok");
    } catch {
      unlockStatus.textContent = "Failed to decrypt with that code.";
      unlockStatus.classList.add("is-err");
    }
  });
}

// --- Vault Admin Panel (admin.html) ---
const adminLoginForm = document.getElementById("admin-login-form");
const adminPassInput = document.getElementById("admin-passcode-input");
const adminAuthStatus = document.getElementById("admin-auth-status");
const adminAuthSection = document.getElementById("admin-auth-section");
const adminDashboard = document.getElementById("admin-dashboard");
const adminModeNotice = document.getElementById("admin-mode-notice");
const adminDobInput = document.getElementById("admin-dob-input");
const adminSchoolInput = document.getElementById("admin-school-input");
const saveProfileBtn = document.getElementById("save-profile-btn");
const adminCodesTbody = document.getElementById("admin-codes-tbody");
const adminCodeSummary = document.getElementById("admin-code-summary");
const refreshCodesBtn = document.getElementById("refresh-codes-btn");
const adminLogoutBtn = document.getElementById("admin-logout-btn");
const genCodeBtn = document.getElementById("gen-code-btn");
const gen30Btn = document.getElementById("gen-30-btn");
const exportVaultBtn = document.getElementById("export-vault-btn");
const resetLocalBtn = document.getElementById("reset-local-btn");
const newCodesBox = document.getElementById("new-codes-box");
const newCodesList = document.getElementById("new-codes-list");

if (adminLoginForm && adminDashboard) {
  const ADMIN_SESSION_KEY = "site-admin-passcode";
  let workingVault = window.SITE_VAULT ? JSON.parse(JSON.stringify(window.SITE_VAULT)) : null;
  let unlockedMasterKey = null;
  let adminPasscode = "";
  let pollTimer = null;
  const newlyGeneratedCodes = [];

  async function workerAdminFetch(path, options = {}) {
    const res = await fetch(`${WORKER_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminPasscode}`,
        ...(options.headers || {}),
      },
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  }

  function renderWorkerCodeTable(codes) {
    let activeCount = 0;
    adminCodesTbody.innerHTML = "";
    codes.sort((a, b) => a.label.localeCompare(b.label));

    codes.forEach((item) => {
      if (item.status === "active") activeCount += 1;
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${item.label}</td>
        <td><code>${item.code}</code></td>
        <td><span class="status-pill is-${item.status}">${item.status}</span></td>
        <td></td>
      `;

      const actionBtn = document.createElement("button");
      actionBtn.type = "button";
      actionBtn.className = "mini-btn";
      const nextStatus = item.status === "active" ? "revoked" : "active";
      actionBtn.textContent = item.status === "active" ? "revoke" : "restore";
      actionBtn.addEventListener("click", async () => {
        await workerAdminFetch("/admin/status", {
          method: "POST",
          body: JSON.stringify({ code: item.code, status: nextStatus }),
        });
        const state = await workerAdminFetch("/admin/state");
        renderWorkerCodeTable(state.codes);
      });

      tr.lastElementChild.appendChild(actionBtn);
      adminCodesTbody.appendChild(tr);
    });

    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    adminCodeSummary.textContent = `(${activeCount}/${codes.length} active globally • synced ${now})`;
  }

  async function refreshWorkerCodes() {
    if (!WORKER_URL || !adminPasscode) return;
    const state = await workerAdminFetch("/admin/state");
    renderWorkerCodeTable(state.codes);
  }

  function startWorkerPolling() {
    clearInterval(pollTimer);
    pollTimer = setInterval(() => {
      if (!document.hidden && !adminDashboard.hidden) {
        refreshWorkerCodes().catch(() => {});
      }
    }, 5000);
  }

  function renderLocalCodeTable() {
    if (!workingVault) return;
    const used = readList(USED_CODES_KEY);
    const revoked = readList(REVOKED_CODES_KEY);
    const entries = Object.entries(workingVault.visitors);

    let activeCount = 0;
    adminCodesTbody.innerHTML = "";

    entries.forEach(([hash, meta]) => {
      const isRevoked = revoked.includes(hash);
      const isUsed = used.includes(hash);
      let status = "active";
      if (isRevoked) status = "revoked";
      else if (isUsed) status = "used";
      else activeCount += 1;

      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${meta.label}</td>
        <td><code>${hash.slice(0, 12)}...</code></td>
        <td><span class="status-pill is-${status}">${status}</span></td>
        <td></td>
      `;

      const actionBtn = document.createElement("button");
      actionBtn.type = "button";
      actionBtn.className = "mini-btn";
      if (isRevoked || isUsed) {
        actionBtn.textContent = "restore";
        actionBtn.addEventListener("click", () => {
          writeList(USED_CODES_KEY, readList(USED_CODES_KEY).filter((h) => h !== hash));
          writeList(REVOKED_CODES_KEY, readList(REVOKED_CODES_KEY).filter((h) => h !== hash));
          renderLocalCodeTable();
        });
      } else {
        actionBtn.textContent = "revoke";
        actionBtn.addEventListener("click", () => {
          const next = readList(REVOKED_CODES_KEY);
          if (!next.includes(hash)) next.push(hash);
          writeList(REVOKED_CODES_KEY, next);
          renderLocalCodeTable();
        });
      }

      tr.lastElementChild.appendChild(actionBtn);
      adminCodesTbody.appendChild(tr);
    });

    adminCodeSummary.textContent = `(${activeCount}/${entries.length} active locally)`;
  }

  async function authenticateAdmin(passcode) {
    adminPasscode = passcode.trim().toUpperCase();
    adminAuthStatus.className = "unlock-status";
    if (!adminPasscode) return;

    if (WORKER_URL) {
      try {
        const state = await workerAdminFetch("/admin/state");
        adminDobInput.value = state.profile.dob || "";
        adminSchoolInput.value = state.profile.schoolAddress || "";

        adminModeNotice.innerHTML =
          "<strong>Cloudflare Worker Mode Active:</strong> Codes and profile details are stored globally in Cloudflare KV. Code statuses auto-refresh every 5 seconds without reloading the page.";
        saveProfileBtn.hidden = false;
        refreshCodesBtn.hidden = false;
        gen30Btn.hidden = false;
        exportVaultBtn.hidden = true;
        resetLocalBtn.hidden = true;
        if (adminLogoutBtn) adminLogoutBtn.hidden = false;

        try {
          sessionStorage.setItem(ADMIN_SESSION_KEY, adminPasscode);
        } catch {
          // Ignore storage errors.
        }

        adminAuthSection.hidden = true;
        adminDashboard.hidden = false;
        renderWorkerCodeTable(state.codes);
        startWorkerPolling();
      } catch {
        try {
          sessionStorage.removeItem(ADMIN_SESSION_KEY);
        } catch {
          // Ignore.
        }
        adminAuthStatus.textContent = "Invalid admin passcode or Worker unreachable.";
        adminAuthStatus.classList.add("is-err");
      }
      return;
    }

    if (!workingVault) return;
    try {
      const adminHash = await sha256Hex(adminPasscode);
      if (adminHash !== workingVault.admin.hash) {
        adminAuthStatus.textContent = "Invalid admin passcode.";
        adminAuthStatus.classList.add("is-err");
        return;
      }

      const wrapKey = await sha256Bytes(`admin:${adminPasscode}`);
      unlockedMasterKey = await decryptAesCbc(
        workingVault.admin.iv,
        workingVault.admin.ct,
        wrapKey
      );
      const payloadBytes = await decryptAesCbc(
        workingVault.payload.iv,
        workingVault.payload.ct,
        unlockedMasterKey
      );
      const profile = JSON.parse(new TextDecoder().decode(payloadBytes));

      adminDobInput.value = profile.dob || "";
      adminSchoolInput.value = profile.schoolAddress || "";

      try {
        sessionStorage.setItem(ADMIN_SESSION_KEY, adminPasscode);
      } catch {
        // Ignore.
      }
      if (adminLogoutBtn) adminLogoutBtn.hidden = false;

      adminAuthSection.hidden = true;
      adminDashboard.hidden = false;
      renderLocalCodeTable();
    } catch {
      adminAuthStatus.textContent = "Authentication failed.";
      adminAuthStatus.classList.add("is-err");
    }
  }

  adminLoginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    await authenticateAdmin(adminPassInput.value);
  });

  refreshCodesBtn?.addEventListener("click", async () => {
    refreshCodesBtn.textContent = "syncing...";
    try {
      await refreshWorkerCodes();
    } finally {
      refreshCodesBtn.textContent = "refresh";
    }
  });

  adminLogoutBtn?.addEventListener("click", () => {
    clearInterval(pollTimer);
    adminPasscode = "";
    unlockedMasterKey = null;
    try {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {
      // Ignore.
    }
    adminDashboard.hidden = true;
    adminAuthSection.hidden = false;
    adminLogoutBtn.hidden = true;
    adminPassInput.value = "";
    adminAuthStatus.className = "unlock-status";
    adminAuthStatus.textContent = "Signed out.";
  });

  // Auto-restore admin session across page refreshes
  try {
    const savedAdminCode = sessionStorage.getItem(ADMIN_SESSION_KEY);
    if (savedAdminCode) {
      authenticateAdmin(savedAdminCode);
    }
  } catch {
    // Ignore.
  }

  saveProfileBtn?.addEventListener("click", async () => {
    if (!WORKER_URL) return;
    await workerAdminFetch("/admin/profile", {
      method: "POST",
      body: JSON.stringify({
        dob: adminDobInput.value.trim(),
        schoolAddress: adminSchoolInput.value.trim(),
      }),
    });
    saveProfileBtn.textContent = "saved!";
    setTimeout(() => {
      saveProfileBtn.textContent = "save profile to cloudflare";
    }, 1500);
  });

  async function generateWorkerCodes(count) {
    const res = await workerAdminFetch("/admin/generate", {
      method: "POST",
      body: JSON.stringify({ count }),
    });
    res.created.forEach((c) => newlyGeneratedCodes.push(c.code));
    newCodesBox.hidden = false;
    newCodesList.textContent = newlyGeneratedCodes.join("\n");
    const state = await workerAdminFetch("/admin/state");
    renderWorkerCodeTable(state.codes);
  }

  genCodeBtn.addEventListener("click", async () => {
    if (WORKER_URL) {
      await generateWorkerCodes(1);
      return;
    }
    if (!unlockedMasterKey || !workingVault) return;
    const rand = crypto.getRandomValues(new Uint8Array(6));
    const hex = Array.from(rand, (b) => b.toString(16).padStart(2, "0").toUpperCase()).join("");
    const code = `VIS-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}`;
    const hash = await sha256Hex(code);
    const wrapKey = await sha256Bytes(`visitor:${code}`);
    const wrapped = await encryptAesCbc(unlockedMasterKey, wrapKey);
    const nextIdx = Object.keys(workingVault.visitors).length + 1;

    workingVault.visitors[hash] = {
      label: `code-${String(nextIdx).padStart(2, "0")}`,
      iv: wrapped.iv,
      ct: wrapped.ct,
    };

    newlyGeneratedCodes.push(code);
    newCodesBox.hidden = false;
    newCodesList.textContent = newlyGeneratedCodes.join("\n");
    renderLocalCodeTable();
  });

  gen30Btn?.addEventListener("click", async () => {
    if (WORKER_URL) {
      await generateWorkerCodes(30);
    }
  });

  exportVaultBtn.addEventListener("click", async () => {
    if (!unlockedMasterKey || !workingVault) return;
    const updatedProfile = {
      dob: adminDobInput.value.trim(),
      schoolAddress: adminSchoolInput.value.trim(),
    };
    const payloadBytes = new TextEncoder().encode(JSON.stringify(updatedProfile));
    workingVault.payload = await encryptAesCbc(payloadBytes, unlockedMasterKey);

    const content = `window.SITE_VAULT = ${JSON.stringify(workingVault, null, 2)};\n`;
    const blob = new Blob([content], { type: "application/javascript" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "vault.js";
    a.click();
    URL.revokeObjectURL(url);
  });

  resetLocalBtn.addEventListener("click", () => {
    writeList(USED_CODES_KEY, []);
    writeList(REVOKED_CODES_KEY, []);
    renderLocalCodeTable();
  });
}
