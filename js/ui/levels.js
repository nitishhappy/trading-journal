// ===================== LEVELS TAB UI ===================== //
import { viewLevels } from '../dom.js';

if (viewLevels) {
    let allLevels = [];
    let currentMarketPrice = null;
    let chartViewMode = 'focused'; // 'focused' (3 levels above & 3 levels below) or 'all'

    // ===================== LIVE ALERTS STATE =====================
    let liveAlertsInterval = null;
    let alertedLevels = {}; // format: { 'lvl-id': { firstInAlerted: boolean, firstOutAlerted: boolean } }
    let isLiveAlertsOn = false;
    let clearedSummaries = {}; // format: { 'NIFTY': boolean, 'GOLD': boolean, ... }

    // DOM refs
    const inpSource = document.getElementById('inp-level-source');
    const inpPrice = document.getElementById('inp-level-price');
    const inpBias = document.getElementById('inp-level-bias');
    const inpBehavior = document.getElementById('inp-level-behavior');
    const inpTp = document.getElementById('inp-level-tp');
    const inpSl = document.getElementById('inp-level-sl');
    const filterSourceEl = document.getElementById('filter-level-source');
    
    // Quick Source buttons
    document.querySelectorAll('.level-source-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.level-source-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            if (inpSource) inpSource.value = e.target.dataset.val;
        });
    });

    // Quick Price buttons
    document.querySelectorAll('.level-quick-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            inpPrice.value = e.target.dataset.val;
        });
    });

    // Quick Behavior buttons
    document.querySelectorAll('.level-behavior-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.level-behavior-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            inpBehavior.value = e.target.dataset.val;
        });
    });

    // Collapsible panels
    const summaryHeader = document.getElementById('levels-summary-header');
    if (summaryHeader) {
        summaryHeader.addEventListener('click', function() {
            togglePanel('levels-summary-body', this);
        });
    }

    document.getElementById('levels-form-header').addEventListener('click', function() {
        togglePanel('levels-form-body', this);
    });
    
    document.getElementById('levels-list-header').addEventListener('click', function(e) {
        if(e.target.id === 'btn-level-clear' || e.target.id === 'btn-level-upload' || e.target.id === 'inp-level-upload') return; 
        togglePanel('levels-list-body', this);
    });

    const aiDecisionsHeader = document.getElementById('ai-decisions-header');
    if (aiDecisionsHeader) {
        aiDecisionsHeader.addEventListener('click', function(e) {
            if (e.target.id === 'btn-ai-decisions-scan' || e.target.id === 'btn-ai-decisions-clear') return;
            togglePanel('ai-decisions-body', this);
        });
    }

    // ===================== TRADINGVIEW CHART =====================
    let tvWidget = null;
    let isTvChartOpen = false;

    const tvChartHeader = document.getElementById('tv-chart-header');
    if (tvChartHeader) {
        tvChartHeader.addEventListener('click', function() {
            const body = document.getElementById('tv-chart-body');
            const icon = document.getElementById('tv-chart-icon');
            if (body.style.display === 'none') {
                body.style.display = 'block';
                if (icon) icon.innerText = '▼';
                isTvChartOpen = true;
                renderTvChart();
            } else {
                body.style.display = 'none';
                if (icon) icon.innerText = '▶';
                isTvChartOpen = false;
            }
        });
    }

    function updateTvLink() {
        // Symbols for the external "↗ Web" link (Official indices where user is logged in)
        const linkAssetMap = {
            'NIFTY': 'NIFTY',
            'SENSEX': 'BSE:SENSEX',
            'GOLD': 'OANDA:XAUUSD',
            'BTC': 'BINANCE:BTCUSDT',
            'SP500': 'SP:SPX',
            'EURUSD': 'FX:EURUSD'
        };
        // Symbols for the in-app Widget (Unrestricted feeds / CFDs so the chart is visible in app)
        const widgetAssetMap = {
            'NIFTY': 'BSE:NIFTY50',
            'SENSEX': 'BSE:SENSEX',
            'GOLD': 'OANDA:XAUUSD',
            'BTC': 'BINANCE:BTCUSDT',
            'SP500': 'VANTAGE:SP500',
            'EURUSD': 'FX:EURUSD'
        };
        
        const linkSymbol = linkAssetMap[window.currentActiveAsset || 'NIFTY'] || 'NIFTY';
        const widgetSymbol = widgetAssetMap[window.currentActiveAsset || 'NIFTY'] || 'BSE:NIFTY50';

        const externalLink = document.getElementById('tv-external-link');
        if (externalLink) {
            const currentAsset = window.currentActiveAsset || 'NIFTY';
            const cacheBust = Date.now();
            if (currentAsset === 'NIFTY') {
                externalLink.href = `nifty_interactive_chart.html?t=${cacheBust}`;
            } else if (currentAsset === 'SENSEX') {
                externalLink.href = `sensex_interactive_chart.html?t=${cacheBust}`;
            } else if (currentAsset === 'GOLD') {
                externalLink.href = `gold_interactive_chart.html?t=${cacheBust}`;
            } else if (currentAsset === 'BTC') {
                externalLink.href = `btc_interactive_chart.html?t=${cacheBust}`;
            } else if (currentAsset === 'SP500') {
                externalLink.href = `sp500_interactive_chart.html?t=${cacheBust}`;
            } else if (currentAsset === 'EURUSD') {
                externalLink.href = `eurusd_interactive_chart.html?t=${cacheBust}`;
            } else {
                externalLink.href = `https://in.tradingview.com/chart/?symbol=${linkSymbol}`;
            }
            externalLink.target = '_blank';
        }
        return widgetSymbol;
    }

    function renderTvChart() {
        const symbol = updateTvLink();
        const body = document.getElementById('tv-chart-body');
        if (!body || body.style.display === 'none') return; // Only render when chart panel is expanded

        const currentAsset = window.currentActiveAsset || 'NIFTY';
        const container = document.getElementById('tv_chart_container');
        if (!container) return;

        if (currentAsset === 'NIFTY' || currentAsset === 'SENSEX') {
            if (tvWidget && typeof tvWidget.remove === 'function') {
                try { tvWidget.remove(); } catch(e) {}
                tvWidget = null;
            }
            const cacheBust = Date.now();
            const chartHtml = currentAsset === 'SENSEX' ? 'sensex_interactive_chart.html' : 'nifty_interactive_chart.html';
            container.innerHTML = `<iframe src="${chartHtml}?embed=true&t=${cacheBust}" style="width: 100%; height: 100%; border: none; border-radius: 8px;"></iframe>`;
            return;
        }

        // Properly destroy old widget if it exists to prevent iframe ghosting/sizing bugs
        if (tvWidget && typeof tvWidget.remove === 'function') {
            try { tvWidget.remove(); } catch(e) {}
            tvWidget = null;
        }

        container.innerHTML = ''; // clear old widget/iframe content
        
        if (typeof TradingView !== 'undefined') {
            tvWidget = new TradingView.widget({
              "autosize": true,
              "symbol": symbol,
              "interval": "5",
              "timezone": "Asia/Kolkata",
              "theme": "dark",
              "style": "1",
              "locale": "en",
              "enable_publishing": false,
              "backgroundColor": "rgba(0, 0, 0, 1)",
              "gridColor": "rgba(42, 46, 57, 0.06)",
              "hide_top_toolbar": false,
              "hide_legend": false,
              "save_image": false,
              "container_id": "tv_chart_container",
              "studies": [
                "Volume@tv-basicstudies",
                "Moving Average Exponential@tv-basicstudies"
              ]
            });
        }
    }

    function repositionTvChart() {
        const chartPanel = document.getElementById('tv-chart-panel');
        const rightCol = document.querySelector('.layout-wrapper-levels .right-col');
        const leftCol = document.querySelector('.layout-wrapper-levels .left-col');
        if (!chartPanel || !rightCol || !leftCol) return;
        
        if (window.innerWidth <= 1200) {
            if (chartPanel.parentElement !== rightCol) {
                rightCol.insertBefore(chartPanel, rightCol.firstChild);
            }
        } else {
            if (chartPanel.parentElement !== leftCol) {
                leftCol.insertBefore(chartPanel, leftCol.firstChild);
            }
        }
    }
    
    window.addEventListener('resize', repositionTvChart);
    // Trigger on load
    setTimeout(repositionTvChart, 50);

    // ===================== END TRADINGVIEW =====================

    function togglePanel(bodyId, headerEl) {
        const body = document.getElementById(bodyId);
        const icon = headerEl.querySelector('.toggle-icon');
        if (body.style.display === 'none') {
            body.style.display = 'block';
            if(icon) icon.innerText = '▼';
        } else {
            body.style.display = 'none';
            if(icon) icon.innerText = '▶';
        }
    }

    // ===================== PERSISTENT SCORECARD STATE ===================== //
    // Scorecard stats persist across days with dedicated isolated storage per asset
    let scorecardStats = {}; // { "AI B": { worked: 0, failed: 0, na: 0 }, ... }
    let levelReviewLog = {}; // { [levelId]: { source: "AI B", status: "worked" | "failed" | "na" } }

    function getCanonicalLevelTag(level, asset) {
        const a = (asset || window.currentActiveAsset || 'NIFTY').toUpperCase();
        if (a === 'SENSEX') {
            const currentSrc = (level?.source || '').trim().toUpperCase();
            if (['AI_B1', 'AI_B2', 'AI_S1', 'AI_S2'].includes(currentSrc)) return currentSrc;

            const beh = (level?.behavior || '').replace(/_/g, ' ').toUpperCase();
            if (/\[\s*B1\s*\]|\bB1\b/i.test(beh)) return 'AI_B1';
            if (/\[\s*B2\s*\]|\bB2\b/i.test(beh)) return 'AI_B2';
            if (/\[\s*S1\s*\]|\bS1\b/i.test(beh)) return 'AI_S1';
            if (/\[\s*S2\s*\]|\bS2\b/i.test(beh)) return 'AI_S2';

            const bias = (level?.bias || '').toLowerCase();
            if (bias === 'bullish' || bias === 'long' || bias === 'buy') return 'AI_B1';
            if (bias === 'bearish' || bias === 'short' || bias === 'sell') return 'AI_S1';
            return 'AI_B1';
        }
        if (a === 'NIFTY') {
            const currentSrc = (level?.source || '').trim().toUpperCase();
            if (['AI_B1', 'AI_B2', 'AI_S1', 'AI_S2'].includes(currentSrc)) return currentSrc;
            if (['BT', 'SM', 'CETA'].includes(currentSrc)) return currentSrc;

            const beh = (level?.behavior || '').replace(/_/g, ' ').toUpperCase();
            if (/\[\s*B1\s*\]|\bB1\b/i.test(beh)) return 'AI_B1';
            if (/\[\s*B2\s*\]|\bB2\b/i.test(beh)) return 'AI_B2';
            if (/\[\s*S1\s*\]|\bS1\b/i.test(beh)) return 'AI_S1';
            if (/\[\s*S2\s*\]|\bS2\b/i.test(beh)) return 'AI_S2';

            const bias = (level?.bias || '').toLowerCase();
            if (bias === 'bullish' || bias === 'long' || bias === 'buy') return 'AI_B1';
            if (bias === 'bearish' || bias === 'short' || bias === 'sell') return 'AI_S1';
            return (currentSrc && currentSrc !== 'AI') ? currentSrc : 'AI_B1';
        }

        const currentSrc = (level?.source || '').trim().toUpperCase();
        if (['AI B', 'AI S', 'AI KB', 'AI KS'].includes(currentSrc)) return currentSrc;

        const beh = (level?.behavior || '').replace(/_/g, ' ').toUpperCase();

        // 1. Key Buy (KB): [KB1], [SP_KB1], [G_KB1], KB1, etc.
        if (/\[\s*[A-Z0-9_]*KB\d*\s*\]/.test(beh) || /\bKB\d*\b/.test(beh)) return 'AI KB';

        // 2. Key Sell (KS): [KS1], [SP_KS1], [G_KS1], KS1, etc.
        if (/\[\s*[A-Z0-9_]*KS\d*\s*\]/.test(beh) || /\bKS\d*\b/.test(beh)) return 'AI KS';

        // 3. Section 5 Buy (B): [B1], [G_B1], [SP_B1], B1:, etc.
        if (/\[\s*(?:[A-Z0-9_]*_)?B\d+\s*\]/.test(beh) || /\bB\d+\b/.test(beh)) return 'AI B';

        // 4. Section 5 Sell (S): [S1], [G_S1], [SP_S1], S1:, etc.
        if (/\[\s*(?:[A-Z0-9_]*_)?S\d+\s*\]/.test(beh) || /\bS\d+\b/.test(beh)) return 'AI S';

        // Fallback: check bias
        const bias = (level?.bias || '').toLowerCase();
        if (bias === 'bullish' || bias === 'long' || bias === 'buy') return 'AI B';
        if (bias === 'bearish' || bias === 'short' || bias === 'sell') return 'AI S';

        return 'AI B';
    }

    function getScorecardStorageKeys(asset) {
        const a = (asset || window.currentActiveAsset || 'NIFTY').toUpperCase();
        if (a === 'NIFTY') {
            return {
                statsKey: 'levelsScorecardHistory_NIFTY',
                logKey: 'levelsLoggedReviews_NIFTY',
                legacyStatsKey: 'levelsScorecardHistory',
                legacyLogKey: 'levelsLoggedReviews'
            };
        }
        return {
            statsKey: `levelsScorecardHistory_${a}`,
            logKey: `levelsLoggedReviews_${a}`
        };
    }

    function loadScorecardHistory(assetOverride) {
        const activeAsset = (assetOverride || window.currentActiveAsset || 'NIFTY').toUpperCase();
        const isAiAsset = (activeAsset === 'BTC' || activeAsset === 'GOLD' || activeAsset === 'SP500' || activeAsset === 'EURUSD');
        const keys = getScorecardStorageKeys(activeAsset);

        // Migrate legacy NIFTY data on first run
        if (activeAsset === 'NIFTY' && !localStorage.getItem(keys.statsKey)) {
            const legacyStats = localStorage.getItem(keys.legacyStatsKey);
            if (legacyStats) localStorage.setItem(keys.statsKey, legacyStats);
            const legacyLog = localStorage.getItem(keys.legacyLogKey);
            if (legacyLog) localStorage.setItem(keys.logKey, legacyLog);
        }

        try {
            const savedStats = localStorage.getItem(keys.statsKey);
            scorecardStats = savedStats ? JSON.parse(savedStats) : {};
        } catch (e) {
            console.error("Error loading scorecard stats for " + activeAsset, e);
            scorecardStats = {};
        }

        try {
            const savedLog = localStorage.getItem(keys.logKey);
            levelReviewLog = savedLog ? JSON.parse(savedLog) : {};
        } catch (e) {
            console.error("Error loading level review log for " + activeAsset, e);
            levelReviewLog = {};
        }

        if (isAiAsset) {
            // Check for un-migrated reviews from legacy log for this AI asset
            const prefix = activeAsset.toLowerCase() + '_';
            try {
                const legacyLogRaw = localStorage.getItem('levelsLoggedReviews');
                if (legacyLogRaw) {
                    const legacyLog = JSON.parse(legacyLogRaw);
                    Object.keys(legacyLog).forEach(lvlId => {
                        if (lvlId.startsWith(prefix) && !levelReviewLog[lvlId]) {
                            const entry = legacyLog[lvlId];
                            if (entry && entry.status && entry.status !== 'na') {
                                const resolvedCat = getCanonicalLevelTag({ source: entry.source, behavior: lvlId }, activeAsset);
                                levelReviewLog[lvlId] = {
                                    source: resolvedCat,
                                    status: entry.status,
                                    updatedAt: entry.updatedAt || new Date().toISOString()
                                };
                                if (!scorecardStats[resolvedCat]) {
                                    scorecardStats[resolvedCat] = { worked: 0, failed: 0, na: 0 };
                                }
                                if (scorecardStats[resolvedCat][entry.status] !== undefined) {
                                    scorecardStats[resolvedCat][entry.status]++;
                                }
                            }
                        }
                    });
                }
            } catch (e) {
                console.warn("[Levels] Error checking legacy log migration:", e);
            }

            const canonicalTags = ['AI B', 'AI S', 'AI KB', 'AI KS'];
            canonicalTags.forEach(tag => {
                if (!scorecardStats[tag]) {
                    scorecardStats[tag] = { worked: 0, failed: 0, na: 0 };
                }
            });
            // Purge any foreign/legacy channel tags (e.g. BT, SM, CETA) from AI asset stats
            Object.keys(scorecardStats).forEach(key => {
                if (!canonicalTags.includes(key)) {
                    delete scorecardStats[key];
                }
            });
        } else if (activeAsset === 'SENSEX') {
            const canonicalSensexTags = ['AI_B1', 'AI_B2', 'AI_S1', 'AI_S2'];
            canonicalSensexTags.forEach(tag => {
                if (!scorecardStats[tag]) {
                    scorecardStats[tag] = { worked: 0, failed: 0, na: 0 };
                }
            });
            Object.keys(scorecardStats).forEach(key => {
                if (!canonicalSensexTags.includes(key)) {
                    delete scorecardStats[key];
                }
            });
        } else if (activeAsset === 'NIFTY') {
            const canonicalNiftyTags = ['AI_B1', 'AI_B2', 'AI_S1', 'AI_S2'];
            canonicalNiftyTags.forEach(tag => {
                if (!scorecardStats[tag]) {
                    scorecardStats[tag] = { worked: 0, failed: 0, na: 0 };
                }
            });
            // Purge generic 'AI' tag only, keeping legacy tags like BT, SM, CETA
            if (scorecardStats['AI']) {
                delete scorecardStats['AI'];
            }
            const knownSources = new Set(['BT', 'SM', 'CETA']);
            knownSources.forEach(src => {
                if (!scorecardStats[src]) {
                    scorecardStats[src] = { worked: 0, failed: 0, na: 0 };
                }
            });
        } else {
            const knownSources = new Set(['BT', 'SM', 'CETA']);
            if (window.dailyPlanData && Array.isArray(window.dailyPlanData)) {
                window.dailyPlanData.forEach(l => {
                    if (l.source) knownSources.add(l.source.toUpperCase());
                });
            }
            knownSources.forEach(src => {
                if (!scorecardStats[src]) {
                    scorecardStats[src] = { worked: 0, failed: 0, na: 0 };
                }
            });
        }
        saveScorecardHistory(activeAsset);
    }

    function saveScorecardHistory(assetOverride) {
        const activeAsset = (assetOverride || window.currentActiveAsset || 'NIFTY').toUpperCase();
        const keys = getScorecardStorageKeys(activeAsset);
        try {
            localStorage.setItem(keys.statsKey, JSON.stringify(scorecardStats));
            localStorage.setItem(keys.logKey, JSON.stringify(levelReviewLog));
        } catch (e) {
            console.error("Error saving scorecard stats for " + activeAsset, e);
        }
    }

    function recordLevelOutcome(levelId, newSource, newStatus) {
        const activeAsset = (window.currentActiveAsset || 'NIFTY').toUpperCase();
        const isAiAsset = (activeAsset === 'BTC' || activeAsset === 'GOLD' || activeAsset === 'SP500' || activeAsset === 'EURUSD');

        let src = (newSource || (isAiAsset ? 'AI B' : ((activeAsset === 'NIFTY' || activeAsset === 'SENSEX') ? 'AI_B1' : 'BT'))).toUpperCase();
        if (activeAsset === 'SENSEX') {
            if (!['AI_B1', 'AI_B2', 'AI_S1', 'AI_S2'].includes(src)) {
                src = getCanonicalLevelTag({ source: src, behavior: src }, activeAsset);
            }
        } else if (activeAsset === 'NIFTY') {
            if (!['AI_B1', 'AI_B2', 'AI_S1', 'AI_S2', 'BT', 'SM', 'CETA'].includes(src)) {
                src = getCanonicalLevelTag({ source: src, behavior: src }, activeAsset);
            }
        } else if (isAiAsset && !['AI B', 'AI S', 'AI KB', 'AI KS', 'AI E_B', 'AI E_S'].includes(src)) {
            src = getCanonicalLevelTag({ source: src, behavior: src }, activeAsset);
        }
        const st = (newStatus || 'na').toLowerCase();

        // Check if levelId was previously recorded
        const prev = levelReviewLog[levelId];
        if (prev) {
            let prevSrc = (prev.source || (isAiAsset ? 'AI B' : ((activeAsset === 'NIFTY' || activeAsset === 'SENSEX') ? 'AI_B1' : 'BT'))).toUpperCase();
            if (activeAsset === 'SENSEX') {
                if (!['AI_B1', 'AI_B2', 'AI_S1', 'AI_S2'].includes(prevSrc)) {
                    prevSrc = getCanonicalLevelTag({ source: prevSrc, behavior: prevSrc }, activeAsset);
                }
            } else if (activeAsset === 'NIFTY') {
                if (!['AI_B1', 'AI_B2', 'AI_S1', 'AI_S2', 'BT', 'SM', 'CETA'].includes(prevSrc)) {
                    prevSrc = getCanonicalLevelTag({ source: prevSrc, behavior: prevSrc }, activeAsset);
                }
            } else if (isAiAsset && !['AI B', 'AI S', 'AI KB', 'AI KS'].includes(prevSrc)) {
                prevSrc = getCanonicalLevelTag({ source: prevSrc, behavior: prevSrc }, activeAsset);
            }
            const prevSt = (prev.status || 'na').toLowerCase();

            if (scorecardStats[prevSrc] && scorecardStats[prevSrc][prevSt] !== undefined) {
                scorecardStats[prevSrc][prevSt] = Math.max(0, scorecardStats[prevSrc][prevSt] - 1);
            }
        }

        if (!scorecardStats[src]) {
            scorecardStats[src] = { worked: 0, failed: 0, na: 0 };
        }

        if (scorecardStats[src][st] !== undefined) {
            scorecardStats[src][st]++;
        } else {
            scorecardStats[src][st] = 1;
        }

        levelReviewLog[levelId] = { source: src, status: st, updatedAt: new Date().toISOString() };

        saveScorecardHistory(activeAsset);
        renderScorecard();
    }

    let isInitialLevelsLoad = true;

    // Initialize Levels with robust multi-channel sync
    function initLevels(forceSync = false, isManualSync = false, options = {}) {
        loadScorecardHistory();

        const isSensex = (window.currentActiveAsset === 'SENSEX');
        const isGold = (window.currentActiveAsset === 'GOLD');
        const isBtc = (window.currentActiveAsset === 'BTC');
        const isSp500 = (window.currentActiveAsset === 'SP500');
        const isEurUsd = (window.currentActiveAsset === 'EURUSD');
        const storageKey = isSensex ? 'sensexTradePlanData' : (isEurUsd ? 'eurusdTradePlanData' : (isSp500 ? 'sp500TradePlanData' : (isBtc ? 'btcTradePlanData' : (isGold ? 'goldTradePlanData' : 'dailyTradePlanData'))));
        let loaded = [];
        const saved = localStorage.getItem(storageKey);
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed)) loaded = parsed;
            } catch (e) {
                console.warn("Could not parse saved " + storageKey, e);
            }
        }

        // Map existing review statuses by signature (price + behavior) to preserve user selections
        const userStatusMap = {};
        let allWereBT = true;
        let assetMismatch = false;
        const minSensexPrice = (window.assetParamsConfig && window.assetParamsConfig.sensex && window.assetParamsConfig.sensex.MIN_VALID_PRICE) || 30000;
        const minNiftyPrice = (window.assetParamsConfig && window.assetParamsConfig.nifty && window.assetParamsConfig.nifty.MIN_VALID_PRICE) || 10000;
        loaded.forEach(l => {
            const prStr = (l.rawPrice || l.price || '').toString();
            const num = parseFloat(prStr.replace(/[^0-9.]/g, ''));
            if (!isNaN(num) && num > 0) {
                if (!isSensex && !isGold && !isBtc && !isSp500 && !isEurUsd && (num < minNiftyPrice || num >= minSensexPrice)) assetMismatch = true; // NIFTY levels range
                if (isSensex && num < minSensexPrice) assetMismatch = true; // SENSEX levels should be >= MIN_VALID_PRICE
                if (isGold && num > 10000) assetMismatch = true; // GOLD levels should be < 10000
                if (isBtc && num < 10000) assetMismatch = true; // BTC levels should be > 10000
                if (isSp500 && (num < 3000 || num > 15000)) assetMismatch = true; // SP500 levels range
                if (isEurUsd && (num < 0.5 || num > 2.5)) assetMismatch = true; // EURUSD levels range
            }
            const sig = (prStr + '__' + (l.behavior || '')).trim().toLowerCase();
            if (l.status && l.status !== 'na') {
                userStatusMap[sig] = l.status;
            }
            if (l.source && l.source.toUpperCase() !== 'BT') {
                allWereBT = false;
            }
        });

        // Determine if we should sync from window.dailyPlanData (or asset-specific dailyPlanData):
        const planLevelsSource = isSensex ? window.sensexDailyPlanData : (isEurUsd ? window.eurusdDailyPlanData : (isSp500 ? window.sp500DailyPlanData : (isBtc ? window.btcDailyPlanData : (isGold ? window.goldDailyPlanData : window.dailyPlanData))));
        const summarySource = isSensex ? window.sensexDailyPlanSummary : (isEurUsd ? window.eurusdDailyPlanSummary : (isSp500 ? window.sp500DailyPlanSummary : (isBtc ? window.btcDailyPlanSummary : (isGold ? window.goldDailyPlanSummary : window.dailyPlanSummary))));
        const planLevels = (planLevelsSource && Array.isArray(planLevelsSource)) ? planLevelsSource : [];
        const summaryData = (summarySource && Array.isArray(summarySource)) ? summarySource : [];
        const planSig = planLevels.map(p => `${p.source || ''}__${p.price || p.rawPrice || ''}__${p.bias || ''}__${p.behavior || ''}__${p.tp || ''}__${p.sl || ''}`).join('||') + '___SUM___' + summaryData.map(s => (s.text || '').substring(0, 80)).join('||');
        const lastSig = localStorage.getItem(storageKey + '_sig');
        const planChanged = (planSig !== lastSig);

        const clearedSig = localStorage.getItem(storageKey + '_cleared_sig');
        let isExplicitlyCleared = (localStorage.getItem(storageKey + '_cleared') === 'true');

        if (isExplicitlyCleared && (!clearedSig || clearedSig !== planSig)) {
            // A brand-new Ad-Hoc AI run / briefing has arrived on the server!
            localStorage.removeItem(storageKey + '_cleared');
            localStorage.removeItem(storageKey + '_cleared_sig');
            isExplicitlyCleared = false;
            clearedSummaries[window.currentActiveAsset || 'NIFTY'] = false;
        } else if (isExplicitlyCleared && !isManualSync) {
            clearedSummaries[window.currentActiveAsset || 'NIFTY'] = true;
        } else if (isManualSync) {
            localStorage.removeItem(storageKey + '_cleared');
            localStorage.removeItem(storageKey + '_cleared_sig');
            isExplicitlyCleared = false;
            clearedSummaries[window.currentActiveAsset || 'NIFTY'] = false;
        }

        const shouldSyncFromPlan = (forceSync && (!isExplicitlyCleared || isManualSync)) || (!isExplicitlyCleared && (assetMismatch || loaded.length === 0 || planChanged || (allWereBT && planLevels.some(p => (p.source || '').toUpperCase() !== 'BT'))));

        const finalLevels = [];
        const seenSignatures = new Set();

        const isAiAsset = (isGold || isBtc || isSp500 || isEurUsd);

        if (shouldSyncFromPlan && planLevels.length > 0) {
            localStorage.setItem(storageKey + '_sig', planSig);
            planLevels.forEach((lvl, idx) => {
                const src = getCanonicalLevelTag(lvl, window.currentActiveAsset);
                const pr = lvl.price || lvl.rawPrice || '';
                const beh = lvl.behavior || '';
                const cleanBeh = beh.replace(/\[\d{1,2}:\d{2}\]/g, '').trim();
                const sig = (pr + '__' + cleanBeh).toLowerCase();
                
                if (seenSignatures.has(sig)) return;
                seenSignatures.add(sig);

                const restoredStatus = userStatusMap[sig] || lvl.status || 'na';
                finalLevels.push({
                    id: 'lvl-plan-' + idx + '-' + src.toLowerCase().replace(/\s+/g, '-'),
                    source: src,
                    price: pr,
                    bias: lvl.bias || 'neutral',
                    behavior: beh,
                    tp: lvl.tp || '',
                    sl: lvl.sl || '',
                    status: restoredStatus
                });
            });

            // Preserve any user-added custom levels (marked as manual or uploaded)
            loaded.forEach((l, idx) => {
                const pr = l.rawPrice || l.price || '';
                const beh = l.behavior || '';
                const sig = (pr + '__' + beh).trim().toLowerCase();
                if (!seenSignatures.has(sig) && l.id && (l.id.startsWith('lvl-manual-') || l.id.startsWith('lvl-upload-'))) {
                    seenSignatures.add(sig);
                    finalLevels.push({
                        id: l.id,
                        source: (l.id && (l.id.startsWith('lvl-manual-') || l.id.startsWith('lvl-upload-'))) ? (l.source || 'CUSTOM').toUpperCase() : getCanonicalLevelTag(l, window.currentActiveAsset),
                        price: pr,
                        bias: l.bias || 'neutral',
                        behavior: beh,
                        tp: l.tp || '',
                        sl: l.sl || '',
                        status: l.status || 'na'
                    });
                }
            });
        } else if (loaded.length > 0) {
            loaded.forEach((l, idx) => {
                const src = getCanonicalLevelTag(l, window.currentActiveAsset);
                finalLevels.push({
                    id: l.id || ('lvl-' + idx),
                    source: src,
                    price: l.rawPrice || l.price || '',
                    bias: l.bias || 'neutral',
                    behavior: l.behavior || '',
                    tp: l.tp || '',
                    sl: l.sl || '',
                    status: l.status || 'na'
                });
            });
        }

        // Reset list DOM and internal array
        allLevels = [];
        const list = document.getElementById('levels-list');
        if (list) {
            list.innerHTML = `<div class="empty-state-levels" id="levels-empty-state" style="display:none;">No levels mapped yet. Add a level above to build your trade plan.</div>`;
        }

        finalLevels.forEach(lvl => {
            injectLevelCard(
                lvl.id,
                lvl.price,
                lvl.bias,
                lvl.behavior,
                lvl.tp,
                lvl.sl,
                lvl.source,
                lvl.status,
                false
            );
        });

        saveLevelsData();
        renderSummary(options);
        renderChart();
        renderTvChart();
        renderScorecard();
        updateSourceFilterOptions();
        applySourceFilter();
        runSilentLiveEvaluation();
    }

    function formatCompactPaneHeader(firstLine, activeAsset, rawText = '') {
        if (!firstLine && !rawText) return 'Summary Entry';

        const fullText = (firstLine + '\n' + (rawText || '')).trim();

        // Extract Spot Price: matches "Spot: X" or "Spot X" or "$X" or "trading at X"
        let spot = '';
        const spotMatch = fullText.match(/(?:Spot:\s*\$?|trading at\s*\$?)([0-9.,]+)/i);
        if (spotMatch) {
            spot = spotMatch[1];
        }

        // Extract Time & Date: matches "(08:36 AM IST - Aug 31, 2026 ...)"
        let timeDate = '';
        const timeMatch = fullText.match(/(\d{1,2}:\d{2}\s*(?:AM|PM))\s*(?:IST)?\s*-\s*([A-Za-z]{3}\s+\d{1,2})(?:,\s*\d{4})?/i);
        if (timeMatch) {
            const timeStr = timeMatch[1].replace(/\s+/, ''); // 08:36AM
            const dateStr = timeMatch[2]; // Aug 31
            timeDate = `${timeStr} ,${dateStr}`;
        } else {
            const dateOnlyMatch = fullText.match(/([A-Za-z]{3}\s+\d{1,2})/);
            if (dateOnlyMatch) timeDate = dateOnlyMatch[1];
        }

        // Extract Trigger: matches "Trigger: X" (strip extra parenthetical math like ($16.60 >= $15.00) and redundant leading timestamps)
        let trigger = '';
        const triggerMatch = fullText.match(/Trigger:\s*([^)\n]+)/i);
        if (triggerMatch) {
            let trgRaw = triggerMatch[1].replace(/\(\$.*?\)/, '').replace(/:$/, '').trim();
            trgRaw = trgRaw.replace(/^\d{1,2}:\d{2}\s*(?:AM|PM)?\s*(?:IST)?\s*/i, '').trim();
            if (/adhoc|ad-hoc|manual/i.test(trgRaw)) {
                trgRaw = 'Ad-Hoc Run';
            }
            trigger = trgRaw;
        } else if (/Tactical Briefing|Pure AI|Watchdog/i.test(fullText)) {
            if (/Watchdog/i.test(fullText)) trigger = '15m Watchdog';
            else if (/Tactical Briefing|Pure AI/i.test(fullText)) trigger = 'Pure AI Briefing';
        }

        // Determine clean asset label
        let asset = 'Market';
        const textLower = fullText.toLowerCase();
        
        // Prioritize explicit activeAsset parameter if provided
        if (activeAsset === 'GOLD') asset = 'Gold';
        else if (activeAsset === 'NIFTY') asset = 'Nifty';
        else if (activeAsset === 'SENSEX') asset = 'Sensex';
        else if (activeAsset === 'BTC') asset = 'BTC';
        else if (activeAsset === 'SP500') asset = 'S&P 500';
        else if (activeAsset === 'EURUSD') asset = 'EUR/USD';
        // Fallback to text matching
        else if (textLower.includes('sensex')) asset = 'Sensex';
        else if (textLower.includes('nifty')) asset = 'Nifty';
        else if (textLower.includes('gold')) asset = 'Gold';
        else if (textLower.includes('btc') || textLower.includes('bitcoin')) asset = 'BTC';
        else if (textLower.includes('s&p') || textLower.includes('sp500')) asset = 'S&P 500';
        else if (textLower.includes('eurusd') || textLower.includes('eur/usd')) asset = 'EUR/USD';

        // Assemble compact pane header: "[Time, Date] : [Trigger Reason] : [Level / Spot]"
        const parts = [];
        if (timeDate) parts.push(timeDate);
        if (trigger) parts.push(trigger);
        if (spot) parts.push(spot);

        if (parts.length > 0) {
            return parts.join(' : ');
        }

        // Fallback if parsing didn't match structured format
        const cleanFirstLine = firstLine.replace(/^=+/, '').trim();
        return cleanFirstLine.length > 65 ? cleanFirstLine.substring(0, 62) + '...' : (cleanFirstLine || 'Summary Entry');
    }

    function stripHeaderLineFromBody(rawText) {
        if (!rawText) return '';
        const lines = rawText.split('\n');
        // Check if first line looks like a summary header (contains "Tactical", "Briefing", "Update", or "Spot:")
        if (lines.length > 1 && /(Tactical|Briefing|Update|Spot:)/i.test(lines[0])) {
            // Strip first line and any immediate blank lines below it
            let contentLines = lines.slice(1);
            while (contentLines.length > 0 && contentLines[0].trim() === '') {
                contentLines.shift();
            }
            return contentLines.join('\n');
        }
        return rawText;
    }

    function escapeHtml(str) {
        return (str || '').replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    function formatInlineHighlights(text) {
        if (!text) return '';
        let safe = escapeHtml(text);
        safe = safe.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        safe = safe.replace(/(\$?\b\d{1,2},?\d{3}(?:\.\d+)?\b)/g, '<span style="color: #fb923c; font-weight: 700; font-family: \'JetBrains Mono\', monospace;">$1</span>');
        safe = safe.replace(/\b(LONG|CE|BUY|Bullish|Demand|BSL)\b/g, '<span class="badge-buy">$1</span>');
        safe = safe.replace(/\b(SHORT|PE|SELL|Bearish|Supply|SSL)\b/g, '<span class="badge-sell">$1</span>');
        return safe;
    }

    function buildHtmlTableFromMarkdownRows(rows) {
        if (rows.length === 0) return '';
        let tableHtml = '<div class="levels-summary-table-wrap"><table class="levels-summary-table">';
        rows.forEach((rowStr, idx) => {
            const cells = rowStr.split('|').slice(1, -1).map(c => c.trim());
            if (idx === 0) {
                tableHtml += '<thead><tr>';
                cells.forEach(c => { tableHtml += `<th>${escapeHtml(c)}</th>`; });
                tableHtml += '</tr></thead><tbody>';
            } else {
                tableHtml += '<tr>';
                cells.forEach(c => { tableHtml += `<td>${formatInlineHighlights(c)}</td>`; });
                tableHtml += '</tr>';
            }
        });
        tableHtml += '</tbody></table></div>';
        return tableHtml;
    }

    function parseMarkdownTablesToHtml(text) {
        const lines = text.split('\n');
        let html = '';
        let inTable = false;
        let tableRows = [];

        lines.forEach(line => {
            const trimmed = line.trim();
            if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
                if (trimmed.replace(/[\s|:-]/g, '') === '') return;
                tableRows.push(trimmed);
                inTable = true;
            } else {
                if (inTable && tableRows.length > 0) {
                    html += buildHtmlTableFromMarkdownRows(tableRows);
                    tableRows = [];
                    inTable = false;
                }
                if (trimmed) {
                    if (/^\d+\./.test(trimmed) || /^[#🔍🎯📊📍📌⚠️⚡🚀]/.test(trimmed)) {
                        html += `<div class="summary-table-title">${formatInlineHighlights(trimmed)}</div>`;
                    } else {
                        html += `<p style="margin: 0.4rem 0; line-height: 1.5; color: var(--text-dim);">${formatInlineHighlights(trimmed)}</p>`;
                    }
                }
            }
        });

        if (tableRows.length > 0) {
            html += buildHtmlTableFromMarkdownRows(tableRows);
        }

        return html;
    }

    function renderSummaryTableContent(rawText) {
        if (!rawText) return '';
        let bodyText = stripHeaderLineFromBody(rawText);
        // Strip developer deployment / repository sync footers from bodyText upfront
        bodyText = bodyText.replace(/\n*###?\s*[📦🛠️]?\s*(?:Integration|Repository Sync|Execution & Deployment|Deployment Status)[\s\S]*$/i, '').trim();

        // Split text by numbered section headers (e.g., 1. Market Structure..., 2. SMC...)
        const sectionHeaderRegex = /^\s*(?:#{1,6}\s*)?(\d+\.\s*[^:\n]+:?)/gm;
        const matches = [...bodyText.matchAll(sectionHeaderRegex)];

        if (matches.length === 0) {
            if (bodyText.includes('|') && bodyText.includes('---')) {
                return parseMarkdownTablesToHtml(bodyText);
            }
            let safeText = escapeHtml(bodyText);
            let formattedText = safeText.replace(/\b(\$?\d{1,2},?\d{3}(?:\.\d+)?)\b/g, '<span style="color: #fb923c; font-weight: 700; font-family: \'JetBrains Mono\', monospace;">$1</span>');
            formattedText = formattedText.replace(/\b(Longs?|Buy|Buyers?|Buying|Support|Demand|BSL|CE)\b/gi, '<span style="color: #10b981; font-weight: 700;">$&</span>');
            formattedText = formattedText.replace(/\b(Shorts?|Sell|Sellers?|Selling|Resistance|Supply|SSL|PE)\b/gi, '<span style="color: #f43f5e; font-weight: 700;">$&</span>');
            formattedText = formattedText.replace(/\b(FVGs?|Fair Value Gaps?|Order Blocks?|OBs?|Liquidity|CHoCH|BOS)\b/gi, '<span style="color: #a855f7; font-weight: 700;">$&</span>');
            formattedText = formattedText.replace(/\n/g, '<br>');
            formattedText = formattedText.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
            return formattedText;
        }

        let html = '';

        // Check if there is preamble text before section 1 (e.g. Assumptions, Daily Market Bias & Outlook block)
        if (matches.length > 0 && matches[0].index > 0) {
            const preamble = bodyText.substring(0, matches[0].index).trim();
            if (preamble && preamble.length > 5) {
                // Separate ASSUMPTIONS block if present
                let assumptionsHtml = '';
                let remainingPreamble = preamble;

                const assumptionsMatch = remainingPreamble.match(/>\s*⚠️\s*ASSUMPTIONS[\s\S]*?(?=\n\s*---\s*\n|\n\s*#|\n\s*={5,}|\Z)/i);
                if (assumptionsMatch) {
                    const rawAssump = assumptionsMatch[0].replace(/^>\s*/gm, '').trim();
                    assumptionsHtml = `<div style="background: rgba(251, 191, 36, 0.08); border-left: 3px solid #f59e0b; padding: 0.75rem 1rem; border-radius: 6px; margin-bottom: 0.75rem; font-size: 0.84rem; line-height: 1.6; color: #fde68a; white-space: pre-line;">${formatInlineHighlights(rawAssump)}</div>`;
                    remainingPreamble = remainingPreamble.replace(assumptionsMatch[0], '').trim();
                }

                // Strip horizontal dividers and top title lines like '# 🪙 Gold...' from remaining preamble
                const cleanPreambleLines = remainingPreamble.split('\n').filter(line => {
                    const l = line.trim();
                    if (/^[=─-]{3,}$/.test(l)) return false;
                    if (/^#+\s*.*(?:Briefing|Tactical Update|Predictions)/i.test(l)) return false;
                    if (/^#+\s*[🪙🎯📍]/.test(l)) return false;
                    return true;
                });
                const cleanPreamble = cleanPreambleLines.join('\n').trim();

                if (assumptionsHtml || cleanPreamble) {
                    html += `<div class="summary-table-section">`;
                    if (assumptionsHtml) {
                        html += assumptionsHtml;
                    }
                    if (cleanPreamble) {
                        html += `<div class="summary-table-title">🎯 Daily Market Bias & Outlook</div>`;
                        html += `<div style="background: rgba(168, 85, 247, 0.08); border: 1px solid rgba(168, 85, 247, 0.3); padding: 0.85rem; border-radius: 8px; margin-bottom: 0.75rem; font-size: 0.88rem; line-height: 1.6; color: var(--text-main); white-space: pre-line;">${formatInlineHighlights(cleanPreamble)}</div>`;
                    }
                    html += `</div>`;
                }
            }
        }

        matches.forEach((match, idx) => {
            const headerTitle = match[1].trim();
            const startIdx = match.index + match[0].length;
            const endIdx = (idx < matches.length - 1) ? matches[idx + 1].index : bodyText.length;
            let sectionContent = bodyText.substring(startIdx, endIdx).trim();

            const titleLower = headerTitle.toLowerCase();

            // 1. FILTER OUT DEVELOPER DEPLOYMENT / REPO SYNC SECTIONS
            if (/integration|repository sync|deployment|trading journal|mentorship|playbook maintenance|sync summary|sync status/i.test(titleLower)) {
                return;
            }

            // Strip trailing horizontal rules
            sectionContent = sectionContent.replace(/\n*[-*=_]{3,}\s*$/g, '').trim();

            html += `<div class="summary-table-section">`;

            if (titleLower.includes('market structure') || titleLower.includes('global macro') || titleLower.includes('bias') || titleLower.includes('synthesis')) {
                html += `<div class="summary-table-title">📌 ${escapeHtml(headerTitle)}</div>`;
                html += `<div style="background: rgba(0,0,0,0.25); border: 1px solid var(--border); padding: 0.85rem; border-radius: 8px; margin-bottom: 0.75rem; font-size: 0.88rem; line-height: 1.6; white-space: pre-line;">${formatInlineHighlights(sectionContent)}</div>`;
            } else if (titleLower.includes('smc') || titleLower.includes('confluence') || titleLower.includes('liquidity')) {
                html += `<div class="summary-table-title">🎯 ${escapeHtml(headerTitle)}</div>`;
                if (sectionContent.includes('|') && sectionContent.includes('---')) {
                    html += parseMarkdownTablesToHtml(sectionContent);
                } else {
                    const lines = sectionContent.split('\n').filter(l => /^[-*]\s+/.test(l.trim()) && !/^[-*]{3,}$/.test(l.trim()));
                    if (lines.length > 0) {
                        html += `<div class="levels-summary-table-wrap"><table class="levels-summary-table"><thead><tr><th>Zone / Structure Type</th><th>Confluence Details & Price Levels</th></tr></thead><tbody>`;
                        lines.forEach(line => {
                            const cleanLine = line.trim().replace(/^[-*]\s+/, '').trim();
                            const colonIdx = cleanLine.indexOf(':');
                            if (colonIdx !== -1) {
                                const type = cleanLine.substring(0, colonIdx).trim().replace(/\*\*/g, '');
                                const details = cleanLine.substring(colonIdx + 1).trim();
                                if (!details) {
                                    html += `<tr><td colspan="2" style="font-weight: 700; color: #64748b; background: rgba(30, 41, 59, 0.4); text-transform: uppercase; font-size: 0.75rem; letter-spacing: 0.5px;">${escapeHtml(type)}</td></tr>`;
                                } else {
                                    html += `<tr><td style="font-weight: 700; color: var(--accent); min-width: 110px; max-width: 200px; word-break: break-word;">${escapeHtml(type)}</td><td>${formatInlineHighlights(details)}</td></tr>`;
                                }
                            } else {
                                html += `<tr><td colspan="2" style="font-weight: 700; color: #64748b; background: rgba(30, 41, 59, 0.4); text-transform: uppercase; font-size: 0.75rem; letter-spacing: 0.5px;">${escapeHtml(cleanLine)}</td></tr>`;
                            }
                        });
                        html += `</tbody></table></div>`;
                    } else {
                        html += `<div style="padding: 0.5rem; font-size: 0.85rem; white-space: pre-line; line-height: 1.6;">${formatInlineHighlights(sectionContent)}</div>`;
                    }
                }
            } else if (titleLower.includes('chop') || titleLower.includes('no-trade')) {
                html += `<div class="summary-table-title">⚠️ ${escapeHtml(headerTitle)}</div>`;
                html += `<div style="background: rgba(251, 191, 36, 0.08); border: 1px solid rgba(251, 191, 36, 0.3); padding: 0.75rem; border-radius: 8px; font-size: 0.85rem; line-height: 1.6; color: #fde68a; margin-bottom: 0.75rem; white-space: pre-line;">${formatInlineHighlights(sectionContent)}</div>`;
            } else if (titleLower.includes('momentum') || titleLower.includes('explosive') || titleLower.includes('breakout')) {
                html += `<div class="summary-table-title">⚡ ${escapeHtml(headerTitle)}</div>`;
                if (sectionContent.includes('|') && sectionContent.includes('---')) {
                    html += parseMarkdownTablesToHtml(sectionContent);
                } else {
                    const lines = sectionContent.split('\n').filter(l => /^[-*]\s+/.test(l.trim()) && !/^[-*]{3,}$/.test(l.trim()));
                    if (lines.length > 0) {
                        html += `<div class="levels-summary-table-wrap"><table class="levels-summary-table"><thead><tr><th>Scenario Type</th><th>Trigger Condition & Target Expansion</th></tr></thead><tbody>`;
                        lines.forEach(line => {
                            const cleanLine = line.trim().replace(/^[-*]\s+/, '').trim();
                            let type = '';
                            let details = '';

                            if (cleanLine.startsWith('[') && cleanLine.includes(']')) {
                                type = cleanLine.substring(1, cleanLine.indexOf(']')).trim();
                                details = cleanLine.substring(cleanLine.indexOf(']') + 1).replace(/^[:\s-]+/, '').trim();
                            } else {
                                const colonIdx = cleanLine.indexOf(':');
                                if (colonIdx !== -1) {
                                    type = cleanLine.substring(0, colonIdx).trim().replace(/\*\*/g, '');
                                    details = cleanLine.substring(colonIdx + 1).trim();
                                } else {
                                    details = cleanLine;
                                }
                            }

                            if (type) {
                                const isBull = /upside|short-covering|squeeze|bullish|buy/i.test(type);
                                const isBear = /downside|long-liquidation|cascade|bearish|sell|breakdown/i.test(type);
                                const badgeClass = isBull ? 'badge-buy' : (isBear ? 'badge-sell' : '');
                                html += `<tr><td style="font-weight: 700; min-width: 110px; max-width: 180px; word-break: break-word;"><span class="${badgeClass}">${escapeHtml(type)}</span></td><td>${formatInlineHighlights(details)}</td></tr>`;
                            } else {
                                html += `<tr><td colspan="2" style="font-weight: 700; color: #64748b; background: rgba(30, 41, 59, 0.4); text-transform: uppercase; font-size: 0.75rem; letter-spacing: 0.5px;">${formatInlineHighlights(details)}</td></tr>`;
                            }
                        });
                        html += `</tbody></table></div>`;
                    } else {
                        html += `<div style="padding: 0.5rem; font-size: 0.85rem; white-space: pre-line; line-height: 1.6;">${formatInlineHighlights(sectionContent)}</div>`;
                    }
                }
            } else if (titleLower.includes('action plan') || titleLower.includes('triggers') || titleLower.includes('setup')) {
                html += `<div class="summary-table-title">🚀 ${escapeHtml(headerTitle)}</div>`;
                if (sectionContent.includes('|') && sectionContent.includes('---')) {
                    html += parseMarkdownTablesToHtml(sectionContent);
                } else {
                    const lines = sectionContent.split('\n').filter(l => /^[-*]\s+/.test(l.trim()) && !/^[-*]{3,}$/.test(l.trim()));
                    if (lines.length > 0) {
                        html += `<div class="levels-summary-table-wrap"><table class="levels-summary-table"><thead><tr><th>Trade Setup</th><th>Dir</th><th>Entry Trigger Condition</th><th>Take Profit (TP)</th><th>Stop Loss (SL)</th></tr></thead><tbody>`;
                        lines.forEach(line => {
                            const cleanLine = line.trim().replace(/^[-*]\s+/, '').trim();
                            let setupName = cleanLine;
                            let dir = 'NEUTRAL';
                            let entry = cleanLine;
                            
                            let textWithoutTpSl = cleanLine;
                            const stripMatch = cleanLine.match(/(?:\|\s*\*\*)?(?:TP:|SL:)/i);
                            if (stripMatch) {
                                textWithoutTpSl = cleanLine.substring(0, stripMatch.index).trim();
                                textWithoutTpSl = textWithoutTpSl.replace(/[|.-]\s*$/, '').trim();
                            }

                            let tp = '-';
                            let sl = '-';

                            const tpMatch = cleanLine.match(/TP:\s*\*?\*?\s*(.*?)(?=(?:\|\s*\*?\*?\s*)?SL:|\.\s*SL:|\s*SL:|$)/i);
                            if (tpMatch) tp = tpMatch[1].replace(/\*+/g, '').replace(/\.$/, '').trim();

                            const slMatch = cleanLine.match(/SL:\s*\*?\*?\s*(.*?)(?=(?:\|\s*\*?\*?\s*)?TP:|\.\s*TP:|\s*TP:|$)/i);
                            if (slMatch) sl = slMatch[1].replace(/\*+/g, '').replace(/\.$/, '').trim();

                            if (textWithoutTpSl.startsWith('[') && textWithoutTpSl.includes(']')) {
                                setupName = textWithoutTpSl.substring(1, textWithoutTpSl.indexOf(']')).trim();
                                entry = textWithoutTpSl.substring(textWithoutTpSl.indexOf(']') + 1).replace(/^[:\s-]+/, '').trim();
                            } else {
                                const colonIdx = textWithoutTpSl.indexOf(':');
                                if (colonIdx !== -1) {
                                    setupName = textWithoutTpSl.substring(0, colonIdx).trim().replace(/\*\*/g, '');
                                    entry = textWithoutTpSl.substring(colonIdx + 1).trim();
                                } else {
                                    entry = '';
                                }
                            }

                            if (/BUY|Long|CE/i.test(setupName)) dir = 'BUY';
                            else if (/SELL|Short|PE/i.test(setupName)) dir = 'SELL';

                            const badgeClass = dir === 'BUY' ? 'badge-buy' : (dir === 'SELL' ? 'badge-sell' : 'badge-neutral');

                            if (!entry && tp === '-' && sl === '-') {
                                html += `<tr><td colspan="5" style="font-weight: 700; color: #64748b; background: rgba(30, 41, 59, 0.4); text-transform: uppercase; font-size: 0.75rem; letter-spacing: 0.5px;">${escapeHtml(setupName)}</td></tr>`;
                            } else {
                                let nakedSl = sl;
                                let spreadInfo = '';
                                if (sl.includes('💡')) {
                                    const idx = sl.indexOf('💡');
                                    nakedSl = sl.substring(0, idx).replace(/[|\s]+$/, '').trim();
                                    spreadInfo = sl.substring(idx).trim();
                                } else if (sl.includes('|')) {
                                    const idx = sl.indexOf('|');
                                    nakedSl = sl.substring(0, idx).trim();
                                    spreadInfo = sl.substring(idx + 1).trim();
                                }

                                html += `<tr>`;
                                html += `<td style="font-weight: 700; font-size: 0.82rem; min-width: 90px; max-width: 140px; word-break: break-word; vertical-align: top; ${(!entry || entry.trim() === '') ? 'color: #64748b;' : ''}">${escapeHtml(setupName)}</td>`;
                                html += `<td style="vertical-align: top;"><span class="${badgeClass}">${dir}</span></td>`;
                                html += `<td style="min-width: 260px; max-width: 420px; white-space: normal; vertical-align: top; line-height: 1.45;">${formatInlineHighlights(entry)}</td>`;
                                html += `<td style="font-family: 'JetBrains Mono', monospace; font-weight: 700; color: #10b981; white-space: nowrap; vertical-align: top;">${formatInlineHighlights(tp)}</td>`;
                                
                                html += `<td style="min-width: 260px; max-width: 420px; white-space: normal; vertical-align: top;">`;
                                html += `<div style="font-family: 'JetBrains Mono', monospace; font-weight: 700; color: #f43f5e;">${formatInlineHighlights(nakedSl)}</div>`;
                                if (spreadInfo) {
                                    html += `<div style="background: rgba(16, 185, 129, 0.08); border-left: 3px solid #10b981; padding: 6px 10px; border-radius: 6px; margin-top: 6px; font-size: 0.78rem; line-height: 1.45; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-weight: 400; color: #e2e8f0;">${formatInlineHighlights(spreadInfo)}</div>`;
                                }
                                html += `</td>`;
                                html += `</tr>`;
                            }
                        });
                        html += `</tbody></table></div>`;
                    } else {
                        html += `<div style="padding: 0.5rem; font-size: 0.85rem; white-space: pre-line; line-height: 1.6;">${formatInlineHighlights(sectionContent)}</div>`;
                    }
                }
            } else {
                html += `<div class="summary-table-title">${escapeHtml(headerTitle)}</div>`;
                if (sectionContent.includes('|') && sectionContent.includes('---')) {
                    html += parseMarkdownTablesToHtml(sectionContent);
                } else {
                    html += `<div style="padding: 0.5rem 0; font-size: 0.88rem; line-height: 1.6; white-space: pre-line;">${formatInlineHighlights(sectionContent)}</div>`;
                }
            }

            html += `</div>`;
        });

        return html;
    }

    function renderSummary(options = {}) {
        const summaryPanel = document.getElementById('levels-summary-panel');
        const summaryBody = document.getElementById('levels-summary-body');
        if (!summaryPanel || !summaryBody) {
            updateAssetTabBadges(options);
            return;
        }

        const activeAsset = window.currentActiveAsset || 'NIFTY';
        if (clearedSummaries[activeAsset]) {
            summaryPanel.style.display = 'none';
            summaryBody.innerHTML = '';
            updateAssetTabBadges(options);
            return;
        }

        const isSensex = (activeAsset === 'SENSEX');
        const isGold = (activeAsset === 'GOLD');
        const isBtc = (activeAsset === 'BTC');
        const isSp500 = (activeAsset === 'SP500');
        const isEurUsd = (activeAsset === 'EURUSD');
        const summaryData = isSensex ? (window.sensexDailyPlanSummary || []) : (isEurUsd ? (window.eurusdDailyPlanSummary || []) : (isSp500 ? (window.sp500DailyPlanSummary || []) : (isBtc ? (window.btcDailyPlanSummary || []) : (isGold ? (window.goldDailyPlanSummary || []) : (window.dailyPlanSummary || [])))));
        if (!Array.isArray(summaryData) || summaryData.length === 0) {
            summaryPanel.style.display = 'none';
            updateAssetTabBadges(options);
            return;
        }

        summaryPanel.style.display = 'block';
        summaryBody.innerHTML = '';
        
        // Parse timestamp for proper sorting (prefers explicit ISO timestamp if present)
        const parseHeaderTime = (item) => {
            if (!item) return 0;
            if (item.timestamp) {
                const parsedIso = new Date(item.timestamp).getTime();
                if (!isNaN(parsedIso) && parsedIso > 0) return parsedIso;
            }
            const text = item.text || '';
            const timeMatch = text.match(/(\d{1,2}:\d{2}\s*(?:AM|PM))\s*(?:IST)?\s*-\s*([A-Za-z]{3}\s+\d{1,2})(?:,\s*(\d{4}))?/i);
            if (timeMatch) {
                let timeStr = timeMatch[1];
                let dateStr = timeMatch[2];
                let yearStr = timeMatch[3] || new Date().getFullYear();
                return new Date(`${dateStr} ${yearStr} ${timeStr}`).getTime() || 0;
            }
            const isoMatch = text.match(/(\d{4})-(\d{2})-(\d{2})/);
            if (isoMatch) {
                const timeOnlyMatch = text.match(/(\d{1,2}:\d{2}\s*(?:AM|PM))/i);
                const timeStr = timeOnlyMatch ? timeOnlyMatch[1] : '12:00 PM';
                return new Date(`${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]} ${timeStr}`).getTime() || 0;
            }
            const fallbackMatch = text.match(/\[(\d{1,2}):(\d{2})\]/);
            if (fallbackMatch) {
                const d = new Date();
                d.setHours(parseInt(fallbackMatch[1], 10), parseInt(fallbackMatch[2], 10), 0, 0);
                return d.getTime();
            }
            return 0;
        };

        // Sort summaries newest first based on their timestamps
        const sortedSummaryData = [...summaryData].sort((a, b) => {
            return parseHeaderTime(b) - parseHeaderTime(a);
        });

        sortedSummaryData.forEach((item, index) => {
            const isLatest = (index === 0);
            
            const card = document.createElement('div');
            card.className = `summary-item-card ${isLatest ? 'is-latest' : ''}`;
            
            const header = document.createElement('div');
            header.className = 'summary-item-header';
            
            const headerLeft = document.createElement('div');
            headerLeft.className = 'summary-item-header-left';
            
            const rawText = item.text || '';
            const firstLine = rawText.split('\n')[0].replace(/:$/, '').trim();
            let compactPaneTitle = '';
            if (item.spot && item.timeDisplay && item.trigger) {
                compactPaneTitle = `${item.timeDisplay.replace(/\s*,\s*/, ' ,')} : ${item.trigger} : ${item.spot}`;
            } else {
                compactPaneTitle = formatCompactPaneHeader(firstLine, window.currentActiveAsset, rawText);
            }
            
            const titleEl = document.createElement('span');
            titleEl.className = 'summary-item-title';
            titleEl.innerText = compactPaneTitle || (item.source ? `${item.source} Plan` : 'Summary Entry');
            titleEl.title = firstLine;
            headerLeft.appendChild(titleEl);

            if (isLatest) {
                const latestBadge = document.createElement('span');
                latestBadge.className = 'summary-latest-pill';
                latestBadge.innerText = 'LATEST';
                headerLeft.appendChild(latestBadge);
            }
            
            const toggleIcon = document.createElement('span');
            toggleIcon.className = 'summary-item-toggle';
            toggleIcon.innerText = isLatest ? '▼' : '▶';
            
            header.appendChild(headerLeft);
            header.appendChild(toggleIcon);
            
            const content = document.createElement('div');
            content.className = 'summary-item-body';
            
            content.innerHTML = renderSummaryTableContent(rawText);
            content.style.display = isLatest ? 'block' : 'none';
            
            header.addEventListener('click', () => {
                const isHidden = content.style.display === 'none';
                content.style.display = isHidden ? 'block' : 'none';
                toggleIcon.innerText = isHidden ? '▼' : '▶';
            });
            
            card.appendChild(header);
            card.appendChild(content);
            summaryBody.appendChild(card);
        });

        updateAssetTabBadges(options);
    }

    function getAssetDataSignature(assetKey) {
        const isSensex = (assetKey === 'SENSEX');
        const isGold = (assetKey === 'GOLD');
        const isBtc = (assetKey === 'BTC');
        const isSp500 = (assetKey === 'SP500');
        const isEurUsd = (assetKey === 'EURUSD');

        const planLevelsSource = isSensex ? window.sensexDailyPlanData : (isEurUsd ? window.eurusdDailyPlanData : (isSp500 ? window.sp500DailyPlanData : (isBtc ? window.btcDailyPlanData : (isGold ? window.goldDailyPlanData : window.dailyPlanData))));
        const summarySource = isSensex ? window.sensexDailyPlanSummary : (isEurUsd ? window.eurusdDailyPlanSummary : (isSp500 ? window.sp500DailyPlanSummary : (isBtc ? window.btcDailyPlanSummary : (isGold ? window.goldDailyPlanSummary : window.dailyPlanSummary))));

        return JSON.stringify({
            levels: planLevelsSource || [],
            summary: summarySource || []
        });
    }

    let audioCtx = null;
    function playMarketBellSound() {
        try {
            if (!audioCtx) {
                audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            }
            if (audioCtx.state === 'suspended') {
                audioCtx.resume();
            }
            
            const playSingleBell = (delay) => {
                const freqs = [400, 520, 600, 800, 1000];
                const now = audioCtx.currentTime + delay;
                
                freqs.forEach((freq, i) => {
                    const osc = audioCtx.createOscillator();
                    const gain = audioCtx.createGain();
                    osc.connect(gain);
                    gain.connect(audioCtx.destination);
                    
                    osc.type = 'triangle';
                    osc.frequency.value = freq + (Math.random() * 10 - 5);
                    
                    gain.gain.setValueAtTime(0, now);
                    gain.gain.linearRampToValueAtTime(0.08 / freqs.length, now + 0.01);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2 - (i * 0.15));
                    
                    osc.start(now);
                    osc.stop(now + 1.2);
                });
            };

            playSingleBell(0);
            playSingleBell(1.0); // Play second time 1 second later
        } catch (e) {
            console.error("Audio playback failed", e);
        }
    }

    function dispatchSummaryPushNotification(assetKey, currentSig, latestSummary) {
        if (localStorage.getItem('settings_summary_notifs') === 'false') return;
        if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;

        const isSensex = (assetKey === 'SENSEX');
        const isGold = (assetKey === 'GOLD');
        const isBtc = (assetKey === 'BTC');
        const isSp500 = (assetKey === 'SP500');
        const isEurUsd = (assetKey === 'EURUSD');

        if (!latestSummary) {
            const summarySource = isSensex ? window.sensexDailyPlanSummary : (isEurUsd ? window.eurusdDailyPlanSummary : (isSp500 ? window.sp500DailyPlanSummary : (isBtc ? window.btcDailyPlanSummary : (isGold ? window.goldDailyPlanSummary : window.dailyPlanSummary))));
            latestSummary = (summarySource && Array.isArray(summarySource) && summarySource.length > 0) ? summarySource[0] : null;
        }

        const notifSigKey = `levels_last_notified_sig_${assetKey}`;
        const notifIdKey = `levels_last_notified_id_${assetKey}`;
        const summaryId = latestSummary?.id || (latestSummary?.timestamp ? `${latestSummary.timestamp}_${latestSummary.spot || ''}` : null);

        // Strict deduplication check: do not notify again if already notified
        const lastNotifiedSig = localStorage.getItem(notifSigKey);
        const lastNotifiedId = localStorage.getItem(notifIdKey);
        if (lastNotifiedSig && currentSig && lastNotifiedSig === currentSig) return;
        if (summaryId && lastNotifiedId && lastNotifiedId === summaryId) return;

        // Check age of summary: do not dispatch push notification if summary is older than 3 hours
        if (latestSummary?.timestamp) {
            const summaryTime = new Date(latestSummary.timestamp).getTime();
            if (!isNaN(summaryTime) && (Date.now() - summaryTime > 3 * 60 * 60 * 1000)) {
                if (currentSig) localStorage.setItem(notifSigKey, currentSig);
                if (summaryId) localStorage.setItem(notifIdKey, summaryId);
                return;
            }
        }

        // Record as notified immediately before async dispatch
        if (currentSig) localStorage.setItem(notifSigKey, currentSig);
        if (summaryId) localStorage.setItem(notifIdKey, summaryId);

        const assetLabels = {
            'NIFTY': '📈 NIFTY 50',
            'SENSEX': '📊 SENSEX',
            'GOLD': '🪙 GOLD',
            'BTC': '₿ BITCOIN',
            'SP500': '🇺🇸 S&P 500',
            'EURUSD': '💶 EUR/USD'
        };

        const cleanAssetNames = {
            'NIFTY': 'Nifty',
            'SENSEX': 'Sensex',
            'GOLD': 'Gold',
            'BTC': 'BTC',
            'SP500': 'SP500',
            'EURUSD': 'EURUSD'
        };

        const assetLabel = assetLabels[assetKey] || assetKey;
        const assetClean = cleanAssetNames[assetKey] || assetKey;
        const nowStr = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
        let timeStr = latestSummary?.timeDisplay ? (latestSummary.timeDisplay.split(',')[0].trim?.() || latestSummary.timeDisplay.split(',')[0].trim()) : nowStr;
        if (/^\d:\d\d\s*(?:AM|PM)$/i.test(timeStr)) {
            timeStr = '0' + timeStr;
        }

        const title = `${assetLabel} — ${timeStr}`;
        const notifTagId = latestSummary?.id || (latestSummary?.timestamp ? latestSummary.timestamp.replace(/[^a-zA-Z0-9]/g, '_') : 'latest');
        const options = {
            body: `${timeStr} ${assetClean} Summary synced`,
            icon: './icons/icon-192.png',
            badge: './icons/icon-192.png',
            tag: `summary-push-${assetKey.toLowerCase()}-${notifTagId}`,
            vibrate: [200, 100, 200]
        };

        try {
            if (navigator.serviceWorker) {
                navigator.serviceWorker.getRegistration().then(reg => {
                    if (reg && typeof reg.showNotification === 'function') {
                        reg.showNotification(title, options);
                    } else {
                        new Notification(title, options);
                    }
                }).catch(() => {
                    new Notification(title, options);
                });
            } else {
                new Notification(title, options);
            }
        } catch (e) {
            console.error('Summary notification dispatch error:', e);
        }
    }

    function updateAssetTabBadges(options = {}) {
        const assets = [
            { key: 'NIFTY', btnId: 'btn-asset-nifty' },
            { key: 'SENSEX', btnId: 'btn-asset-sensex' },
            { key: 'GOLD', btnId: 'btn-asset-gold' },
            { key: 'BTC', btnId: 'btn-asset-btc' },
            { key: 'SP500', btnId: 'btn-asset-sp500' },
            { key: 'EURUSD', btnId: 'btn-asset-eurusd' }
        ];

        const currentActive = window.currentActiveAsset || 'NIFTY';
        const isLiveSync = (options && options.isLiveSync === true);

        assets.forEach(asset => {
            const btn = document.getElementById(asset.btnId);
            if (!btn) return;

            const currentSig = getAssetDataSignature(asset.key);
            const storageKey = `levels_last_seen_sig_${asset.key}`;
            const lastSeenSig = localStorage.getItem(storageKey);

            const notifSigKey = `levels_last_notified_sig_${asset.key}`;
            const notifIdKey = `levels_last_notified_id_${asset.key}`;
            const lastNotifiedSig = localStorage.getItem(notifSigKey);
            const lastNotifiedId = localStorage.getItem(notifIdKey);

            const isSensex = (asset.key === 'SENSEX');
            const isGold = (asset.key === 'GOLD');
            const isBtc = (asset.key === 'BTC');
            const isSp500 = (asset.key === 'SP500');
            const isEurUsd = (asset.key === 'EURUSD');
            const summarySource = isSensex ? window.sensexDailyPlanSummary : (isEurUsd ? window.eurusdDailyPlanSummary : (isSp500 ? window.sp500DailyPlanSummary : (isBtc ? window.btcDailyPlanSummary : (isGold ? window.goldDailyPlanSummary : window.dailyPlanSummary))));
            const latestSummary = (summarySource && Array.isArray(summarySource) && summarySource.length > 0) ? summarySource[0] : null;
            const summaryId = latestSummary?.id || (latestSummary?.timestamp ? `${latestSummary.timestamp}_${latestSummary.spot || ''}` : null);

            // On initial app boot, baseline existing state so opening the app never fires notifications
            if (isInitialLevelsLoad) {
                if (!lastNotifiedSig) {
                    localStorage.setItem(notifSigKey, currentSig);
                }
                if (summaryId && !lastNotifiedId) {
                    localStorage.setItem(notifIdKey, summaryId);
                }
            }

            if (asset.key === currentActive) {
                // Active tab: update signature immediately and clear unread badge
                localStorage.setItem(storageKey, currentSig);
                btn.classList.remove('btn-tab-updated');
                const dot = btn.querySelector('.unread-level-dot');
                if (dot) dot.remove();

                // Only notify if a genuine live sync arrived while user was on active tab
                if (isLiveSync && lastNotifiedSig !== currentSig && (!summaryId || lastNotifiedId !== summaryId)) {
                    playMarketBellSound();
                    dispatchSummaryPushNotification(asset.key, currentSig, latestSummary);
                }
            } else {
                if (lastSeenSig === null) {
                    // Initialize baseline signature on first app load if not set
                    localStorage.setItem(storageKey, currentSig);
                    btn.classList.remove('btn-tab-updated');
                    const dot = btn.querySelector('.unread-level-dot');
                    if (dot) dot.remove();
                } else if (lastSeenSig !== currentSig) {
                    // Inactive tab receives fresh data signature: show glow & dot
                    btn.classList.add('btn-tab-updated');
                    if (!btn.querySelector('.unread-level-dot')) {
                        const dot = document.createElement('span');
                        dot.className = 'unread-level-dot';
                        dot.title = 'New levels / summary updated';
                        btn.appendChild(dot);
                    }

                    // Only notify once when live background sync arrives, never on startup or re-opening
                    if (isLiveSync && lastNotifiedSig !== currentSig && (!summaryId || lastNotifiedId !== summaryId)) {
                        playMarketBellSound();
                        dispatchSummaryPushNotification(asset.key, currentSig, latestSummary);
                    }
                } else {
                    btn.classList.remove('btn-tab-updated');
                    const dot = btn.querySelector('.unread-level-dot');
                    if (dot) dot.remove();
                }
            }
        });
    }
    window.updateAssetTabBadges = updateAssetTabBadges;

    function saveLevelsData() {
        const isSensex = (window.currentActiveAsset === 'SENSEX');
        const isGold = (window.currentActiveAsset === 'GOLD');
        const isBtc = (window.currentActiveAsset === 'BTC');
        const isSp500 = (window.currentActiveAsset === 'SP500');
        const isEurUsd = (window.currentActiveAsset === 'EURUSD');
        const storageKey = isSensex ? 'sensexTradePlanData' : (isEurUsd ? 'eurusdTradePlanData' : (isSp500 ? 'sp500TradePlanData' : (isBtc ? 'btcTradePlanData' : (isGold ? 'goldTradePlanData' : 'dailyTradePlanData'))));
        localStorage.setItem(storageKey, JSON.stringify(allLevels));
    }

    // ===================== AUTOMATED REAL-TIME PLAN SYNC ===================== //
    let isAutoSyncingPlan = false;
    let lastPlanFetchTime = 0;

    async function autoSyncDailyPlan(force = false, notifyUser = false, isManual = false) {
        if (isAutoSyncingPlan) return false;
        const now = Date.now();
        if (!force && (now - lastPlanFetchTime < 15000)) return false;
        lastPlanFetchTime = now;
        isAutoSyncingPlan = true;

        try {
            const planFiles = [
                `./js/data/rr_config.js?t=${now}`,
                `./js/data/daily_plan.js?t=${now}`,
                `./js/data/nifty_daily_plan.js?t=${now}`,
                `./js/data/sensex_daily_plan.js?t=${now}`,
                `./js/data/gold_daily_plan.js?t=${now}`,
                `./js/data/btc_daily_plan.js?t=${now}`,
                `./js/data/sp500_daily_plan.js?t=${now}`,
                `./js/data/eurusd_daily_plan.js?t=${now}`
            ];

            const fetchOpts = {
                cache: 'no-store',
                headers: {
                    'Cache-Control': 'no-cache, no-store, must-revalidate',
                    'Pragma': 'no-cache'
                }
            };

            // Snapshot old signatures across all assets
            const oldSig = JSON.stringify({
                nifty: window.dailyPlanData || [],
                niftySummary: window.dailyPlanSummary || [],
                sensex: window.sensexDailyPlanData || [],
                sensexSummary: window.sensexDailyPlanSummary || [],
                gold: window.goldDailyPlanData || [],
                goldSummary: window.goldDailyPlanSummary || [],
                btc: window.btcDailyPlanData || [],
                btcSummary: window.btcDailyPlanSummary || [],
                sp500: window.sp500DailyPlanData || [],
                sp500Summary: window.sp500DailyPlanSummary || [],
                eurusd: window.eurusdDailyPlanData || [],
                eurusdSummary: window.eurusdDailyPlanSummary || []
            });

            // Execute scripts in sequence so dedicated files (nifty_daily_plan.js, etc.) overwrite legacy defaults
            for (const file of planFiles) {
                try {
                    const res = await fetch(file, fetchOpts);
                    if (res && res.ok) {
                        const scriptContent = await res.text();
                        const exec = new Function(scriptContent);
                        exec.call(window);
                    }
                } catch (e) {
                    console.warn('[Levels] Failed to fetch script:', file, e);
                }
            }

            const newSig = JSON.stringify({
                nifty: window.dailyPlanData || [],
                niftySummary: window.dailyPlanSummary || [],
                sensex: window.sensexDailyPlanData || [],
                sensexSummary: window.sensexDailyPlanSummary || [],
                gold: window.goldDailyPlanData || [],
                goldSummary: window.goldDailyPlanSummary || [],
                btc: window.btcDailyPlanData || [],
                btcSummary: window.btcDailyPlanSummary || [],
                sp500: window.sp500DailyPlanData || [],
                sp500Summary: window.sp500DailyPlanSummary || [],
                eurusd: window.eurusdDailyPlanData || [],
                eurusdSummary: window.eurusdDailyPlanSummary || []
            });

            const hasChanged = (oldSig !== newSig);

            if (force || hasChanged) {
                console.log('[Levels] Fresh daily plan data received from server. Updating UI...');
                const isLive = (hasChanged && !isInitialLevelsLoad);
                initLevels(force, isManual, { isLiveSync: isLive });
                if (notifyUser || isLive) {
                    if (window.showToast) {
                        window.showToast('⚡ Levels updated automatically with latest tactical plan', 2500);
                    }
                }
                return true;
            }
        } catch (err) {
            console.warn('[Levels] Failed to auto-sync daily plan from server:', err);
        } finally {
            isAutoSyncingPlan = false;
            isInitialLevelsLoad = false;
        }
        return false;
    }

    // Sync Plan button
    const btnSyncPlan = document.getElementById('btn-level-sync');
    if (btnSyncPlan) {
        btnSyncPlan.addEventListener('click', async (e) => {
            e.stopPropagation();
            const originalText = btnSyncPlan.innerText;
            btnSyncPlan.disabled = true;
            btnSyncPlan.innerText = 'Syncing...';
            try {
                const activeAsset = window.currentActiveAsset || 'NIFTY';
                const storageKey = (activeAsset === 'SENSEX') ? 'sensexTradePlanData' : ((activeAsset === 'EURUSD') ? 'eurusdTradePlanData' : ((activeAsset === 'SP500') ? 'sp500TradePlanData' : ((activeAsset === 'BTC') ? 'btcTradePlanData' : ((activeAsset === 'GOLD') ? 'goldTradePlanData' : 'dailyTradePlanData'))));
                localStorage.removeItem(storageKey + '_cleared');
                clearedSummaries[activeAsset] = false;
                await autoSyncDailyPlan(true, false, true);
                const count = allLevels.length;
                if (window.showToast) {
                    window.showToast(`✅ Synced ${count} levels from latest server plan.`);
                } else {
                    alert(`✅ Synced ${count} levels from latest server plan.`);
                }
            } catch (err) {
                console.error(err);
            } finally {
                btnSyncPlan.disabled = false;
                btnSyncPlan.innerText = originalText || '⚡ Sync Plan';
            }
        });
    }

    const inpUpload = document.getElementById('inp-level-upload');
    const btnUpload = document.getElementById('btn-level-upload');

    if (btnUpload && inpUpload) {
        btnUpload.addEventListener('click', (e) => {
            e.stopPropagation();
            inpUpload.click();
        });

        inpUpload.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const data = JSON.parse(event.target.result);
                    if (Array.isArray(data)) {
                        data.forEach((lvl, idx) => {
                            const levelId = 'lvl-upload-' + Date.now() + '-' + idx;
                            injectLevelCard(
                                levelId, 
                                lvl.price || lvl.rawPrice || "", 
                                lvl.bias || "neutral", 
                                lvl.behavior || "", 
                                lvl.tp || "", 
                                lvl.sl || "", 
                                lvl.source || "BT",
                                lvl.status || "na",
                                false
                            );
                        });
                        saveLevelsData();
                        renderScorecard();
                    } else {
                        alert("Invalid JSON format. Expected an array of levels.");
                    }
                } catch (err) {
                    alert("Error parsing JSON file: " + err.message);
                }
                inpUpload.value = ''; 
            };
            reader.readAsText(file);
        });
    }

    document.getElementById('btn-level-clear').addEventListener('click', (e) => {
        e.stopPropagation();
        if(confirm("Are you sure you want to clear today's mapped levels and summary? (Scorecard statistics will be kept)")) {
            allLevels = [];
            const activeAsset = window.currentActiveAsset || 'NIFTY';
            const isSensex = (activeAsset === 'SENSEX');
            const isGold = (activeAsset === 'GOLD');
            const isBtc = (activeAsset === 'BTC');
            const isSp500 = (activeAsset === 'SP500');
            const isEurUsd = (activeAsset === 'EURUSD');
            const storageKey = isSensex ? 'sensexTradePlanData' : (isEurUsd ? 'eurusdTradePlanData' : (isSp500 ? 'sp500TradePlanData' : (isBtc ? 'btcTradePlanData' : (isGold ? 'goldTradePlanData' : 'dailyTradePlanData'))));
            
            const planLevelsSource = isSensex ? window.sensexDailyPlanData : (isEurUsd ? window.eurusdDailyPlanData : (isSp500 ? window.sp500DailyPlanData : (isBtc ? window.btcDailyPlanData : (isGold ? window.goldDailyPlanData : window.dailyPlanData))));
            const summarySource = isSensex ? window.sensexDailyPlanSummary : (isEurUsd ? window.eurusdDailyPlanSummary : (isSp500 ? window.sp500DailyPlanSummary : (isBtc ? window.btcDailyPlanSummary : (isGold ? window.goldDailyPlanSummary : window.dailyPlanSummary))));
            const planLevels = (planLevelsSource && Array.isArray(planLevelsSource)) ? planLevelsSource : [];
            const summaryData = (summarySource && Array.isArray(summarySource)) ? summarySource : [];
            const currentPlanSig = planLevels.map(p => `${p.source || ''}__${p.price || p.rawPrice || ''}__${p.bias || ''}__${p.behavior || ''}__${p.tp || ''}__${p.sl || ''}`).join('||') + '___SUM___' + summaryData.map(s => (s.text || '').substring(0, 80)).join('||');

            localStorage.setItem(storageKey + '_cleared', 'true');
            localStorage.setItem(storageKey + '_cleared_sig', currentPlanSig);
            document.getElementById('levels-list').innerHTML = `<div class="empty-state-levels" id="levels-empty-state">No levels mapped yet. Add a level above to build your trade plan.</div>`;
            clearedSummaries[activeAsset] = true;
            saveLevelsData();
            updateCount();
            renderSummary();
            renderChart();
            renderScorecard();
        }
    });

    const btnScorecardReset = document.getElementById('btn-scorecard-reset');
    if (btnScorecardReset) {
        btnScorecardReset.addEventListener('click', (e) => {
            e.stopPropagation();
            const activeAsset = (window.currentActiveAsset || 'NIFTY').toUpperCase();
            if (confirm(`Reset all historical prediction statistics for ${activeAsset}?`)) {
                scorecardStats = {};
                levelReviewLog = {};
                saveScorecardHistory(activeAsset);
                renderScorecard();
            }
        });
    }

    document.getElementById('btn-level-add').addEventListener('click', () => {
        const activeAsset = (window.currentActiveAsset || 'NIFTY').toUpperCase();
        const isAiAsset = (activeAsset === 'BTC' || activeAsset === 'GOLD' || activeAsset === 'SP500' || activeAsset === 'EURUSD');
        let source = (inpSource ? inpSource.value.trim() : '') || (isAiAsset ? 'AI B' : (activeAsset === 'SENSEX' ? 'AI_B1' : 'BT'));
        const price = inpPrice.value.trim();
        const bias = inpBias.value;
        const behavior = inpBehavior.value.trim();
        const tp = inpTp.value.trim();
        const sl = inpSl.value.trim();

        if (!price) { alert("Please enter a key price level."); return; }
        if (!behavior) { alert("Please describe the expected behavior."); return; }

        if (isAiAsset || activeAsset === 'SENSEX') {
            source = getCanonicalLevelTag({ source: source, behavior: behavior, bias: bias }, activeAsset);
        }

        const levelId = 'lvl-' + Date.now();
        injectLevelCard(levelId, price, bias, behavior, tp, sl, source, 'na', true);

        inpPrice.value = '';
        inpBehavior.value = '';
        inpTp.value = '';
        inpSl.value = '';
        
        document.querySelectorAll('.level-behavior-btn').forEach(b => b.classList.remove('active'));
        inpPrice.focus();
    });

    // Make outcome status toggle globally accessible
    window.setLevelStatus = function(id, newStatus) {
        const activeAsset = (window.currentActiveAsset || 'NIFTY').toUpperCase();
        const isAiAsset = (activeAsset === 'BTC' || activeAsset === 'GOLD' || activeAsset === 'SP500' || activeAsset === 'EURUSD');
        const defaultSrc = isAiAsset ? 'AI B' : (activeAsset === 'SENSEX' ? 'AI_B1' : 'BT');
        const idx = allLevels.findIndex(l => l.id === id);
        let src = defaultSrc;
        if (idx !== -1) {
            allLevels[idx].status = newStatus;
            src = allLevels[idx].source || defaultSrc;
        } else if (levelReviewLog[id]) {
            src = levelReviewLog[id].source || defaultSrc;
        }

        if (isAiAsset || activeAsset === 'SENSEX') {
            src = getCanonicalLevelTag({ source: src, behavior: allLevels[idx]?.behavior || '' }, activeAsset);
            if (idx !== -1) allLevels[idx].source = src;
        }

        const card = document.getElementById(id);
        if (card) {
            card.classList.remove('is-worked', 'is-failed', 'is-na');
            card.classList.add(`is-${newStatus}`);
            const btns = card.querySelectorAll('.card-status-review .status-btn');
            btns.forEach(b => b.classList.remove('active'));
            const targetBtn = card.querySelector(`.card-status-review .status-${newStatus}`);
            if (targetBtn) targetBtn.classList.add('active');
        }

        // Sync in reaction modal if open
        const modalBtns = document.querySelectorAll(`.reaction-status-${id}`);
        modalBtns.forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.status === newStatus) {
                btn.classList.add('active');
            }
        });

        // Sync in Visual Chart Map annotations
        const chartBtns = document.querySelectorAll(`.chart-status-${id}`);
        chartBtns.forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.status === newStatus) {
                btn.classList.add('active');
            }
        });

        saveLevelsData();
        recordLevelOutcome(id, src, newStatus);
    };

    // Make edit functions available globally for inline onblur
    window.updateLevelCardData = function(id) {
        const card = document.getElementById(id);
        if(!card) return;
        const newSource = (card.querySelector('.source-badge')?.innerText.trim().toUpperCase()) || 'BT';
        const newPrice = card.querySelector('.card-price').innerText.trim();
        const newBehavior = card.querySelector('.card-behavior-title').innerText.trim();
        const newTp = card.querySelector('.val-tp').innerText.trim();
        const newSl = card.querySelector('.val-sl').innerText.trim();
        
        const badgeEl = card.querySelector('.badge');
        const badgeText = badgeEl.innerText.trim().toLowerCase();
        let newBias = 'neutral';
        let displayBadge = 'Neutral';
        if(badgeText === 'long' || badgeText === 'bullish') { newBias = 'bullish'; displayBadge = 'Long'; }
        else if(badgeText === 'short' || badgeText === 'bearish') { newBias = 'bearish'; displayBadge = 'Short'; }
        
        // Update DOM classes for colors
        badgeEl.className = `badge ${newBias}`;
        badgeEl.innerText = displayBadge;

        const idx = allLevels.findIndex(l => l.id === id);
        if(idx !== -1) {
            const oldSource = allLevels[idx].source;
            allLevels[idx].source = newSource;
            allLevels[idx].rawPrice = newPrice;
            allLevels[idx].behavior = newBehavior;
            allLevels[idx].tp = newTp;
            allLevels[idx].sl = newSl;
            allLevels[idx].bias = newBias;
            allLevels[idx].biasBadge = displayBadge;
            
            const numbers = newPrice.match(/\d+(\.\d+)?/g);
            if(numbers && numbers.length > 0) {
                if(numbers.length >= 2) {
                    allLevels[idx].isRange = true;
                    allLevels[idx].pHigh = Math.max(parseFloat(numbers[0]), parseFloat(numbers[1]));
                    allLevels[idx].pLow = Math.min(parseFloat(numbers[0]), parseFloat(numbers[1]));
                } else {
                    allLevels[idx].isRange = false;
                    allLevels[idx].pHigh = parseFloat(numbers[0]);
                    allLevels[idx].pLow = parseFloat(numbers[0]);
                }
            } else {
                allLevels[idx].pHigh = NaN;
                allLevels[idx].pLow = NaN;
            }

            if (oldSource !== newSource) {
                recordLevelOutcome(id, newSource, allLevels[idx].status || 'na');
            }
        }
        renderChart();
        renderScorecard();
        saveLevelsData();
    };

    window.removeLevelCard = function(id) {
        const el = document.getElementById(id);
        if (el) el.remove();
        allLevels = allLevels.filter(l => l.id !== id);
        updateCount();
        renderChart();
        renderScorecard();
        saveLevelsData();
    };

    function injectLevelCard(levelId, price, bias, behavior, tp, sl, source, status, shouldSave) {
        const list = document.getElementById('levels-list');
        const empty = document.getElementById('levels-empty-state');
        if (empty) empty.style.display = 'none';

        let pHigh = NaN, pLow = NaN;
        let isRange = false;
        
        const numbers = price.match(/\d+(\.\d+)?/g);
        if(numbers && numbers.length > 0) {
            if(numbers.length >= 2) {
                isRange = true;
                pHigh = Math.max(parseFloat(numbers[0]), parseFloat(numbers[1]));
                pLow = Math.min(parseFloat(numbers[0]), parseFloat(numbers[1]));
            } else {
                pHigh = parseFloat(numbers[0]);
                pLow = pHigh;
            }
        }

        const normSource = (source || 'BT').toUpperCase();
        const normStatus = status || 'na';

        const card = document.createElement('div');
        card.className = `level-card ${bias} is-${normStatus}`;
        card.id = levelId;
        
        let biasBadge = "Short";
        if (bias === 'bullish') biasBadge = "Long";
        if (bias === 'neutral') biasBadge = "Neutral";

        card.innerHTML = `
            <div class="card-header-bar">
                <div style="display:flex; align-items:center; gap:8px;">
                    <span class="source-badge" contenteditable="true" title="Edit source abbreviation (e.g. BT, AK, SM)" onblur="window.updateLevelCardData('${levelId}')">${normSource}</span>
                    <div class="card-price" contenteditable="true" title="Click to edit price" onblur="window.updateLevelCardData('${levelId}')">${price}</div>
                    <span class="badge ${bias}" contenteditable="true" title="Edit bias (Long/Short/Neutral)" onblur="window.updateLevelCardData('${levelId}')">${biasBadge}</span>
                </div>
                <div class="card-status-review">
                    <button type="button" class="status-btn status-worked ${normStatus === 'worked' ? 'active' : ''}" onclick="window.setLevelStatus('${levelId}', 'worked')" title="Mark as Worked / Respected">✅ Worked</button>
                    <button type="button" class="status-btn status-failed ${normStatus === 'failed' ? 'active' : ''}" onclick="window.setLevelStatus('${levelId}', 'failed')" title="Mark as Failed / Stop Loss">❌ Failed</button>
                    <button type="button" class="status-btn status-na ${normStatus === 'na' ? 'active' : ''}" onclick="window.setLevelStatus('${levelId}', 'na')" title="Mark as NA / Untouched">⚪ NA</button>
                </div>
            </div>
            <div class="card-behavior">
                <div class="card-behavior-title" contenteditable="true" title="Click to edit behavior" onblur="window.updateLevelCardData('${levelId}')">${behavior}</div>
            </div>
            <div class="card-metric-row">
                <div class="card-metric">
                    <span class="card-metric-label">Target</span>
                    <span class="card-metric-val val-tp" contenteditable="true" title="Click to edit" onblur="window.updateLevelCardData('${levelId}')">${tp ? tp : 'Open'}</span>
                </div>
                <div class="card-metric">
                    <span class="card-metric-label">Stop Loss</span>
                    <span class="card-metric-val val-sl" contenteditable="true" title="Click to edit" onblur="window.updateLevelCardData('${levelId}')">${sl ? sl : 'Manual'}</span>
                </div>
            </div>
            <button class="btn-delete" onclick="window.removeLevelCard('${levelId}')" title="Remove Level">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
            </button>
        `;

        let inserted = false;
        const existingCards = list.querySelectorAll('.level-card');
        for (let i = 0; i < existingCards.length; i++) {
            const exId = existingCards[i].id;
            const exData = allLevels.find(l => l.id === exId);
            if (exData && !isNaN(pHigh) && !isNaN(exData.pHigh)) {
                if (pHigh > exData.pHigh) {
                    list.insertBefore(card, existingCards[i]);
                    inserted = true;
                    break;
                }
            }
        }
        if (!inserted) list.appendChild(card);

        allLevels.push({
            id: levelId,
            source: normSource,
            status: normStatus,
            rawPrice: price,
            pHigh: pHigh,
            pLow: pLow,
            isRange: isRange,
            bias: bias,
            biasBadge: biasBadge,
            behavior: behavior,
            tp: tp,
            sl: sl
        });

        // If card loaded with non-NA status and not yet in persistent log, record it
        if (normStatus !== 'na' && !levelReviewLog[levelId]) {
            recordLevelOutcome(levelId, normSource, normStatus);
        }

        updateCount();
        renderChart();
        renderScorecard();
        updateSourceFilterOptions();
        applySourceFilter();
        if(shouldSave) saveLevelsData();
    }

    function updateCount() {
        // Count only visible cards (respects active source filter)
        const allCards = document.querySelectorAll('.level-card');
        const visibleCount = Array.from(allCards).filter(c => c.style.display !== 'none').length;
        const totalCount = allCards.length;
        const countEl = document.getElementById('level-count');
        if (filterSourceEl && filterSourceEl.value) {
            countEl.innerText = `${visibleCount}/${totalCount} Level${totalCount !== 1 ? 's' : ''}`;
        } else {
            countEl.innerText = `${totalCount} Level${totalCount !== 1 ? 's' : ''}`;
        }
        if (totalCount === 0) {
            const empty = document.getElementById('levels-empty-state');
            if(empty) empty.style.display = 'block';
        }
    }

    // ===================== SOURCE FILTER ===================== //
    function updateSourceFilterOptions() {
        if (!filterSourceEl) return;
        const currentValue = filterSourceEl.value;
        const activeAsset = (window.currentActiveAsset || 'NIFTY').toUpperCase();
        const isAiAsset = (activeAsset === 'BTC' || activeAsset === 'GOLD' || activeAsset === 'SP500' || activeAsset === 'EURUSD');

        filterSourceEl.innerHTML = (isAiAsset || activeAsset === 'SENSEX') ? '<option value="">All Tags</option>' : '<option value="">All Sources</option>';

        if (activeAsset === 'SENSEX') {
            const canonicalSensex = ['AI_B1', 'AI_B2', 'AI_S1', 'AI_S2'];
            canonicalSensex.forEach(tag => {
                const opt = document.createElement('option');
                opt.value = tag;
                opt.textContent = tag;
                filterSourceEl.appendChild(opt);
            });
        } else if (isAiAsset) {
            const canonicalTags = ['AI B', 'AI S', 'AI KB', 'AI KS', 'AI E_B', 'AI E_S'];
            canonicalTags.forEach(tag => {
                const opt = document.createElement('option');
                opt.value = tag;
                opt.textContent = tag;
                filterSourceEl.appendChild(opt);
            });
        } else {
            const sources = new Set();
            allLevels.forEach(l => {
                if (l.source) sources.add(l.source.toUpperCase());
            });
            Array.from(sources).sort().forEach(src => {
                const opt = document.createElement('option');
                opt.value = src;
                opt.textContent = src;
                filterSourceEl.appendChild(opt);
            });
        }

        // Restore previous selection if it still exists
        if (currentValue) {
            filterSourceEl.value = currentValue;
        }
    }

    function applySourceFilter() {
        const selected = filterSourceEl ? filterSourceEl.value.trim().toUpperCase() : '';
        const cards = document.querySelectorAll('.level-card');
        cards.forEach(card => {
            if (!selected) {
                card.style.display = '';
                return;
            }
            const sourceBadge = card.querySelector('.source-badge');
            const cardSource = sourceBadge ? sourceBadge.innerText.trim().toUpperCase() : '';
            card.style.display = (cardSource === selected) ? '' : 'none';
        });
        updateCount();
    }

    if (filterSourceEl) {
        filterSourceEl.addEventListener('change', applySourceFilter);
    }

    // ===================== EOD PERFORMANCE SCORECARD ===================== //
    function renderScorecard() {
        const tbody = document.getElementById('scorecard-tbody');
        const totalRatioEl = document.getElementById('scorecard-overall-ratio');
        const totalWinrateEl = document.getElementById('scorecard-overall-winrate');
        if (!tbody) return;

        tbody.innerHTML = '';

        const activeAsset = (window.currentActiveAsset || 'NIFTY').toUpperCase();
        const isAiAsset = (activeAsset === 'BTC' || activeAsset === 'GOLD' || activeAsset === 'SP500' || activeAsset === 'EURUSD');

        const thSource = document.querySelector('.scorecard-table th:first-child');
        if (thSource) thSource.innerText = (isAiAsset || activeAsset === 'NIFTY' || activeAsset === 'SENSEX') ? 'Tag / Setup' : 'Source / Channel';

        let sources = [];
        if (activeAsset === 'SENSEX') {
            sources = ['AI_B1', 'AI_B2', 'AI_S1', 'AI_S2'];
        } else if (activeAsset === 'NIFTY') {
            const canonicalNifty = ['AI_B1', 'AI_B2', 'AI_S1', 'AI_S2'];
            const extraSources = Object.keys(scorecardStats).filter(k => k !== 'AI' && !canonicalNifty.includes(k) && (scorecardStats[k]?.worked > 0 || scorecardStats[k]?.failed > 0 || ['BT', 'SM', 'CETA'].includes(k)));
            sources = [...canonicalNifty, ...extraSources];
        } else if (isAiAsset) {
            sources = ['AI B', 'AI S', 'AI KB', 'AI KS', 'AI E_B', 'AI E_S'];
        } else {
            const sourceSet = new Set(Object.keys(scorecardStats));
            allLevels.forEach(l => {
                if (l.source) sourceSet.add(l.source.toUpperCase());
            });
            if (window.dailyPlanData && Array.isArray(window.dailyPlanData)) {
                window.dailyPlanData.forEach(l => {
                    if (l.source) sourceSet.add(l.source.toUpperCase());
                });
            }
            sources = Array.from(sourceSet).filter(k => k !== 'AI').sort();
        }

        // If no sources exist
        if (sources.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--text-dim); padding:1rem;">No sources available yet.</td></tr>`;
            if (totalRatioEl) totalRatioEl.innerText = '0:0';
            if (totalWinrateEl) {
                totalWinrateEl.innerText = '0%';
                totalWinrateEl.style.color = 'var(--text-dim)';
            }
            return;
        }

        let grandWorked = 0;
        let grandFailed = 0;
        let grandNA = 0;

        sources.forEach(src => {
            const stat = scorecardStats[src] || { worked: 0, failed: 0, na: 0 };
            const w = stat.worked || 0;
            const f = stat.failed || 0;
            const na = stat.na || 0;

            grandWorked += w;
            grandFailed += f;
            grandNA += na;

            const evaluated = w + f;
            
            let winRateStr = '--';
            let winRateClass = 'stat-rate-na';
            if (evaluated > 0) {
                const wr = (w / evaluated) * 100;
                winRateStr = wr.toFixed(1) + '%';
                if (wr >= 60) winRateClass = 'stat-rate-high';
                else if (wr >= 40) winRateClass = 'stat-rate-mid';
                else winRateClass = 'stat-rate-low';
            }

            let badgeSubtext = '';
            if (src === 'AI B') badgeSubtext = ' <span style="font-size:0.7rem; color:var(--text-dim); font-weight:normal;">(Sec 5 Buy)</span>';
            else if (src === 'AI S') badgeSubtext = ' <span style="font-size:0.7rem; color:var(--text-dim); font-weight:normal;">(Sec 5 Sell)</span>';
            else if (src === 'AI KB') badgeSubtext = ' <span style="font-size:0.7rem; color:var(--text-dim); font-weight:normal;">(Key Buy)</span>';
            else if (src === 'AI KS') badgeSubtext = ' <span style="font-size:0.7rem; color:var(--text-dim); font-weight:normal;">(Key Sell)</span>';

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><span class="source-badge" style="font-size:0.78rem;">${src}</span>${badgeSubtext}</td>
                <td><b class="stat-num-worked">${w}</b></td>
                <td><b class="stat-num-failed">${f}</b></td>
                <td><span class="stat-ratio font-mono">${w} : ${f}</span></td>
                <td><span class="stat-rate-pill ${winRateClass}">${winRateStr}</span></td>
                <td class="stat-na-cell">${na}</td>
            `;
            tbody.appendChild(tr);
        });

        // Grand Total Row
        const grandEvaluated = grandWorked + grandFailed;
        let grandWRStr = '--';
        let grandWRClass = 'stat-rate-na';
        if (grandEvaluated > 0) {
            const gwr = (grandWorked / grandEvaluated) * 100;
            grandWRStr = gwr.toFixed(1) + '%';
            if (gwr >= 60) grandWRClass = 'stat-rate-high';
            else if (gwr >= 40) grandWRClass = 'stat-rate-mid';
            else grandWRClass = 'stat-rate-low';
        }

        const totalLabel = (isAiAsset || activeAsset === 'SENSEX') ? 'TOTAL / ALL TAGS' : 'TOTAL / ALL SOURCES';
        const totalTr = document.createElement('tr');
        totalTr.className = 'scorecard-total-row';
        totalTr.innerHTML = `
            <td><b>${totalLabel}</b></td>
            <td><b class="stat-num-worked">${grandWorked}</b></td>
            <td><b class="stat-num-failed">${grandFailed}</b></td>
            <td><b class="stat-ratio font-mono" style="font-size:0.95rem;">${grandWorked} : ${grandFailed}</b></td>
            <td><span class="stat-rate-pill ${grandWRClass}" style="font-size:0.85rem;">${grandWRStr}</span></td>
            <td class="stat-na-cell">${grandNA}</td>
        `;
        tbody.appendChild(totalTr);

        // Update header pill
        if (totalRatioEl) totalRatioEl.innerText = `${grandWorked}:${grandFailed}`;
        if (totalWinrateEl) {
            totalWinrateEl.innerText = grandWRStr;
            totalWinrateEl.style.color = grandWRClass === 'stat-rate-high' ? 'var(--success)' : grandWRClass === 'stat-rate-low' ? 'var(--danger)' : 'var(--warning)';
        }
    }

    function renderChart() {
        const area = document.getElementById('visual-chart-area');
        const toggleContainer = document.getElementById('chart-view-toggle-container');
        const subtitle = document.getElementById('chart-subtitle');
        if (!area) return;
        area.innerHTML = ''; 

        const validLevels = allLevels.filter(l => !isNaN(l.pHigh));
        
        if(validLevels.length === 0) {
            if (toggleContainer) toggleContainer.innerHTML = '';
            if (subtitle) subtitle.innerText = 'Levels automatically plot here in sequence.';
            area.style.display = 'block';
            area.innerHTML = '<div class="empty-state-levels" id="chart-empty">Add numeric price levels to see the visual map.</div>';
            return;
        }

        area.style.display = 'flex';
        area.style.flexDirection = 'column';
        area.style.gap = '2rem'; 

        let grouped = {};
        validLevels.forEach(lvl => {
            if(!grouped[lvl.pHigh]) grouped[lvl.pHigh] = [];
            grouped[lvl.pHigh].push(lvl);
        });

        const sortedPrices = Object.keys(grouped).map(Number).sort((a, b) => b - a);

        // Determine active price based on current market price or middle level
        let activePrice = null;
        if (currentMarketPrice !== null && !isNaN(currentMarketPrice)) {
            activePrice = sortedPrices.reduce((closest, p) => 
                Math.abs(p - currentMarketPrice) < Math.abs(closest - currentMarketPrice) ? p : closest, sortedPrices[0]);
        } else {
            const floaterVal = document.getElementById('floater-price-val');
            const parsedFloater = floaterVal ? parseFloat(floaterVal.innerText.replace(/,/g, '')) : null;
            if (parsedFloater && !isNaN(parsedFloater)) {
                currentMarketPrice = parsedFloater;
                activePrice = sortedPrices.reduce((closest, p) => 
                    Math.abs(p - currentMarketPrice) < Math.abs(closest - currentMarketPrice) ? p : closest, sortedPrices[0]);
            } else {
                const midIndex = Math.floor(sortedPrices.length / 2);
                activePrice = sortedPrices[midIndex];
            }
        }

        const activeIndex = sortedPrices.indexOf(activePrice);

        // Determine visible prices subset (3 above, active level, 3 below = 6-7 levels)
        let visiblePrices = sortedPrices;
        if (chartViewMode === 'focused' && sortedPrices.length > 7) {
            let startIdx = activeIndex - 3;
            let endIdx = activeIndex + 3;
            
            if (startIdx < 0) {
                endIdx = Math.min(sortedPrices.length - 1, endIdx - startIdx);
                startIdx = 0;
            }
            if (endIdx >= sortedPrices.length) {
                startIdx = Math.max(0, startIdx - (endIdx - sortedPrices.length + 1));
                endIdx = sortedPrices.length - 1;
            }
            
            visiblePrices = sortedPrices.slice(startIdx, endIdx + 1);
        }

        // Render mode toggle pill and subtitle
        if (toggleContainer) {
            if (sortedPrices.length > 7) {
                toggleContainer.innerHTML = `
                    <button type="button" id="btn-toggle-chart-mode" class="chart-mode-pill" style="font-size: 0.72rem; padding: 3px 9px; border-radius: 12px; border: 1px solid var(--border); background: var(--surface-1); color: var(--text-dim); cursor: pointer; display: inline-flex; align-items: center; gap: 5px; font-weight: 600; transition: all 0.2s ease;">
                        <span>${chartViewMode === 'focused' ? '🎯 Focused (±3)' : '🌐 All Levels'}</span>
                        <span style="color: var(--accent); font-size: 0.68rem; font-family: 'JetBrains Mono', monospace;">(${visiblePrices.length}/${sortedPrices.length})</span>
                    </button>
                `;
                const btnToggle = document.getElementById('btn-toggle-chart-mode');
                if (btnToggle) {
                    btnToggle.addEventListener('click', () => {
                        chartViewMode = (chartViewMode === 'focused') ? 'all' : 'focused';
                        renderChart();
                    });
                }
            } else {
                toggleContainer.innerHTML = '';
            }
        }

        if (subtitle) {
            if (chartViewMode === 'focused' && sortedPrices.length > 7) {
                const currentLabel = currentMarketPrice ? `₹${currentMarketPrice.toLocaleString('en-IN')}` : `₹${activePrice}`;
                subtitle.innerText = `Showing 3 levels above & 3 below current level (${currentLabel}).`;
            } else {
                subtitle.innerText = `Levels automatically plot here in sequence (${sortedPrices.length} total levels).`;
            }
        }

        visiblePrices.forEach(price => {
            const levelsInGroup = grouped[price];
            const isCurrentPriceLevel = (price === activePrice);
            
            const row = document.createElement('div');
            row.style.position = 'relative';
            row.style.width = '100%';
            row.style.display = 'flex';
            row.style.alignItems = 'flex-start';
            
            let mainColor = 'var(--warning)';
            let lineBg = 'rgba(251, 191, 36, 0.4)';
            if(levelsInGroup[0].bias === 'bullish') { mainColor = 'var(--success)'; lineBg = 'rgba(16, 185, 129, 0.4)'; }
            if(levelsInGroup[0].bias === 'bearish') { mainColor = 'var(--danger)'; lineBg = 'rgba(244, 63, 94, 0.4)'; }

            const hasRange = levelsInGroup.some(l => l.isRange);
            let pLow = price;
            if (hasRange) {
                pLow = Math.min(...levelsInGroup.map(l => l.pLow));
            }

            if (hasRange) {
                const zone = document.createElement('div');
                zone.style.position = 'absolute';
                zone.style.top = '10px';
                zone.style.left = '85px';
                zone.style.right = '0';
                zone.style.height = '60px'; 
                zone.style.backgroundColor = lineBg.replace('0.4', '0.1');
                zone.style.borderTop = '1px dashed ' + mainColor;
                zone.style.borderBottom = '1px dashed ' + mainColor;
                zone.style.pointerEvents = 'none';
                zone.style.zIndex = '1';
                row.appendChild(zone);
            } else {
                const line = document.createElement('div');
                line.style.position = 'absolute';
                line.style.top = '16px'; 
                line.style.left = '85px';
                line.style.right = '0';
                line.style.height = '2px';
                line.style.backgroundColor = lineBg;
                line.style.boxShadow = `0 0 8px ${mainColor}`;
                line.style.pointerEvents = 'none';
                line.style.zIndex = '1';
                row.appendChild(line);
            }

            const axisLblHigh = document.createElement('div');
            axisLblHigh.style.position = 'absolute';
            axisLblHigh.style.top = '16px';
            axisLblHigh.style.left = '5px';
            axisLblHigh.style.width = '75px';
            axisLblHigh.style.textAlign = 'right';
            axisLblHigh.style.transform = 'translateY(-50%)';
            axisLblHigh.style.fontFamily = "'JetBrains Mono', monospace";
            axisLblHigh.style.fontSize = '0.85rem';
            axisLblHigh.style.fontWeight = 'bold';
            axisLblHigh.style.color = mainColor;
            axisLblHigh.style.whiteSpace = 'nowrap';
            axisLblHigh.style.zIndex = '3';
            axisLblHigh.innerText = price;
            row.appendChild(axisLblHigh);

            if(hasRange) {
                const axisLblLow = document.createElement('div');
                axisLblLow.style.position = 'absolute';
                axisLblLow.style.top = '70px'; 
                axisLblLow.style.left = '5px';
                axisLblLow.style.width = '75px';
                axisLblLow.style.textAlign = 'right';
                axisLblLow.style.transform = 'translateY(-50%)';
                axisLblLow.style.fontFamily = "'JetBrains Mono', monospace";
                axisLblLow.style.fontSize = '0.85rem';
                axisLblLow.style.color = 'var(--text-dim)';
                axisLblLow.style.whiteSpace = 'nowrap';
                axisLblLow.style.zIndex = '3';
                axisLblLow.innerText = pLow;
                row.appendChild(axisLblLow);
            }

            const stack = document.createElement('div');
            stack.style.position = 'relative';
            stack.style.zIndex = '10';
            stack.style.marginLeft = '105px'; 
            stack.style.display = 'flex';
            stack.style.flexDirection = 'column';
            stack.style.gap = '10px';

            levelsInGroup.forEach(lvl => {
                let cColor = 'var(--warning)';
                if(lvl.bias === 'bullish') cColor = 'var(--success)';
                if(lvl.bias === 'bearish') cColor = 'var(--danger)';

                const isExpandedByDefault = (chartViewMode === 'all') || isCurrentPriceLevel;

                const ann = document.createElement('div');
                ann.className = `chart-annotation ${isExpandedByDefault ? 'is-expanded-level' : 'is-collapsed-level'} ${isCurrentPriceLevel ? 'is-active-level' : ''}`;
                ann.id = `chart-card-${lvl.id}`;
                ann.style.border = '1px solid ' + cColor;
                ann.style.borderLeft = '4px solid ' + cColor;
                ann.style.background = `color-mix(in srgb, ${cColor} 8%, var(--surface-1))`;
                ann.style.boxShadow = `0 4px 15px color-mix(in srgb, ${cColor} 10%, transparent)`;
                
                let rangeText = '';
                if (lvl.isRange) {
                    rangeText = ` <span style="color:var(--text-dim); font-size:0.8em; font-family:'JetBrains Mono', monospace;">(${lvl.pHigh} - ${lvl.pLow})</span>`;
                }

                const srcTag = lvl.source ? `<span class="source-badge" style="font-size:0.72rem; margin-right:4px;">${lvl.source}</span>` : '';
                const rawBehavior = (lvl.behavior || '').trim();
                const previewText = rawBehavior.length > 40 ? rawBehavior.slice(0, 40) + '…' : rawBehavior;

                ann.innerHTML = `
                    <div class="chart-annotation-header" style="display:flex; align-items:center; justify-content:space-between; gap:6px;">
                        <div style="display:flex; align-items:center; gap:4px; flex:1; min-width:0;">
                            ${srcTag}
                            <span class="badge ${lvl.bias}" style="font-size:0.75rem; padding:2px 6px;">${lvl.biasBadge}${rangeText}</span>
                        </div>
                        <div style="display:flex; align-items:center; gap:6px;">
                            <div class="chart-status-group" style="display:flex; gap:3px;">
                                <button type="button" class="status-btn status-worked chart-status-${lvl.id} ${lvl.status === 'worked' ? 'active' : ''}" data-status="worked" onclick="event.stopPropagation(); window.setLevelStatus('${lvl.id}', 'worked')" style="font-size:0.65rem; padding:2px 5px;" title="Worked">✅</button>
                                <button type="button" class="status-btn status-failed chart-status-${lvl.id} ${lvl.status === 'failed' ? 'active' : ''}" data-status="failed" onclick="event.stopPropagation(); window.setLevelStatus('${lvl.id}', 'failed')" style="font-size:0.65rem; padding:2px 5px;" title="Failed">❌</button>
                                <button type="button" class="status-btn status-na chart-status-${lvl.id} ${lvl.status === 'na' ? 'active' : ''}" data-status="na" onclick="event.stopPropagation(); window.setLevelStatus('${lvl.id}', 'na')" style="font-size:0.65rem; padding:2px 5px;" title="NA">⚪</button>
                            </div>
                            <span class="chart-annotation-toggle" style="font-size:0.75rem; color:var(--text-dim); margin-left:2px;">${isExpandedByDefault ? '▼' : '▶'}</span>
                        </div>
                    </div>
                    <div class="chart-annotation-preview" style="display:${isExpandedByDefault ? 'none' : 'block'}; font-size:0.8rem; color:var(--text-dim); margin-top:4px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                        ${previewText}
                    </div>
                    <div class="chart-annotation-body" style="display:${isExpandedByDefault ? 'block' : 'none'}; margin-top:0.5rem; padding-top:0.5rem; border-top:1px solid rgba(255, 255, 255, 0.05);">
                        <div class="text" style="line-height:1.5; color:var(--text); font-size:0.92rem;">${rawBehavior}</div>
                        <div style="margin-top:0.75rem; font-size:0.8rem; color:var(--text-dim); display:flex; justify-content:space-between; font-family:'JetBrains Mono', monospace;">
                            <span>TP: <strong style="color:var(--success);">${lvl.tp||'Open'}</strong></span>
                            <span>SL: <strong style="color:var(--danger);">${lvl.sl||'Manual'}</strong></span>
                        </div>
                    </div>
                `;

                ann.addEventListener('click', (e) => {
                    if (e.target.closest('.status-btn')) return;

                    // Prevent collapsing if it's a highlighted level
                    if (ann.classList.contains('active-level-highlight') && ann.classList.contains('is-expanded-level')) {
                        return;
                    }

                    const body = ann.querySelector('.chart-annotation-body');
                    const preview = ann.querySelector('.chart-annotation-preview');
                    const toggleIcon = ann.querySelector('.chart-annotation-toggle');
                    
                    if (body.style.display === 'none') {
                        body.style.display = 'block';
                        if (preview) preview.style.display = 'none';
                        if (toggleIcon) toggleIcon.innerText = '▼';
                        ann.classList.remove('is-collapsed-level');
                        ann.classList.add('is-expanded-level');
                    } else {
                        body.style.display = 'none';
                        if (preview) preview.style.display = 'block';
                        if (toggleIcon) toggleIcon.innerText = '▶';
                        ann.classList.remove('is-expanded-level');
                        ann.classList.add('is-collapsed-level');
                    }
                });

                stack.appendChild(ann);
            });

            row.appendChild(stack);
            area.appendChild(row);
        });
    }

    // ===================== 5M FIRST CANDLE IN / OUT ANALYSIS ===================== //
    const inpAnalysisDate = document.getElementById('inp-level-date');
    const btnAnalyze = document.getElementById('btn-level-analyze');
    const modalReaction = document.getElementById('level-reaction-modal');
    const modalReactionClose = document.getElementById('level-reaction-modal-close');
    const btnReactionClose = document.getElementById('level-reaction-close-btn');
    const reactionLoading = document.getElementById('level-reaction-loading');
    const reactionError = document.getElementById('level-reaction-error');
    const reactionResults = document.getElementById('level-reaction-results');
    const reactionSubtitle = document.getElementById('level-reaction-subtitle');
    const reactionFooter = document.getElementById('level-reaction-summary-footer');

    // Initialize Date Input with today's date in IST
    if (inpAnalysisDate) {
        const todayIst = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
        inpAnalysisDate.value = todayIst;
    }

    if (btnAnalyze) {
        btnAnalyze.addEventListener('click', runLevelReactionAnalysis);
    }

    if (modalReactionClose) {
        modalReactionClose.addEventListener('click', closeReactionModal);
    }

    if (btnReactionClose) {
        btnReactionClose.addEventListener('click', closeReactionModal);
    }

    if (modalReaction) {
        modalReaction.addEventListener('click', (e) => {
            if (e.target === modalReaction) closeReactionModal();
        });
    }

    function closeReactionModal() {
        if (modalReaction) modalReaction.classList.add('hidden');
    }

    async function fetch5mCandles(dateStr) {
        const ts = Date.now();
        const isSensex = (window.currentActiveAsset === 'SENSEX');
        const apiRoute = isSensex ? `/api/sensexCandles?date=${encodeURIComponent(dateStr)}&_t=${ts}` : `/api/niftyCandles?date=${encodeURIComponent(dateStr)}&_t=${ts}`;
        // 1. Try serverless backend route first
        try {
            const res = await fetch(apiRoute, { cache: 'no-store' });
            if (res.ok) {
                const data = await res.json();
                if (data.success && Array.isArray(data.candles) && data.candles.length > 0) {
                    return data;
                }
            }
        } catch (e) {
            console.warn(`Backend ${apiRoute} fetch failed, falling back to direct Upstox:`, e);
        }

        // 2. Direct browser fallback using Upstox public API
        try {
            const encInst = isSensex ? "BSE_INDEX%7CSENSEX" : "NSE_INDEX%7CNifty%2050";
            const todayIst = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
            let rawCandles = [];

            if (dateStr === todayIst) {
                const intraRes = await fetch(`https://api.upstox.com/v2/historical-candle/intraday/${encInst}/1minute?_t=${ts}`, { cache: 'no-store' });
                if (intraRes.ok) {
                    const data = await intraRes.json();
                    rawCandles = data?.data?.candles || [];
                }
            }

            if (!rawCandles || rawCandles.length === 0) {
                const histRes = await fetch(`https://api.upstox.com/v2/historical-candle/${encInst}/1minute/${dateStr}/${dateStr}?_t=${ts}`, { cache: 'no-store' });
                if (histRes.ok) {
                    const data = await histRes.json();
                    rawCandles = data?.data?.candles || [];
                }
            }

            if (!rawCandles || rawCandles.length === 0) {
                const targetDt = new Date(`${dateStr}T12:00:00+05:30`);
                const lookbackDt = new Date(targetDt.getTime() - 5 * 24 * 60 * 60 * 1000);
                const lookbackStr = lookbackDt.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
                const histRangeRes = await fetch(`https://api.upstox.com/v2/historical-candle/${encInst}/1minute/${dateStr}/${lookbackStr}?_t=${ts}`, { cache: 'no-store' });
                if (histRangeRes.ok) {
                    const data = await histRangeRes.json();
                    rawCandles = data?.data?.candles || [];
                }
            }

            if (!rawCandles || rawCandles.length === 0) {
                return { success: false, message: `No candle data found for ${dateStr}. Market may have been closed.` };
            }

            // Filter & sort chronological
            const filtered1m = rawCandles
                .filter(c => c[0] && c[0].startsWith(dateStr))
                .sort((a, b) => new Date(a[0]).getTime() - new Date(b[0]).getTime());

            if (filtered1m.length === 0) {
                return { success: false, message: `No candle data for ${dateStr}.` };
            }

            // Aggregate into 5m
            const candles5m = [];
            for (const c of filtered1m) {
                const dt = new Date(c[0]);
                const minutes = dt.getMinutes();
                const bucketMin = Math.floor(minutes / 5) * 5;
                const bucketDt = new Date(dt);
                bucketDt.setMinutes(bucketMin, 0, 0);

                const timeStr = bucketDt.toLocaleTimeString("en-US", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false });
                const time12 = bucketDt.toLocaleTimeString("en-US", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: true });

                if (candles5m.length === 0 || candles5m[candles5m.length - 1].timeStr !== timeStr) {
                    candles5m.push({
                        timeStr,
                        time12,
                        timestamp: c[0],
                        open: Number(c[1]),
                        high: Number(c[2]),
                        low: Number(c[3]),
                        close: Number(c[4]),
                        volume: Number(c[5] || 0)
                    });
                } else {
                    const last = candles5m[candles5m.length - 1];
                    last.high = Math.max(last.high, Number(c[2]));
                    last.low = Math.min(last.low, Number(c[3]));
                    last.close = Number(c[4]);
                    last.volume += Number(c[5] || 0);
                }
            }

            return {
                success: true,
                date: dateStr,
                count: candles5m.length,
                dayHigh: Math.max(...candles5m.map(c => c.high)),
                dayLow: Math.min(...candles5m.map(c => c.low)),
                candles: candles5m
            };
        } catch (err) {
            console.error("Direct Upstox fetch error:", err);
            return { success: false, message: "Network error fetching candles: " + err.message };
        }
    }

    async function runLevelReactionAnalysis() {
        if (!modalReaction) return;
        
        const validLevels = allLevels.filter(l => !isNaN(l.pHigh));
        if (validLevels.length === 0) {
            alert("No price levels marked! Add one or more levels to the plan first.");
            return;
        }

        const dateStr = inpAnalysisDate ? inpAnalysisDate.value : new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
        if (!dateStr) {
            alert("Please select a valid date for analysis.");
            return;
        }

        // Open modal & show loader
        const isSensex = (window.currentActiveAsset === 'SENSEX');
        const modalTitleEl = document.getElementById('level-reaction-modal-title');
        if (modalTitleEl) {
            modalTitleEl.innerText = isSensex ? 'BSE Sensex — First Candle In / Out Analysis' : 'Nifty 50 — First Candle In / Out Analysis';
        }
        modalReaction.classList.remove('hidden');
        reactionLoading.classList.remove('hidden');
        reactionError.classList.add('hidden');
        reactionResults.innerHTML = '';
        reactionSubtitle.innerText = `Analyzing 5m Upstox ${isSensex ? 'Sensex' : 'Nifty'} candles for ${dateStr}...`;
        reactionFooter.innerText = '';

        const data = await fetch5mCandles(dateStr);
        reactionLoading.classList.add('hidden');

        if (!data || !data.success || !data.candles || data.candles.length === 0) {
            reactionError.classList.remove('hidden');
            reactionError.innerHTML = `
                <div style="font-size:1.5rem; margin-bottom:0.5rem;">⚠️</div>
                <div style="font-weight:600; margin-bottom:0.25rem;">Could not load 5m candle data for ${dateStr}</div>
                <div style="font-size:0.85rem; color:var(--text-dim);">${data?.message || 'Market might have been closed on this date.'}</div>
            `;
            reactionSubtitle.innerText = `No candle data available for ${dateStr}`;
            return;
        }

        const candles = data.candles;
        reactionSubtitle.innerText = `Evaluated ${candles.length} (5m) candles on ${dateStr} | Day Range: ${data.dayLow?.toFixed(1)} - ${data.dayHigh?.toFixed(1)}`;

        // Analyze each level
        let touchedCount = 0;
        const fragment = document.createDocumentFragment();

        validLevels.forEach((lvl, lIdx) => {
            const lHigh = lvl.pHigh;
            const lLow = lvl.pLow;

            let firstIn = null;
            let firstOut = null;
            let prevClose = null;

            for (let idx = 0; idx < candles.length; idx++) {
                const c = candles[idx];

                // 1. Detect First Candle IN
                if (!firstIn) {
                    if (c.low <= lHigh && c.high >= lLow) {
                        let approach = "Inside Level";
                        let approachIcon = "↔️";
                        if (prevClose !== null) {
                            if (prevClose > lHigh) {
                                approach = "From Above (Pullback / Drop)";
                                approachIcon = "↓";
                            } else if (prevClose < lLow) {
                                approach = "From Below (Rally / Push Up)";
                                approachIcon = "↑";
                            }
                        }

                        // Touch Type: Body entry vs Wick sweep
                        const bodyMin = Math.min(c.open, c.close);
                        const bodyMax = Math.max(c.open, c.close);
                        const isBody = (bodyMin <= lHigh && bodyMax >= lLow);
                        const touchType = isBody ? "Body Entry" : "Wick Sweep / Pin";

                        firstIn = {
                            index: idx,
                            time: c.time12,
                            candle: c,
                            approach,
                            approachIcon,
                            type: touchType,
                            isBody
                        };
                    }
                } else {
                    // 2. Detect First Candle OUT (first candle strictly closing outside after entry)
                    if (!firstOut && idx > firstIn.index) {
                        if (c.close > lHigh) {
                            firstOut = {
                                time: c.time12,
                                direction: "Broke Out Above 🟢",
                                dirType: "bullish",
                                candle: c
                            };
                        } else if (c.close < lLow) {
                            firstOut = {
                                time: c.time12,
                                direction: "Broke Down Below 🔴",
                                dirType: "bearish",
                                candle: c
                            };
                        }
                    }
                }

                prevClose = c.close;
            }

            if (firstIn) touchedCount++;

            // Create Result Card
            const card = document.createElement('div');
            card.className = `level-reaction-card ${lvl.bias || 'neutral'} ${firstIn ? 'is-touched' : 'not-touched'}`;

            let biasColor = 'var(--warning)';
            if (lvl.bias === 'bullish') biasColor = 'var(--success)';
            if (lvl.bias === 'bearish') biasColor = 'var(--danger)';

            let priceDisplay = lvl.rawPrice;
            if (lvl.isRange) {
                priceDisplay = `${lvl.pHigh} – ${lvl.pLow}`;
            }

            let inContentHtml = '';
            let outContentHtml = '';

            if (firstIn) {
                const c = firstIn.candle;
                inContentHtml = `
                    <div class="reaction-step-box in-box">
                        <div class="reaction-step-header">
                            <span class="reaction-step-tag tag-in">🟢 First Candle IN</span>
                            <span class="reaction-time-badge">${firstIn.time}</span>
                        </div>
                        <div class="reaction-step-details">
                            <div class="reaction-detail-row">
                                <span class="detail-label">Touch Type:</span>
                                <span class="detail-val type-pill ${firstIn.isBody ? 'body-pill' : 'wick-pill'}">${firstIn.type}</span>
                            </div>
                            <div class="reaction-detail-row">
                                <span class="detail-label">Approach:</span>
                                <span class="detail-val font-mono">${firstIn.approachIcon} ${firstIn.approach}</span>
                            </div>
                            <div class="reaction-ohlc-bar">
                                <span>O: <b>${c.open.toFixed(1)}</b></span>
                                <span>H: <b>${c.high.toFixed(1)}</b></span>
                                <span>L: <b>${c.low.toFixed(1)}</b></span>
                                <span>C: <b style="color:${c.close >= c.open ? 'var(--success)' : 'var(--danger)'};">${c.close.toFixed(1)}</b></span>
                            </div>
                        </div>
                    </div>
                `;

                if (firstOut) {
                    const oc = firstOut.candle;
                    outContentHtml = `
                        <div class="reaction-step-box out-box">
                            <div class="reaction-step-header">
                                <span class="reaction-step-tag tag-out">🔴 First Candle OUT</span>
                                <span class="reaction-time-badge">${firstOut.time}</span>
                            </div>
                            <div class="reaction-step-details">
                                <div class="reaction-detail-row">
                                    <span class="detail-label">Resolution:</span>
                                    <span class="detail-val res-badge ${firstOut.dirType}">${firstOut.direction}</span>
                                </div>
                                <div class="reaction-ohlc-bar">
                                    <span>O: <b>${oc.open.toFixed(1)}</b></span>
                                    <span>H: <b>${oc.high.toFixed(1)}</b></span>
                                    <span>L: <b>${oc.low.toFixed(1)}</b></span>
                                    <span>Exit C: <b style="color:${oc.close >= oc.open ? 'var(--success)' : 'var(--danger)'};">${oc.close.toFixed(1)}</b></span>
                                </div>
                            </div>
                        </div>
                    `;
                } else {
                    outContentHtml = `
                        <div class="reaction-step-box out-box neutral-out">
                            <div class="reaction-step-header">
                                <span class="reaction-step-tag tag-out-neutral">First Candle OUT</span>
                                <span class="reaction-time-badge" style="color:var(--text-dim);">EOD</span>
                            </div>
                            <div class="reaction-step-details" style="color:var(--text-dim); font-size:0.85rem; padding:6px 0;">
                                Price remained interacting inside / around level through market close.
                            </div>
                        </div>
                    `;
                }
            } else {
                inContentHtml = `
                    <div class="reaction-untouched-box">
                        <div class="untouched-icon">💤</div>
                        <div class="untouched-title">Level Not Reached</div>
                        <div class="untouched-desc">5m price action stayed outside this level all day (Day Range: ${data.dayLow?.toFixed(1)} – ${data.dayHigh?.toFixed(1)}).</div>
                    </div>
                `;
            }

            const srcTag = lvl.source ? `<span class="source-badge" style="font-size:0.75rem; margin-right:6px;">${lvl.source}</span>` : '';
            const currStatus = lvl.status || 'na';

            card.innerHTML = `
                <div class="reaction-card-top">
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                        <div class="reaction-level-info">
                            ${srcTag}
                            <span class="reaction-price-title" style="color:${biasColor};">${priceDisplay}</span>
                            <span class="badge ${lvl.bias}">${lvl.biasBadge || 'Level'}</span>
                        </div>
                        <div class="reaction-status-group" style="display:flex; gap:6px;">
                            <button type="button" class="status-btn status-worked reaction-status-${lvl.id} ${currStatus === 'worked' ? 'active' : ''}" data-status="worked" onclick="window.setLevelStatus('${lvl.id}', 'worked')" title="Mark Worked">✅ Worked</button>
                            <button type="button" class="status-btn status-failed reaction-status-${lvl.id} ${currStatus === 'failed' ? 'active' : ''}" data-status="failed" onclick="window.setLevelStatus('${lvl.id}', 'failed')" title="Mark Failed">❌ Failed</button>
                            <button type="button" class="status-btn status-na reaction-status-${lvl.id} ${currStatus === 'na' ? 'active' : ''}" data-status="na" onclick="window.setLevelStatus('${lvl.id}', 'na')" title="Mark NA">⚪ NA</button>
                        </div>
                    </div>
                    <div class="reaction-plan-behavior" style="margin-top:6px;">
                        <span class="plan-behavior-label">Planned Behavior:</span>
                        <span class="plan-behavior-text">${lvl.behavior || 'Key Reaction Area'}</span>
                    </div>
                    ${lvl.tp || lvl.sl ? `
                    <div class="reaction-targets-bar">
                        ${lvl.tp ? `<span>TP: <b style="color:var(--success);">${lvl.tp}</b></span>` : ''}
                        ${lvl.sl ? `<span>SL: <b style="color:var(--danger);">${lvl.sl}</b></span>` : ''}
                    </div>` : ''}
                </div>

                <div class="reaction-card-body">
                    ${inContentHtml}
                    ${outContentHtml}
                </div>
            `;

            fragment.appendChild(card);
        });

        reactionResults.appendChild(fragment);
        reactionFooter.innerText = `Checked ${validLevels.length} marked level${validLevels.length > 1 ? 's' : ''} • ${touchedCount} active reaction${touchedCount !== 1 ? 's' : ''} detected on ${dateStr}`;
    }

    // ===================== LIVE ALERTS LOGIC =====================
    const btnLiveAlerts = document.getElementById('btn-live-alerts');
    let liveAlertWorker = null;
    
    // Restore persisted state on load
    if (localStorage.getItem('liveAlertsOn') === 'true') {
        // Auto-resume on page load if it was on
        setTimeout(async () => {
            if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
                startLiveAlerts(true); // silent = true, no toast on auto-resume
            }
        }, 2000);
    }

    if (btnLiveAlerts) {
        btnLiveAlerts.addEventListener('click', async () => {
            if (isLiveAlertsOn) {
                stopLiveAlerts();
            } else {
                if (typeof Notification !== 'undefined' && Notification.permission !== 'granted') {
                    const p = await Notification.requestPermission();
                    if (p !== 'granted') {
                        import('../utils/toast.js').then(m => m.showToast("Push notifications blocked."));
                        return;
                    }
                }
                startLiveAlerts(false);
            }
        });
    }

    function startLiveAlerts(silent) {
        isLiveAlertsOn = true;
        localStorage.setItem('liveAlertsOn', 'true');
        if (btnLiveAlerts) {
            btnLiveAlerts.classList.remove('off');
            btnLiveAlerts.classList.add('on');
            btnLiveAlerts.innerHTML = `<span class="btn-icon">🟢</span> Live Alerts On`;
        }
        if (!silent) {
            import('../utils/toast.js').then(m => m.showToast("Live background listener started (polling every 1 min)"));
        }
        
        // Immediately run once
        runSilentLiveEvaluation();
        
        // Use Web Worker for timer — mobile browsers don't throttle workers
        // even when the tab is in the background
        try {
            if (liveAlertWorker) liveAlertWorker.terminate();
            liveAlertWorker = new Worker('./js/workers/liveAlertWorker.js');
            liveAlertWorker.addEventListener('message', (e) => {
                if (e.data && e.data.type === 'tick') {
                    runSilentLiveEvaluation();
                }
            });
            liveAlertWorker.postMessage({ command: 'start', interval: 60000 });
        } catch (workerErr) {
            // Fallback to setInterval if Worker fails (e.g. file blocked)
            console.warn('Web Worker unavailable, falling back to setInterval', workerErr);
            if (liveAlertsInterval) clearInterval(liveAlertsInterval);
            liveAlertsInterval = setInterval(runSilentLiveEvaluation, 60000);
        }
    }

    function stopLiveAlerts() {
        isLiveAlertsOn = false;
        localStorage.setItem('liveAlertsOn', 'false');
        if (btnLiveAlerts) {
            btnLiveAlerts.classList.remove('on');
            btnLiveAlerts.classList.add('off');
            btnLiveAlerts.innerHTML = `<span class="btn-icon">🔴</span> Live Alerts Off`;
        }
        
        // Terminate worker
        if (liveAlertWorker) {
            liveAlertWorker.postMessage({ command: 'stop' });
            liveAlertWorker.terminate();
            liveAlertWorker = null;
        }
        // Clear fallback interval too
        if (liveAlertsInterval) clearInterval(liveAlertsInterval);
        liveAlertsInterval = null;
        
        import('../utils/toast.js').then(m => m.showToast("Live alerts paused"));
    }

    let isLevelsViewActive = true;
    let levelsPollingInterval = null;

    window.renderTvChart = renderTvChart;

window.toggleMaximizePanel = function(btn, event) {
    if (event) event.stopPropagation(); // Prevent collapsible trigger if in header

    const panel = btn.closest('.panel');
    if (!panel) return;

    const isMaximized = panel.classList.toggle('is-maximized');
    
    // Toggle icon
    btn.innerHTML = isMaximized ? '◱' : '⛶';
    btn.title = isMaximized ? 'Restore Panel' : 'Maximize Panel';

    if (isMaximized) {
        // Move to body to prevent ANY CSS container trapping (guarantees true fullscreen)
        panel._originalParent = panel.parentNode;
        panel._originalNextSibling = panel.nextSibling;
        document.body.appendChild(panel);

        // If closed, trigger native click to open properly (which initializes charts)
        const body = panel.querySelector('.collapsible-body');
        const header = panel.querySelector('.collapsible-header');
        if (body && body.style.display === 'none' && header) {
            header.click();
        }
    } else {
        // Restore to original DOM position
        if (panel._originalParent) {
            panel._originalParent.insertBefore(panel, panel._originalNextSibling);
        }
    }

    // Force re-render of TV widget (moving an iframe in DOM clears it, and container size changed)
    if (panel.id === 'tv-chart-panel' && window.renderTvChart) {
        setTimeout(() => {
            window.renderTvChart();
        }, 150);
    }
};

    function startLevelsPolling() {
        if (levelsPollingInterval) clearInterval(levelsPollingInterval);
        levelsPollingInterval = setInterval(() => {
            if (isLevelsViewActive) {
                runSilentLiveEvaluation();
                autoSyncDailyPlan(false, false);
            }
        }, 15000);
    }

    function stopLevelsPolling() {
        if (levelsPollingInterval) {
            clearInterval(levelsPollingInterval);
            levelsPollingInterval = null;
        }
    }

    // Safety net: when user switches back to this tab, immediately re-evaluate
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
            if (isLevelsViewActive || isLiveAlertsOn) {
                runSilentLiveEvaluation();
                autoSyncDailyPlan(false, false);
            }
            if (isLevelsViewActive) {
                startLevelsPolling();
            }
        } else {
            if (!isLiveAlertsOn) {
                stopLevelsPolling();
            }
        }
    });

    function isMarketOpen() {
        const now = new Date();
        // IST checks
        const istTime = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
        const day = istTime.getDay();
        if (day === 0 || day === 6) return false; // Weekend
        const hours = istTime.getHours();
        const mins = istTime.getMinutes();
        const timeVal = hours * 100 + mins;
        return timeVal >= 915 && timeVal <= 1530; // 09:15 to 15:30
    }

    let hasAutoScrolledOnLoad = false;

    function scrollToActiveChartLevel() {
        const highlightedChartAnn = document.querySelector('.chart-annotation.active-level-highlight');
        if (!highlightedChartAnn) return;

        setTimeout(() => {
            highlightedChartAnn.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 150);
    }

    async function runSilentLiveEvaluation(options = {}) {
        const { forceScroll = false } = options;
        
        const validLevels = allLevels.filter(l => !isNaN(l.pHigh));
        if (validLevels.length === 0) return;

        let currentPrice = null;
        let isSensex = (window.currentActiveAsset === 'SENSEX');
        let isGold = (window.currentActiveAsset === 'GOLD');
        let isBtc = (window.currentActiveAsset === 'BTC');
        let isSp500 = (window.currentActiveAsset === 'SP500');
        let isEurUsd = (window.currentActiveAsset === 'EURUSD');

        try {
            const res = await fetch('/api/livePrices');
            if (res.ok) {
                const data = await res.json();
                if (data && data.success) {
                    currentPrice = isSensex ? data.sensex : (isEurUsd ? data.eurusd : (isSp500 ? (data.sp500 || data.gspc) : (isBtc ? (data.btcusd || data.btcusdt) : (isGold ? data.xauusd : data.nifty))));
                }
            }
        } catch (e) {
            console.error("Live price fetch failed:", e);
        }

        if (isSensex && !currentPrice) {
            try {
                const r = await fetch('https://api.upstox.com/v2/historical-candle/intraday/BSE_INDEX%7CSENSEX/1minute');
                if (r.ok) {
                    const d = await r.json();
                    const c = d?.data?.candles;
                    if (Array.isArray(c) && c.length > 0) {
                        currentPrice = Number(c[0][4]);
                    }
                }
            } catch (e) {}
        }

        if (isEurUsd && !currentPrice) {
            try {
                const r = await fetch('https://forex-data-feed.swissquote.com/public-quotes/bboquotes/instrument/EUR/USD');
                if (r.ok) {
                    const d = await r.json();
                    if (Array.isArray(d) && d.length > 0) {
                        const prem = d[0].spreadProfilePrices?.find(p => p.spreadProfile === 'premium') || d[0].spreadProfilePrices?.[0];
                        if (prem && prem.bid && prem.ask) {
                            currentPrice = Number(((prem.bid + prem.ask) / 2).toFixed(5));
                        }
                    }
                }
            } catch(e) {}
        }

        if (isSp500 && !currentPrice) {
            try {
                const r = await fetch('https://query1.finance.yahoo.com/v8/finance/chart/%5EGSPC?interval=1m&range=1d');
                if (r.ok) {
                    const d = await r.json();
                    const closes = d.chart.result[0].indicators.quote[0].close;
                    const cleanCloses = closes.filter(c => c !== null);
                    if (cleanCloses.length > 0) currentPrice = cleanCloses[cleanCloses.length - 1];
                }
            } catch(e) {}
        }

        // BTC fallback: fetch from Coinbase if livePrices doesn't have BTC
        if (isBtc && !currentPrice) {
            try {
                const cbRes = await fetch('https://api.coinbase.com/v2/prices/BTC-USD/spot');
                if (cbRes.ok) {
                    const cbData = await cbRes.json();
                    if (cbData?.data?.amount) {
                        currentPrice = parseFloat(cbData.data.amount);
                    }
                }
            } catch (e) {
                console.error("Coinbase BTC price fetch failed:", e);
            }
        }
        // Final local fallback: use latest candle close if APIs are unavailable or CORS-blocked
        if (!currentPrice) {
            if (isSensex && window.sensexCandles && window.sensexCandles.length > 0) {
                currentPrice = window.sensexCandles[window.sensexCandles.length - 1].close;
            } else if (isSensex && window.sensexDailyPlanSummary && window.sensexDailyPlanSummary.length > 0 && window.sensexDailyPlanSummary[0].spot) {
                currentPrice = parseFloat(window.sensexDailyPlanSummary[0].spot);
            } else if (isEurUsd && window.eurusdCandles && window.eurusdCandles.length > 0) {
                currentPrice = window.eurusdCandles[window.eurusdCandles.length - 1].close;
            } else if (isGold && window.goldCandles && window.goldCandles.length > 0) {
                currentPrice = window.goldCandles[window.goldCandles.length - 1].close;
            } else if (isSp500 && window.sp500Candles && window.sp500Candles.length > 0) {
                currentPrice = window.sp500Candles[window.sp500Candles.length - 1].close;
            } else if (isBtc && window.btcCandles && window.btcCandles.length > 0) {
                currentPrice = window.btcCandles[window.btcCandles.length - 1].close;
            } else if (window.allCandles && window.allCandles.length > 0) {
                currentPrice = window.allCandles[window.allCandles.length - 1].close;
            }
        }
        
        if (!currentPrice) return;

        const floater = document.getElementById('level-price-floater');
        const floaterVal = document.getElementById('floater-price-val');
        const floaterTitle = document.getElementById('floater-title-text');
        
        if (floaterTitle) {
            floaterTitle.innerText = isSensex ? "SENSEX LIVE" : (isEurUsd ? "EUR/USD LIVE" : (isSp500 ? "S&P 500 LIVE" : (isBtc ? "BTC LIVE" : (isGold ? "GOLD LIVE" : "NIFTY LIVE"))));
        }
        
        const prevPrice = currentMarketPrice;
        currentMarketPrice = currentPrice;
        
        if (floater && floaterVal && !floater.classList.contains('user-closed')) {
            const oldPrice = parseFloat(floaterVal.innerText.replace(/,/g, '')) || 0;
            const locale = (isGold || isBtc || isSp500 || isEurUsd) ? 'en-US' : 'en-IN';
            const minDec = isEurUsd ? 4 : 2;
            const maxDec = isEurUsd ? 5 : 2;
            const formattedPrice = currentPrice.toLocaleString(locale, { minimumFractionDigits: minDec, maximumFractionDigits: maxDec });
            floaterVal.innerText = formattedPrice;
            if (oldPrice && currentPrice !== oldPrice) {
                const cls = currentPrice > oldPrice ? 'tick-up' : 'tick-down';
                floaterVal.classList.add(cls);
                setTimeout(() => floaterVal.classList.remove(cls), 1000);
            }
            if (floaterTitle) {
                floaterTitle.setAttribute('data-price', formattedPrice);
            }
            floater.classList.remove('hidden');
        }

        const activeCfgKey = (window.currentActiveAsset || 'NIFTY').toLowerCase();
        const assetParams = (window.assetParamsConfig && window.assetParamsConfig[activeCfgKey]) || {};
        const renderDelta = typeof assetParams.PRICE_RENDER_DELTA === 'number' ? assetParams.PRICE_RENDER_DELTA : (isSensex ? 15 : 5);
        const proximityMargin = typeof assetParams.LEVEL_PROXIMITY_MARGIN === 'number' ? assetParams.LEVEL_PROXIMITY_MARGIN : (isSensex ? 50 : 15);

        if (prevPrice === null || Math.abs(prevPrice - currentPrice) > renderDelta) {
            renderChart();
        }

        // Update AI Trade Decision TP1/SL outcomes and floating points on NIFTY ticks
        if (!isSensex && !isGold && !isBtc && !isSp500 && !isEurUsd && window.NiftyAiDecisions) {
            window.NiftyAiDecisions.evaluatePendingOutcomes({ currentPrice });
            renderAiTradeDecisionsLog();
            if (typeof maybeAutoScanNifty5mDecisions === 'function') {
                maybeAutoScanNifty5mDecisions();
            }
        }

        let insideLevels = [];
        let aboveLevels = [];
        let belowLevels = [];
        const price = currentPrice;

        validLevels.forEach(lvl => {
            const margin = lvl.isRange ? 0 : proximityMargin;
            const effectiveHigh = lvl.pHigh + margin;
            const effectiveLow = lvl.pLow - margin;
            
            if (price <= effectiveHigh && price >= effectiveLow) {
                insideLevels.push(lvl);
            } else if (effectiveLow > price) {
                aboveLevels.push(lvl);
            } else if (effectiveHigh < price) {
                belowLevels.push(lvl);
            }
        });

        let levelsToHighlight = [];
        if (insideLevels.length > 0) {
            levelsToHighlight = insideLevels;
        } else {
            if (aboveLevels.length > 0) {
                aboveLevels.sort((a, b) => a.pLow - b.pLow);
                levelsToHighlight.push(aboveLevels[0]);
            }
            if (belowLevels.length > 0) {
                belowLevels.sort((a, b) => b.pHigh - a.pHigh);
                levelsToHighlight.push(belowLevels[0]);
            }
        }
        
        const highlightIds = new Set(levelsToHighlight.map(l => l.id));

        validLevels.forEach(lvl => {
            const lHigh = lvl.pHigh;
            const lLow = lvl.pLow;
            
            // Visual Highlight Logic
            const cardEl = document.getElementById(lvl.id);
            const chartCardEl = document.getElementById(`chart-card-${lvl.id}`);
            const isHighlighted = highlightIds.has(lvl.id);
            
            if (cardEl) {
                if (isHighlighted) {
                    cardEl.classList.add('active-level-highlight');
                } else {
                    cardEl.classList.remove('active-level-highlight');
                }
            }
            if (chartCardEl) {
                if (isHighlighted) {
                    chartCardEl.classList.add('active-level-highlight');
                    
                    // Force expand highlighted levels in Visual Chart Map
                    const body = chartCardEl.querySelector('.chart-annotation-body');
                    const preview = chartCardEl.querySelector('.chart-annotation-preview');
                    const toggleIcon = chartCardEl.querySelector('.chart-annotation-toggle');
                    if (body && preview && toggleIcon && chartCardEl.classList.contains('is-collapsed-level')) {
                        body.style.display = 'block';
                        preview.style.display = 'none';
                        toggleIcon.innerText = '▼';
                        chartCardEl.classList.remove('is-collapsed-level');
                        chartCardEl.classList.add('is-expanded-level');
                    }
                } else {
                    chartCardEl.classList.remove('active-level-highlight');
                }
            }

            // Only trigger push alerts during active market hours (or 24/7 for BTC/GOLD)
            const marketActive = isBtc || isGold || isMarketOpen();
            if (marketActive) {
                // Initialize state for this level if missing
                if (!alertedLevels[lvl.id]) {
                    alertedLevels[lvl.id] = { in: false, out: false, wasInside: false };
                }

                const state = alertedLevels[lvl.id];
                const isInside = (price <= lHigh && price >= lLow);
                const assetName = isSensex ? 'Sensex' : (isEurUsd ? 'EUR/USD' : (isSp500 ? 'S&P 500' : (isBtc ? 'BTC' : (isGold ? 'GOLD' : 'Nifty'))));

                // Trigger IN alert
                if (isInside && !state.in) {
                    state.in = true;
                    state.wasInside = true;
                    const msg = `${assetName} entered level: ${lvl.rawPrice} (${lvl.behavior || lvl.bias})`;
                    triggerSystemAlert(`Level Entry: ${lvl.source || 'BT'}`, msg);
                }

                // Trigger OUT alert if price was inside level and has moved strictly outside
                if (state.wasInside && !isInside && !state.out) {
                    state.out = true;
                    const dir = price > lHigh ? 'above' : 'below';
                    const msg = `${assetName} moved strictly ${dir} level ${lvl.rawPrice}`;
                    triggerSystemAlert(`Level Exit: ${lvl.source || 'BT'}`, msg);
                }
            }
        });

        // Auto-scroll ONLY to active chart annotation on Visual Chart Map on initial load once (never touches Mapped Levels panel)
        if (levelsToHighlight.length > 0 && !hasAutoScrolledOnLoad && forceScroll) {
            scrollToActiveChartLevel();
            hasAutoScrolledOnLoad = true;
        }
    }

    function triggerSystemAlert(title, body) {
        // In-app toast
        import('../utils/toast.js').then(m => m.showToast(`🚨 ${title}: ${body}`, 8000));
        
        // OS Notification
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            const options = {
                body,
                icon: './icons/icon-192.png',
                badge: './icons/icon-192.png',
                vibrate: [200, 100, 200]
            };
            if (navigator.serviceWorker) {
                navigator.serviceWorker.getRegistration().then(reg => {
                    if (reg) reg.showNotification(title, options);
                    else new Notification(title, options);
                }).catch(() => new Notification(title, options));
            } else {
                new Notification(title, options);
            }
        }
    }

    const floaterToggleBtn = document.getElementById('btn-toggle-floater');
    const floater = document.getElementById('level-price-floater');
    if (floaterToggleBtn && floater) {
        floaterToggleBtn.addEventListener('click', () => {
            floater.classList.toggle('minimized');
            if (floater.classList.contains('minimized')) {
                floaterToggleBtn.innerText = '+';
            } else {
                floaterToggleBtn.innerText = '−';
            }
        });
    }

    // Floater Drag Logic
    const floaterHeader = floater ? floater.querySelector('.floater-header') : null;
    if (floaterHeader && floater) {
        let isDragging = false;
        let startX, startY, initialLeft, initialTop;

        const onMouseMove = (e) => {
            if (!isDragging) return;
            if (e.cancelable && e.type.includes('touch')) e.preventDefault(); // prevent scroll while dragging
            const clientX = e.type.includes('mouse') ? e.clientX : e.touches[0].clientX;
            const clientY = e.type.includes('mouse') ? e.clientY : e.touches[0].clientY;
            
            const dx = clientX - startX;
            const dy = clientY - startY;
            
            floater.style.right = 'auto';
            floater.style.bottom = 'auto';
            floater.style.left = `${initialLeft + dx}px`;
            floater.style.top = `${initialTop + dy}px`;
        };

        const onMouseUp = () => {
            if (!isDragging) return;
            isDragging = false;
            floater.style.transition = '';
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('touchmove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
            document.removeEventListener('touchend', onMouseUp);
        };

        const onMouseDown = (e) => {
            if (e.target.closest('.btn-close-floater')) return;
            isDragging = true;
            startX = e.type.includes('mouse') ? e.clientX : e.touches[0].clientX;
            startY = e.type.includes('mouse') ? e.clientY : e.touches[0].clientY;
            
            const rect = floater.getBoundingClientRect();
            initialLeft = rect.left;
            initialTop = rect.top;

            floater.style.transition = 'none';
            floater.style.right = 'auto';
            floater.style.bottom = 'auto';
            floater.style.left = `${initialLeft}px`;
            floater.style.top = `${initialTop}px`;

            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('touchmove', onMouseMove, { passive: false });
            document.addEventListener('mouseup', onMouseUp);
            document.addEventListener('touchend', onMouseUp);
        };
        
        floaterHeader.addEventListener('mousedown', onMouseDown);
        floaterHeader.addEventListener('touchstart', onMouseDown, { passive: false });
    }



    // Listen for tab view changes to trigger evaluation and live price polling
    window.addEventListener('view-changed', (e) => {
        if (e.detail && e.detail.view === 'levels') {
            isLevelsViewActive = true;
            runSilentLiveEvaluation({ forceScroll: !hasAutoScrolledOnLoad });
            startLevelsPolling();
            autoSyncDailyPlan(false, false);
            const currentAsset = window.currentActiveAsset || 'NIFTY';
            const activeMap = {
                'NIFTY': btnNifty,
                'SENSEX': btnSensex,
                'GOLD': btnGold,
                'BTC': btnBtc,
                'SP500': btnSp500,
                'EURUSD': btnEurUsd
            };
            const currentBtn = activeMap[currentAsset] || btnNifty;
            if (currentBtn && typeof currentBtn.scrollIntoView === 'function') {
                setTimeout(() => {
                    currentBtn.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
                }, 100);
            }
        } else {
            isLevelsViewActive = false;
            if (!isLiveAlertsOn) {
                stopLevelsPolling();
            }
        }
    });

    const btnNifty = document.getElementById('btn-asset-nifty');
    const btnSensex = document.getElementById('btn-asset-sensex');
    const btnGold = document.getElementById('btn-asset-gold');
    const btnBtc = document.getElementById('btn-asset-btc');
    const btnSp500 = document.getElementById('btn-asset-sp500');
    const btnEurUsd = document.getElementById('btn-asset-eurusd');

    function setActiveAssetButton(activeBtn) {
        [btnNifty, btnSensex, btnGold, btnBtc, btnSp500, btnEurUsd].forEach(b => {
            if (!b) return;
            const hadDot = b.classList.contains('btn-tab-updated');
            b.className = (b === activeBtn) ? 'btn-primary' : 'btn-secondary';
            if (hadDot && b !== activeBtn) {
                b.classList.add('btn-tab-updated');
            }
        });
        if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
            activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
        }
    }

    if (btnNifty && btnGold) {
        btnNifty.addEventListener('click', () => {
            window.currentActiveAsset = 'NIFTY';
            setActiveAssetButton(btnNifty);
            initLevels(false);
            autoSyncDailyPlan(false, false);
        });
        if (btnSensex) {
            btnSensex.addEventListener('click', () => {
                window.currentActiveAsset = 'SENSEX';
                setActiveAssetButton(btnSensex);
                initLevels(false);
                autoSyncDailyPlan(false, false);
            });
        }
        btnGold.addEventListener('click', () => {
            window.currentActiveAsset = 'GOLD';
            setActiveAssetButton(btnGold);
            initLevels(false);
            autoSyncDailyPlan(false, false);
        });
        if (btnBtc) {
            btnBtc.addEventListener('click', () => {
                window.currentActiveAsset = 'BTC';
                setActiveAssetButton(btnBtc);
                initLevels(false);
                autoSyncDailyPlan(false, false);
            });
        }
        if (btnSp500) {
            btnSp500.addEventListener('click', () => {
                window.currentActiveAsset = 'SP500';
                setActiveAssetButton(btnSp500);
                initLevels(false);
                autoSyncDailyPlan(false, false);
            });
        }
        if (btnEurUsd) {
            btnEurUsd.addEventListener('click', () => {
                window.currentActiveAsset = 'EURUSD';
                setActiveAssetButton(btnEurUsd);
                initLevels(false);
                autoSyncDailyPlan(false, false);
            });
        }
    }

    // ===================== AI TRADE DECISIONS LOG (5M CLOSE ENGINE) =====================
    const AI_DECISIONS_PAGE_SIZE = 8;
    let aiDecisionsCurrentPage = 1;

    function renderAiTradeDecisionsLog() {
        const tbody = document.getElementById('ai-decisions-tbody');
        const countBadge = document.getElementById('ai-decisions-count-badge');
        const tpslRatioEl = document.getElementById('ai-decisions-tpsl-ratio');
        const netPtsEl = document.getElementById('ai-decisions-net-pts');
        const cooldownLabelEl = document.getElementById('ai-cooldown-label');
        const minRrLabelEl = document.getElementById('ai-min-rr-label');
        const filterSelect = document.getElementById('filter-ai-decision');
        const paginationWrap = document.getElementById('ai-decisions-pagination');
        const pageInfoEl = document.getElementById('ai-decisions-page-info');
        const pageNumEl = document.getElementById('ai-decisions-page-num');
        const btnPrev = document.getElementById('btn-ai-page-prev');
        const btnNext = document.getElementById('btn-ai-page-next');

        if (!tbody || !window.NiftyAiDecisions) return;

        if (cooldownLabelEl && typeof window.NiftyAiDecisions.getCooldownMinutes === 'function') {
            cooldownLabelEl.textContent = `${window.NiftyAiDecisions.getCooldownMinutes()}m`;
        }
        if (minRrLabelEl && typeof window.NiftyAiDecisions.getMinRiskReward === 'function') {
            minRrLabelEl.textContent = `1:${Number(window.NiftyAiDecisions.getMinRiskReward()).toFixed(1)}`;
        }

        const allEntries = window.NiftyAiDecisions.loadDecisionsLog() || [];
        if (countBadge) countBadge.textContent = allEntries.length;

        // Calculate summary stats strictly across taken (YES) resolved trades
        const yesEntries = allEntries.filter(r => r.decision === 'YES');
        const yesResolved = yesEntries.filter(r => r.outcome === 'TP' || r.outcome === 'SL');
        const tpCount = yesResolved.filter(r => r.outcome === 'TP').length;
        const slCount = yesResolved.filter(r => r.outcome === 'SL').length;
        const netPoints = Number(yesResolved.reduce((acc, r) => acc + (Number(r.points) || 0), 0).toFixed(1));

        if (tpslRatioEl) {
            if (tpCount + slCount > 0) {
                const winPct = Math.round((tpCount / (tpCount + slCount)) * 100);
                tpslRatioEl.textContent = `${tpCount} TP / ${slCount} SL (${winPct}%)`;
                tpslRatioEl.style.display = 'inline-block';
            } else if (allEntries.length > 0) {
                tpslRatioEl.textContent = `0 TP / 0 SL (${yesEntries.length} YES)`;
                tpslRatioEl.style.display = 'inline-block';
            } else {
                tpslRatioEl.style.display = 'none';
            }
        }

        if (netPtsEl) {
            if (tpCount + slCount > 0) {
                const sign = netPoints > 0 ? '+' : '';
                netPtsEl.textContent = `Net: ${sign}${netPoints} pts`;
                netPtsEl.style.display = 'inline-block';
                netPtsEl.style.color = netPoints >= 0 ? '#34d399' : '#f87171';
                netPtsEl.style.background = netPoints >= 0 ? 'rgba(16, 185, 129, 0.16)' : 'rgba(239, 68, 68, 0.16)';
                netPtsEl.style.borderColor = netPoints >= 0 ? 'rgba(16, 185, 129, 0.35)' : 'rgba(239, 68, 68, 0.35)';
            } else {
                netPtsEl.style.display = 'none';
            }
        }

        const filterMode = filterSelect ? filterSelect.value : 'ALL';
        const filtered = allEntries.filter(r => {
            if (filterMode === 'YES') return r.decision === 'YES';
            if (filterMode === 'NO') return r.decision === 'NO';
            if (filterMode === 'TP') return r.outcome === 'TP';
            if (filterMode === 'SL') return r.outcome === 'SL';
            if (filterMode === 'PENDING') return r.outcome === 'PENDING';
            return true;
        });

        if (filtered.length === 0) {
            if (paginationWrap) paginationWrap.style.display = 'none';
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" style="padding: 20px; text-align: center; color: #64748b; font-style: italic;">
                        ${allEntries.length === 0
                            ? 'No 5M level-close AI evaluations logged yet. Evaluations trigger automatically when a 5M candle closes across a level (or click <strong>⚡ Scan 5M Closes</strong>).'
                            : 'No AI trade decisions match the selected filter.'}
                    </td>
                </tr>`;
            return;
        }

        const totalPages = Math.max(1, Math.ceil(filtered.length / AI_DECISIONS_PAGE_SIZE));
        if (aiDecisionsCurrentPage > totalPages) aiDecisionsCurrentPage = totalPages;
        if (aiDecisionsCurrentPage < 1) aiDecisionsCurrentPage = 1;
        const startIdx = (aiDecisionsCurrentPage - 1) * AI_DECISIONS_PAGE_SIZE;
        const pageItems = filtered.slice(startIdx, startIdx + AI_DECISIONS_PAGE_SIZE);

        if (paginationWrap) {
            paginationWrap.style.display = filtered.length > 0 ? 'flex' : 'none';
            if (pageInfoEl) pageInfoEl.textContent = `Showing ${startIdx + 1}–${startIdx + pageItems.length} of ${filtered.length}`;
            if (pageNumEl) pageNumEl.textContent = `Page ${aiDecisionsCurrentPage} / ${totalPages}`;
            if (btnPrev) {
                btnPrev.disabled = aiDecisionsCurrentPage <= 1;
                btnPrev.style.opacity = btnPrev.disabled ? '0.45' : '1';
            }
            if (btnNext) {
                btnNext.disabled = aiDecisionsCurrentPage >= totalPages;
                btnNext.style.opacity = btnNext.disabled ? '0.45' : '1';
            }
        }

        tbody.innerHTML = pageItems.map(entry => {
            const isYes = entry.decision === 'YES';
            const decisionBadge = isYes
                ? `<span style="display:inline-block; padding:3px 9px; border-radius:999px; font-weight:700; font-size:0.74rem; background:rgba(16,185,129,0.18); color:#34d399; border:1px solid rgba(16,185,129,0.4);">✅ YES</span>`
                : `<span style="display:inline-block; padding:3px 9px; border-radius:999px; font-weight:700; font-size:0.74rem; background:rgba(239,68,68,0.18); color:#f87171; border:1px solid rgba(239,68,68,0.4);">⛔ NO</span>`;

            const resolvedType = (entry.tradeType || entry.type || 'BUY').toUpperCase();
            const isBuy = resolvedType === 'BUY';
            const typeBadge = isBuy
                ? `<span style="display:inline-block; padding:3px 8px; border-radius:6px; font-weight:700; font-size:0.73rem; background:rgba(59,130,246,0.16); color:#60a5fa; border:1px solid rgba(59,130,246,0.35);">▲ BUY</span>`
                : `<span style="display:inline-block; padding:3px 8px; border-radius:6px; font-weight:700; font-size:0.73rem; background:rgba(249,115,22,0.16); color:#fb923c; border:1px solid rgba(249,115,22,0.35);">▼ SELL</span>`;

            const resolvedAt = entry.outcomeTime || entry.resolvedTimeIst;
            let outcomeHtml = '';
            if (entry.outcome === 'TP') {
                outcomeHtml = `<span style="display:inline-block; padding:3px 9px; border-radius:999px; font-weight:700; font-size:0.74rem; background:rgba(16,185,129,0.2); color:#10b981; border:1px solid rgba(16,185,129,0.45);">🎯 TP (TP1 Hit)</span>`;
                if (resolvedAt) {
                    outcomeHtml += `<div style="font-size:0.68rem; color:#64748b; margin-top:2px;">at ${resolvedAt}</div>`;
                }
            } else if (entry.outcome === 'SL') {
                outcomeHtml = `<span style="display:inline-block; padding:3px 9px; border-radius:999px; font-weight:700; font-size:0.74rem; background:rgba(239,68,68,0.2); color:#ef4444; border:1px solid rgba(239,68,68,0.45);">🛑 SL Hit</span>`;
                if (resolvedAt) {
                    outcomeHtml += `<div style="font-size:0.68rem; color:#64748b; margin-top:2px;">at ${resolvedAt}</div>`;
                }
            } else {
                outcomeHtml = `<span style="display:inline-block; padding:3px 9px; border-radius:999px; font-weight:600; font-size:0.72rem; background:rgba(234,179,8,0.15); color:#facc15; border:1px solid rgba(234,179,8,0.35);">⏳ PENDING</span>`;
            }

            const livePts = typeof entry.livePoints === 'number' ? entry.livePoints : entry.floatingPoints;
            let pointsHtml = '<span style="color:#64748b;">—</span>';
            if (typeof entry.points === 'number' && (entry.outcome === 'TP' || entry.outcome === 'SL')) {
                const sign = entry.points > 0 ? '+' : '';
                const color = entry.points >= 0 ? '#10b981' : '#ef4444';
                pointsHtml = `<span style="font-weight:700; font-size:0.84rem; color:${color};">${sign}${entry.points.toFixed(1)} pts</span>`;
                if (entry.tp1Price && entry.slPrice) {
                    pointsHtml += `<div style="font-size:0.68rem; color:#64748b; margin-top:2px;">TP1: ${Math.round(entry.tp1Price)} | SL: ${Math.round(entry.slPrice)}</div>`;
                }
            } else if (typeof livePts === 'number') {
                const sign = livePts > 0 ? '+' : '';
                const color = livePts >= 0 ? '#34d399' : '#f87171';
                pointsHtml = `<span style="font-weight:600; font-size:0.78rem; color:${color}; opacity:0.85;">${sign}${livePts.toFixed(1)} pts (live)</span>`;
                if (entry.tp1Price && entry.slPrice) {
                    pointsHtml += `<div style="font-size:0.68rem; color:#64748b; margin-top:2px;">TP1: ${Math.round(entry.tp1Price)} | SL: ${Math.round(entry.slPrice)}</div>`;
                }
            }

            const chartBtn = entry.screenshotDataUrl
                ? `<button type="button" onclick="window.previewAiDecisionChart('${entry.id}')" style="margin-left:6px; padding:2px 6px; font-size:0.68rem; border-radius:4px; background:rgba(99,102,241,0.16); color:#a5b4fc; border:1px solid rgba(99,102,241,0.35); cursor:pointer;">🖼️ Chart</button>`
                : '';

            const safeLogic = String(entry.logic || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
            const isCooldownTrig = entry.triggerType === 'RETOUCH_30M' || entry.triggerReason === 'COOLDOWN_30M_CLOSE';
            const triggerLabel = isCooldownTrig ? '⏱️ 30m Cooldown Close' : '⚡ First 5M Close';
            const timeTxt = entry.timeDisplay || entry.candleTimeIst || '--:--';
            const dateTxt = entry.sessionDate || entry.candleDateIst || '';
            const tagTxt = String(entry.tag || entry.levelTag || 'LVL').replace(/[\[\]]/g, '');
            const closeVal = Number(entry.entryPrice ?? entry.closePrice ?? 0);
            const modelTxt = entry.model || entry.modelUsed || 'gemini-flash';

            const rrVal = Number(entry.rrRatio);
            const rrBadge = (!isNaN(rrVal) && rrVal > 0)
                ? `<div style="font-size:0.67rem; color:${rrVal >= 2 ? '#34d399' : '#f87171'}; margin-top:2px;">R:R 1:${rrVal.toFixed(2)}</div>`
                : '';

            return `
                <tr style="border-bottom: 1px solid rgba(148, 163, 184, 0.12);">
                    <td style="padding: 9px 10px; vertical-align: top; white-space: nowrap;">
                        <div style="font-weight: 700; color: #f8fafc;">${timeTxt} ${dateTxt ? `<span style="font-size:0.7rem; color:#64748b;">(${dateTxt})</span>` : ''}</div>
                        <div style="font-size: 0.75rem; color: #cbd5e1; margin-top: 2px;">
                            <strong style="color:#818cf8;">[${tagTxt}]</strong> @ ${Number(entry.levelPrice || 0).toFixed(0)}
                            <span style="color:#94a3b8;">(Close: ${closeVal.toFixed(1)})</span>
                        </div>
                        <div style="font-size: 0.67rem; color: #64748b; margin-top: 2px;">${triggerLabel}</div>
                    </td>
                    <td style="padding: 9px 10px; text-align: center; vertical-align: top; white-space: nowrap;">
                        ${decisionBadge}
                        ${rrBadge}
                        ${entry.confidence ? `<div style="font-size:0.67rem; color:#94a3b8; margin-top:2px;">Conf: ${entry.confidence}</div>` : ''}
                    </td>
                    <td style="padding: 9px 10px; text-align: center; vertical-align: top; white-space: nowrap;">
                        ${typeBadge}
                    </td>
                    <td style="padding: 9px 10px; text-align: center; vertical-align: top; white-space: nowrap;">
                        ${outcomeHtml}
                    </td>
                    <td style="padding: 9px 10px; text-align: center; vertical-align: top; white-space: nowrap;">
                        ${pointsHtml}
                    </td>
                    <td style="padding: 9px 10px; vertical-align: top; color: #e2e8f0; line-height: 1.4; min-width: 240px;">
                        <div>${safeLogic}</div>
                        <div style="font-size:0.68rem; color:#64748b; margin-top:4px; display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                            <span>Model: ${modelTxt}</span>
                            ${chartBtn}
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    window.previewAiDecisionChart = function(decisionId) {
        if (!window.NiftyAiDecisions) return;
        const list = window.NiftyAiDecisions.loadDecisionsLog() || [];
        const item = list.find(r => r.id === decisionId);
        if (!item || !item.screenshotDataUrl) return;

        let modal = document.getElementById('ai-decision-chart-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'ai-decision-chart-modal';
            modal.style.cssText = 'position:fixed; inset:0; z-index:99999; background:rgba(2,6,23,0.85); display:flex; align-items:center; justify-content:center; padding:16px;';
            document.body.appendChild(modal);
        }
        const tagTxt = String(item.tag || item.levelTag || 'LVL').replace(/[\[\]]/g, '');
        const typeTxt = (item.tradeType || item.type || 'BUY').toUpperCase();
        const closeVal = Number(item.entryPrice ?? item.closePrice ?? 0).toFixed(1);
        const timeTxt = item.timeDisplay || item.candleTimeIst || '--:--';
        modal.innerHTML = `
            <div style="background:#0f172a; border:1px solid rgba(148,163,184,0.25); border-radius:12px; max-width:780px; width:100%; padding:14px; box-shadow:0 20px 50px rgba(0,0,0,0.6);">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                    <div style="font-weight:700; color:#f8fafc; font-size:0.9rem;">
                        🤖 [${tagTxt}] ${typeTxt} @ ${closeVal} (${timeTxt}) — Decision: ${item.decision} (${item.outcome})
                    </div>
                    <button type="button" onclick="document.getElementById('ai-decision-chart-modal').style.display='none'" style="background:transparent; border:none; color:#94a3b8; font-size:1.2rem; cursor:pointer;">✕</button>
                </div>
                <img src="${item.screenshotDataUrl}" alt="5M Chart Snapshot" style="width:100%; border-radius:8px; border:1px solid rgba(148,163,184,0.2);" />
                <div style="margin-top:10px; font-size:0.8rem; color:#cbd5e1; line-height:1.45;">
                    <strong>AI Logic:</strong> ${String(item.logic || '').replace(/</g, '&lt;').replace(/>/g, '&gt;')}
                </div>
            </div>
        `;
        modal.style.display = 'flex';
    };

    const filterAiDecisionEl = document.getElementById('filter-ai-decision');
    if (filterAiDecisionEl) {
        filterAiDecisionEl.addEventListener('change', () => {
            aiDecisionsCurrentPage = 1;
            renderAiTradeDecisionsLog();
        });
    }

    const btnAiPagePrev = document.getElementById('btn-ai-page-prev');
    if (btnAiPagePrev) {
        btnAiPagePrev.addEventListener('click', (e) => {
            e.stopPropagation();
            if (aiDecisionsCurrentPage > 1) {
                aiDecisionsCurrentPage -= 1;
                renderAiTradeDecisionsLog();
            }
        });
    }

    const btnAiPageNext = document.getElementById('btn-ai-page-next');
    if (btnAiPageNext) {
        btnAiPageNext.addEventListener('click', (e) => {
            e.stopPropagation();
            aiDecisionsCurrentPage += 1;
            renderAiTradeDecisionsLog();
        });
    }

    let lastAiAutoScanAtMs = 0;
    let isAiSessionScanRunning = false;

    async function runNifty5mDecisionsSessionScan({ manual = false } = {}) {
        if (!window.NiftyAiDecisions || isAiSessionScanRunning) return [];
        const todayIst = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

        if (!manual) {
            try {
                if (localStorage.getItem('niftyAiUserClearedDate') === todayIst) return [];
            } catch (e) {}
            if (Date.now() - lastAiAutoScanAtMs < 60000) return [];
        } else {
            try { localStorage.removeItem('niftyAiUserClearedDate'); } catch (e) {}
        }

        isAiSessionScanRunning = true;
        lastAiAutoScanAtMs = Date.now();
        try {
            let candles5m = typeof window.NiftyAiDecisions.fetchSession5mCandles === 'function'
                ? await window.NiftyAiDecisions.fetchSession5mCandles()
                : ((window.niftyCandlesData && Array.isArray(window.niftyCandlesData.timeframe5m))
                    ? window.niftyCandlesData.timeframe5m
                    : (Array.isArray(window.allCandles) ? window.allCandles : []));

            if (!candles5m || candles5m.length < 2) return [];

            // Prefer timestamped intraday briefings from dailyPlanData; include strictly non-plan manual levels only
            const planLevels = Array.isArray(window.dailyPlanData) ? window.dailyPlanData : [];
            const planBehaviorSet = new Set(planLevels.map(p => String(p.behavior || '').trim()).filter(Boolean));
            const manualLevels = Array.isArray(allLevels)
                ? allLevels.filter(l => {
                    if (l.timestamp) return false;
                    const idStr = String(l.id || '');
                    const srcStr = String(l.source || '');
                    const behStr = String(l.behavior || '').trim();
                    if (idStr.startsWith('lvl-plan-')) return false;
                    if (/\bAI Briefing\b|\bDaily Plan\b/i.test(srcStr)) return false;
                    if (behStr && planBehaviorSet.has(behStr)) return false;
                    return true;
                })
                : [];
            const levelsToScan = planLevels.length > 0 ? [...planLevels, ...manualLevels] : (Array.isArray(allLevels) ? allLevels : []);
            if (levelsToScan.length === 0) return [];

            const created = await window.NiftyAiDecisions.scanSessionCandlesForLevels({
                candles5m,
                levels: levelsToScan
            });
            renderAiTradeDecisionsLog();
            return created || [];
        } catch (err) {
            console.warn('AI 5M Session Scan note:', err);
            return [];
        } finally {
            isAiSessionScanRunning = false;
        }
    }

    function maybeAutoScanNifty5mDecisions() {
        if (!window.currentUser) return;
        const activeAsset = (window.currentActiveAsset || 'NIFTY').toUpperCase();
        if (activeAsset !== 'NIFTY') return;
        runNifty5mDecisionsSessionScan({ manual: false });
    }

    window.addEventListener('auth-changed', (e) => {
        if (e && e.detail && e.detail.loggedIn) {
            setTimeout(() => maybeAutoScanNifty5mDecisions(), 1500);
        }
    });

    const btnAiDecisionsClear = document.getElementById('btn-ai-decisions-clear');
    if (btnAiDecisionsClear) {
        btnAiDecisionsClear.addEventListener('click', (e) => {
            e.stopPropagation();
            if (confirm('Clear all logged AI 5M level-close trade decisions and reset 30m cooldown history?')) {
                if (window.NiftyAiDecisions) {
                    window.NiftyAiDecisions.clearDecisionsLog();
                }
                renderAiTradeDecisionsLog();
            }
        });
    }

    const btnAiDecisionsScan = document.getElementById('btn-ai-decisions-scan');
    if (btnAiDecisionsScan) {
        btnAiDecisionsScan.addEventListener('click', async (e) => {
            e.stopPropagation();
            if (!window.NiftyAiDecisions) return;

            // Ensure collapsible body is open so user sees progress
            const body = document.getElementById('ai-decisions-body');
            const header = document.getElementById('ai-decisions-header');
            if (body && body.style.display === 'none' && header) {
                togglePanel('ai-decisions-body', header);
            }

            const origText = btnAiDecisionsScan.innerHTML;
            btnAiDecisionsScan.disabled = true;
            btnAiDecisionsScan.innerHTML = '⏳ Scanning 5M...';

            try {
                const created = await runNifty5mDecisionsSessionScan({ manual: true });
                import('../utils/toast.js').then(m => m.showToast(`🤖 Scanned 5M session: ${created.length} new AI trade evaluation(s) logged.`));
            } catch (scanErr) {
                console.error('AI 5M Session Scan Error:', scanErr);
            } finally {
                btnAiDecisionsScan.disabled = false;
                btnAiDecisionsScan.innerHTML = origText;
            }
        });
    }

    window.addEventListener('nifty-ai-decisions-updated', () => {
        renderAiTradeDecisionsLog();
    });

    window.addEventListener('message', (e) => {
        if (e.data && e.data.type === 'NIFTY_AI_DECISIONS_UPDATED') {
            renderAiTradeDecisionsLog();
        }
    });

    // Instant cross-tab/window synchronization with interactive charts
    window.addEventListener('storage', (e) => {
        const activeAsset = (window.currentActiveAsset || 'NIFTY').toUpperCase();
        const keys = getScorecardStorageKeys(activeAsset);
        if (e.key === keys.statsKey || e.key === keys.logKey || e.key === 'levelsScorecardHistory' || e.key === 'levelsLoggedReviews') {
            loadScorecardHistory(activeAsset);
            renderScorecard();
        }
        if (e.key === 'niftyAiTradeDecisionsLog_v1') {
            renderAiTradeDecisionsLog();
        }
    });

    renderAiTradeDecisionsLog();

    // Call init when module loads
    window.currentActiveAsset = 'NIFTY';
    initLevels(false, false, { isLiveSync: false });
    startLevelsPolling();
    autoSyncDailyPlan(false, false).finally(() => {
        isInitialLevelsLoad = false;
        maybeAutoScanNifty5mDecisions();
    });
    setTimeout(() => {
        isInitialLevelsLoad = false;
    }, 4000);
}

