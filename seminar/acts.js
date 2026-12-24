/* What happens behind each topic. Only the big screen (/show/) loads this file.

   Built from Daniel's handwritten pages of 2026-12-20 and his answers that day. Where a line is a draft fill and not
   his words, the note says DRAFT.

   ACTS[key] = { mins, steps: [...] }, where key is the topic's key in topics.js. The arrow keys (or a clicker) walk
   the steps. A step is one of:

   slide   { k:"slide", secs, kicker, h, sub, lines:[...], punch, build:true, note }
           Wrap a word in *stars* to box it. build:true reveals one line per press.
   table   { k:"table", secs, h, head:[...], rows:[[...]], foot:[...], build:true, note }
   ask     { k:"ask", secs, q, opts:[...], right:0, why, note }      a question the phones answer. right is the index
           of the correct option, or leave it out for a preference question. why shows with the answer.
   num     { k:"num", secs, q }                                        everyone types a dollar amount. The screen shows the spread.
   pick    { k:"pick", secs, q, opts:[{ t, steps:[...] }, ...] }       the room votes, the winner's steps play, then the
           room picks again from what is left.
   ruin    { k:"ruin" }                                                the Risk of Ruin phone game (rules, play, results)
   ruinlog { k:"ruinlog" }                                             every Risk of Ruin game this laptop has run
   reveal  { k:"reveal", cat, phrases:[...] }                          letters appear one at a time, the room shouts
   results { k:"results", h }                                          recap of this act's questions, and who got the most right
   room    { k:"room", h }                                             the room's own entry-survey levels as bars
   chart   { k:"chart", chart:"twenty", h }                            the 20-year plan's sliding scale

   encore:true marks a step that only runs if the room wants more. note is for Daniel: it shows on his remote, never on the big screen.
   secs is the time he budgeted on his page. A thin bar on the card drains over that time. */
(function () {
  "use strict";
  var S = window.SEMINAR;

  /* Risk of Ruin defaults. The control bar on the show screen can change bets, odds, and time before a game starts.
     Every investment wins p% of the time. (mode "ladder" deals odds from lo% to hi%, one of each. Daniel set that
     idea aside on 2026-12-20, so the control bar does not offer it.) */
  S.RUIN = { start: 100, bets: 10, secs: 120, mode: "same", p: 55, lo: 51, hi: 60 };

  S.ACTS = {
    ruin: { mins: 5, steps: [
      { k: "ruin", note: "Intro 1 minute, game 2 minutes, explain 2 minutes. Right arrow starts the game. Right arrow again ends it early and shows the results." },
      { k: "slide", secs: 120, kicker: "Risk of ruin", h: "Not losing comes first.", build: true,
        lines: ["Every investment had the odds in your favor.", "{kelly}"],
        note: "Your page: be concerned with not losing above all else. The second line is a DRAFT fill, not from your page: the bet size that grows money fastest is your edge, 2 x the win rate minus 1." },
      { k: "ruinlog", encore: true, note: "Every game this laptop has run. Download the record from the control bar to keep it." }
    ] },

    trouble: { mins: 4, steps: [
      { k: "slide", secs: 60, build: true, kicker: "Ask the room", h: "What is the most commonly cited ratio when discussing stocks?", punch: "The P/E ratio" },
      { k: "slide", secs: 60, build: true, h: "Price : Earnings", lines: ["Pay this : Get this", "Invert for ROI"],
        note: "Ask: Is this intrinsic value? What is a good ROI? What does the market expect? From your P/E card: audience, what ROI do you expect? 3 years! What does the market expect? S&P 500." },
      { k: "ask", secs: 20, q: "Which do you invest in?", opts: ["A P/E of 5", "A P/E of 15", "A P/E of 45"] },
      { k: "slide", secs: 45, h: "The trap!", sub: "Risk & growth", lines: ["Every multiple is a factor of risk + growth."] },
      { k: "slide", secs: 40, h: "10 P/E vs. 15 P/E", sub: "Risk \u2192 leverage",
        note: "From your P/E card: why are comps different? Leverage or business? Cycle or one-time?" },
      { k: "slide", secs: 20, build: true, lines: ["Normalizing comps", "Inside info", "PhDs + systems + more"], punch: "You only know enough to get in trouble!" },
      { k: "slide", encore: true, build: true, kicker: "Example", h: "I buy a company with a 10 P/E for $1,000.",
        lines: ["Earnings should be $100 a year.", "$100 \u00f7 $1,000 = 10%", "1/10. Earnings over price. That's the ROI."],
        note: "From your P/E card. Forward earnings (FTM) should be $100, or trailing (TTM) were $100." }
    ] },

    pay: { mins: 1, steps: [
      { k: "slide", secs: 60, h: "Pay your *future* self first.", lines: ["Every month, have more invested than the last.", "Build your contributed net worth until you retire."],
        note: "Rant about: 1) You can afford it. 2) Even small amounts add up. 3) If you don't take care of yourself, you can't take care of anyone!" },
      { k: "slide", encore: true, build: true, kicker: "At all ages", h: "$1.00 comes in.", lines: ["$0.20 goes to your future self. First.", "$0.80 pays for everything else."],
        note: "From your orange card. The $0.20 to brokerage: future first, emergency, retirement, match, Roth or traditional. The $0.80: rent + utilities, car + insurance, food + clothing, then fun + travel. The first rule of econ is the more you make, the more you spend." },
      { k: "slide", encore: true, build: true, kicker: "Forgo one sushi dinner today", h: "Get 2 in 10 years.", lines: ["4 in 20.", "8 in 30.", "16 in 40.", "32 in 50.", "64 in 60."],
        note: "Doubling every 10 years is about 7.2% a year." },
      { k: "slide", encore: true, build: true, kicker: "Born in 1960. Poverty-level wages every year since 18.", h: "They invested 20% of every paycheck in the S&P 500.",
        lines: ["Put in over 49 years: about $94,000.", "Worth today: about $2.2 million.", "Safe to pull out at 4%: about $88,000 a year."],
        note: "Run in December 2026: $94,264 in, $2.16 to $2.23 million out depending on the day. Wages = the Census poverty line for one person under 65, each year from 1978. S&P 500 with dividends reinvested, no taxes, no fees. Those 49 years returned about 12% a year, far above average. Two years earlier the total was about $1.75 million. Rerun before you quote it." }
    ] },

    quick: { steps: [
      { k: "pick", secs: 30, q: "Pick your poison.", opts: [
        { t: "A Ponzi scheme", steps: [{ k: "slide", h: "A Ponzi scheme", sub: "What's the catch?",
          note: "DRAFT, replace with yours: early investors are paid with later investors' money. It works until the new money stops." }] },
        { t: "12%, guaranteed", steps: [{ k: "slide", h: "12%, guaranteed", sub: "What's the catch?",
          note: "DRAFT, replace with yours: guaranteed by whom, and with what? The Only Guaranteed 24% has the one guaranteed double-digit return." }] },
        { t: "Sports betting", steps: [{ k: "slide", h: "Sports betting", sub: "What's the catch?",
          note: "DRAFT, replace with yours: the book takes a cut of every bet. At the standard -110, you have to win 52.4% of the time just to break even." }] },
        { t: "A fund of funds", steps: [{ k: "slide", h: "A fund of funds", sub: "What's the catch?",
          note: "DRAFT, replace with yours: a fund that buys other funds, so you pay two layers of fees." }] }
      ], note: "Your page has room for E and F. Add them here when you choose them." }
    ] },

    twenty: { steps: [
      { k: "slide", h: "What is an appropriate number of years to work to earn retirement?", sub: "Savings rate + ROI",
        note: "Page 5 is blank, so these steps come from your blue card and your sliding-scale note. Reorder freely." },
      { k: "slide", build: true, kicker: "Example", h: "Save 25% of your pay.", lines: ["You need a 4x to get to 100%.", "At 7%, that takes about 20 years."],
        note: "Your card says 20.7 years. The exact figure is 20.5, and the Rule of 72 gives 20.6. Why it works: once your money has grown by 1 \u00f7 your savings rate, one year of growth on your investments equals one year of your spending." },
      { k: "table", build: true, h: "Years to 100%", head: ["Save", "Earn", "Years"],
        rows: [["50%", "7%", "10.2"], ["25%", "7%", "20.5"], ["20%", "10%", "16.9"], ["10%", "7%", "34.0"]] },
      { k: "chart", chart: "twenty", h: "The sliding scale",
        note: "Three milestones at a 7% return: your balance equals a year of pay, your growth covers your spending, and 4% of your balance covers your spending. The first one is a reading of your note. Check it." },
      { k: "slide", h: "Safe retirement?", punch: "4.0%, or 25x", sub: "Calculator: danielhofstein.com/20" }
    ] },

    rather: { mins: 5, steps: [
      { k: "slide", secs: 60, h: "Would You Rather?", lines: ["Two choices.", "Answer on your phone."] },
      { k: "ask", secs: 30, q: "$1 million in a Roth IRA, or $1 million in a traditional IRA?", opts: ["Roth", "Traditional", "It depends"], right: 0,
        why: "Same balance. The Roth's million is already taxed. The traditional's million still owes income tax on the way out.",
        note: "Your question, from the blue card. Roth is right and It depends is wrong. You confirmed that on 2026-12-20." },
      { k: "ask", secs: 30, q: "At 65, which would you rather have done? Both earn 8%.", opts: ["Invested $500 a month from 25 to 35, then stopped", "Invested $500 a month from 35 to 65"], right: 0,
        why: "The early start: about $1,000,000 from $60,000 put in. The late start: about $745,000 from $180,000 put in.",
        note: "8% a year, compounded monthly: $1,000,324 against $745,180." },
      { k: "ask", secs: 30, q: "$1 million in a 401(k), or $1 million in a 529?", opts: ["401(k)", "529", "It depends"], right: 2,
        why: "It depends on what the money is for. A 529's million is tax-free only for education. A traditional 401(k)'s million is for retirement, and it's taxed on the way out.",
        note: "Scored: It depends. A 529 used for qualified education costs comes out tax-free. Used for anything else, its earnings are taxed as income plus a 10% penalty, and what you put in comes back untaxed. A traditional 401(k): every dollar is taxed as income, plus 10% if you take it before 59 1/2. A Roth 401(k) comes out tax-free in retirement. Checked December 2026." },
      { k: "ask", secs: 30, q: "Retire at 50 and spend $100,000 a year, or retire at 60 and spend $250,000 a year?", opts: ["At 50, on $100,000", "At 60, on $250,000"] },
      { k: "ask", secs: 30, q: "Would you rather invest in gold or crypto?", opts: ["Gold", "Crypto"] },
      { k: "results", secs: 90, h: "Results" },
      { k: "ask", encore: true, secs: 30, q: "Would you rather invest in a single-family rental or a real estate ETF?", opts: ["A single-family rental", "A real estate ETF"] },
      { k: "ask", encore: true, secs: 30, q: "Would you rather invest in stocks or bonds?", opts: ["Stocks", "Bonds"] }
    ] },

    drag: { mins: 4, steps: [
      { k: "slide", secs: 20, h: "The Drag", sub: "Or: how volatility can kill." },
      { k: "slide", secs: 20, h: "Triple-leveraged funds", sub: "And the VIX.",
        note: "Your slide says XXX ETF XXX. The tickers to name here are still to come." },
      { k: "ask", secs: 20, q: "$100 goes up 20%, then down 20%. What do you have?", opts: ["$104", "$100", "$96", "It depends"], right: 2, why: "$100 \u2192 $120 \u2192 $96." },
      { k: "slide", secs: 20, build: true, kicker: "Now at 3x", h: "Up 60%, then down 60%.", punch: "$64" },
      { k: "slide", secs: 20, build: true, kicker: "Getting back to even", lines: ["Down 4%? You need +4.2%. That's 1/24.", "Down 36%? You need +56%. That's 9/16."],
        note: "Your page says +9/25 for the second one. 9/25 is the loss (36 of 100). The gain needed from $64 back to $100 is 36/64, which is 9/16." },
      { k: "table", secs: 40, build: true, h: "Bad", head: ["The index", "At 3x"],
        rows: [["$100", "$100"], ["+10%", "+30%"], ["\u22125%", "\u221215%"], ["+7%", "+21%"], ["\u221210%", "\u221230%"]], foot: ["$100.63", "$93.59"],
        note: "Your first four moves. A fifth one is on the page and could not be read." },
      { k: "table", secs: 40, build: true, h: "Good", head: ["The index", "At 3x"],
        rows: [["$100", "$100"], ["+10%", "+30%"], ["+10%", "+30%"], ["+10%", "+30%"]], foot: ["$133.10", "$219.70"],
        note: "Your Good box is empty, so this is a DRAFT fill: three up days in a row. The index gains 33% and the 3x fund gains 120%, more than triple." },
      { k: "slide", secs: 60, h: "Questions?" },
      { k: "slide", h: "Is it a good investment?", punch: "It depends!" }
    ] },

    type: { steps: [
      { k: "slide", h: "You're just my type.", sub: "Roth v. traditional. 529. 403(b). And the rest.",
        note: "Page 8 is blank. You said this is where you discuss the account types. The four questions after this are DRAFTS in the format from your Jeopardy sheet (This account type: 401(k), IRA, Roth, 529). Rewrite or cut them." },
      { k: "ask", secs: 20, q: "This account type: your employer sets it up, and may match what you put in.", opts: ["401(k)", "IRA", "Roth", "529"], right: 0, why: "The 401(k). At a school or a nonprofit, it's called a 403(b)." },
      { k: "ask", secs: 20, q: "This account type: you pay the tax now, and qualified withdrawals come out tax-free.", opts: ["401(k)", "IRA", "Roth", "529"], right: 2, why: "The Roth. Pay the tax on the seed, not the harvest." },
      { k: "ask", secs: 20, q: "This account type: built for education. The growth is tax-free if it pays for school.", opts: ["401(k)", "IRA", "Roth", "529"], right: 3, why: "The 529." },
      { k: "ask", secs: 20, q: "This account type: you open it yourself, and the traditional kind can give you the tax break up front.", opts: ["401(k)", "IRA", "Roth", "529"], right: 1, why: "The IRA. With a traditional one: tax break now, income tax when the money comes out." },
      { k: "results", h: "Results" }
    ] },

    tricks: { steps: [
      { k: "slide", build: true, h: "The known ways to beat a casino.",
        lines: ["Card counting", "Comps and cash back", "Slots", "Sports", "Changing the game's rules"],
        note: "Your list from 2026-12-20: the known ways of advantage play. Changing game rules generally goes in combination with comps and cash back." }
    ] },

    double: { steps: [
      { k: "ask", secs: 30, q: "You invest $10,000 and earn 10% a year. Roughly how long until your money doubles?", opts: ["3 years", "7 years", "10 years", "12 years"], right: 1, why: "72 \u00f7 10 = 7.2 years." },
      { k: "slide", kicker: "The Rule of 72", h: "72 \u00f7 your rate = years to double.", sub: "Time & rate." },
      { k: "slide", kicker: "When you invest $1, how long until it's $2?", h: "$1 \u2192 2 \u2192 4 \u2192 8 \u2192 16 \u2192 32 \u2192 64 \u2192 128 \u2192 256 \u2192 512 \u2192 1,024", sub: "Ten doublings." },
      { k: "slide", encore: true, build: true, kicker: "More accurate", h: "69.3 + a third of your rate", lines: ["69.3 is continuous compounding.", "Add a third of the rate for annual compounding.", "At 8%, that's 72."] }
    ] },

    tjmaxx: { steps: [
      { k: "ask", q: "Have you shopped there?", opts: ["Yes", "No"] },
      { k: "ask", q: "Do you understand and like the business?", opts: ["Yes", "No"] },
      { k: "table", build: true, h: "Public v. private", head: ["Public", "Private"],
        rows: [["TJX", ":("], ["Profit?", "Wefunder"], ["Debt?", "MicroVentures"], ["Comps?", "Angel groups"], ["", "Friends + family"]],
        note: "From your TJ Maxx card. The company's numbers are not loaded yet." }
    ] },

    two: { steps: [
      { k: "slide", build: true, kicker: "The prize", h: "A $2 bill. Every year. Forever and ever.", lines: ["Or: name the lump sum you would take instead.", "Then I decide. $2 a year forever, or your lump sum, right here and now."],
        note: "Your words from 2026-12-20. The next step lets every phone in the room name a lump sum, so the whole room plays along with the finalists." },
      { k: "num", secs: 45, q: "Name your lump sum. What would you take today instead of $2 a year, forever?",
        note: "Right arrow locks it and shows the lowest, the typical, and the highest ask in the room." },
      { k: "slide", encore: true, build: true, kicker: "What is forever worth?", h: "$2 \u00f7 the rate you can earn", lines: ["At 2%: $100", "At 5%: $40", "At 10%: $20"],
        note: "From the rehearsal script: a payment that never ends is worth the payment divided by the interest rate." }
    ] },

    speed: { steps: [
      { k: "reveal", cat: "Framework", phrases: [
        "Pay yourself first",
        "Buy low, sell high",
        "Dollar cost average",
        "Time in the market beats timing",
        "A penny saved is a penny earned",
        "A small leak will sink a great ship",
        "Buy and hold",
        "Invest, don't trade",
        "Don't spend money you don't have",
        "Spend less than you make"
      ], note: "Letters appear one at a time. When the room shouts it, right arrow fills it in. Right arrow again starts the next one. Number 6 is hole on your card. Franklin wrote leak, so the screen says leak." }
    ] },

    fact: { steps: [
      { k: "ask", secs: 30, q: "A raise can push you into a higher tax bracket and shrink your take-home pay.", opts: ["Fact", "Fiction"], right: 1, why: "Only the dollars above the line get taxed at the higher rate. A bracket never turns a raise into a pay cut.",
        note: "Claims and verdicts come from the rehearsal scripts." },
      { k: "ask", secs: 30, q: "Carrying a small balance on your credit card helps your credit score.", opts: ["Fact", "Fiction"], right: 1, why: "Paying in full builds the same history. The balance only builds the bank's profit." },
      { k: "ask", secs: 30, q: "Checking your own credit score lowers it.", opts: ["Fact", "Fiction"], right: 1, why: "Looking at your own score doesn't count against you. A lender pulling it for a new loan can." },
      { k: "ask", secs: 30, q: "At 7% a year, money doubles in about ten years.", opts: ["Fact", "Fiction"], right: 0, why: "72 \u00f7 7. Call Double, Double! if you want the trick." },
      { k: "ask", secs: 30, q: "You need 20% down to buy a house.", opts: ["Fact", "Fiction"], right: 1, why: "Plenty of loans take far less. Under 20% usually means paying mortgage insurance." },
      { k: "ask", secs: 30, q: "Renting is throwing money away.", opts: ["Fact", "Fiction"], why: "It depends. So is mortgage interest. So are property taxes." },
      { k: "results", h: "Results" }
    ] },

    shakes: { steps: [
      { k: "slide", h: "To invest or not to invest?", punch: "That is the question!" },
      { k: "ask", q: "QRTEA", opts: ["To invest", "Not to invest"], note: "From your green card. Each of these needs your one-line setup." },
      { k: "ask", q: "A friends-and-family business", opts: ["To invest", "Not to invest"] },
      { k: "ask", q: "An IPO", opts: ["To invest", "Not to invest"] },
      { k: "ask", q: "A company that went bankrupt and is still operating", opts: ["To invest", "Not to invest"] },
      { k: "ask", q: "Leverage, or no leverage?", opts: ["Leverage", "No leverage"] }
    ] },

    /* The five topics below were built on 2026-12-24 at Daniel's request. His pages for them are blank, so every step is a
       DRAFT by Claude for him to rewrite, reorder, or cut. */
    luck: { steps: [
      { k: "slide", h: "It's bad luck to be superstitious.", sub: "Lucky socks, hot streaks, and stocks that are \"due.\"",
        note: "DRAFT. Your page for this one is blank. Everything here is a first pass built from your teaser." },
      { k: "ask", secs: 30, q: "A fair coin lands heads five times in a row. What are the odds the next flip is heads?", opts: ["Less than 50%. Tails is due.", "50%", "More than 50%. Heads is hot."], right: 1,
        why: "The coin has no memory. Five heads in a row happens about 1 time in 32, and the sixth flip is still 50/50.",
        note: "DRAFT. 0.5 to the fifth power is 1/32." },
      { k: "ask", secs: 30, q: "A stock has fallen five days in a row. It is...", opts: ["Due for a bounce", "Going to keep falling", "Neither. The streak tells you nothing."], right: 2,
        why: "Yesterday's price moves don't tell you tomorrow's. A streak is something we notice afterward.",
        note: "DRAFT. This is the standard teaching point, and it is a simplification: studies find small momentum and reversal effects over some periods, too small and unreliable to plan on. Say it your way." },
      { k: "slide", build: true, kicker: "How to tell a pattern from a coincidence", lines: ["Is there a reason it should happen?", "Did someone call it before it happened?", "Does it keep working on new data?"], punch: "If not, it's luck.",
        note: "DRAFT. Three tests, yours to replace." },
      { k: "results", h: "Results" }
    ] },

    g24: { steps: [
      { k: "slide", build: true, kicker: "Ask the room", h: "What is the one investment with a guaranteed return?", punch: "Paying off your credit card.",
        note: "DRAFT. Your page for this one is blank. The reveal follows the old rehearsal script for this topic." },
      { k: "slide", build: true, kicker: "The math", h: "A $5,000 balance at 24%.", lines: ["Costs you $1,200 a year in interest.", "Pay it off, and you keep $1,200 a year.", "That's 24% on your $5,000. Guaranteed."],
        note: "DRAFT. $5,000 x 24% = $1,200. Where 24% comes from, checked December 2026: LendingTree's average rate on new card offers was 24.00%. Other measures are lower: Bankrate's average was 19.77% and the Federal Reserve's was 21.19% (August 2026). If someone challenges the 24, that's the answer." },
      { k: "ask", secs: 30, q: "You have $5,000 in cash and a $5,000 card balance at 24%. What do you do?", opts: ["Invest the cash in the stock market", "Pay off the card", "Half and half"], right: 1,
        why: "The market might earn 7% to 10% in a good year. The card costs 24% every year, no matter what.",
        note: "DRAFT. This leaves out an emergency fund on purpose, to keep it to one idea. The Proper Order for Building Wealth is where that goes." },
      { k: "slide", h: "No stock, no fund, and no advisor can promise you 24%.", punch: "Your credit card already did." , note: "DRAFT closer." }
    ] },

    whats: { steps: [
      { k: "slide", h: "What's what!?", sub: "Stocks, brokerages, and index funds.",
        note: "DRAFT. Your page for this one is blank. Three questions in the same format as You're Just My Type, then one summary slide." },
      { k: "ask", secs: 20, q: "This one is a piece of a company. Own it, and you own a share of the profits.", opts: ["A stock", "A brokerage", "An index fund"], right: 0, why: "A stock. What you own." },
      { k: "ask", secs: 20, q: "This one is the account where your investments live. It's the store, not the product.", opts: ["A stock", "A brokerage", "An index fund"], right: 1, why: "A brokerage. Where it lives. Schwab, Fidelity, and Vanguard are brokerages." },
      { k: "ask", secs: 20, q: "This one is a single purchase that owns a little of hundreds of companies.", opts: ["A stock", "A brokerage", "An index fund"], right: 2, why: "An index fund. How to own a little of everything." },
      { k: "slide", build: true, lines: ["A stock: what you own.", "A brokerage: where it lives.", "An index fund: how to own a little of everything."],
        note: "DRAFT. The three lines are from your teaser on the menu." },
      { k: "results", h: "Results" }
    ] },

    onepct: { steps: [
      { k: "slide", h: "The 1% that eats your money.", sub: "Is hiring an advisor worthwhile?",
        note: "DRAFT. Your page for this one is blank." },
      { k: "ask", secs: 30, q: "You invest $500 a month for 40 years and earn 7%. An advisor charges 1% of your balance each year. How much of your ending balance does the fee eat?", opts: ["About 1%", "About 10%", "About 25%", "About 50%"], right: 2,
        why: "About a quarter. A 1% fee turns your 7% into 6%, every year, for 40 years.",
        note: "DRAFT. $500 a month for 40 years, compounded monthly, no taxes: about $1,312,000 at 7% and about $996,000 at 6%. The gap is about $317,000, which is 24% of the 7% total. Computed 2026-12-24." },
      { k: "table", build: true, h: "$500 a month for 40 years", head: ["", "Ends with"],
        rows: [["You put in", "$240,000"], ["At 7%, no fee", "$1,312,000"], ["At 7%, minus a 1% fee", "$996,000"]], foot: ["The fee", "$317,000"],
        note: "DRAFT. Rounded to the nearest thousand. The fee line is more than everything you put in." },
      { k: "ask", secs: 30, q: "So, is hiring an advisor worthwhile?", opts: ["Yes", "No", "It depends"],
        note: "DRAFT. Left unscored so the room argues. One line you could land on: an advisor is worth it if they keep you from one big mistake, such as selling everything in a crash. Flat-fee and hourly advisors also exist." },
      { k: "slide", h: "The question isn't whether 1% is a lot.", punch: "It's what you get for a quarter of your money.", note: "DRAFT closer." }
    ] },

    order: { steps: [
      { k: "slide", h: "The proper order for building wealth.", sub: "A discussion.",
        note: "DRAFT. Your page for this one is blank and you have not given your order yet. The order on the next slides is the one most often taught, not yours. Replace it with yours." },
      { k: "ask", secs: 30, q: "You have an extra $500 this month. What comes first?", opts: ["Pay down the credit card", "Get the employer match", "Build a small cash cushion", "Buy an index fund"],
        note: "DRAFT. Left unscored so the room argues before they see the order." },
      { k: "slide", build: true, kicker: "One common order", lines: ["1. A small cash cushion.", "2. The full employer match.", "3. Pay off high-interest debt.", "4. Three to six months of expenses in cash.", "5. Roth IRA or HSA.", "6. Max out the retirement accounts.", "7. A regular brokerage account."],
        note: "DRAFT, and not your order. This is the sequence most personal finance teachers give, with small differences between them. Reorder it to what you teach." },
      { k: "slide", h: "Why this order?", punch: "Guaranteed returns first. Free money second. Everything else after.",
        note: "DRAFT. The match is an instant return on what you put in, and paying off a card is The Only Guaranteed 24%." }
    ] },

    /* These two need Daniel's own material. Their teasers say a game happens, and he has not said what it is. */
    luckiest: { steps: [
      { k: "slide", h: "The luckiest person in the room.", sub: "Let's play a game.",
        note: "NOT BUILT. Your teaser says \"Let's play a game,\" and you have not said which game. Tell Claude the game and it gets built here. One idea, yours to take or leave: everyone stands and calls heads or tails, you flip, the losers sit, and you repeat until one person is left. Then ask the room whether that person is skilled." }
    ] },
    chips: { steps: [
      { k: "slide", h: "Invest in chips, buy the dip!", sub: "You have to be in the room for this one.",
        note: "NOT BUILT. Only you know what happens here. Tell Claude and it gets built." }
    ] },

    freedom: { steps: [
      { k: "slide", h: "Freedom!", sub: "Ask any question. It's on your phone." }
    ] }
  };

  /* Parts of the show that are not on the board. Opened from the control bar or the remote. */
  S.SEGMENTS = {
    welcome: { title: "Welcome", steps: [
      { k: "slide", h: "Why are you here?", note: "0:05 to 0:15. Why are you here, about me and this project, the menu, how to play." },
      { k: "room", h: "Who's in the room" },
      { k: "slide", h: "About me, and this project." },
      { k: "slide", h: "The menu.", sub: "{numbers} numbers. You call the show." },
      { k: "slide", build: true, h: "How to play",
        lines: ["A {mins}-minute timer.", "Start. Stop. Shout.", "Your controller: slow down, speed up, next topic, or ask a question.", "The prize: $2 a year, forever. Or a lump sum today. You name the amount. I choose between the two.", "Five winners throughout the day. One game at the end between them."] }
    ] },
    finale: { title: "The $2 Winner Game", steps: null },   /* filled from the $2 topic below */
    thanks: { title: "Thank you", steps: [
      { k: "slide", h: "Thank you.", sub: "danielhofstein.com" }
    ] }
  };
  S.SEGMENTS.finale.steps = S.ACTS.two.steps;

  /* More phrases for the letter-reveal game, from the Wheel of Fortune sheet. Not on the board yet. */
  S.PHRASE_BENCH = ["Compound interest", "Internal rate of return", "Discount rate", "Time value of money", "Present value", "Risk versus reward",
    "Golden goose", "Cash is king", "The more you make, the more you spend", "Pigs get rich, hogs get slaughtered", "Investing in a Roth IRA"];
})();
