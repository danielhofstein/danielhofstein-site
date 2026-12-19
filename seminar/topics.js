/* The show's content. The big screen (/show/) reads this file and sends the board and the survey to the phones,
   so this is the one place to edit topics and survey questions. */
window.SEMINAR = {
  TITLE: "1000 Frameworks for Investing",

  /* Free public relays that carry messages between the screen and the phones (prototype only).
     The screen and every phone use all of the ones they can reach, so losing one costs nothing. */
  RELAYS: [
    "wss://mqtt.eclipseprojects.io:443/mqtt",
    "wss://broker.emqx.io:8084/mqtt",
    "wss://broker.hivemq.com:8884/mqtt"
  ],
  TOPIC: "dhof-seminar/v2/",

  /* [number, title, teaser]. The board shows the first 12, 18, 24, or 30 of these. */
  TILES: [
    [1, "The Coin That Pays 60%", "Everyone gets $25 and a coin tilted in their favor. A surprising number go broke."],
    [2, "How to Think About a P/E Ratio", "Everything you need to know in one ratio?"],
    [3, "Pay Yourself First", "Savings that wait for what's left over get nothing. Move the money before you can spend it, and invest more every month."],
    [4, "Get Rich Quick: Ponzi Schemes, Sports Betting, and Twelve Percent, Guaranteed", "Three offers that sound great. The room hunts for the catch."],
    [5, "The 20-Year Retirement Plan", "What it takes to make work optional 20 years from today."],
    [6, "Would You Rather?", "A mini-game show!"],
    [7, "The Drag", "Why that triple-leveraged ETF may not be all it's cracked up to be."],
    [8, "Roth Versus Traditional", "Pay the tax now or pay it later. Retirement accounting explained."],
    [9, "Simple, Not Easy: Six-Pack Abs and a Million Dollars", "Everyone knows how to get both. Eat less, move more, spend less, invest more. Discuss."],
    [10, "The Rule of 72", "How to compound your money."],
    [11, "Should I Buy TJ Maxx Stock?", "You shop there, so should you own it? The room runs one real company through a few simple questions."],
    [12, "It's Bad Luck to Be Superstitious", "Lucky socks, hot streaks, and stocks that are \"due.\" How to tell a pattern from a coincidence."],
    [13, "The Only Guaranteed 24%", "The one investment with a guaranteed return."],
    [14, "Stocks, Brokerages, and Index Funds: What's What?", "Three terms everyone nods along to. What you own, where it lives, and how to own a little of everything."],
    [15, "$10 a Year, Forever", "One winner chooses."],
    [16, "Who Wants to Be a Millionaire?", "A mini-game show!"],
    [17, "You Only Know Enough to Get in Trouble", "A few things you should consider before investing."],
    [18, "The 1% That Eats Your Money", "Is hiring an advisor worthwhile?"],
    [19, "Twenty Business Ideas You Can Steal", "Exactly what it sounds like."],
    [20, "Learn to Count Cards in Five Minutes or Less", "Rule #1: don't get caught, and this never happened."],
    [21, "Price Is What You Pay, Value Is What You Get", "And advice from Warren Buffett."],
    [22, "The Proper Order for Building Wealth", "A discussion."],
    [23, "Fact or Fiction?", "Money claims you've heard your whole life. The room votes, then sees the numbers."],
    [24, "More Risk, Less Reward?", "How the risk/reward curve truly works."],
    [25, "A Tribute to the GOATs: Standing on the Shoulders of Giants", "The greatest investors in a few minutes each, and the handful of things they all agreed on."],
    [26, "You Only Have to Get Rich Once", "Charlie Munger's advice."],
    [27, "The Luckiest Person in the Room", "Let's play a game."],
    [28, "How to Save the World: Eliminate All Debt?", "What did the old world know that we've forgotten?"],
    [29, "The Retirement Account Menu: 401(k), 403(b), 457, and SEP", "Let's discuss the government and your employer."],
    [30, "Invest in Chips, Buy the Dip", "You have to be in the room for this one."]
  ],

  /* The one question everybody can get, and the longer pre-seminar survey. First drafts: rewrite freely.
     Types: "text" (free answer), "choice" (pick one of options), "scale" (1 to 5 between low and high).
     Keep each id short, lowercase, and unique. */
  ONE_QUESTION: { id: "q", type: "text", label: "What question would you like answered while you're here?" },
  SURVEY: [
    { id: "exp", type: "choice", label: "Where are you with investing?", options: ["Haven't started", "A little, here and there", "Regularly", "I could teach this"] },
    { id: "why", type: "choice", label: "What brought you here?", options: ["Curious", "I want to start investing", "I want to get better at it", "Somebody made me come"] },
    { id: "conf", type: "scale", label: "How confident are you making money decisions?", low: "Not at all", high: "Very" },
    { id: "q", type: "text", label: "What question would you like answered while you're here?" }
  ]
};

/* Tile colors: the same wheel the home page board uses. */
window.SEMINAR.shade = function (i, n) {
  var hue = ((i * 11) % n) * (360 / n);
  var modern = window.CSS && CSS.supports && CSS.supports("color", "oklch(0.5 0.1 0)");
  return modern ? "oklch(0.82 0.15 " + hue + ")" : "hsl(" + hue + ", 85%, 68%)";
};
