// --- CATT_BOOM OS Window Manager & Built-in Apps ---
(() => {
  const desktop = document.getElementById("os-desktop");
  if (!desktop) return;

  const windows = Array.from(document.querySelectorAll(".os-window"));
  const taskbarBtns = Array.from(document.querySelectorAll("[data-taskbar-app]"));
  const snapPreview = document.getElementById("os-snap-preview");
  const startBtn = document.getElementById("os-start-btn");
  const startMenu = document.getElementById("os-start-menu");
  let zTop = 10;

  function syncTaskbar() {
    taskbarBtns.forEach((btn) => {
      const app = btn.dataset.taskbarApp;
      const win = document.querySelector(`.os-window[data-app="${app}"]`);
      if (!win) return;
      const hidden = win.classList.contains("is-hidden");
      const minimized = win.classList.contains("is-minimized");
      const focused = win.classList.contains("is-focused") && !hidden && !minimized;
      btn.classList.toggle("is-open", !hidden);
      btn.classList.toggle("is-active", focused);
      btn.classList.toggle("is-minimized", minimized && !hidden);
    });
  }

  function focusTopVisible() {
    const visible = windows
      .filter((w) => !w.classList.contains("is-hidden") && !w.classList.contains("is-minimized"))
      .sort((a, b) => Number(b.style.zIndex || 0) - Number(a.style.zIndex || 0));
    if (visible.length) {
      focusWindow(visible[0]);
    } else {
      windows.forEach((w) => w.classList.remove("is-focused"));
      syncTaskbar();
    }
  }

  function focusWindow(win) {
    if (!win) return;
    windows.forEach((w) => w.classList.remove("is-focused"));
    zTop += 1;
    win.style.zIndex = String(zTop);
    win.classList.add("is-focused");
    syncTaskbar();
  }

  function clearSnap(win) {
    win.classList.remove("is-maximized", "is-snapped-left", "is-snapped-right");
  }

  function openApp(appName) {
    const win = document.querySelector(`.os-window[data-app="${appName}"]`);
    if (!win) return false;
    win.classList.remove("is-hidden", "is-minimized");
    focusWindow(win);
    return true;
  }

  window.openOsApp = openApp;

  function showSnapPreview(zone) {
    if (!snapPreview) return;
    if (!zone) {
      snapPreview.classList.remove("is-visible");
      return;
    }
    const h = window.innerHeight - 64;
    if (zone === "top") {
      Object.assign(snapPreview.style, { left: "8px", top: "8px", width: `${window.innerWidth - 16}px`, height: `${h}px` });
    } else if (zone === "left") {
      Object.assign(snapPreview.style, { left: "8px", top: "8px", width: `${Math.round(window.innerWidth / 2 - 12)}px`, height: `${h}px` });
    } else if (zone === "right") {
      Object.assign(snapPreview.style, { left: `${Math.round(window.innerWidth / 2 + 4)}px`, top: "8px", width: `${Math.round(window.innerWidth / 2 - 12)}px`, height: `${h}px` });
    }
    snapPreview.classList.add("is-visible");
  }

  // Initialize centered positions for secondary windows with slight cascade
  const offsets = { home: [0, 0], projects: [24, 18], notepad: [-28, 22], calc: [44, -18], cats: [16, -12] };
  windows.forEach((win) => {
    const app = win.dataset.app;
    const [dx, dy] = offsets[app] || [0, 0];
    win.dataset.dx = String(dx);
    win.dataset.dy = String(dy);
    if (dx || dy) {
      win.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    }

    win.addEventListener("pointerdown", () => focusWindow(win));

    const bar = win.querySelector(".terminal-bar");
    if (bar) {
      bar.addEventListener("dblclick", (e) => {
        if (e.target.closest("button, select, input, a")) return;
        win.classList.remove("is-minimized", "is-snapped-left", "is-snapped-right");
        win.classList.toggle("is-maximized");
        focusWindow(win);
      });

      bar.addEventListener("pointerdown", (e) => {
        if (window.innerWidth <= 680 || e.button !== 0) return;
        if (e.target.closest("button, select, option, input, a")) return;

        // Unsnap/unmaximize on drag start
        if (win.classList.contains("is-maximized") || win.classList.contains("is-snapped-left") || win.classList.contains("is-snapped-right")) {
          clearSnap(win);
          win.dataset.dx = "0";
          win.dataset.dy = "0";
          win.style.transform = "";
        }

        let curX = Number(win.dataset.dx || 0);
        let curY = Number(win.dataset.dy || 0);
        const startX = e.clientX - curX;
        const startY = e.clientY - curY;
        let snapZone = null;

        e.preventDefault();
        window.getSelection()?.removeAllRanges();
        document.body.classList.add("is-desktop-dragging");
        bar.classList.add("is-dragging");
        bar.setPointerCapture(e.pointerId);

        const onMove = (ev) => {
          const rect = win.getBoundingClientRect();
          const maxX = Math.max(80, window.innerWidth * 0.48);
          const minY = -(window.innerHeight / 2 - rect.height / 2) + 8;
          const maxY = window.innerHeight / 2 - 48;
          curX = Math.max(-maxX, Math.min(maxX, ev.clientX - startX));
          curY = Math.max(minY, Math.min(maxY, ev.clientY - startY));

          win.dataset.dx = String(curX);
          win.dataset.dy = String(curY);
          win.style.transform = `translate3d(${curX}px, ${curY}px, 0)`;

          if (ev.clientY <= 14) snapZone = "top";
          else if (ev.clientX <= 14) snapZone = "left";
          else if (ev.clientX >= window.innerWidth - 14) snapZone = "right";
          else snapZone = null;
          showSnapPreview(snapZone);
        };

        const onUp = () => {
          document.body.classList.remove("is-desktop-dragging");
          bar.classList.remove("is-dragging");
          showSnapPreview(null);
          if (snapZone === "top") win.classList.add("is-maximized");
          else if (snapZone === "left") win.classList.add("is-snapped-left");
          else if (snapZone === "right") win.classList.add("is-snapped-right");

          bar.removeEventListener("pointermove", onMove);
          bar.removeEventListener("pointerup", onUp);
          bar.removeEventListener("pointercancel", onUp);
        };
        bar.addEventListener("pointermove", onMove);
        bar.addEventListener("pointerup", onUp);
        bar.addEventListener("pointercancel", onUp);
      });
    }

    win.querySelectorAll("[data-win-action]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const action = btn.dataset.winAction;
        if (action === "minimize") {
          win.classList.add("is-minimized");
          win.classList.remove("is-focused");
          focusTopVisible();
        } else if (action === "maximize") {
          win.classList.remove("is-minimized", "is-snapped-left", "is-snapped-right");
          win.classList.toggle("is-maximized");
          focusWindow(win);
        } else if (action === "close") {
          win.classList.add("is-hidden");
          win.classList.remove("is-focused", "is-minimized");
          clearSnap(win);
          focusTopVisible();
        }
      });
    });

    const EDGES = ["n", "s", "e", "w", "nw", "ne", "sw", "se"];
    EDGES.forEach((dir) => {
      const edge = document.createElement("div");
      edge.className = `win-edge win-edge-${dir}`;
      edge.setAttribute("aria-hidden", "true");
      win.appendChild(edge);

      edge.addEventListener("pointerdown", (e) => {
        if (window.innerWidth <= 680 || e.button !== 0) return;
        if (win.classList.contains("is-maximized")) return;
        clearSnap(win);
        e.preventDefault();
        e.stopPropagation();
        window.getSelection()?.removeAllRanges();
        document.body.classList.add("is-desktop-dragging", `is-resizing-${dir}`);

        const rect = win.getBoundingClientRect();
        const startX = e.clientX;
        const startY = e.clientY;
        const startW = rect.width;
        const startH = rect.height;
        const baseDx = Number(win.dataset.dx || 0);
        const baseDy = Number(win.dataset.dy || 0);
        edge.setPointerCapture(e.pointerId);

        const onMove = (ev) => {
          const deltaX = ev.clientX - startX;
          const deltaY = ev.clientY - startY;
          let nextW = startW;
          let nextH = startH;
          let nextDx = baseDx;
          let nextDy = baseDy;

          if (dir.includes("e")) {
            nextW = Math.max(300, Math.min(window.innerWidth * 0.96, startW + deltaX));
            nextDx = baseDx + (nextW - startW) / 2;
          } else if (dir.includes("w")) {
            nextW = Math.max(300, Math.min(window.innerWidth * 0.96, startW - deltaX));
            nextDx = baseDx - (nextW - startW) / 2;
          }

          if (dir.includes("s")) {
            nextH = Math.max(220, Math.min(window.innerHeight - 64, startH + deltaY));
            nextDy = baseDy + (nextH - startH) / 2;
          } else if (dir.includes("n")) {
            nextH = Math.max(220, Math.min(window.innerHeight - 64, startH - deltaY));
            nextDy = baseDy - (nextH - startH) / 2;
          }

          win.style.maxWidth = "none";
          win.style.maxHeight = "none";
          win.style.width = `${Math.round(nextW)}px`;
          win.style.height = `${Math.round(nextH)}px`;
          win.dataset.dx = String(nextDx);
          win.dataset.dy = String(nextDy);
          win.style.transform = `translate3d(${Math.round(nextDx)}px, ${Math.round(nextDy)}px, 0)`;
        };

        const onUp = () => {
          document.body.classList.remove("is-desktop-dragging", `is-resizing-${dir}`);
          edge.removeEventListener("pointermove", onMove);
          edge.removeEventListener("pointerup", onUp);
          edge.removeEventListener("pointercancel", onUp);
        };
        edge.addEventListener("pointermove", onMove);
        edge.addEventListener("pointerup", onUp);
        edge.addEventListener("pointercancel", onUp);
      });
    });
  });

  taskbarBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const app = btn.dataset.taskbarApp;
      const win = document.querySelector(`.os-window[data-app="${app}"]`);
      if (!win) return;
      const isHidden = win.classList.contains("is-hidden");
      const isMinimized = win.classList.contains("is-minimized");
      const isFocused = win.classList.contains("is-focused");

      if (isHidden || isMinimized) {
        openApp(app);
      } else if (isFocused) {
        win.classList.add("is-minimized");
        win.classList.remove("is-focused");
        focusTopVisible();
      } else {
        focusWindow(win);
      }
    });
  });

  // Start Menu
  if (startBtn && startMenu) {
    const closeStart = () => {
      startMenu.classList.remove("is-open");
      startBtn.setAttribute("aria-expanded", "false");
    };
    startBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = startMenu.classList.toggle("is-open");
      startBtn.setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("click", (e) => {
      if (!startMenu.contains(e.target) && e.target !== startBtn) closeStart();
    });

    startMenu.querySelectorAll("[data-start-app]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openApp(btn.dataset.startApp);
        closeStart();
      });
    });

    startMenu.querySelectorAll("[data-wm-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = btn.dataset.wmAction;
        if (act === "minimize-all") {
          windows.forEach((w) => {
            if (!w.classList.contains("is-hidden")) {
              w.classList.add("is-minimized");
              w.classList.remove("is-focused");
            }
          });
          syncTaskbar();
        } else if (act === "cascade") {
          let step = 0;
          windows.forEach((w) => {
            if (!w.classList.contains("is-hidden")) {
              w.classList.remove("is-minimized");
              clearSnap(w);
              const d = (step - 1) * 26;
              w.dataset.dx = String(d);
              w.dataset.dy = String(d);
              w.style.width = "";
              w.style.height = "";
              w.style.transform = `translate3d(${d}px, ${d}px, 0)`;
              focusWindow(w);
              step += 1;
            }
          });
        }
        closeStart();
      });
    });
  }

  syncTaskbar();

  // --- Desktop Icons & Rubber-Band Selection Box ---
  const desktopIcons = Array.from(document.querySelectorAll(".desktop-icon"));
  const selectionBox = document.getElementById("desktop-selection-box");

  const clearIconSelection = () => {
    desktopIcons.forEach((ic) => ic.classList.remove("is-selected"));
  };

  desktopIcons.forEach((icon) => {
    icon.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!e.ctrlKey && !e.metaKey) clearIconSelection();
      icon.classList.toggle("is-selected", true);
    });
    icon.addEventListener("dblclick", (e) => {
      e.stopPropagation();
      openApp(icon.dataset.desktopApp);
    });
  });

  if (selectionBox) {
    desktop.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      if (e.target.closest(".os-window, .desktop-icon, .os-taskbar, .os-start-menu, .os-context-menu, .summoned-cat")) return;

      e.preventDefault();
      window.getSelection()?.removeAllRanges();
      document.body.classList.add("is-desktop-dragging");
      clearIconSelection();
      const startX = e.clientX;
      const startY = e.clientY;
      let dragging = false;

      desktop.setPointerCapture(e.pointerId);

      const onMove = (ev) => {
        const dx = Math.abs(ev.clientX - startX);
        const dy = Math.abs(ev.clientY - startY);
        if (!dragging && (dx > 4 || dy > 4)) {
          dragging = true;
          selectionBox.classList.add("is-active");
        }
        if (!dragging) return;

        const left = Math.min(startX, ev.clientX);
        const top = Math.min(startY, ev.clientY);
        const width = Math.abs(ev.clientX - startX);
        const height = Math.abs(ev.clientY - startY);

        Object.assign(selectionBox.style, {
          left: `${left}px`,
          top: `${top}px`,
          width: `${width}px`,
          height: `${height}px`,
        });

        const boxRect = { left, top, right: left + width, bottom: top + height };
        desktopIcons.forEach((icon) => {
          const r = icon.getBoundingClientRect();
          const intersects = !(
            r.right < boxRect.left ||
            r.left > boxRect.right ||
            r.bottom < boxRect.top ||
            r.top > boxRect.bottom
          );
          icon.classList.toggle("is-selected", intersects);
        });
      };

      const onUp = () => {
        document.body.classList.remove("is-desktop-dragging");
        selectionBox.classList.remove("is-active");
        desktop.removeEventListener("pointermove", onMove);
        desktop.removeEventListener("pointerup", onUp);
        desktop.removeEventListener("pointercancel", onUp);
      };

      desktop.addEventListener("pointermove", onMove);
      desktop.addEventListener("pointerup", onUp);
      desktop.addEventListener("pointercancel", onUp);
    });
  }

  // --- Custom Right-Click Context Menu & Summon Cat ---
  const ctxMenu = document.getElementById("os-context-menu");
  let lastCtxX = 140;
  let lastCtxY = 140;

  function spawnDesktopCat(x, y, variant = "normal") {
    const cat = document.createElement("div");
    cat.className = "summoned-cat";
    const poses = variant === "goog"
      ? [
          " /\\_/\\ \n( O_O )\n > ^ < ",
          " /\\_/\\ \n( o_O )\n > ^ < ",
          " /\\_/\\ \n( O_o )\n > ^ < ",
        ]
      : [
          " /\\_/\\ \n( o.o )\n > ^ < ",
          " /\\_/\\ \n( ^.^ )\n > ^ < ",
          " /\\_/\\ \n( ^o^ )\n > ^ < ",
        ];
    const msgs = variant === "goog"
      ? ["goog", "O_O", "zero thoughts", "dblclick to shoo"]
      : ["meow~", "prrrrr~", "zero thoughts", "dblclick to shoo"];
    let msgIdx = 0;

    cat.innerHTML =
      `<pre class="summoned-cat-art">${poses[0]}</pre>` +
      `<span class="summoned-cat-msg">${msgs[0]}</span>`;

    const left = Math.max(12, Math.min(window.innerWidth - 110, x - 40));
    const top = Math.max(12, Math.min(window.innerHeight - 140, y - 40));
    cat.style.left = `${left}px`;
    cat.style.top = `${top}px`;

    const artEl = cat.querySelector(".summoned-cat-art");
    const msgEl = cat.querySelector(".summoned-cat-msg");

    cat.addEventListener("click", (e) => {
      e.stopPropagation();
      msgIdx = (msgIdx + 1) % msgs.length;
      artEl.textContent = poses[msgIdx % poses.length];
      msgEl.textContent = msgs[msgIdx];
    });

    cat.addEventListener("dblclick", (e) => {
      e.stopPropagation();
      cat.remove();
    });

    desktop.appendChild(cat);
  }

  if (ctxMenu) {
    const closeCtx = () => ctxMenu.classList.remove("is-open");

    document.addEventListener("contextmenu", (e) => {
      if (e.target.closest("input, textarea")) return;
      e.preventDefault();
      lastCtxX = e.clientX;
      lastCtxY = e.clientY;

      ctxMenu.classList.add("is-open");
      const rect = ctxMenu.getBoundingClientRect();
      const left = Math.min(e.clientX, window.innerWidth - rect.width - 8);
      const top = Math.min(e.clientY, window.innerHeight - rect.height - 56);
      ctxMenu.style.left = `${Math.max(8, left)}px`;
      ctxMenu.style.top = `${Math.max(8, top)}px`;
    });

    document.addEventListener("click", (e) => {
      if (!ctxMenu.contains(e.target)) closeCtx();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeCtx();
    });

    ctxMenu.querySelectorAll("[data-ctx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = btn.dataset.ctx;
        closeCtx();
        if (act === "summon-cat") {
          spawnDesktopCat(lastCtxX, lastCtxY);
        } else if (act === "refresh") {
          window.location.reload();
        } else if (act === "goog") {
          spawnDesktopCat(lastCtxX, lastCtxY, "goog");
        } else if (act.startsWith("app:")) {
          openApp(act.slice(4));
        } else if (act === "minimize-all") {
          windows.forEach((w) => {
            if (!w.classList.contains("is-hidden")) {
              w.classList.add("is-minimized");
              w.classList.remove("is-focused");
            }
          });
          syncTaskbar();
        } else if (act === "cascade") {
          let step = 0;
          windows.forEach((w) => {
            if (!w.classList.contains("is-hidden")) {
              w.classList.remove("is-minimized");
              clearSnap(w);
              const d = (step - 1) * 26;
              w.dataset.dx = String(d);
              w.dataset.dy = String(d);
              w.style.width = "";
              w.style.height = "";
              w.style.transform = `translate3d(${d}px, ${d}px, 0)`;
              focusWindow(w);
              step += 1;
            }
          });
        }
      });
    });
  }

  // --- Battery Status ---
  const batteryPct = document.getElementById("os-battery-pct");
  const batteryEl = document.getElementById("os-battery");
  if (batteryPct && navigator.getBattery) {
    navigator.getBattery().then((bat) => {
      const updateBat = () => {
        const pct = Math.round(bat.level * 100);
        batteryPct.textContent = `${pct}%${bat.charging ? "+" : ""}`;
        if (batteryEl) {
          batteryEl.title = `Battery: ${pct}%${bat.charging ? " (charging)" : ""}`;
        }
      };
      updateBat();
      bat.addEventListener("levelchange", updateBat);
      bat.addEventListener("chargingchange", updateBat);
    }).catch(() => {});
  }

  // --- Notepad App ---
  const notepadArea = document.getElementById("notepad-area");
  const notepadStats = document.getElementById("notepad-stats");
  const notepadClear = document.getElementById("notepad-clear");
  const notepadDownload = document.getElementById("notepad-download");
  const NOTEPAD_KEY = "catt-os-notepad";

  if (notepadArea && notepadStats) {
    const updateStats = () => {
      const val = notepadArea.value;
      const lines = val ? val.split("\n").length : 1;
      notepadStats.textContent = `${val.length} chars · ${lines} line${lines === 1 ? "" : "s"}`;
    };
    try {
      const saved = localStorage.getItem(NOTEPAD_KEY);
      if (saved !== null) notepadArea.value = saved;
    } catch {}
    updateStats();

    notepadArea.addEventListener("input", () => {
      updateStats();
      try {
        localStorage.setItem(NOTEPAD_KEY, notepadArea.value);
      } catch {}
    });

    notepadClear?.addEventListener("click", () => {
      notepadArea.value = "";
      updateStats();
      try {
        localStorage.removeItem(NOTEPAD_KEY);
      } catch {}
      notepadArea.focus();
    });

    notepadDownload?.addEventListener("click", () => {
      const blob = new Blob([notepadArea.value], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "notes.txt";
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  // --- Calculator App (Windows Calculator inspired) ---
  const calcWin = document.getElementById("win-calc");
  const calcExprEl = document.getElementById("calc-expr");
  const calcValEl = document.getElementById("calc-val");
  const calcGrid = document.getElementById("calc-grid");
  const calcHistEl = document.getElementById("calc-history");
  const calcHistToggle = document.getElementById("calc-hist-toggle");
  const calcModeLabel = document.getElementById("calc-mode-label");

  if (calcWin && calcExprEl && calcValEl && calcGrid) {
    const STD_KEYS = [
      ["%", "op"], ["CE", "op"], ["C", "op"], ["DEL", "op"],
      ["1/x", "fn"], ["x²", "fn"], ["√x", "fn"], ["/", "op"],
      ["7", "num"], ["8", "num"], ["9", "num"], ["*", "op"],
      ["4", "num"], ["5", "num"], ["6", "num"], ["-", "op"],
      ["1", "num"], ["2", "num"], ["3", "num"], ["+", "op"],
      ["±", "fn"], ["0", "num"], [".", "num"], ["=", "eq"],
    ];

    const SCI_KEYS = [
      ["sin", "fn"], ["cos", "fn"], ["tan", "fn"], ["C", "op"], ["DEL", "op"],
      ["x²", "fn"], ["1/x", "fn"], ["√x", "fn"], ["(", "fn"], [")", "fn"],
      ["xʸ", "fn"], ["log", "fn"], ["ln", "fn"], ["n!", "fn"], ["/", "op"],
      ["π", "fn"], ["7", "num"], ["8", "num"], ["9", "num"], ["*", "op"],
      ["e", "fn"], ["4", "num"], ["5", "num"], ["6", "num"], ["-", "op"],
      ["%", "fn"], ["1", "num"], ["2", "num"], ["3", "num"], ["+", "op"],
      ["CE", "fn"], ["±", "fn"], ["0", "num"], [".", "num"], ["=", "eq"],
    ];

    const KEY_LABELS = { "/": "÷", "*": "×", "-": "−", DEL: "⌫" };
    let mode = "standard";
    let expr = "";
    let memory = null;
    const history = [];

    const memBtns = Array.from(document.querySelectorAll("[data-calc-mem]"));
    const syncMemBtns = () => {
      memBtns.forEach((b) => {
        if (b.dataset.calcMem === "MC" || b.dataset.calcMem === "MR") {
          b.disabled = memory === null;
        }
      });
    };

    const renderGrid = () => {
      const keys = mode === "scientific" ? SCI_KEYS : STD_KEYS;
      calcGrid.classList.toggle("is-sci", mode === "scientific");
      calcWin.classList.toggle("is-scientific", mode === "scientific");
      if (calcModeLabel) calcModeLabel.textContent = mode;
      calcGrid.innerHTML = keys
        .map(([k, kind]) => {
          const cls = kind === "op" ? " is-op" : kind === "fn" ? " is-fn" : kind === "eq" ? " is-eq" : "";
          return `<button type="button" class="calc-btn${cls}" data-calc="${k}">${KEY_LABELS[k] || k}</button>`;
        })
        .join("");
    };

    const renderHistory = () => {
      if (!calcHistEl) return;
      if (!history.length) {
        calcHistEl.innerHTML = `<span class="muted" style="font-size:11px;">no history yet</span>`;
        return;
      }
      calcHistEl.innerHTML = history
        .map(
          (item, i) =>
            `<button type="button" class="calc-hist-item" data-hist-idx="${i}">` +
            `<span class="calc-hist-expr">${item.expr} =</span>` +
            `<span class="calc-hist-res">${item.res}</span>` +
            `</button>`
        )
        .join("");
    };

    const factorial = (n) => {
      if (n < 0 || !Number.isInteger(n) || n > 170) return NaN;
      let r = 1;
      for (let i = 2; i <= n; i += 1) r *= i;
      return r;
    };

    const safeEval = (rawExpr) => {
      const prepared = rawExpr
        .replace(/π/g, `(${Math.PI})`)
        .replace(/\be\b/g, `(${Math.E})`)
        .replace(/\^/g, "**");
      if (!/^[0-9+\-*/.%() eE]+$/.test(prepared)) return NaN;
      const val = Function(`"use strict"; return (${prepared});`)();
      return typeof val === "number" && Number.isFinite(val) ? val : NaN;
    };

    const formatNum = (n) => (Number.isFinite(n) ? Number(n.toPrecision(12)).toString() : "Err");

    const applyUnary = (fnName) => {
      const cur = safeEval(expr || calcValEl.textContent || "0");
      if (!Number.isFinite(cur)) {
        calcValEl.textContent = "Err";
        return;
      }
      let res = NaN;
      if (fnName === "1/x") res = cur === 0 ? NaN : 1 / cur;
      else if (fnName === "x²") res = cur * cur;
      else if (fnName === "√x") res = cur < 0 ? NaN : Math.sqrt(cur);
      else if (fnName === "±") res = -cur;
      else if (fnName === "sin") res = Math.sin((cur * Math.PI) / 180);
      else if (fnName === "cos") res = Math.cos((cur * Math.PI) / 180);
      else if (fnName === "tan") res = Math.tan((cur * Math.PI) / 180);
      else if (fnName === "log") res = cur <= 0 ? NaN : Math.log10(cur);
      else if (fnName === "ln") res = cur <= 0 ? NaN : Math.log(cur);
      else if (fnName === "n!") res = factorial(cur);

      const formatted = formatNum(res);
      calcExprEl.textContent = `${fnName}(${cur})`;
      calcValEl.textContent = formatted;
      expr = formatted === "Err" ? "" : formatted;
    };

    const handleCalcKey = (key) => {
      if (key === "C") {
        expr = "";
        calcExprEl.textContent = "";
        calcValEl.textContent = "0";
      } else if (key === "CE") {
        expr = "";
        calcValEl.textContent = "0";
      } else if (key === "DEL") {
        expr = expr.slice(0, -1);
        calcValEl.textContent = expr || "0";
      } else if (key === "=") {
        if (!expr) return;
        const val = safeEval(expr);
        const formatted = formatNum(val);
        calcExprEl.textContent = `${expr} =`;
        calcValEl.textContent = formatted;
        if (formatted !== "Err") {
          history.unshift({ expr, res: formatted });
          if (history.length > 20) history.pop();
          renderHistory();
          expr = formatted;
        } else {
          expr = "";
        }
      } else if (["1/x", "x²", "√x", "±", "sin", "cos", "tan", "log", "ln", "n!"].includes(key)) {
        applyUnary(key);
      } else if (key === "xʸ") {
        expr += "^";
        calcValEl.textContent = expr;
      } else {
        expr += key;
        calcValEl.textContent = expr;
      }
    };

    renderGrid();
    renderHistory();

    calcGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-calc]");
      if (btn) handleCalcKey(btn.dataset.calc);
    });

    document.querySelectorAll("[data-calc-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        mode = btn.dataset.calcMode;
        document.querySelectorAll("[data-calc-mode]").forEach((b) => b.classList.toggle("is-active", b === btn));
        renderGrid();
      });
    });

    calcHistToggle?.addEventListener("click", () => {
      calcHistEl?.classList.toggle("is-open");
      calcHistToggle.classList.toggle("is-active");
    });

    calcHistEl?.addEventListener("click", (e) => {
      const item = e.target.closest("[data-hist-idx]");
      if (!item) return;
      const entry = history[Number(item.dataset.histIdx)];
      if (entry) {
        expr = entry.res;
        calcExprEl.textContent = `${entry.expr} =`;
        calcValEl.textContent = entry.res;
      }
    });

    memBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const op = btn.dataset.calcMem;
        const cur = Number(calcValEl.textContent);
        if (op === "MC") memory = null;
        else if (op === "MR" && memory !== null) {
          expr = String(memory);
          calcValEl.textContent = expr;
        } else if (op === "MS" && Number.isFinite(cur)) memory = cur;
        else if (op === "M+" && Number.isFinite(cur)) memory = (memory || 0) + cur;
        else if (op === "M-" && Number.isFinite(cur)) memory = (memory || 0) - cur;
        syncMemBtns();
      });
    });

    document.addEventListener("keydown", (e) => {
      if (!calcWin.classList.contains("is-focused")) return;
      if (calcWin.classList.contains("is-hidden") || calcWin.classList.contains("is-minimized")) return;
      if (/^[0-9+\-*/.%()^]$/.test(e.key)) {
        e.preventDefault();
        handleCalcKey(e.key);
      } else if (e.key === "Enter") {
        e.preventDefault();
        handleCalcKey("=");
      } else if (e.key === "Backspace") {
        e.preventDefault();
        handleCalcKey("DEL");
      } else if (e.key === "Escape") {
        e.preventDefault();
        handleCalcKey("C");
      }
    });
  }

  // --- Cat Gallery & Image Viewer ---
  const CAT_IMAGES = [
    "pexels-724211268-34345889.jpg",
    "pexels-adeniumarabicum-37787972.jpg",
    "pexels-aysegul-aytoren-46790226-40143604.jpg",
    "pexels-blanco-studio-2147970603-30374843.jpg",
    "pexels-consuelo-borroni-384723245-18693415.jpg",
    "pexels-erwinfhm-27153320.jpg",
    "pexels-ivett-39040812.jpg",
    "pexels-marwan-benjamin-622158651-20338832.jpg",
    "pexels-reynaldoyodia-14178399.jpg",
    "pexels-serkan-dinc-522587596-38728868.jpg",
  ];

  const catsGrid = document.getElementById("cats-grid");
  const catsViewer = document.getElementById("cats-viewer");
  const viewerImg = document.getElementById("viewer-img");
  const viewerName = document.getElementById("viewer-name");
  const catsWin = document.getElementById("win-cats");

  if (catsGrid && catsViewer && viewerImg && viewerName) {
    let currentIdx = 0;
    let zoom = 1;

    catsGrid.innerHTML = CAT_IMAGES.map(
      (file, i) =>
        `<button type="button" class="gallery-thumb" data-cat-idx="${i}" title="${file}">` +
        `<img src="Assets/Images/Cats/thumbs/${file}" alt="Cat ${i + 1}" loading="lazy" decoding="async" />` +
        `</button>`
    ).join("");

    const showImage = (idx) => {
      currentIdx = (idx + CAT_IMAGES.length) % CAT_IMAGES.length;
      zoom = 1;
      viewerImg.style.transform = "scale(1)";
      const file = CAT_IMAGES[currentIdx];
      viewerImg.src = `Assets/Images/Cats/${file}`;
      viewerImg.alt = `Cat photo ${currentIdx + 1}`;
      viewerName.textContent = `${currentIdx + 1}/${CAT_IMAGES.length} · ${file}`;
      catsGrid.classList.add("is-hidden");
      catsViewer.classList.add("is-open");
    };

    const showGrid = () => {
      catsViewer.classList.remove("is-open");
      catsGrid.classList.remove("is-hidden");
    };

    catsGrid.addEventListener("click", (e) => {
      const thumb = e.target.closest("[data-cat-idx]");
      if (thumb) showImage(Number(thumb.dataset.catIdx));
    });

    document.getElementById("viewer-back")?.addEventListener("click", showGrid);
    document.getElementById("viewer-prev")?.addEventListener("click", () => showImage(currentIdx - 1));
    document.getElementById("viewer-next")?.addEventListener("click", () => showImage(currentIdx + 1));
    document.getElementById("viewer-zoom-in")?.addEventListener("click", () => {
      zoom = Math.min(2.5, zoom + 0.25);
      viewerImg.style.transform = `scale(${zoom})`;
    });
    document.getElementById("viewer-zoom-out")?.addEventListener("click", () => {
      zoom = Math.max(0.5, zoom - 0.25);
      viewerImg.style.transform = `scale(${zoom})`;
    });
    document.getElementById("viewer-zoom-fit")?.addEventListener("click", () => {
      zoom = 1;
      viewerImg.style.transform = "scale(1)";
    });

    document.addEventListener("keydown", (e) => {
      if (!catsWin || !catsWin.classList.contains("is-focused")) return;
      if (!catsViewer.classList.contains("is-open")) return;
      if (e.key === "ArrowLeft") showImage(currentIdx - 1);
      else if (e.key === "ArrowRight") showImage(currentIdx + 1);
      else if (e.key === "Escape") showGrid();
    });
  }
})();
