// ============================================================
// js/ui/journal.js — Daily Journal View & Trade Editor
// ============================================================

import { state } from '../state.js';
import { showToast } from '../utils/toast.js';
import { getLocalDateKey, todayKey } from '../utils/date.js';
import { escapeHtml, resizeImageToBase64, buildLinkPreviewIfApplicable, openGoogleDocViewer, renderTile } from '../utils/image.js';
import { openLightbox } from './common.js';
import { saveJournalTrade, deleteJournalTrade, getStrategies, getConcepts, getMistakes } from '../services/journal.js';
import { saveObservation } from '../services/observations.js';
import { openCreateModal, openEditModal, openCopyModal } from './dashboard.js';
import {
  journalPrevDayBtn, journalDateInput, journalNextDayBtn, journalTodayBtn,
  journalAllBtn, journalDayStream, journalAllStream, journalAllDatesList,
  journalAllDatesCount, journalAllEmpty, journalExpandAllBtn, journalCollapseAllBtn,
  journalDayTitle, journalDayMeta, journalAddObsBtn, journalAddTradeBtn,
  journalObsSection, journalObsHeader, journalObsChevron,
  journalObsList, journalObsEmpty, journalObsCount,
  journalTradesSection, journalTradesHeader, journalTradesChevron,
  journalTradesList, journalTradesEmpty, journalTradesCount,
  journalTradeModal, journalTradeModalTitle,
  journalTradeBookmarkToggle, journalTradeModalClose, journalTradeModalDate,
  journalWysiwygToolbar, journalTradeTextEditor, journalTradeChartInput,
  journalTradeChartAddBtn, journalTradeChartsList,
  journalTradeChartPreviewBtn, journalTradeChartPreviewWrap, journalTradeImageZone,
  journalTradeImageFile, journalTradeImageGrid, journalTradeStrategySelect,
  journalTradeAddStrategyBtn, journalTradeNewStrategyBtn, journalTradeStrategyChips, journalTradeConceptSelect,
  journalTradeAddConceptBtn, journalTradeNewConceptBtn, journalTradeConceptChips,
  journalTradeMistakeSelect, journalTradeAddMistakeBtn, journalTradeNewMistakeBtn,
  journalTradeMistakeChips, journalTradeDeleteBtn, journalTradeCancelBtn,
  journalTradeSaveBtn
} from '../dom.js';

let editingTradeId = null;
let modalImages = [];
let modalChartUrls = [];
let selectedStrategies = [];
let selectedConcepts = [];
let selectedMistakes = [];
let isBookmarked = false;
const collapsedDateGroups = new Set();

// Initialize selected journal date in IST
export function initJournal() {
  if (!state.selectedJournalDate) {
    state.selectedJournalDate = todayKey();
  }
  if (journalDateInput) {
    journalDateInput.value = state.selectedJournalDate;
  }
  bindJournalEvents();
  renderJournalView();
}

function bindJournalEvents() {
  // Calendar day navigation
  if (journalPrevDayBtn) {
    journalPrevDayBtn.addEventListener("click", () => {
      state.journalViewMode = "day";
      changeJournalDate(-1);
    });
  }
  if (journalNextDayBtn) {
    journalNextDayBtn.addEventListener("click", () => {
      state.journalViewMode = "day";
      changeJournalDate(1);
    });
  }
  if (journalTodayBtn) {
    journalTodayBtn.addEventListener("click", () => {
      state.journalViewMode = "day";
      state.selectedJournalDate = todayKey();
      if (journalDateInput) journalDateInput.value = state.selectedJournalDate;
      renderJournalView();
    });
  }
  if (journalAllBtn) {
    journalAllBtn.addEventListener("click", () => {
      state.journalViewMode = "all";
      renderJournalView();
    });
  }
  if (journalDateInput) {
    journalDateInput.addEventListener("change", (e) => {
      if (e.target.value) {
        state.journalViewMode = "day";
        state.selectedJournalDate = e.target.value;
        renderJournalView();
      }
    });
  }
  // Day View section header toggles
  if (journalObsHeader && journalObsSection) {
    journalObsHeader.addEventListener("click", () => {
      journalObsSection.classList.toggle("collapsed");
      if (journalObsChevron) {
        journalObsChevron.textContent = journalObsSection.classList.contains("collapsed") ? "▶" : "▼";
      }
    });
  }
  if (journalTradesHeader && journalTradesSection) {
    journalTradesHeader.addEventListener("click", () => {
      journalTradesSection.classList.toggle("collapsed");
      if (journalTradesChevron) {
        journalTradesChevron.textContent = journalTradesSection.classList.contains("collapsed") ? "▶" : "▼";
      }
    });
  }

  if (journalExpandAllBtn) {
    journalExpandAllBtn.addEventListener("click", () => {
      collapsedDateGroups.clear();
      document.querySelectorAll(".journal-date-group").forEach(el => el.classList.remove("collapsed"));
      document.querySelectorAll(".journal-date-subgroup").forEach(el => {
        el.classList.remove("collapsed");
        const chev = el.querySelector(".journal-sub-chevron");
        if (chev) chev.textContent = "▼";
      });
    });
  }
  if (journalCollapseAllBtn) {
    journalCollapseAllBtn.addEventListener("click", () => {
      document.querySelectorAll(".journal-date-group").forEach(el => {
        const d = el.dataset.date;
        if (d) collapsedDateGroups.add(d);
        el.classList.add("collapsed");
      });
      document.querySelectorAll(".journal-date-subgroup").forEach(el => {
        el.classList.add("collapsed");
        const chev = el.querySelector(".journal-sub-chevron");
        if (chev) chev.textContent = "▶";
      });
    });
  }

  // Action buttons
  if (journalAddObsBtn) {
    journalAddObsBtn.addEventListener("click", () => {
      openCreateModal({ journalDate: state.journalViewMode === "all" ? todayKey() : state.selectedJournalDate });
    });
  }
  if (journalAddTradeBtn) {
    journalAddTradeBtn.addEventListener("click", () => {
      openTradeModal(null);
    });
  }

  // WYSIWYG Editor Toolbar
  if (journalWysiwygToolbar) {
    journalWysiwygToolbar.addEventListener("click", (e) => {
      const btn = e.target.closest(".wysiwyg-tool-btn");
      if (!btn) return;
      e.preventDefault();
      const command = btn.dataset.command;
      if (command) {
        document.execCommand(command, false, null);
        if (journalTradeTextEditor) journalTradeTextEditor.focus();
      }
    });
  }

  // Images in Trade Modal
  if (journalTradeImageZone && journalTradeImageFile) {
    journalTradeImageZone.addEventListener("click", (e) => {
      if (e.target !== journalTradeImageFile) {
        journalTradeImageFile.click();
      }
    });

    journalTradeImageFile.addEventListener("change", async () => {
      if (journalTradeImageFile.files && journalTradeImageFile.files.length) {
        await handleTradeImageFiles(journalTradeImageFile.files);
        journalTradeImageFile.value = "";
      }
    });

    // Drag and drop
    journalTradeImageZone.addEventListener("dragover", (e) => {
      e.preventDefault();
      journalTradeImageZone.classList.add("drag-over");
    });
    journalTradeImageZone.addEventListener("dragleave", () => {
      journalTradeImageZone.classList.remove("drag-over");
    });
    journalTradeImageZone.addEventListener("drop", async (e) => {
      e.preventDefault();
      journalTradeImageZone.classList.remove("drag-over");
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        await handleTradeImageFiles(e.dataTransfer.files);
      }
    });
  }

  // Clipboard paste inside trade modal
  if (journalTradeModal) {
    journalTradeModal.addEventListener("paste", async (e) => {
      const items = (e.clipboardData || e.originalEvent?.clipboardData)?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf("image") !== -1) {
          e.preventDefault();
          const file = items[i].getAsFile();
          if (file) {
            showToast("Processing pasted image...");
            try {
              const b64 = await resizeImageToBase64(file);
              modalImages.push(b64);
              renderTradeModalImages();
            } catch (err) {
              console.error(err);
              showToast("Failed to process clipboard image");
            }
          }
          break;
        }
      }
    });
  }

  // Multi-chart link adder
  if (journalTradeChartAddBtn && journalTradeChartInput) {
    journalTradeChartAddBtn.addEventListener("click", () => addChartLinkFromInput());
    journalTradeChartInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        addChartLinkFromInput();
      }
    });
  }

  // Bookmark toggle in Trade Modal
  if (journalTradeBookmarkToggle) {
    journalTradeBookmarkToggle.addEventListener("click", () => {
      isBookmarked = !isBookmarked;
      journalTradeBookmarkToggle.textContent = isBookmarked ? "★" : "☆";
      journalTradeBookmarkToggle.classList.toggle("active", isBookmarked);
    });
  }

  // Strategy Selector & Quick Add
  if (journalTradeAddStrategyBtn && journalTradeStrategySelect) {
    journalTradeAddStrategyBtn.addEventListener("click", () => {
      const val = journalTradeStrategySelect.value;
      if (val && !selectedStrategies.includes(val)) {
        selectedStrategies.push(val);
        renderSelectedTags();
      }
    });
  }
  if (journalTradeNewStrategyBtn) {
    journalTradeNewStrategyBtn.addEventListener("click", async () => {
      const name = prompt("Enter new Strategy identifier/name (e.g. S1_ORB_Breakout):");
      if (!name || !name.trim()) return;
      const cleanName = name.trim();
      const docLink = prompt("Enter Google Doc link for this strategy (optional):") || "";
      try {
        await saveObservation(null, {
          entryType: "strategy",
          entryName: cleanName,
          docLink: docLink.trim(),
          text: `Strategy: ${cleanName}`,
          folder: "Technical",
          priority: "medium",
          tags: ["strategy", cleanName.toLowerCase()],
          archived: false,
          journalDate: state.selectedJournalDate
        });
        showToast(`Created strategy "${cleanName}" in Dashboard`);
        if (!selectedStrategies.includes(cleanName)) {
          selectedStrategies.push(cleanName);
        }
        populateTagSelects();
        renderSelectedTags();
      } catch (err) {
        console.error(err);
        showToast("Failed to create strategy");
      }
    });
  }

  // Concept Selector & Quick Add
  if (journalTradeAddConceptBtn && journalTradeConceptSelect) {
    journalTradeAddConceptBtn.addEventListener("click", () => {
      const val = journalTradeConceptSelect.value;
      if (val && !selectedConcepts.includes(val)) {
        selectedConcepts.push(val);
        renderSelectedTags();
      }
    });
  }
  if (journalTradeNewConceptBtn) {
    journalTradeNewConceptBtn.addEventListener("click", async () => {
      const name = prompt("Enter new Concept identifier/name (e.g. C1_Fib_Levels):");
      if (!name || !name.trim()) return;
      const cleanName = name.trim();
      try {
        await saveObservation(null, {
          entryType: "concept",
          entryName: cleanName,
          text: `Concept: ${cleanName}`,
          folder: "Technical",
          priority: "medium",
          tags: ["concept", cleanName.toLowerCase()],
          archived: false,
          journalDate: state.selectedJournalDate
        });
        showToast(`Created concept "${cleanName}" in Dashboard`);
        if (!selectedConcepts.includes(cleanName)) {
          selectedConcepts.push(cleanName);
        }
        populateTagSelects();
        renderSelectedTags();
      } catch (err) {
        console.error(err);
        showToast("Failed to create concept");
      }
    });
  }

  // Mistake Selector & Quick Add
  if (journalTradeAddMistakeBtn && journalTradeMistakeSelect) {
    journalTradeAddMistakeBtn.addEventListener("click", () => {
      const val = journalTradeMistakeSelect.value;
      if (val && !selectedMistakes.includes(val)) {
        selectedMistakes.push(val);
        renderSelectedTags();
      }
    });
  }
  if (journalTradeNewMistakeBtn) {
    journalTradeNewMistakeBtn.addEventListener("click", async () => {
      const name = prompt("Enter new Mistake identifier/name (e.g. M1_Chasing_Candles):");
      if (!name || !name.trim()) return;
      const cleanName = name.trim();
      try {
        await saveObservation(null, {
          entryType: "mistake",
          entryName: cleanName,
          text: `Mistake: ${cleanName}`,
          folder: "Behaviour",
          priority: "high",
          tags: ["mistake", cleanName.toLowerCase()],
          archived: false,
          journalDate: state.selectedJournalDate
        });
        showToast(`Created mistake "${cleanName}" in Dashboard`);
        if (!selectedMistakes.includes(cleanName)) {
          selectedMistakes.push(cleanName);
        }
        populateTagSelects();
        renderSelectedTags();
      } catch (err) {
        console.error(err);
        showToast("Failed to create mistake");
      }
    });
  }

  // Modal Cancel & Close
  if (journalTradeModalClose) {
    journalTradeModalClose.addEventListener("click", () => closeTradeModal());
  }
  if (journalTradeCancelBtn) {
    journalTradeCancelBtn.addEventListener("click", () => closeTradeModal());
  }
  if (journalTradeModal) {
    journalTradeModal.addEventListener("click", (e) => {
      if (e.target === journalTradeModal) closeTradeModal();
    });
  }

  // Save Trade
  if (journalTradeSaveBtn) {
    journalTradeSaveBtn.addEventListener("click", () => saveCurrentTrade());
  }

  // Delete Trade
  if (journalTradeDeleteBtn) {
    journalTradeDeleteBtn.addEventListener("click", async () => {
      if (!editingTradeId) return;
      if (!confirm("Are you sure you want to delete this journal trade?")) return;
      try {
        await deleteJournalTrade(editingTradeId);
        showToast("Trade deleted");
        closeTradeModal();
      } catch (err) {
        console.error(err);
        showToast("Failed to delete trade");
      }
    });
  }

  // Subscribed data events
  window.addEventListener("observations-updated", () => {
    if (state.activeView === "journal") renderJournalView();
    populateTagSelects();
  });
  window.addEventListener("journal-trades-updated", () => {
    if (state.activeView === "journal") renderJournalView();
  });
}

function changeJournalDate(offsetDays) {
  if (!state.selectedJournalDate) state.selectedJournalDate = todayKey();
  const current = new Date(state.selectedJournalDate + "T12:00:00Z");
  current.setDate(current.getDate() + offsetDays);
  state.selectedJournalDate = getLocalDateKey(current);
  if (journalDateInput) journalDateInput.value = state.selectedJournalDate;
  renderJournalView();
}

// Strict check: only observations created explicitly for the Journal tab have a journalDate string
export function isJournalObs(o) {
  return typeof o.journalDate === "string" && o.journalDate.trim().length > 0;
}

export function getTradeDateKey(t) {
  if (t.journalDate && typeof t.journalDate === "string" && t.journalDate.trim().length > 0) {
    return t.journalDate.trim();
  }
  if (t.createdAt) {
    const d = t.createdAt.toDate ? t.createdAt.toDate() : new Date(t.createdAt);
    if (!isNaN(d.getTime())) return getLocalDateKey(d);
  }
  return null;
}

export function createObsCard(obs, idx) {
  const wrap = document.createElement("div");
  wrap.className = "journal-obs-wrap";
  wrap.style.position = "relative";
  wrap.innerHTML = `
    <div class="journal-obs-card-badge-row">
      <span class="journal-obs-index-badge">💡 O${idx + 1}</span>
      <span class="journal-obs-card-title">${obs.entryName ? escapeHtml(obs.entryName) : "Observation"}</span>
    </div>
    ${renderTile(obs)}
  `;

  // 1. Mount link previews (TradingView charts, Drive snapshots, Instagram, YouTube)
  wrap.querySelectorAll(".link-preview-mount").forEach((mount) => {
    const url = mount.dataset.url;
    const linkName = mount.dataset.name || "";
    const link = mount.previousElementSibling;
    const hasPreview = buildLinkPreviewIfApplicable(url, mount, () => {
      if (link) link.classList.remove("hidden");
    }, linkName);
    if (hasPreview && link) {
      link.classList.add("hidden");
    } else if (!hasPreview) {
      mount.remove();
    }
  });

  // 2. Wire up edit button
  wrap.querySelector(".edit-obs-btn")?.addEventListener("click", (e) => {
    e.stopPropagation();
    openEditModal(obs.id);
  });

  // 3. Wire up copy button
  wrap.querySelector(".copy-obs-btn")?.addEventListener("click", (e) => {
    e.stopPropagation();
    openCopyModal(obs.id);
  });

  // 4. Wire up star / bookmark toggle
  wrap.querySelector(".starred")?.addEventListener("click", async (e) => {
    e.stopPropagation();
    const nextStar = !(obs.starred ?? false);
    try {
      await saveObservation(obs.id, { starred: nextStar });
    } catch (err) {
      console.error(err);
    }
  });

  // 5. Wire up image grid clicks -> lightbox
  wrap.querySelectorAll(".il-img").forEach((item) => {
    item.addEventListener("click", (e) => {
      e.stopPropagation();
      const imgIdx = parseInt(item.dataset.index, 10);
      const images = obs.images && obs.images.length > 0 ? obs.images : (obs.imageBase64 ? [obs.imageBase64] : []);
      if (images.length > 0) {
        openLightbox(images, imgIdx);
      }
    });
  });

  // 6. Wire up doc preview trigger if present
  wrap.querySelectorAll(".doc-preview-trigger").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      openGoogleDocViewer(btn.dataset.doc, btn.dataset.title);
    });
  });

  // 7. Expand / collapse tile body
  wrap.querySelector(".tile-body")?.addEventListener("click", (e) => {
    if (e.target.closest("a") || e.target.closest("button") || e.target.closest(".il-img") || e.target.closest("iframe") || e.target.closest(".link-preview-mount")) return;
    state.expandedTileId = state.expandedTileId === obs.id ? null : obs.id;
    renderJournalView();
  });

  return wrap;
}

function renderSingleDayView() {
  if (!state.selectedJournalDate) state.selectedJournalDate = todayKey();

  // Filter Observations for this day (strictly only entries explicitly logged for Journal)
  const dayObs = (state.observations || []).filter((o) => {
    return isJournalObs(o) && o.journalDate.trim() === state.selectedJournalDate;
  });

  // Filter Trades for this day
  const dayTrades = (state.journalTrades || []).filter((t) => {
    return getTradeDateKey(t) === state.selectedJournalDate;
  });

  // Update counts
  if (journalObsCount) journalObsCount.textContent = dayObs.length;
  if (journalTradesCount) journalTradesCount.textContent = dayTrades.length;
  if (journalDayMeta) {
    journalDayMeta.innerHTML = `
      <span class="journal-meta-pill-obs">💡 ${dayObs.length} Observation${dayObs.length === 1 ? "" : "s"}</span>
      <span class="journal-meta-pill-sep">•</span>
      <span class="journal-meta-pill-trade">⚡ ${dayTrades.length} Trade${dayTrades.length === 1 ? "" : "s"}</span>
    `;
  }

  // Render Observations Section
  if (journalObsList && journalObsEmpty) {
    journalObsList.innerHTML = "";
    if (dayObs.length === 0) {
      journalObsEmpty.classList.remove("hidden");
    } else {
      journalObsEmpty.classList.add("hidden");
      dayObs.forEach((obs, idx) => {
        const wrap = createObsCard(obs, idx);
        journalObsList.appendChild(wrap);
      });
    }
  }

  // Render Trades Section
  if (journalTradesList && journalTradesEmpty) {
    journalTradesList.innerHTML = "";
    if (dayTrades.length === 0) {
      journalTradesEmpty.classList.remove("hidden");
    } else {
      journalTradesEmpty.classList.add("hidden");
      dayTrades.forEach((trade, idx) => {
        const card = createTradeCard(trade, idx + 1);
        journalTradesList.appendChild(card);
      });
    }
  }
}

function renderAllDaysCollapsibleView() {
  if (!journalAllDatesList) return;
  journalAllDatesList.innerHTML = "";

  // Collect all unique dates with entries
  const dateMap = new Map();

  (state.journalTrades || []).forEach(t => {
    const d = getTradeDateKey(t);
    if (d) {
      if (!dateMap.has(d)) dateMap.set(d, { trades: [], obs: [] });
      dateMap.get(d).trades.push(t);
    }
  });

  (state.observations || []).forEach(o => {
    if (!isJournalObs(o)) return; // Strictly only observations created explicitly for the Journal!
    const d = o.journalDate.trim();
    if (!dateMap.has(d)) dateMap.set(d, { trades: [], obs: [] });
    dateMap.get(d).obs.push(o);
  });

  const sortedDates = Array.from(dateMap.keys()).sort((a, b) => b.localeCompare(a));
  let totalTradesCount = 0;
  let totalObsCount = 0;

  dateMap.forEach(group => {
    totalTradesCount += group.trades.length;
    totalObsCount += group.obs.length;
  });

  if (journalDayMeta) {
    journalDayMeta.innerHTML = `
      <span class="journal-meta-pill-obs">💡 ${totalObsCount} Observation${totalObsCount === 1 ? "" : "s"}</span>
      <span class="journal-meta-pill-sep">•</span>
      <span class="journal-meta-pill-trade">⚡ ${totalTradesCount} Trade${totalTradesCount === 1 ? "" : "s"}</span>
    `;
  }

  if (sortedDates.length === 0) {
    if (journalAllEmpty) journalAllEmpty.classList.remove("hidden");
    if (journalAllDatesCount) journalAllDatesCount.textContent = "No recorded journal entries found.";
    return;
  }

  if (journalAllEmpty) journalAllEmpty.classList.add("hidden");
  if (journalAllDatesCount) {
    journalAllDatesCount.textContent = `Showing all ${sortedDates.length} recorded day${sortedDates.length === 1 ? "" : "s"} (${totalObsCount} Observations, ${totalTradesCount} Trades)`;
  }

  sortedDates.forEach(dateStr => {
    const group = dateMap.get(dateStr);
    const dateObj = new Date(dateStr + "T12:00:00Z");
    const isToday = dateStr === todayKey();
    const formattedDate = dateObj.toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "short",
      year: "numeric"
    });
    const titleText = isToday ? `Today • ${formattedDate}` : formattedDate;
    const isCollapsed = collapsedDateGroups.has(dateStr);

    const groupEl = document.createElement("div");
    groupEl.className = `journal-date-group ${isCollapsed ? "collapsed" : ""}`;
    groupEl.dataset.date = dateStr;

    groupEl.innerHTML = `
      <div class="journal-date-group-header">
        <div class="journal-date-group-title-wrap">
          <span class="journal-date-chevron">▼</span>
          <span class="journal-date-group-title">${escapeHtml(titleText)}</span>
          <span class="journal-date-group-badge">
            ${group.obs.length > 0 ? `💡 ${group.obs.length} Obs` : ""}
            ${group.obs.length > 0 && group.trades.length > 0 ? " • " : ""}
            ${group.trades.length > 0 ? `⚡ ${group.trades.length} Trade${group.trades.length === 1 ? "" : "s"}` : ""}
          </span>
        </div>
        <div class="journal-date-group-actions">
          <button class="journal-date-jump-btn" type="button" title="Open this single day">Focus Day ↗</button>
        </div>
      </div>
      <div class="journal-date-group-body"></div>
    `;

    // Click on header toggles accordion
    const header = groupEl.querySelector(".journal-date-group-header");
    header.addEventListener("click", (e) => {
      if (e.target.closest(".journal-date-jump-btn")) return;
      if (collapsedDateGroups.has(dateStr)) {
        collapsedDateGroups.delete(dateStr);
        groupEl.classList.remove("collapsed");
      } else {
        collapsedDateGroups.add(dateStr);
        groupEl.classList.add("collapsed");
      }
    });

    // Jump to single day button
    const jumpBtn = groupEl.querySelector(".journal-date-jump-btn");
    jumpBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      state.journalViewMode = "day";
      state.selectedJournalDate = dateStr;
      if (journalDateInput) journalDateInput.value = dateStr;
      renderJournalView();
    });

    const bodyEl = groupEl.querySelector(".journal-date-group-body");

    // Observations subgroup (COLLAPSED BY DEFAULT)
    if (group.obs.length > 0) {
      const obsSubgroup = document.createElement("div");
      obsSubgroup.className = "journal-date-subgroup collapsed";
      obsSubgroup.innerHTML = `
        <div class="journal-date-subgroup-title" title="Click to expand/collapse Observations">
          <span class="journal-sub-chevron">▶</span>
          <span>💡 Observations (${group.obs.length})</span>
        </div>
        <div class="journal-subgroup-items"></div>
      `;
      const itemsContainer = obsSubgroup.querySelector(".journal-subgroup-items");
      group.obs.forEach((obs, idx) => {
        itemsContainer.appendChild(createObsCard(obs, idx));
      });

      // Subgroup title click handler
      const subTitle = obsSubgroup.querySelector(".journal-date-subgroup-title");
      const subChev = obsSubgroup.querySelector(".journal-sub-chevron");
      subTitle.addEventListener("click", () => {
        obsSubgroup.classList.toggle("collapsed");
        subChev.textContent = obsSubgroup.classList.contains("collapsed") ? "▶" : "▼";
      });

      bodyEl.appendChild(obsSubgroup);
    }

    // Trades subgroup (EXPANDED BY DEFAULT, COLLAPSIBLE ON CLICK)
    if (group.trades.length > 0) {
      const tradesSubgroup = document.createElement("div");
      tradesSubgroup.className = "journal-date-subgroup";
      tradesSubgroup.innerHTML = `
        <div class="journal-date-subgroup-title" title="Click to expand/collapse Trades">
          <span class="journal-sub-chevron">▼</span>
          <span>⚡ Trades (${group.trades.length})</span>
        </div>
        <div class="journal-subgroup-items"></div>
      `;
      const itemsContainer = tradesSubgroup.querySelector(".journal-subgroup-items");
      group.trades.forEach((trade, idx) => {
        itemsContainer.appendChild(createTradeCard(trade, idx + 1));
      });

      // Subgroup title click handler
      const subTitle = tradesSubgroup.querySelector(".journal-date-subgroup-title");
      const subChev = tradesSubgroup.querySelector(".journal-sub-chevron");
      subTitle.addEventListener("click", () => {
        tradesSubgroup.classList.toggle("collapsed");
        subChev.textContent = tradesSubgroup.classList.contains("collapsed") ? "▶" : "▼";
      });

      bodyEl.appendChild(tradesSubgroup);
    }

    journalAllDatesList.appendChild(groupEl);
  });
}

export function renderJournalView() {
  if (!state.selectedJournalDate) state.selectedJournalDate = todayKey();

  if (state.journalViewMode === "all") {
    if (journalAllBtn) journalAllBtn.classList.add("active");
    if (journalTodayBtn) journalTodayBtn.classList.remove("active");
    if (journalDateInput) journalDateInput.classList.add("dimmed");
    if (journalDayTitle) journalDayTitle.textContent = "All Journal Posts • Timeline";
    if (journalDayStream) journalDayStream.classList.add("hidden");
    if (journalAllStream) journalAllStream.classList.remove("hidden");
    renderAllDaysCollapsibleView();
  } else {
    if (journalAllBtn) journalAllBtn.classList.remove("active");
    if (journalDateInput) journalDateInput.classList.remove("dimmed");
    if (journalDayStream) journalDayStream.classList.remove("hidden");
    if (journalAllStream) journalAllStream.classList.add("hidden");

    // Update calendar day title
    const dateObj = new Date(state.selectedJournalDate + "T12:00:00Z");
    const isToday = state.selectedJournalDate === todayKey();
    const dateStr = dateObj.toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "short",
      year: "numeric"
    });
    if (journalDayTitle) {
      journalDayTitle.textContent = isToday ? `Today • ${dateStr}` : dateStr;
    }

    renderSingleDayView();
  }
}

function createTradeCard(trade, index) {
  const card = document.createElement("div");
  card.className = "journal-trade-card";
  card.dataset.id = trade.id;

  const createdTime = trade.createdAt
    ? (trade.createdAt.toDate ? trade.createdAt.toDate() : new Date(trade.createdAt))
    : null;
  const timeStr = createdTime
    ? createdTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : "";

  const strategiesHtml = (trade.strategies || []).map(s => {
    // Check if strategy has docLink
    const stratObj = (state.observations || []).find(o => o.entryType === "strategy" && o.entryName === s);
    const docLink = stratObj ? stratObj.docLink : null;
    return `
      <span class="journal-tag-pill journal-tag-strategy" data-strat="${escapeHtml(s)}" data-doc="${escapeHtml(docLink || "")}">
        🎯 ${escapeHtml(s)} ${docLink ? "📄 Doc ↗" : ""}
      </span>
    `;
  }).join("");

  const conceptsHtml = (trade.concepts || []).map(c => `
    <span class="journal-tag-pill journal-tag-concept">💡 ${escapeHtml(c)}</span>
  `).join("");

  const mistakesHtml = (trade.mistakes || []).map(m => `
    <span class="journal-tag-pill journal-tag-mistake">⚠️ ${escapeHtml(m)}</span>
  `).join("");

  const images = trade.images || [];
  let imagesHtml = "";
  if (images.length > 0) {
    imagesHtml = `
      <div class="il-image-grid" style="margin-top:8px;">
        ${images.map((img, i) => `
          <div class="il-img-wrap" style="position:relative; border-radius:6px; overflow:hidden; border:1px solid var(--border); max-width:140px; cursor:zoom-in;">
            <img src="${img}" class="trade-card-img" data-idx="${i}" style="width:100%; height:90px; object-fit:cover; display:block;" />
          </div>
        `).join("")}
      </div>
    `;
  }

  const chartUrls = trade.chartUrls && trade.chartUrls.length > 0 ? trade.chartUrls : (trade.chartUrl ? [trade.chartUrl] : []);
  let chartsHtml = "";
  if (chartUrls.length > 0) {
    chartsHtml = `
      <div class="journal-charts-container">
        ${chartUrls.map((url, i) => `
          <div class="journal-chart-preview-box">
            <div style="display:flex; align-items:center; justify-content:space-between; padding:6px 10px;">
              <a href="${escapeHtml(url)}" target="_blank" class="journal-chart-link-btn" style="padding:0;">
                📈 Chart ${chartUrls.length > 1 ? `#${i + 1}` : ""}: ${escapeHtml(url)} ↗
              </a>
            </div>
            <div class="journal-card-chart-slot" data-url="${escapeHtml(url)}"></div>
          </div>
        `).join("")}
      </div>
    `;
  }

  const tagsHtml = (strategiesHtml || conceptsHtml || mistakesHtml)
    ? `<div class="journal-trade-tags">${strategiesHtml}${conceptsHtml}${mistakesHtml}</div>`
    : "";

  card.innerHTML = `
    <div class="journal-trade-header">
      <div style="display:flex; align-items:center; gap:10px;">
        <span class="journal-trade-index-badge">⚡ Trade T${index}</span>
        <button type="button" class="journal-bookmark-btn ${trade.bookmarked ? "active" : ""}" title="Toggle bookmark">
          ${trade.bookmarked ? "★" : "☆"}
        </button>
        ${timeStr ? `<span class="journal-trade-time">${timeStr}</span>` : ""}
      </div>
      <div class="journal-card-actions">
        <button class="tile-action-btn trade-edit-btn" title="Edit Trade">✎</button>
        <button class="tile-action-btn trade-delete-btn" title="Delete Trade">✕</button>
      </div>
    </div>

    ${tagsHtml}

    <div class="journal-trade-content">
      ${trade.textHtml || escapeHtml(trade.plainText || "(No notes entered)")}
    </div>

    ${chartsHtml}
    ${imagesHtml}
  `;

  // Build live chart preview thumbnails for each slot
  card.querySelectorAll(".journal-card-chart-slot").forEach((slot) => {
    const url = slot.dataset.url;
    if (url) {
      buildLinkPreviewIfApplicable(url, slot);
    }
  });

  // Attach card event listeners
  card.querySelector(".journal-bookmark-btn").addEventListener("click", async (e) => {
    e.stopPropagation();
    try {
      await saveJournalTrade(trade.id, { bookmarked: !trade.bookmarked });
    } catch (err) {
      console.error(err);
    }
  });

  card.querySelector(".trade-edit-btn").addEventListener("click", () => {
    openTradeModal(trade.id);
  });

  card.querySelector(".trade-delete-btn").addEventListener("click", async () => {
    if (!confirm("Delete this trade entry?")) return;
    try {
      await deleteJournalTrade(trade.id);
      showToast("Trade deleted");
    } catch (err) {
      console.error(err);
      showToast("Failed to delete trade");
    }
  });

  // Strategy doc click
  card.querySelectorAll(".journal-tag-strategy").forEach(pill => {
    const doc = pill.dataset.doc;
    const stratName = pill.dataset.strat;
    if (doc) {
      pill.style.cursor = "pointer";
      pill.addEventListener("click", () => {
        openGoogleDocViewer(doc, `Strategy: ${stratName}`);
      });
    }
  });

  // Lightbox for trade images
  card.querySelectorAll(".trade-card-img").forEach(imgEl => {
    imgEl.addEventListener("click", () => {
      const idx = parseInt(imgEl.dataset.idx, 10) || 0;
      openLightbox(images, idx);
    });
  });

  return card;
}

// -------------------------------------------------------------
// Trade Creation / Edit Modal
// -------------------------------------------------------------
export function openTradeModal(id = null) {
  editingTradeId = id;
  modalImages = [];
  modalChartUrls = [];
  selectedStrategies = [];
  selectedConcepts = [];
  selectedMistakes = [];
  isBookmarked = false;

  populateTagSelects();

  const defaultDate = state.journalViewMode === "all" ? todayKey() : (state.selectedJournalDate || todayKey());
  if (journalTradeModalDate) {
    journalTradeModalDate.textContent = defaultDate;
  }

  if (id) {
    const trade = (state.journalTrades || []).find(t => t.id === id);
    if (!trade) return;
    if (journalTradeModalTitle) journalTradeModalTitle.textContent = "Edit Trade Entry";
    if (journalTradeTextEditor) journalTradeTextEditor.innerHTML = trade.textHtml || escapeHtml(trade.plainText || "");
    if (journalTradeChartInput) journalTradeChartInput.value = "";
    modalImages = [...(trade.images || [])];
    modalChartUrls = trade.chartUrls && trade.chartUrls.length > 0 ? [...trade.chartUrls] : (trade.chartUrl ? [trade.chartUrl] : []);
    selectedStrategies = [...(trade.strategies || [])];
    selectedConcepts = [...(trade.concepts || [])];
    selectedMistakes = [...(trade.mistakes || [])];
    isBookmarked = !!trade.bookmarked;

    if (journalTradeDeleteBtn) journalTradeDeleteBtn.classList.remove("hidden");
  } else {
    if (journalTradeModalTitle) journalTradeModalTitle.textContent = "New Trade Entry";
    if (journalTradeTextEditor) journalTradeTextEditor.innerHTML = "";
    if (journalTradeChartInput) journalTradeChartInput.value = "";
    if (journalTradeDeleteBtn) journalTradeDeleteBtn.classList.add("hidden");
  }

  if (journalTradeBookmarkToggle) {
    journalTradeBookmarkToggle.textContent = isBookmarked ? "★" : "☆";
    journalTradeBookmarkToggle.classList.toggle("active", isBookmarked);
  }

  renderTradeModalImages();
  renderTradeModalCharts();
  renderSelectedTags();

  if (journalTradeModal) {
    journalTradeModal.classList.remove("hidden");
    setTimeout(() => {
      if (journalTradeTextEditor) journalTradeTextEditor.focus();
    }, 100);
  }
}

function closeTradeModal() {
  if (journalTradeModal) journalTradeModal.classList.add("hidden");
  editingTradeId = null;
  modalImages = [];
  modalChartUrls = [];
  selectedStrategies = [];
  selectedConcepts = [];
  selectedMistakes = [];
  isBookmarked = false;
  if (journalTradeChartInput) journalTradeChartInput.value = "";
  if (journalTradeChartsList) journalTradeChartsList.innerHTML = "";
}

function addChartLinkFromInput() {
  if (!journalTradeChartInput) return;
  const url = journalTradeChartInput.value.trim();
  if (!url) return;
  if (!modalChartUrls.includes(url)) {
    modalChartUrls.push(url);
    renderTradeModalCharts();
  }
  journalTradeChartInput.value = "";
}

function renderTradeModalCharts() {
  if (!journalTradeChartsList) return;
  journalTradeChartsList.innerHTML = "";
  modalChartUrls.forEach((url, idx) => {
    const item = document.createElement("div");
    item.className = "journal-modal-chart-item";
    item.innerHTML = `
      <div class="journal-modal-chart-header">
        <a href="${escapeHtml(url)}" target="_blank" class="journal-modal-chart-url" title="${escapeHtml(url)}">
          📈 ${escapeHtml(url)} ↗
        </a>
        <button type="button" class="journal-modal-chart-remove" data-index="${idx}" title="Remove chart link">✕</button>
      </div>
      <div class="journal-modal-chart-preview">
        <span style="font-size:11px; color:var(--text-dim);">Loading preview...</span>
      </div>
    `;

    item.querySelector(".journal-modal-chart-remove").addEventListener("click", () => {
      modalChartUrls.splice(idx, 1);
      renderTradeModalCharts();
    });

    const previewContainer = item.querySelector(".journal-modal-chart-preview");
    const rendered = buildLinkPreviewIfApplicable(url, previewContainer, () => {
      previewContainer.innerHTML = `<span style="font-size:11px; color:var(--text-dim);">(No thumbnail available)</span>`;
    });
    if (!rendered) {
      previewContainer.innerHTML = `<span style="font-size:11px; color:var(--text-dim);">(No thumbnail available)</span>`;
    }

    journalTradeChartsList.appendChild(item);
  });
}

async function handleTradeImageFiles(files) {
  if (!files || !files.length) return;
  showToast("Processing trade images...");
  for (const file of files) {
    try {
      const base64 = await resizeImageToBase64(file);
      modalImages.push(base64);
    } catch (err) {
      console.error(err);
      showToast("Failed to process image");
    }
  }
  renderTradeModalImages();
}

function renderTradeModalImages() {
  if (!journalTradeImageGrid) return;
  journalTradeImageGrid.innerHTML = "";
  modalImages.forEach((imgSrc, idx) => {
    const wrap = document.createElement("div");
    wrap.className = "obs-modal-image-preview";
    wrap.innerHTML = `
      <img src="${imgSrc}" />
      <button type="button" class="obs-modal-image-remove" data-index="${idx}">✕</button>
    `;
    wrap.querySelector(".obs-modal-image-remove").addEventListener("click", () => {
      modalImages.splice(idx, 1);
      renderTradeModalImages();
    });
    journalTradeImageGrid.appendChild(wrap);
  });
}

function populateTagSelects() {
  // Strategies
  if (journalTradeStrategySelect) {
    const strats = getStrategies();
    journalTradeStrategySelect.innerHTML = `<option value="">-- Select Strategy --</option>`;
    strats.forEach(s => {
      const name = s.entryName || s.text || "Unnamed Strategy";
      journalTradeStrategySelect.innerHTML += `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`;
    });
  }

  // Concepts
  if (journalTradeConceptSelect) {
    const concepts = getConcepts();
    journalTradeConceptSelect.innerHTML = `<option value="">-- Select Concept --</option>`;
    concepts.forEach(c => {
      const name = c.entryName || c.text || "Unnamed Concept";
      journalTradeConceptSelect.innerHTML += `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`;
    });
  }

  // Mistakes
  if (journalTradeMistakeSelect) {
    const mistakes = getMistakes();
    journalTradeMistakeSelect.innerHTML = `<option value="">-- Select Mistake --</option>`;
    mistakes.forEach(m => {
      const name = m.entryName || m.text || "Unnamed Mistake";
      journalTradeMistakeSelect.innerHTML += `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`;
    });
  }
}

function renderSelectedTags() {
  // Strategy chips
  if (journalTradeStrategyChips) {
    journalTradeStrategyChips.innerHTML = selectedStrategies.map((s, idx) => `
      <span class="trade-chip-selected journal-tag-strategy">
        🎯 ${escapeHtml(s)}
        <button type="button" class="trade-chip-remove" data-type="strat" data-index="${idx}">✕</button>
      </span>
    `).join("");
    journalTradeStrategyChips.querySelectorAll(".trade-chip-remove").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = parseInt(btn.dataset.index, 10);
        selectedStrategies.splice(i, 1);
        renderSelectedTags();
      });
    });
  }

  // Concept chips
  if (journalTradeConceptChips) {
    journalTradeConceptChips.innerHTML = selectedConcepts.map((c, idx) => `
      <span class="trade-chip-selected journal-tag-concept">
        💡 ${escapeHtml(c)}
        <button type="button" class="trade-chip-remove" data-type="concept" data-index="${idx}">✕</button>
      </span>
    `).join("");
    journalTradeConceptChips.querySelectorAll(".trade-chip-remove").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = parseInt(btn.dataset.index, 10);
        selectedConcepts.splice(i, 1);
        renderSelectedTags();
      });
    });
  }

  // Mistake chips
  if (journalTradeMistakeChips) {
    journalTradeMistakeChips.innerHTML = selectedMistakes.map((m, idx) => `
      <span class="trade-chip-selected journal-tag-mistake">
        ⚠️ ${escapeHtml(m)}
        <button type="button" class="trade-chip-remove" data-type="mistake" data-index="${idx}">✕</button>
      </span>
    `).join("");
    journalTradeMistakeChips.querySelectorAll(".trade-chip-remove").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = parseInt(btn.dataset.index, 10);
        selectedMistakes.splice(i, 1);
        renderSelectedTags();
      });
    });
  }
}

async function saveCurrentTrade() {
  const textHtml = journalTradeTextEditor ? journalTradeTextEditor.innerHTML.trim() : "";
  const plainText = journalTradeTextEditor ? journalTradeTextEditor.innerText.trim() : "";

  // Collect chart links from list plus any pending typed URL in input
  const chartUrls = [...modalChartUrls];
  const pendingInputUrl = journalTradeChartInput ? journalTradeChartInput.value.trim() : "";
  if (pendingInputUrl && !chartUrls.includes(pendingInputUrl)) {
    chartUrls.push(pendingInputUrl);
  }
  const chartUrl = chartUrls[0] || "";

  if (!plainText && chartUrls.length === 0 && modalImages.length === 0 && selectedStrategies.length === 0 && selectedConcepts.length === 0 && selectedMistakes.length === 0) {
    showToast("Please enter trade notes, chart link, image, or tags");
    return;
  }

  const existingTrade = editingTradeId ? (state.journalTrades || []).find(t => t.id === editingTradeId) : null;
  const targetJournalDate = existingTrade?.journalDate || (state.journalViewMode === "all" ? todayKey() : (state.selectedJournalDate || todayKey()));

  const tradeData = {
    journalDate: targetJournalDate,
    textHtml,
    plainText,
    chartUrl,
    chartUrls,
    images: modalImages,
    strategies: selectedStrategies,
    concepts: selectedConcepts,
    mistakes: selectedMistakes,
    bookmarked: isBookmarked
  };

  if (journalTradeSaveBtn) {
    journalTradeSaveBtn.disabled = true;
    journalTradeSaveBtn.textContent = "Saving...";
  }

  try {
    await saveJournalTrade(editingTradeId, tradeData);
    showToast(editingTradeId ? "Trade updated" : "Trade entry saved");
    closeTradeModal();
  } catch (err) {
    console.error(err);
    showToast("Failed to save trade");
  } finally {
    if (journalTradeSaveBtn) {
      journalTradeSaveBtn.disabled = false;
      journalTradeSaveBtn.textContent = "Save Trade";
    }
  }
}

// Bind to window for backwards compatibility
window.initJournal = initJournal;
window.renderJournalView = renderJournalView;
window.openTradeModal = openTradeModal;
