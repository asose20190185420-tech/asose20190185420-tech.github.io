// --- CATT_BOOM OS Window Manager & Built-in Apps ---
(() => {
  const desktop = document.getElementById("os-desktop");
  if (!desktop) return;

  const windows = Array.from(document.querySelectorAll(".os-window"));
  const taskbarBtns = Array.from(document.querySelectorAll("[data-taskbar-app]"));
  let zTop = 10;

  function syncTaskbar() {
    taskbarBtns.forEach((btn) => {
      const app = btn.dataset.taskbarApp;
      const win = document.querySelector(`.os-window[data-app="${app}"]`);
      if (!win) return;
      const hidden = win.classList.contains("is-hidden");
      const minimized = win.classList.contains("is-minimized");
      const focused = win.classList.contains("is-focused") && !hidden && !minimized;
      btn.classList.toggle("is-active", focused);
      btn.classList.toggle("is-minimized", minimized && !hidden);
    });
  }

  function focusWindow(win) {
    if (!win) return;
    windows.forEach((w) => w.classList.remove("is-focused"));
    zTop += 1;
    win.style.zIndex = String(zTop);
    win.classList.add("is-focused");
    syncTaskbar();
  }

  function openApp(appName) {
    const win = document.querySelector(`.os-window[data-app="${appName}"]`);
    if (!win) return false;
    win.classList.remove("is-hidden", "is-minimized");
    focusWindow(win);
    return true;
  }

  window.openOsApp = openApp;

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
        win.classList.remove("is-minimized");
        win.classList.toggle("is-maximized");
        focusWindow(win);
      });

      bar.addEventListener("pointerdown", (e) => {
        if (window.innerWidth <= 680 || e.button !== 0) return;
        if (e.target.closest("button, select, option, input, a")) return;
        if (win.classList.contains("is-maximized")) return;

        let curX = Number(win.dataset.dx || 0);
        let curY = Number(win.dataset.dy || 0);
        const startX = e.clientX - curX;
        const startY = e.clientY - curY;
        bar.classList.add("is-dragging");
        bar.setPointerCapture(e.pointerId);

        const onMove = (ev) => {
          curX = ev.clientX - startX;
          curY = ev.clientY - startY;
          win.dataset.dx = String(curX);
          win.dataset.dy = String(curY);
          win.style.transform = `translate3d(${curX}px, ${curY}px, 0)`;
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

    win.querySelectorAll("[data-win-action]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const action = btn.dataset.winAction;
        if (action === "minimize") {
          win.classList.add("is-minimized");
          win.classList.remove("is-focused");
          syncTaskbar();
        } else if (action === "maximize") {
          win.classList.remove("is-minimized");
          win.classList.toggle("is-maximized");
          focusWindow(win);
        } else if (action === "close") {
          win.classList.add("is-hidden");
          win.classList.remove("is-focused", "is-minimized", "is-maximized");
          syncTaskbar();
        }
      });
    });

    const resizeHandle = win.querySelector(".win-resize-handle");
    if (resizeHandle) {
      resizeHandle.addEventListener("pointerdown", (e) => {
        if (window.innerWidth <= 680 || e.button !== 0) return;
        if (win.classList.contains("is-maximized")) return;
        e.preventDefault();
        e.stopPropagation();
        const rect = win.getBoundingClientRect();
        const startX = e.clientX;
        const startY = e.clientY;
        const startW = rect.width;
        const startH = rect.height;
        resizeHandle.setPointerCapture(e.pointerId);

        const onMove = (ev) => {
          const nextW = Math.max(300, Math.min(window.innerWidth * 0.96, startW + (ev.clientX - startX)));
          const nextH = Math.max(220, Math.min(window.innerHeight - 64, startH + (ev.clientY - startY)));
          win.style.maxWidth = "none";
          win.style.maxHeight = "none";
          win.style.width = `${Math.round(nextW)}px`;
          win.style.height = `${Math.round(nextH)}px`;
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
        syncTaskbar();
      } else {
        focusWindow(win);
      }
    });
  });

  syncTaskbar();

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

  // --- Calculator App ---
  const calcExprEl = document.getElementById("calc-expr");
  const calcValEl = document.getElementById("calc-val");
  const calcGrid = document.getElementById("calc-grid");
  const calcWin = document.getElementById("win-calc");

  if (calcExprEl && calcValEl && calcGrid) {
    let expr = "";

    const evalCalc = () => {
      if (!expr) {
        calcValEl.textContent = "0";
        return;
      }
      if (!/^[0-9+\-*/.%() ]+$/.test(expr)) {
        calcValEl.textContent = "Err";
        return;
      }
      try {
        const result = Function(`"use strict"; return (${expr});`)();
        if (typeof result === "number" && Number.isFinite(result)) {
          const formatted = Number(result.toFixed(10)).toString();
          calcExprEl.textContent = `${expr} =`;
          calcValEl.textContent = formatted;
          expr = formatted;
        } else {
          calcValEl.textContent = "Err";
        }
      } catch {
        calcValEl.textContent = "Err";
      }
    };

    const handleCalcKey = (key) => {
      if (key === "C") {
        expr = "";
        calcExprEl.textContent = "";
        calcValEl.textContent = "0";
      } else if (key === "DEL") {
        expr = expr.slice(0, -1);
        calcValEl.textContent = expr || "0";
      } else if (key === "=") {
        evalCalc();
      } else {
        expr += key;
        calcValEl.textContent = expr;
      }
    };

    calcGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-calc]");
      if (btn) handleCalcKey(btn.dataset.calc);
    });

    document.addEventListener("keydown", (e) => {
      if (!calcWin || !calcWin.classList.contains("is-focused")) return;
      if (calcWin.classList.contains("is-hidden") || calcWin.classList.contains("is-minimized")) return;
      if (/^[0-9+\-*/.%]$/.test(e.key)) {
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
        `<img src="Assets/Images/Cats/${file}" alt="Cat ${i + 1}" loading="lazy" />` +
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
