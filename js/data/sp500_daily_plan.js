window.sp500DailyPlanData = [
{
    "source": "AI",
    "timestamp": "2026-12-17T23:32:51+05:30",
    "timeDisplay": "11:32 PM, Dec 17",
    "price": "7157.25",
    "bias": "bullish",
    "behavior": "[THU 23:32] [SP_B1]: Sweep of 12:20 EST SSL (7157.25) into 7154.25 FVG with 5M bullish CHoCH",
    "tp": "7178.95 / 7200.00",
    "sl": "7147.00",
    "status": "na"
  },
  {
    "source": "AI",
    "timestamp": "2026-12-17T23:32:51+05:30",
    "timeDisplay": "11:32 PM, Dec 17",
    "price": "7178.95",
    "bias": "bullish",
    "behavior": "[THU 23:32] [SP_B2]: 5M/15M close above Day High & 5D High (7178.95) BSL clearance",
    "tp": "7200.67 / 7225.00",
    "sl": "7168.00",
    "status": "na"
  },
  {
    "source": "AI",
    "timestamp": "2026-12-17T23:32:51+05:30",
    "timeDisplay": "11:32 PM, Dec 17",
    "price": "7204.89",
    "bias": "bearish",
    "behavior": "[THU 23:32] [SP_S1]: Bearish 5M MSS rejection inside Dec 7-8 HTF Supply OB (7200.67-7204.89)",
    "tp": "7178.95 / 7160.00",
    "sl": "7216.00",
    "status": "na"
  },
  {
    "source": "AI",
    "timestamp": "2026-12-17T23:32:51+05:30",
    "timeDisplay": "11:32 PM, Dec 17",
    "price": "7154.25",
    "bias": "bearish",
    "behavior": "[THU 23:32] [SP_S2]: 5M close below 7157.25 SSL and 7154.25 Bull FVG triggering liquidation cascade",
    "tp": "7130.32 / 7124.53",
    "sl": "7166.00",
    "status": "na"
  },
  {
    "source": "AI",
    "timestamp": "2026-12-17T23:32:51+05:30",
    "timeDisplay": "11:32 PM, Dec 17",
    "price": "7161.0",
    "bias": "bullish",
    "behavior": "[THU 23:32] [SP_KB1]: Primary intraday support at 11:40 / 12:30 5M Bull FVG (7160.69-7164.14)",
    "tp": "7178.95 / 7200.00",
    "sl": "7151.00",
    "status": "na"
  },
  {
    "source": "AI",
    "timestamp": "2026-12-17T23:32:51+05:30",
    "timeDisplay": "11:32 PM, Dec 17",
    "price": "7126.6",
    "bias": "bullish",
    "behavior": "[THU 23:32] [SP_KB2]: Dec 14 HTF high flipped to support aligned with 10:40 Bull FVG (7124.53-7130.32)",
    "tp": "7157.25 / 7175.00",
    "sl": "7115.00",
    "status": "na"
  },
  {
    "source": "AI",
    "timestamp": "2026-12-17T23:32:51+05:30",
    "timeDisplay": "11:32 PM, Dec 17",
    "price": "7097.26",
    "bias": "bullish",
    "behavior": "[THU 23:32] [SP_KB3]: 15M Opening Range High & 09:45 Bull FVG (7097.26-7104.34) breakout origin",
    "tp": "7126.60 / 7154.00",
    "sl": "7085.00",
    "status": "na"
  },
  {
    "source": "AI",
    "timestamp": "2026-12-17T23:32:51+05:30",
    "timeDisplay": "11:32 PM, Dec 17",
    "price": "7055.47",
    "bias": "bullish",
    "behavior": "[THU 23:32] [SP_KB4]: Session Open / Day Low & Gap-Up Base above 48H Equilibrium (7032.39)",
    "tp": "7097.26 / 7125.00",
    "sl": "7040.00",
    "status": "na"
  }
];

window.sp500DailyPlanSummary = [
{
    "id": "SP500_20261223_202420",
    "timestamp": "2026-12-23T20:24:20+05:30",
    "timeDisplay": "08:24 PM, Dec 23",
    "spot": "7320.24",
    "trigger": "Intraday Tactical Refresh",
    "source": "SP500-AI",
    "text": "**What's missing**\n\n| Field | Value received |\n|---|---|\n| Spot, Day High/Low, PDH/PDL | all `0` |\n| 48H Equilibrium and Swing Range | `0 – 0` |\n| ES / NQ Futures | N/A |\n\nThe trigger text in your heading says SP500 spot was $7320.24, above a Max Plan Target of $7204.89. That contradicts the `Spot: $0` context.\n\nEvery level in the Section 5 table, the Key Trading Levels Summary and the `json:app-data` block would have to come from these numbers. Building them on zeros, or on the $7320 trigger figure alone, would mean inventing support, resistance, TP and SL values. That breaks the data-integrity rule. The JSON block also syncs straight into the Trading Journal PWA, so bad levels would go live there.\n\n**Options**\n1. **Fetch live data.** I pull ^GSPC candles from the canonical feeds in order: `/api/sp500Ohlc`, then `/api/marketCandles?symbol=SP500`, then Yahoo `^GSPC`. I derive the day high/low, PDH/PDL and 48H equilibrium from those, then write the full update. This is my recommendation.\n2. **You paste real numbers.** Send the actual spot, day high/low, PDH/PDL and swing range, and I'll generate the update.\n3. **Partial output.** I write Sections 1 and 2 qualitatively, mark every price level \"Data Unavailable\", and leave the `levels` array empty. I'd only do this if you want it.\n\nReply with 1, 2 or 3. For option 1, tell me whether the $7320.24 trigger price is the correct current spot."
  },
  {
    "id": "SP500_20261223_200142",
    "timestamp": "2026-12-23T20:01:42+05:30",
    "timeDisplay": "08:01 PM, Dec 23",
    "spot": "",
    "trigger": "Intraday Tactical Refresh",
    "source": "SP500-AI",
    "text": "**S&P 500 (^GSPC) Tactical Update: not generated (data unavailable)**\n\nI haven't produced the 5-section report, the Key Trading Levels table or the `json:app-data` block. Without a real spot price and PDH/PDL, every trigger, TP and SL would be made up. Syncing that to the PWA would also push false levels into the Trading Journal.\n\n**What I need from you (pick one):**\n1. **Re-run with real values.** Give me Spot, Day High/Low, PDH/PDL and the 48H range. I'll generate the full update in the exact format you specified.\n2. **Fetch the data myself.** I can pull it from the canonical hierarchy:\n   - Primary: `/api/sp500Ohlc?token=...&timeframe=5m&limit=300`\n   - Secondary: `/api/marketCandles?symbol=SP500`\n   - Tertiary: Yahoo `^GSPC` 5M\n   \n   This is read-only and needs no code changes. Tell me to go ahead and I'll do it.\n3. **Check the upstream feed.** The `0` values probably mean the TradingView webhook or Firestore feed is stale. The pipeline that injects the context should log an error and skip the run instead of calling the LLM with zeros. I can investigate that, but I'd propose a fix and wait for your approval before editing anything.\n\nOne more note: the run time in your template reads \"Dec 23, 2026, 08:00 PM IST\". That matches the current clock (about 20:01 IST), so it's fine.\n\nWhich option do you want?"
  }
];
