window.btcDailyPlanData = [
{
    "source": "AI",
    "timestamp": "2026-12-23T20:02:17+05:30",
    "timeDisplay": "08:02 PM, Dec 23",
    "price": "46698.36",
    "bias": "bullish",
    "behavior": "[WED 20:02] [B1]: \u26a0\ufe0f BACKUP \u2014 5M liquidity sweep below $46,698.36 + 5M body close back above with positive Spot CVD absorption",
    "tp": "47,098.36 / 47,338.36",
    "sl": "46,498.36",
    "status": "na"
  },
  {
    "source": "AI",
    "timestamp": "2026-12-23T20:02:17+05:30",
    "timeDisplay": "08:02 PM, Dec 23",
    "price": "46942.2",
    "bias": "bullish",
    "behavior": "[WED 20:02] [B2]: \u26a0\ufe0f BACKUP \u2014 15M full-body close above $46,942.20 with >1.2x volume and expanding OI (short-covering squeeze)",
    "tp": "47,358.88 / 47,608.89",
    "sl": "46,733.86",
    "status": "na"
  },
  {
    "source": "AI",
    "timestamp": "2026-12-23T20:02:17+05:30",
    "timeDisplay": "08:02 PM, Dec 23",
    "price": "46792.5",
    "bias": "bearish",
    "behavior": "[WED 20:02] [S1]: \u2605 A+ PRIMARY \u2014 5M liquidity sweep above $46,792.50 (15M bearish FVG) + 5M rejection body close back below with negative Spot/Perp CVD",
    "tp": "46,392.50 / 46,152.50",
    "sl": "46,992.50",
    "status": "na"
  },
  {
    "source": "AI",
    "timestamp": "2026-12-23T20:02:17+05:30",
    "timeDisplay": "08:02 PM, Dec 23",
    "price": "46651.69",
    "bias": "bearish",
    "behavior": "[WED 20:02] [S2]: \u2605 A+ PRIMARY \u2014 15M full-body close below $46,651.69 (VAL) with expanding OI and negative Spot CVD, confirming a long-liquidation cascade",
    "tp": "46,235.01 / 45,985.00",
    "sl": "46,860.03",
    "status": "na"
  }
];

window.btcDailyPlanSummary = [
{
    "id": "BTC_20261223_200220",
    "timestamp": "2026-12-23T20:02:20+05:30",
    "timeDisplay": "08:02 PM, Dec 23",
    "spot": "46750.53",
    "trigger": "Stale Plan Refresh (93.3h elapsed >= 4.0h max gap",
    "source": "BTC-AI",
    "text": "# ₿ Bitcoin (BTC/USD) Tactical Update (08:00 PM IST - Dec 23, 2026 | Spot: $46750.53 | Trigger: Stale Plan Refresh (93.3h elapsed >= 4.0h max gap))\n\n> ⚠️ **Data notes:** The telemetry file was stamped at spot $46,742.20, and the live spot is $46,750.53 (+$8.33). I kept the file's levels unchanged. The prompt's Day High/Low ($49,473.40 / $45,128.53) differs from the file's 24H High/Low ($48,146.68 / $46,680.32). Possible causes are a different window or venue. I did not reconcile them. Raw order-book depth was not provided.\n\n## 🎯 Daily Bias\n- **Bias:** ⚪ NEUTRAL (rotational, bearish short-term skew). Score -0.5 / +6.0.\n- **Invalidation reference:** 00:00 UTC Open $48,033.77 (05:30 AM IST). PDL $44,640.09. PDH $49,588.00.\n- **Directive:** Avoid mid-range chasing. Prefer the 5M sweep reversal [S1] and the 15M breakdown [S2]. Treat longs as BACKUP.\n\n## 1. Market Structure & Crypto-Native Orderflow (v2)\n- **Structure:** Spot $46,750.53 sits below the 15M EMA9 ($46,971.64) and EMA21 ($47,106.04). 15M ADX is 27.3, a strong bearish trend, and 15M ATR is $166.67. The 4H trend is still bullish (above 4H EMA9 $46,688.62 and EMA21 $46,300.50). The 1H is a mild bearish pullback (1H EMA9 $47,077.78). The 200 EMA is $46,465.99.\n- **Taker CVD:** 1H Spot CVD is -143.3 BTC (4H -488.4). 1H Perp CVD is -733.2 BTC (4H -465.6). Regime: 🩸 **Synchronized Bearish Dump**. Perp selling is the heavier side on the 1H, and Spot is the heavier side on the 4H.\n- **OI quadrant:** 1H price is -0.55% with 1H OI Δ at +0.05% (+57 BTC). 4H OI Δ is +0.40% (+465 BTC). Total OI is 116,834 BTC ($5.48B). Regime: consolidation / equilibrium coil. Top Trader L/S is 2.31 (69.8% long). Longs are crowded, which favors a long flush.\n- **Funding and basis:** Funding is +0.0100% (neutral baseline). The spot-perp basis is a spot premium of -$26.0 (-0.056%), which is an institutional spot bid with perp hedging. This is a mild offset to the bearish CVD.\n- **Intermarket and SMT:** BTC/ETH shows no active SMT divergence (ETH $1,499.36, -1.22% over 4H). NQ=F $27,764.75 is bearish. DXY 106.432 is bullish, a headwind for BTC. ES=F $7,382.25 is bearish. All three are headwinds.\n- **Macro:** Fear & Greed is 10 (extreme fear). BTC.D is 53.8% and USDT.D is 9.7%. An unfilled CME gap sits above at $47,050.00. 🔴 High-impact crypto news is flagged, so expect wick risk.\n\n## 2. SMC, Volume Profile & Liquidation Magnets\n- **Anchors:** 00:00 UTC Open is $48,033.77. The Asian range is $46,698.36–$48,146.68. The US Spot ETF window (13:30–20:00 UTC) range is $46,680.32–$47,310.75.\n- **Volume profile:** 24H POC is $47,294.01. VAH is $48,303.36 and VAL is $46,651.69. The 00:00 UTC VWAP is $47,252.51.\n- **Buy-side liquidity:** Resting stops sit above $46,942.20 and above PDH $49,588.00.\n  - 50x short liquidation magnet: **$49,013.32**\n  - 25x short liquidation pool: **$50,480.58**\n- **Sell-side liquidity:** Resting stops sit below $46,698.36 and below PDL $44,640.09.\n  - 50x long liquidation magnet: **$45,840.07**\n  - 25x long liquidation pool: **$43,667.58**\n- **Unmitigated FVGs (only those in the file):**\n  - 15M Bearish FVG $46,792.50–$46,874.77 (supply, the [S1] zone).\n  - 1H Bullish FVG $45,570.00–$46,680.32 (demand).\n- **Reading:** The intraday targets below ($46,152–$47,608) fall short of the 50x/25x pools. Those pools are extension magnets for a larger move, not setup TPs.\n\n## 3. Chop / No-Trade Zone\n- **Range:** $47,207.51–$48,078.77 (POC, VWAP and Daily Open equilibrium). Spot is below it, so the zone is overhead resistance and the CME gap ($47,050) is a magnet.\n- **Also avoid:** Unconfirmed entries between $46,698 and $46,942 until a 5M sweep or a 15M close confirms. Be extra careful around the news flag.\n\n## 4. High Momentum / Explosive Zones\n- **Upside squeeze:** A 15M full-body close above $46,942.20 with expanding OI and Spot CVD turning positive. Targets are $47,358.88 and $47,608.89, then the CME gap and POC. It is fighting a bearish 15M trend, NQ and ES weakness, and strong DXY.\n- **Downside cascade:** A 15M full-body close below $46,651.69 (the VAL) with expanding OI. Longs are crowded at 69.8% and Spot and Perp CVD are both negative, so the setup is credible. Targets are $46,235.01 and $45,985.00, then the 50x long magnet at $45,840.07. The 1H bullish FVG ($45,570–$46,680) is the likely bounce zone.\n\n## 5. 5-Min / 15-Min Action Plan & Triggers\n\n| Setup ID | Strategy / Bias | Trigger Level | Confirmation Price Action | Take Profit (TP) | Stop Loss (SL) | Risk:Reward |\n| :--- | :--- | :--- | :--- | :--- | :--- | :--- |\n| **[B1]** | 🟢 **Long (⚠️ BACKUP — Demand SSL Sweep)** | **$46,698.36** | ⚠️ BACKUP — 5M liquidity sweep below $46,698.36, then a 5M candle body close back above $46,698.36 with positive Spot CVD absorption. | **TP1:** $47,098.36<br>**TP2:** $47,338.36 | **$46,498.36** | 1:2.0 / 1:3.2 |\n| **[B2]** | 🟢 **Long (⚠️ BACKUP — 15M BSL Breakout)** | **$46,942.20** | ⚠️ BACKUP — 15M full-body close above $46,942.20 with >1.2x volume and expanding OI. | **TP1:** $47,358.88<br>**TP2:** $47,608.89 | **$46,733.86** | 1:2.0 / 1:3.2 |\n| **[S1]** | 🔴 **Short (★ A+ PRIMARY — Supply BSL Sweep)** | **$46,792.50** | ★ A+ PRIMARY — 5M sweep above $46,792.50 (15M bearish FVG), then a 5M rejection body close back below $46,792.50 with negative Spot/Perp CVD. | **TP1:** $46,392.50<br>**TP2:** $46,152.50 | **$46,992.50** | 1:2.0 / 1:3.2 |\n| **[S2]** | 🔴 **Short (★ A+ PRIMARY — 15M SSL Breakdown)** | **$46,651.69** | ★ A+ PRIMARY — 15M full-body close below $46,651.69 (VAL) with expanding OI and Spot CVD remaining negative. | **TP1:** $46,235.01<br>**TP2:** $45,985.00 | **$46,860.03** | 1:2.0 / 1:3.2 |\n\n**Where not to trade:** Between $46,698 and $46,942 without confirmation, and inside the $47,207–$48,078 chop box.\n\n**Risk warning:** The high-impact news flag and the 10/100 extreme-fear reading mean scam wicks are likely. Reversal longs fight a bearish 15M trend and a strong DXY. Skip B1/B2 if Spot CVD stays negative.\n\n### Key Trading Levels Summary\n\n| Level / Zone | Type | Setup Tag | Logic / Significance | Take Profit (TP) | Stop Loss (SL) |\n| :--- | :--- | :--- | :--- | :--- | :--- |\n| **🟢 $46,698.36** | Demand SSL Sweep (⚠️ BACKUP) | **[B1]** | Asian range low and SSL shelf. 5M sweep and reclaim needed with Spot CVD absorption. | $47,098.36 / $47,338.36 | $46,498.36 |\n| **🟢 $46,942.20** | 15M BSL Breakout (⚠️ BACKUP) | **[B2]** | Session/VAH ceiling. 15M close with OI expansion starts a short squeeze toward the CME gap. | $47,358.88 / $47,608.89 | $46,733.86 |\n| **🔴 $46,792.50** | Supply BSL Sweep (★ A+ PRIMARY) | **[S1]** | Base of the unmitigated 15M bearish FVG. Sweep and rejection within a synchronized dump. | $46,392.50 / $46,152.50 | $46,992.50 |\n| **🔴 $46,651.69** | 15M SSL Breakdown (★ A+ PRIMARY) | **[S2]** | 24H VAL. A 15M close below it opens a long-liquidation cascade toward the 50x long magnet. | $46,235.01 / $45,985.00 | $46,860.03 |"
  }
];
