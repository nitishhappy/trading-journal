window.eurusdDailyPlanData = [
{
    "source": "AI",
    "timestamp": "2026-12-02T09:37:25+05:30",
    "timeDisplay": "09:37 AM, Dec 02",
    "price": "1.08550",
    "bias": "bullish",
    "behavior": "[WED 09:37] [E_B1]: Asian Low / PDL Liquidity Sweep & SFP Recovery Zone",
    "tp": "1.08613 / 1.08637",
    "sl": "1.08505",
    "status": "na"
  },
  {
    "source": "AI",
    "timestamp": "2026-12-02T09:37:25+05:30",
    "timeDisplay": "09:37 AM, Dec 02",
    "price": "1.08700",
    "bias": "bullish",
    "behavior": "[WED 09:37] [E_B2]: Day High Reclaim & Breakout Pivot Above Swept ARH",
    "tp": "1.08778 / 1.08873",
    "sl": "1.08650",
    "status": "na"
  },
  {
    "source": "AI",
    "timestamp": "2026-12-02T09:37:25+05:30",
    "timeDisplay": "09:37 AM, Dec 02",
    "price": "1.08625",
    "bias": "bearish",
    "behavior": "[WED 09:37] [E_S1]: 15M Inverted Demand FVG & Breaker Block Rejection (ARH)",
    "tp": "1.08570 / 1.08542",
    "sl": "1.08665",
    "status": "na"
  },
  {
    "source": "AI",
    "timestamp": "2026-12-02T09:37:25+05:30",
    "timeDisplay": "09:37 AM, Dec 02",
    "price": "1.08530",
    "bias": "bearish",
    "behavior": "[WED 09:37] [E_S2]: PDL / Asian Low Liquidation Breakdown Trigger",
    "tp": "1.08488 / 1.08440",
    "sl": "1.08575",
    "status": "na"
  }
];

window.eurusdDailyPlanSummary = [
{
    "id": "EURUSD_20261202_093727",
    "timestamp": "2026-12-02T09:37:27+05:30",
    "timeDisplay": "09:37 AM, Dec 02",
    "spot": "1.08563",
    "trigger": "Scheduled Intraday Update",
    "source": "EURUSD-AI",
    "text": "# 💶 EUR/USD Tactical Update (09:36 AM IST - Dec 02, 2026 | Spot: 1.08563 | Trigger: Scheduled Intraday Update)\n\n> ⚠️ ASSUMPTIONS: All levels come from the telemetry file. The file has no weekly high/low, so the macro targets below are derived from S1 and ATR extension. The 10Y yield of 5.054% is taken as given, but it looks unusually high and should be verified. TP2 for E_S2 (1.08440) is an ATR-based estimate.\n\n### 1. Global Macro & Forex Mechanics\n- **DXY:** 104.754, flat (+0.005). The dollar is neutral for now, so it adds no directional push to EUR/USD. A DXY break above 104.80 would favour the E_S setups. A drop below 104.70 would favour the E_B setups.\n- **Yields:** The US 10Y is at 5.054%, which is a strong dollar-supportive backdrop against Eurozone yields. It is consistent with the bearish 1H/4H swing bias. This figure needs verification.\n- **Session order flow:**\n  - The Asian range is tight at 9.5 pips and the day range is 15.4 pips. Frankfurt/London is only just waking up.\n  - The day high of 1.08696 is above the Asian High (1.08637), so a **Judas-style upside sweep** of buy-side liquidity has already happened. Price has since returned inside the Asian range, which is a bearish tell.\n  - The day low of 1.08542 equals the Asian Low exactly, so the sell-side pool is **not yet swept**. Previous Day Low (1.08536) sits right beneath it, which makes it the likely London target.\n  - The London/NY overlap is the main risk for liquidity traps. Avoid trading in the first minutes of the London open.\n\n### 2. SMC & Session Liquidity Confluence\n- **Asian range:** ARH 1.08637, ARL 1.08542, midpoint (50% equilibrium) 1.08590. Spot at 1.08563 is in the **discount half**.\n- **ARH sweep status:** Swept (day high 1.08696) and rejected.\n- **ARL sweep status:** Untouched. The ARL and PDL cluster (1.08536–1.08542) is the main sell-side liquidity (SSL) pool.\n- **Buy-side liquidity (BSL):** 1.08637 (ARH) and 1.08696 (day high). Above that sit the PDH at 1.09266 and the 1H supply FVGs.\n- **FVGs:**\n  - The 15M Demand FVG (1.08613–1.08637) sits **above spot**. Price is trading below it, so it is likely inverted into supply and works as a resistance and breaker zone.\n  - Four stacked 1H Supply FVGs run from 1.08778 up to 1.09194. This is heavy overhead supply, with the nearest block at 1.08778–1.08873.\n- **Order blocks:** The breaker/OB area is 1.08613–1.08637.\n- **Volume profile:** POC 1.08574, VAH 1.08627, VAL 1.08570. Spot is sitting on the POC, which is fair value and balanced.\n- **EMAs:** The 15M EMA9 (1.08578) and EMA21 (1.08590) are above spot. The EMA200 (1.0893) and all 1H EMAs are far above spot, so the trend is bearish.\n\n### 3. Live Chop Zone / No-Trade Zone\n- **No-trade zone: 1.08542 – 1.08630.** This is about 8.8 pips with POC and VAL/VAH inside it, and the 15M ATR is only 2.4 pips.\n- Inside it, the EMA9 and EMA21 are tangled and the midpoint is 1.08590. Do not take entries here.\n- Only act on a **5M close outside** this zone, with confirmation.\n\n### 4. High Momentum / Explosive Zones\n- **Breakout long:** A 5M close above 1.08700 (above the day high and the swept ARH) opens a move toward the 1H supply at 1.08778–1.08873.\n- **Liquidity sweep recovery long:** A wick below 1.08536 (PDL/ARL), followed by a 5M close back above 1.08542, is a stop-run reversal with a snap back to the midpoint.\n- **Supply FVG rejection short:** Rejection in 1.08613–1.08637 (inverted FVG plus ARH) with a bearish close, targeting the ARL.\n- **Breakdown short:** A 5M close below 1.08536 with expanding momentum targets S1 at 1.08488, with little support below.\n\n### 5. 5-Min / 15-Min Action Plan & Triggers\n| Setup ID | Strategy / Bias | Trigger Level | Confirmation Price Action | Take Profit (TP) | Stop Loss (SL) | Risk:Reward |\n| :--- | :--- | :--- | :--- | :--- | :--- | :--- |\n| **[E_B1]** | 🟢 Sweep Recovery Long | 1.08550 (after wick below 1.08536) | Wick sweeps PDL/ARL, then a 5M close back above 1.08542 with a bullish engulfing/SFP | 1.08613 / 1.08637 | 1.08505 | 1:1.4 / 1:2.0 |\n| **[E_B2]** | 🟢 Breakout Long | 1.08700 | 5M close above the day high 1.08696 with expanding volume, plus a retest hold of 1.08690 | 1.08778 / 1.08873 | 1.08650 | 1:1.6 / 1:3.5 |\n| **[E_S1]** | 🔴 Supply Rejection Short | 1.08625 | Wick into 1.08613–1.08637, then a bearish 5M close back below 1.08610 | 1.08570 / 1.08542 | 1.08665 | 1:1.4 / 1:2.1 |\n| **[E_S2]** | 🔴 Breakdown Short | 1.08530 | 5M close below 1.08536 (PDL/ARL), then a failed retest of 1.08540 from below | 1.08488 / 1.08440 | 1.08575 | 1:0.9 / 1:2.0 |\n\n> E_S2 has only about 1:0.9 R:R to TP1, so use TP1 mainly to trim and move the stop to breakeven.\n\n### 6. Higher Timeframe (HTF) Swing Horizon & Outlook\n- **Daily / 4H alignment:** Bearish on 1H/4H. Price is under every 1H EMA (21: 1.08708, 50: 1.08902, 200: 1.09382) and below the daily pivot (1.08877).\n- **Macro liquidity target:** The telemetry has no weekly high/low. The first swing targets are Daily S1 at 1.08488, then the sell-side liquidity below the PDL (1.08536). Once 1.08488 gives way, expect an extension toward 1.08400.\n- **Swing invalidation (2–5 day holders):** A 4H close above **1.09111**, which is the top of the second 1H supply FVG. That would mean the supply stack has been absorbed. A close above 1.09266 (PDH) would confirm a full bullish shift.\n- **Rally behaviour:** Treat rallies into the 1H supply stack (1.08778–1.09194) as sell-the-rip areas, not breakout buys, unless there is a daily close above 1.08902."
  }
];
