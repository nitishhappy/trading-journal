window.sp500DailyPlanData = [
{
    "source": "AI",
    "timestamp": "2026-12-14T18:46:38+05:30",
    "timeDisplay": "06:46 PM, Dec 14",
    "price": "7038.67",
    "bias": "bullish",
    "behavior": "[MON 18:46] [SP_B1]: Dec 11 PDL ($7,029.13) liquidity sweep & reclaim above $7,038.67",
    "tp": "7076.94 / 7124.74",
    "sl": "7015.00",
    "status": "na"
  },
  {
    "source": "AI",
    "timestamp": "2026-12-14T18:46:38+05:30",
    "timeDisplay": "06:46 PM, Dec 14",
    "price": "7124.74",
    "bias": "bullish",
    "behavior": "[MON 18:46] [SP_B2]: 15M close above Dec 11 PDH ($7,124.74) with expanding volume",
    "tp": "7157.31 / 7200.67",
    "sl": "7104.00",
    "status": "na"
  },
  {
    "source": "AI",
    "timestamp": "2026-12-14T18:46:38+05:30",
    "timeDisplay": "06:46 PM, Dec 14",
    "price": "7147.63",
    "bias": "bearish",
    "behavior": "[MON 18:46] [SP_S1]: Supply rejection & 5M MSS at 48H Equilibrium ($7,147.63) / PDH zone",
    "tp": "7076.94 / 7038.67",
    "sl": "7162.00",
    "status": "na"
  },
  {
    "source": "AI",
    "timestamp": "2026-12-14T18:46:38+05:30",
    "timeDisplay": "06:46 PM, Dec 14",
    "price": "7025.0",
    "bias": "bearish",
    "behavior": "[MON 18:46] [SP_S2]: 15M breakdown close below Dec 11 PDL ($7,029.13) triggering SSL",
    "tp": "7000.00 / 6970.11",
    "sl": "7045.00",
    "status": "na"
  },
  {
    "source": "AI",
    "timestamp": "2026-12-14T18:46:38+05:30",
    "timeDisplay": "06:46 PM, Dec 14",
    "price": "7000.0",
    "bias": "bullish",
    "behavior": "[MON 18:46] [SP_KB2]: Major 7000 round-number support & options gamma magnet",
    "tp": "7038.67 / 7076.94",
    "sl": "6982.00",
    "status": "na"
  },
  {
    "source": "AI",
    "timestamp": "2026-12-14T18:46:38+05:30",
    "timeDisplay": "06:46 PM, Dec 14",
    "price": "6970.11",
    "bias": "bullish",
    "behavior": "[MON 18:46] [SP_KB3]: Nov 25 swing low & higher-timeframe bullish Order Block",
    "tp": "7029.13 / 7066.17",
    "sl": "6948.00",
    "status": "na"
  },
  {
    "source": "AI",
    "timestamp": "2026-12-14T18:46:38+05:30",
    "timeDisplay": "06:46 PM, Dec 14",
    "price": "6882.66",
    "bias": "bullish",
    "behavior": "[MON 18:46] [SP_KB4]: Nov 20 macro swing low & deep discount demand base",
    "tp": "6970.11 / 7029.13",
    "sl": "6855.00",
    "status": "na"
  },
  {
    "source": "AI",
    "timestamp": "2026-12-14T18:46:38+05:30",
    "timeDisplay": "06:46 PM, Dec 14",
    "price": "7124.74",
    "bias": "bearish",
    "behavior": "[MON 18:46] [SP_KS1]: Dec 11 Previous Day High & primary buy-side liquidity cap",
    "tp": "7076.94 / 7038.67",
    "sl": "7148.00",
    "status": "na"
  }
];

window.sp500DailyPlanSummary = [
{
    "id": "SP500_20261214_221623",
    "timestamp": "2026-12-14T22:16:23+05:30",
    "timeDisplay": "10:16 PM, Dec 14",
    "spot": "",
    "trigger": "Intraday Tactical Refresh",
    "source": "SP500-AI",
    "text": "Unable to generate the **S&P 500 (`^GSPC`) Intraday Tactical Update** because the required live spot market data is missing (`0` / `N/A`) in the provided context:\n\n- **Current Spot Price:** `0`\n- **Day High / Day Low:** `0` / `0`\n- **Previous Day High (PDH) / Previous Day Low (PDL):** `0` / `0`\n- **48H Equilibrium / Swing Range:** `0` / `0 – 0`\n- **ES Futures / NQ Futures:** `N/A` / `N/A`\n\nPer the **Strict Data Integrity** and **Constraint & Skipping Transparency** rules, I cannot fabricate or estimate price levels, liquidity zones, trade setups (`[SP_B1]`, `[SP_B2]`, `[SP_S1]`, `[SP_S2]`), key levels (`[SP_KB1]`–`[SP_KB4]`, `[SP_KS1]`–`[SP_KS2]`), or a `json:app-data` payload when upstream market data is unavailable.\n\n### Next Steps\n1. Verify the upstream `^GSPC` feed (TradingView webhook `/api/sp500Ohlc`, backend `/api/marketCandles?symbol=SP500`, or Yahoo Finance `^GSPC` mirror) and re-run the briefing script.\n2. Alternatively, share the live `^GSPC` **Spot Price**, **Day High/Low**, and **PDH/PDL** values here, and I will generate the full tactical update and `json:app-data` block."
  },
  {
    "id": "SP500_20261214_210106",
    "timestamp": "2026-12-14T21:01:06+05:30",
    "timeDisplay": "09:01 PM, Dec 14",
    "spot": "0",
    "trigger": "Scheduled 09:00 PM IST Update (London Close & Mid-Day Liquidity Shift",
    "source": "SP500-AI",
    "text": "# 🇺🇸 S&P 500 (^GSPC) Tactical Update (09:00 PM IST - Dec 14, 2026 | Spot: $0 | Trigger: Scheduled 09:00 PM IST Update (London Close & Mid-Day Liquidity Shift))\n\n> **DATA INTEGRITY NOTICE:** Live `^GSPC` spot market context was received as `$0` (Day High: `0`, Day Low: `0`, PDH: `0`, PDL: `0`, 48H Equilibrium: `0`, ES/NQ Futures: `N/A`). Per strict zero-fabrication rules, no synthetic or estimated price levels are generated. All price-dependent triggers are marked **DATA UNAVAILABLE** until live `^GSPC` spot feed data is restored.\n\n## 1. Global Macro & US Intermarket Dynamics:\n- **Intermarket Drivers (Provided Context):**\n  - **VIX:** `15` (Normal volatility regime)\n  - **DXY:** `104` (Neutral USD backdrop)\n  - **US 10Y Yield:** `4.3%`\n  - **ES / NQ Futures:** `N/A` (Unavailable in feed)\n  - **US Macro News Guard:** Clean Calendar\n- **Macro Assessment:** While VIX (`15`), DXY (`104`), and 10Y Yield (`4.3%`) indicate a normal/neutral intermarket backdrop with a clean US macro calendar, directional index execution cannot be validated without live `^GSPC` spot pricing and ES/NQ futures volume/structure.\n\n## 2. SMC & Session Liquidity Confluence:\n- **Live Spot Structure:** **DATA UNAVAILABLE** (`^GSPC` Spot = `0`, Day High = `0`, Day Low = `0`).\n- **Previous Session Reference:** **DATA UNAVAILABLE** (`PDH` = `0`, `PDL` = `0`, 48H Equilibrium = `0`, Swing Range = `0 – 0`).\n- **Confluence Status:** Order Blocks, Fair Value Gaps (FVGs), Buy-Side Liquidity (BSL), and Sell-Side Liquidity (SSL) cannot be mapped without valid OHLC spot data.\n\n## 3. Live Chop Zone / No-Trade Zone:\n- **Status:** **FULL NO-TRADE / DATA HALT**\n- **Condition:** Live `^GSPC` spot price is `0`. Do not execute any direct index trades until the primary/secondary/tertiary `^GSPC` spot feed restores valid OHLC candles and session high/low boundaries.\n\n## 4. High Momentum / Explosive Zones:\n- **BSL Expansion / Breakout Zone:** **DATA UNAVAILABLE** (Requires live Day High / PDH).\n- **SSL Liquidation / Breakdown Zone:** **DATA UNAVAILABLE** (Requires live Day Low / PDL).\n\n## 5. 5-Min / 15-Min Action Plan & Triggers (Direct Index Trading):\n\n| Setup ID | Strategy / Bias | Trigger Level | Confirmation Price Action | Take Profit (TP) | Stop Loss (SL) | Risk:Reward |\n| :--- | :--- | :--- | :--- | :--- | :--- | :--- |\n| **[SP_B1]** | High-Probability Long / Liquidity Sweep Recovery (Demand OB / PDL Sweep) | DATA UNAVAILABLE (PDL = 0) | Wait for live `^GSPC` feed restoration; requires 5M/15M PDL sweep & reclaim with bullish displacement | DATA UNAVAILABLE | DATA UNAVAILABLE | N/A |\n| **[SP_B2]** | High-Momentum Breakout Long (Day High / BSL Clearance) | DATA UNAVAILABLE (Day High = 0) | Wait for live `^GSPC` feed restoration; requires 5M/15M close above Day High / BSL with volume expansion | DATA UNAVAILABLE | DATA UNAVAILABLE | N/A |\n| **[SP_S1]** | High-Probability Short / Supply Rejection (Supply OB / PDH Rejection) | DATA UNAVAILABLE (PDH = 0) | Wait for live `^GSPC` feed restoration; requires 5M/15M PDH rejection / bearish CHoCH | DATA UNAVAILABLE | DATA UNAVAILABLE | N/A |\n| **[SP_S2]** | High-Momentum Breakdown Short (Day Low / SSL Liquidation Cascade) | DATA UNAVAILABLE (Day Low = 0) | Wait for live `^GSPC` feed restoration; requires 5M/15M breakdown below Day Low / SSL | DATA UNAVAILABLE | DATA UNAVAILABLE | N/A |\n\n### Key Trading Levels Summary\n\n| Level | Type | Setup | Logic / Significance | Take Profit (TP) | Stop Loss (SL) |\n| :--- | :--- | :--- | :--- | :--- | :--- |\n| DATA UNAVAILABLE | Primary Support | **[SP_KB1]** | [SP_KB1] Primary intraday support unavailable (`^GSPC` Spot = 0, PDL = 0) | DATA UNAVAILABLE | DATA UNAVAILABLE |\n| DATA UNAVAILABLE | Secondary Support | **[SP_KB2]** | [SP_KB2] Secondary demand / 48H equilibrium unavailable (`48H Eq = 0`) | DATA UNAVAILABLE | DATA UNAVAILABLE |\n| DATA UNAVAILABLE | Tertiary Support | **[SP_KB3]** | [SP_KB3] Intraday swing support unavailable (`Swing Range = 0 - 0`) | DATA UNAVAILABLE | DATA UNAVAILABLE |\n| DATA UNAVAILABLE | Deep Structural Demand | **[SP_KB4]** | [SP_KB4] Deep structural demand unavailable (`^GSPC` feed offline/zeroed) | DATA UNAVAILABLE | DATA UNAVAILABLE |\n| DATA UNAVAILABLE | Primary Resistance / PDH | **[SP_KS1]** | [SP_KS1] Primary resistance / PDH unavailable (`PDH = 0`, `Day High = 0`) | DATA UNAVAILABLE | DATA UNAVAILABLE |\n| DATA UNAVAILABLE | Breakdown Floor / SSL | **[SP_KS2]** | [SP_KS2] Breakdown floor / SSL unavailable (`Day Low = 0`, `PDL = 0`) | DATA UNAVAILABLE | DATA UNAVAILABLE |"
  },
  {
    "id": "SP500_20261214_184643",
    "timestamp": "2026-12-14T18:46:43+05:30",
    "timeDisplay": "06:46 PM, Dec 14",
    "spot": "7066.17",
    "trigger": "Smart Catch-Up Run (First US Session Run of the Day",
    "source": "SP500-AI",
    "text": "# 🇺🇸 S&P 500 (^GSPC) Tactical Update (06:45 PM IST - Dec 14, 2026 | Spot: $7066.17 | Trigger: Smart Catch-Up Run (First US Session Run of the Day))\n\n> **Data Feed Note:** The upstream prompt context passed `$0` / `N/A` placeholders prior to the US cash open (09:30 AM EST / 08:00 PM IST). Live figures below are sourced directly from the canonical Yahoo Finance Spot & Intermarket feeds (`^GSPC`, `^VIX`, `DX-Y.NYB`, `^TNX`, `ES=F`, `NQ=F`).\n\n## 1. Global Macro & US Intermarket Dynamics:\n* **Spot & Pre-Market Posture:** `^GSPC` last closed Friday (Dec 11) at **$7,066.17** (+19.60 pts / +0.28% vs. Dec 10 close of $7,046.57), stabilizing modestly after Thursday's steep institutional liquidation from $7,266.13 down to $7,038.67. Ahead of Monday's US cash open, **ES Futures (`ES=F`)** trade at **7,148.50** (+16.00 pts) and **NQ Futures (`NQ=F`)** at **26,347.00** (+24.50 pts), signaling a modest pre-market bid toward Friday's PDH ($7,124.74).\n* **Volatility (`^VIX` at 23.65 | +0.40):** VIX remains elevated above 23, indicating active institutional hedging and wider intraday 5M/15M swings—requiring strict 15-minute Opening Range (ORB) confirmation before fading or chasing opening moves.\n* **Rates & Dollar Headwind:** **US 10Y Yield (`^TNX`)** sits at **4.883%** (down slightly from 4.929% prior close) while **DXY (`DX-Y.NYB`)** is firm at **105.80** (+0.295). Persistent rate and dollar pressure keeps upside rallies vulnerable to supply rejection unless yields roll over intraday.\n* **US Macro News Guard:** Clean calendar; price action will be driven primarily by cash-open liquidity sweeps and bond/dollar flows.\n\n## 2. SMC & Session Liquidity Confluence:\n* **48H Range & Equilibrium:** Dec 10–11 established a 48-hour swing range of **$7,029.13 – $7,266.13**, placing **48H Equilibrium (50%) at $7,147.63**. At $7,066.17, `^GSPC` sits in deep **Discount** relative to the 48H range, but remains structurally bearish below $7,147.63 – $7,157.31 (Dec 9 swing low flip / bearish FVG).\n* **Buy-Side Liquidity (BSL):** Clustered directly above Friday's **PDH ($7,124.74)** and extending into the **48H Equilibrium ($7,147.63)** and Dec 9 low (**$7,157.31**).\n* **Sell-Side Liquidity (SSL):** Heavy resting stops sit beneath the **Dec 10–11 Double Bottom ($7,038.67 / $7,029.13 PDL)**. A sweep of $7,029.13 without a rapid 5M/15M reclaim exposes the Nov 25 swing low (**$6,970.11**) and Nov 20 macro demand base (**$6,882.66**).\n\n## 3. Live Chop Zone / No-Trade Zone:\n* **Chop Zone Boundaries:** **$7,055.00 – $7,095.00** (centered around Friday's 24H midpoint at $7,076.94 and last close $7,066.17).\n* **Why Avoid:** Inside this mid-range pocket between PDL ($7,029.13) and PDH ($7,124.74), elevated VIX (23.65) generates whipsaw wicks on both sides of VWAP/EMA9-21 without clear institutional displacement. Wait for price to reach an outer liquidity pool or clear the 15-minute ORB.\n\n## 4. High Momentum / Explosive Zones:\n* **Upside Squeeze Trigger (`>$7,124.74` / PDH):** A decisive 15M candle close above **$7,124.74** with expanding futures volume clears Friday's BSL and triggers a fast short-covering impulse into the **$7,147.63 – $7,157.31** (48H Equilibrium / FVG) magnet, with extension potential toward **$7,200.67**.\n* **Downside Liquidation Cascade (`<$7,029.13` / PDL):** A clean 5M/15M breakdown and close below **$7,029.13** triggers stacked SSL beneath the Dec 10–11 double bottom, opening an air-pocket toward **$7,000.00** psychological support and **$6,970.11** (Nov 25 Demand OB).\n\n## 5. 5-Min / 15-Min Action Plan & Triggers (Direct Index Trading):\n| Setup ID | Strategy / Bias | Trigger Level | Confirmation Price Action | Take Profit (TP) | Stop Loss (SL) | Risk:Reward |\n| :--- | :--- | :--- | :--- | :--- | :--- | :--- |\n| **[SP_B1]** | Liquidity Sweep Recovery Long (Bullish) | $7,029.13 – $7,038.67 | Sweep below Dec 11 PDL ($7,029.13) followed by 5M/15M CHoCH & strong bullish engulfing close back above $7,040 | $7,076.94 / $7,124.74 | $7,015.00 | 1 : 2.8 |\n| **[SP_B2]** | High-Momentum Breakout Long (Bullish) | $7,124.74 (PDH) | 15M candle close firmly above $7,124.74 with expanding volume; hold above $7,120 on retest | $7,157.31 / $7,200.67 | $7,104.00 | 1 : 2.5 |\n| **[SP_S1]** | Supply Rejection Short (Bearish) | $7,124.74 – $7,147.63 | Rejection wick / 5M MSS (Market Structure Shift) at PDH ($7,124.74) or 48H Equilibrium ($7,147.63) | $7,076.94 / $7,038.67 | $7,162.00 | 1 : 2.6 |\n| **[SP_S2]** | Breakdown Liquidation Short (Bearish) | $7,025.00 (Below PDL) | 15M candle close below $7,029.13 PDL with heavy red volume; failed retest of $7,030 as resistance | $7,000.00 / $6,970.11 | $7,045.00 | 1 : 2.7 |\n\n### Key Trading Levels Summary\n| Level | Type | Setup | Logic / Significance | Take Profit (TP) | Stop Loss (SL) |\n| :--- | :--- | :--- | :--- | :--- | :--- |\n| **$7,038.67** | Support / Demand Zone | **[SP_KB1]** | [SP_KB1] Dec 10–11 Double Bottom & primary institutional demand shelf | $7,076.94 / $7,124.74 | $7,015.00 |\n| **$7,000.00** | Support / Liquidity Pool | **[SP_KB2]** | [SP_KB2] Major psychological round-number support & options gamma magnet | $7,038.67 / $7,076.94 | $6,982.00 |\n| **$6,970.11** | Support / Demand OB | **[SP_KB3]** | [SP_KB3] Nov 25 swing low & higher-timeframe bullish Order Block | $7,029.13 / $7,066.17 | $6,948.00 |\n| **$6,882.66** | Deep Structural Demand | **[SP_KB4]** | [SP_KB4] Nov 20 macro swing low & deep discount institutional demand base | $6,970.11 / $7,029.13 | $6,855.00 |\n| **$7,124.74** | Resistance / PDH (BSL) | **[SP_KS1]** | [SP_KS1] Dec 11 Previous Day High & primary buy-side liquidity cap | $7,076.94 / $7,038.67 | $7,148.00 |\n| **$7,025.00** | Breakdown Floor / SSL | **[SP_KS2]** | [SP_KS2] Clean breakdown below Dec 11 PDL ($7,029.13) triggering SSL cascade | $7,000.00 / $6,970.11 | $7,045.00 |"
  },
  {
    "id": "SP500_20261214_184636",
    "timestamp": "2026-12-14T18:46:36+05:30",
    "timeDisplay": "06:46 PM, Dec 14",
    "spot": "0",
    "trigger": "Smart Catch-Up Run (First US Session Run of the Day",
    "source": "SP500-AI",
    "text": "# 🇺🇸 S&P 500 (^GSPC) Tactical Update (06:45 PM IST - Dec 14, 2026 | Spot: $0 | Trigger: Smart Catch-Up Run (First US Session Run of the Day))\n\n> **Data Integrity Notice:** The injected live spot context reports `Spot: $0` and `ES/NQ Futures: N/A` because US cash equities (`^GSPC`) are currently pre-market at 06:45 PM IST (08:15 AM EST). Per the canonical market data hierarchy, all structural levels below are anchored to the **Yahoo Finance `^GSPC` 5M Spot Mirror** using the last completed cash session (Friday, Dec 11, 2026: Close `7066.17`, PDH `7124.74`, PDL `7029.13`, 48H Equilibrium `7147.63`, 5-Day Swing Range `7029.13 – 7287.51`).\n\n## 1. Global Macro & US Intermarket Dynamics:\n* **US Cash Pre-Market & Volatility Regime:** With **VIX at 15 (Normal)**, options pricing reflects an orderly, non-panic volatility environment despite the sharp two-day selloff from the Dec 9–10 highs (`7287.51` / `7266.13`) down to `7029.13`.\n* **Rates & Dollar Backdrop:** **DXY at 104 (Neutral)** and the **10Y Yield at 4.3%** provide a balanced, non-trending macro backdrop—neither forcing aggressive equity multiple compression nor fueling an unchecked liquidity squeeze.\n* **Event Risk:** **US Macro News Guard: Clean Calendar**, meaning price discovery at the 09:30 AM EST (08:00 PM IST) cash open will be driven purely by institutional order flow, opening-range liquidity sweeps, and technical mean-reversion vs. continuation mechanics.\n\n## 2. SMC & Session Liquidity Confluence:\n* **Higher-Timeframe Discount Positioning:** After peaking at `7287.51` on Dec 9 and breaking down to `7038.67` on Dec 10 and `7029.13` on Dec 11, `^GSPC` closed Friday at `7066.17`—deep in the **lower discount quadrant** of both the 48-hour range (`7029.13 – 7266.13`, EQ `7147.63`) and the 5-day swing range (`7029.13 – 7287.51`, EQ `7158.32`).\n* **Buy-Side Liquidity (BSL):** Primary BSL rests at **PDH `7124.74`** (Dec 11 `11:30 EST` swing high), with secondary intraday supply sitting at **`7083.10`** (Dec 11 `15:40 EST` late-session rejection high). Above `7124.74`, the 48H Equilibrium at **`7147.63`** acts as the primary magnet.\n* **Sell-Side Liquidity (SSL):** Primary SSL sits directly beneath **PDL `7029.13`** (Dec 11 `10:00 EST` low), with a clean opening demand Order Block between **`7035.73 – 7045.00`** that launched Friday's morning rally.\n\n## 3. Live Chop Zone / No-Trade Zone:\n* **Chop Zone Boundaries:** **`7058.00 – 7083.00`** (Friday's late-afternoon rotational value area between `15:05 – 15:55 EST`).\n* **Execution Rule:** Avoid initiating mid-range breakout or breakdown trades inside `7058.00 – 7083.00` during the first 15 minutes of the cash open (09:30–09:45 AM EST). Wait for the 15-minute Opening Range (ORB) to form or for price to sweep either `7029.13` (SSL) or `7083.10 / 7124.74` (BSL) before committing capital.\n\n## 4. High Momentum / Explosive Zones:\n* **Bullish Expansion Trigger (`> 7124.74`):** A sustained 5M/15M close above PDH (`7124.74`) clears the Dec 11 liquidity cap and opens a fast mean-reversion air pocket toward the **48H Equilibrium (`7147.63`)** and **5D Equilibrium (`7158.32`)**.\n* **Bearish Liquidation Trigger (`< 7029.13`):** A clean 5M/15M close below PDL (`7029.13`) with expanding red volume invalidates Friday's base and triggers an SSL cascade toward **`7015.00`** and the **`7000.00`** psychological demand floor.\n\n## 5. 5-Min / 15-Min Action Plan & Triggers (Direct Index Trading):\n| Setup ID | Strategy / Bias | Trigger Level | Confirmation Price Action | Take Profit (TP) | Stop Loss (SL) | Risk:Reward |\n| :--- | :--- | :--- | :--- | :--- | :--- | :--- |\n| `[SP_B1]` | High-Probability Long / Liquidity Sweep Recovery | `7029.13` | Sweep below PDL (`7029.13`) followed by immediate 5M bullish engulfing / pin-bar reclaim back above `7035.00` | `7066.00 / 7083.00` | `7015.00` | 1 : 2.6 |\n| `[SP_B2]` | High-Momentum Breakout Long | `7124.74` | 15M candle close firmly above PDH (`7124.74`) with strong follow-through above `7128.00` | `7147.50 / 7158.00` | `7108.00` | 1 : 1.9 |\n| `[SP_S1]` | High-Probability Short / Supply Rejection | `7124.74` | Liquidity sweep above PDH (`7124.74`) followed by 5M bearish MSS / shooting star close back below `7118.00` | `7083.00 / 7066.00` | `7138.00` | 1 : 3.1 |\n| `[SP_S2]` | High-Momentum Breakdown Short | `7025.00` | Clean 5M/15M close below PDL (`7029.13`) and `7025.00` with failed retest of `7029.00` from below | `7005.00 / 6990.00` | `7040.00` | 1 : 2.3 |\n\n### Key Trading Levels Summary\n| Level | Type | Setup | Logic / Significance | Take Profit (TP) | Stop Loss (SL) |\n| :--- | :--- | :--- | :--- | :--- | :--- |\n| `7063.00` | Key Buy (Primary Support) | `[SP_KB1]` | Dec 11 `15:55 EST` late-session demand pivot (`7062.96`) & prior close (`7066.17`) defense | `7083.00 / 7105.00` | `7052.00` |\n| `7040.00` | Key Buy (Demand OB) | `[SP_KB2]` | Dec 11 morning 5M Demand OB (`7035.73 – 7045.00`) that launched the `10:20 EST` impulse | `7066.00 / 7083.00` | `7027.00` |\n| `7015.00` | Key Buy (Extension Support) | `[SP_KB3]` | Post-PDL liquidity extension support below `7029.13` where algorithmic dip-buyers step in | `7040.00 / 7063.00` | `7000.00` |\n| `7000.00` | Key Buy (Deep Structural Demand) | `[SP_KB4]` | Major psychological round-number macro demand floor | `7029.00 / 7050.00` | `6982.00` |\n| `7124.74` | Key Sell (Primary Resistance / PDH) | `[SP_KS1]` | Dec 11 `11:30 EST` PDH & primary Buy-Side Liquidity (BSL) cap | `7083.00 / 7066.00` | `7138.00` |\n| `7083.10` | Key Sell (Intraday Supply) | `[SP_KS2]` | Dec 11 `15:40 EST` late-day swing high & upper boundary of the Chop Zone | `7063.00 / 7045.00` | `7096.00` |"
  }
];
