window.btcDailyPlanData = [
{
    "source": "AI",
    "timestamp": "2026-12-02T09:28:23+05:30",
    "timeDisplay": "09:28 AM, Dec 02",
    "price": "59696.32",
    "bias": "bullish",
    "behavior": "[WED 09:28] [B1]: \u2605 A+ PRIMARY \u2014 5M Liquidity Sweep below $59,696.32 + 5M body close back above with Spot CVD absorption",
    "tp": "60,220.50 / 60,535.01",
    "sl": "59,434.23",
    "status": "na"
  },
  {
    "source": "AI",
    "timestamp": "2026-12-02T09:28:23+05:30",
    "timeDisplay": "09:28 AM, Dec 02",
    "price": "60122.85",
    "bias": "bullish",
    "behavior": "[WED 09:28] [B2]: \u26a0\ufe0f BACKUP \u2014 15M full-body close above $60,122.85 with >1.2x volume and expanding OI",
    "tp": "60,668.87 / 60,996.48",
    "sl": "59,849.84",
    "status": "na"
  },
  {
    "source": "AI",
    "timestamp": "2026-12-02T09:28:23+05:30",
    "timeDisplay": "09:28 AM, Dec 02",
    "price": "60232.06",
    "bias": "bearish",
    "behavior": "[WED 09:28] [S1]: \u2605 A+ PRIMARY \u2014 5M Liquidity Sweep above $60,232.06 + 5M rejection body close back below with negative CVD",
    "tp": "59,707.88 / 59,393.37",
    "sl": "60,494.15",
    "status": "na"
  },
  {
    "source": "AI",
    "timestamp": "2026-12-02T09:28:23+05:30",
    "timeDisplay": "09:28 AM, Dec 02",
    "price": "59501.23",
    "bias": "bearish",
    "behavior": "[WED 09:28] [S2]: \u26a0\ufe0f BACKUP \u2014 15M full-body close below $59,501.23 with expanding OI and negative Spot CVD",
    "tp": "58,955.21 / 58,627.60",
    "sl": "59,774.24",
    "status": "na"
  }
];

window.btcDailyPlanSummary = [
{
    "id": "BTC_20261202_092825",
    "timestamp": "2026-12-02T09:28:25+05:30",
    "timeDisplay": "09:28 AM, Dec 02",
    "spot": "59844.01",
    "trigger": "Stale Plan Refresh (12.3h elapsed >= 4.0h max gap",
    "source": "BTC-AI",
    "text": "# ₿ Bitcoin (BTC/USD) Tactical Update (09:27 AM IST - Dec 02, 2026 | Spot: $59844.01 | Trigger: Stale Plan Refresh (12.3h elapsed >= 4.0h max gap))\n\n> ⚠️ ASSUMPTIONS\n> - Spot $59,844.01 and the day range ($59,474.70–$60,911.10) come from your live context. All other telemetry (CVD, OI, funding, liquidation pools, FVGs, volume profile) comes from the 09:27 AM prediction file, which printed spot $59,861.47 (a $17 gap).\n> - **Data conflict:** the file lists the 24H High as $60,122.85, but the live Day High is $60,911.10. Price has therefore already traded above B2 ($60,122.85) and S1 ($60,232.06) and come back. The live day high sits near the 24H VAH ($60,858.74). I did not invent new levels. The file's levels are kept, and the B2 and S1 triggers are treated as re-armed only on fresh confirmation.\n> - No L2 order book or passive depth data was provided. The liquidation pools are synthetic estimates, not exchange data.\n\n## 🎯 Daily Market Bias\n- **Bias:** 🔴 BEARISH (Sell-on-Rally) | Score -2.8 / +6.0 | Confidence: High (82%, my estimate from the file's score).\n- **Invalidation:** a 15M full-body close above $61,500.00 (PDH).\n- **00:00 UTC Daily Open (05:30 AM IST):** $59,696.32. Spot is $147.69 above it, so price is holding above the open.\n\n## 1. Market Structure & Crypto-Native Orderflow (v2)\n- **Structure:** Spot is $59,844.01 in the Asian session (00:00–08:00 UTC). The Asian range is $59,501.23–$60,122.85. The prior-day range is PDL $59,266.66 to PDH $61,500.00. The live day low of $59,474.70 sits just under the Asian low, so the Judas sweep happened. 15M ATR is $218.41 and ADX is 28.6 (pullback/consolidation).\n- **Multi-timeframe:** 4H is neutral rotational (4H 9 EMA $60,113.92). 1H is bearish, with price below the 1H 9 EMA ($60,023.94). The 15M EMA9 is $59,802.60, EMA21 is $59,873.56 and the 200 EMA is $60,045.66. Spot is sandwiched between the EMA9 and EMA21.\n- **Taker CVD (Spot vs Perp):**\n  - 1H Spot CVD is -33.4 BTC and 4H Spot CVD is +237.5 BTC.\n  - 1H Perp CVD is -591.0 BTC and 4H Perp CVD is -201.9 BTC.\n  - The regime is 🩸 **Synchronized Bearish Dump** on the 1H. The 4H Spot CVD is still positive, so there was earlier spot absorption.\n  - Perp selling (-591) far outweighs spot selling (-33). Leveraged sellers are driving the move, and spot has not capitulated.\n- **OI, funding and basis:**\n  - Regime: Consolidation / Equilibrium Coil (1H price +0.22%, 1H OI -0.02% [-16 BTC], 4H OI +0.26% [+264 BTC]). Total OI is 102,439 BTC ($6.12B).\n  - Top Trader L/S is 2.17 (68.4% long). Retail and top traders are crowded long, which is a latent long-liquidation risk.\n  - Funding is +0.0022% (neutral/healthy). Spot-perp basis is -$30.5 (-0.051%), a spot premium.\n- **Intermarket and SMT:**\n  - BTC/ETH SMT is 🟢 bullish. BTC swept the 6H low while ETH held a higher low.\n  - NQ=F $27,317.5 is bearish (risk-off). ES=F $7,389.75 is bearish. DXY $104.743 is consolidating.\n  - The bullish SMT conflicts with the bearish macro, which argues against chasing shorts at the lows.\n- **Macro:** Fear & Greed is 12 (Extreme Fear). BTC.D is 57.71% and USDT.D is 8.32%. CME last is $59,840.00, aligned with spot.\n- **News guard:** ⚠️ Hut 8 / American Bitcoin AI lease headline. Treat it as headline volatility risk.\n\n## 2. SMC, Volume Profile & Liquidation Magnets\n- **BSL / short pools:** Resting stops sit above $60,122.85 and at PDH $61,500.00. The 50x short magnet is $61,205.06 and the 25x short pool is $62,607.00.\n- **SSL / long pools:** Resting stops sit below $59,696.32 and at PDL $59,266.66. The 50x long magnet is $58,430.21 and the 25x long pool is $56,831.29. These are TP2 expansion or sweep targets only on a breakdown.\n- **Volume profile:** POC is $59,717.20, VAH $60,858.74, VAL $59,562.94, and 00:00 UTC VWAP $59,772.88. Spot is above POC and VWAP, which gives mild support.\n- **ETF window (13:30–20:00 UTC):** The prior-day US Spot ETF window ran $60,136.82–$61,317.56 and closed at $60,518.01. This is overhead supply, and the next window opens at 7:00 PM IST.\n- **Unmitigated FVGs (from file only):** 1H Bearish FVG $60,122.85–$60,194.44 (supply). 1H Bullish FVG $59,020.79–$59,230.98 (demand, below PDL).\n\n## 3. Live Chop / No-Trade Zone\n- **Range:** $59,651.32–$59,817.88 (POC / VWAP / Daily Open equilibrium box).\n- **Spot at $59,844.01** is just above this box and sandwiched between the 15M EMA9 and EMA21. Do not initiate unconfirmed market orders here.\n- **Outer boundaries to trade from:** $59,696.32 (Daily Open) for longs, and $60,232.06 for shorts.\n- **CVD is mixed** (1H bearish, 4H spot positive) and the OI coil is flat, so mid-range breakouts are likely to be scam wicks. The Hut 8 news adds spike risk.\n\n## 4. High Momentum / Explosive Zones\n- **Upside squeeze (15M close above $60,122.85):** This needs expanding OI and positive Spot CVD. Targets are $60,668.87 and then the 50x short pool at $60,996.48. The 50x short magnet at $61,205.06 is the extension. Price already wicked to $60,911 today, so the move needs a genuine body close to count.\n- **Downside cascade (15M close below $59,501.23):** The live day low of $59,474.70 already sits below this level, so wicks have been absorbed. Only a 15M body close counts. Targets are $58,955.21 and $58,627.60, then the 50x long magnet at $58,430.21. The crowded-long L/S of 2.17 fuels this move.\n- **Current read:** Bearish structure with a 4H spot-absorption and bullish-SMT floor. Prefer a sweep-reversal at the edges over mid-range entries.\n\n## 5. 5-Min / 15-Min Action Plan & Triggers\n\n| Setup ID | Strategy / Bias | Trigger Level | Confirmation Price Action | Take Profit (TP) | Stop Loss (SL) | Risk:Reward |\n| :--- | :--- | :--- | :--- | :--- | :--- | :--- |\n| **[B1]** | 🟢 **Long (★ A+ PRIMARY — Daily Open SSL Sweep)** | **$59,696.32** | ★ A+ PRIMARY — 5M liquidity sweep below $59,696.32, then a 5M candle body close back ABOVE $59,696.32 with Spot CVD absorption (4H spot +237.5 BTC, bullish BTC/ETH SMT). | **TP1:** $60,220.50<br>**TP2:** $60,535.01 | **$59,434.23** | 1:2.0 / 1:3.2 |\n| **[B2]** | 🟢 **Long (⚠️ BACKUP — 15M BSL Breakout)** | **$60,122.85** | ⚠️ BACKUP — 15M full-body close ABOVE $60,122.85 (clears 1H bearish FVG) with >1.2x volume and expanding OI. | **TP1:** $60,668.87<br>**TP2:** $60,996.48 | **$59,849.84** | 1:2.0 / 1:3.2 |\n| **[S1]** | 🔴 **Short (★ A+ PRIMARY — Supply BSL Sweep)** | **$60,232.06** | ★ A+ PRIMARY — 5M liquidity sweep above $60,232.06, then a 5M rejection body close back BELOW $60,232.06 with negative Spot/Perp CVD (aligned with the bearish 1H and macro). | **TP1:** $59,707.88<br>**TP2:** $59,393.37 | **$60,494.15** | 1:2.0 / 1:3.2 |\n| **[S2]** | 🔴 **Short (⚠️ BACKUP — 15M SSL Breakdown)** | **$59,501.23** | ⚠️ BACKUP — 15M full-body close BELOW $59,501.23 with expanding OI and negative Spot CVD (long-liquidation cascade). | **TP1:** $58,955.21<br>**TP2:** $58,627.60 | **$59,774.24** | 1:2.0 / 1:3.2 |\n\n**Where NOT to trade:** the $59,651–$59,818 box, and any 5M-only breakout without a 15M close. Avoid B2 and S2 against the opposite SMT/CVD signal without OI expansion.\n\n**Risk warning:** Extreme Fear, a crowded-long L/S of 2.17 and the Hut 8 headline make for scam-wick conditions. Wait for confirmation and size small.\n\n### Key Trading Levels Summary\n\n| Level / Zone | Type | Setup Tag | Logic / Significance | Take Profit (TP) | Stop Loss (SL) |\n| :--- | :--- | :--- | :--- | :--- | :--- |\n| **🟢 $59,696.32** | Daily Open SSL Sweep (★ A+ PRIMARY) | **[B1]** | 5M sweep and reclaim of the 00:00 UTC open with Spot CVD absorption | $60,220.50 / $60,535.01 | $59,434.23 |\n| **🟢 $60,122.85** | 15M BSL Breakout (⚠️ BACKUP) | **[B2]** | 15M close above the Asian high and 1H bearish FVG with OI expansion | $60,668.87 / $60,996.48 | $59,849.84 |\n| **🔴 $60,232.06** | Supply BSL Sweep (★ A+ PRIMARY) | **[S1]** | 5M sweep and rejection at premium supply, aligned with bearish bias | $59,707.88 / $59,393.37 | $60,494.15 |\n| **🔴 $59,501.23** | 15M SSL Breakdown (⚠️ BACKUP) | **[S2]** | 15M close below the Asian low triggers a long-liquidation cascade | $58,955.21 / $58,627.60 | $59,774.24 |\n\n``"
  }
];
