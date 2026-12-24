/* The show's topics, menu, and surveys. The big screen (/show/) reads this file and sends the board and the surveys to
   the phones, so this is the one place to edit titles, the menu, and survey questions.
   What happens behind each topic lives in acts.js, matched by the short key at the start of each line here. */
window.SEMINAR = {
  TITLE: "1000 Frameworks for Investing",

  /* The private relay: the address of Daniel's own Worker, for example "wss://seminar-relay.example.workers.dev".
     While this is empty, the show runs on the free public relays below, which are for rehearsal only. */
  BACKEND: "",

  /* Free public relays that carry messages between the screen and the phones (prototype only).
     The screen and every phone use all of the ones they can reach, so losing one costs nothing. */
  RELAYS: [
    "wss://mqtt.eclipseprojects.io:443/mqtt",
    "wss://broker.emqx.io:8084/mqtt",
    "wss://broker.hivemq.com:8884/mqtt"
  ],
  TOPIC: "dhof-seminar/v3/",

  /* Every topic that can go on a board: [key, title, teaser]. The key never changes, so a topic keeps its slides and
     games wherever it sits on the menu. Titles follow Daniel's handwritten list of 2026-12-20. */
  LIBRARY: [
    ["ruin", "Risk of Ruin", "You get $100 and the odds in your favor. Maximize your winnings."],
    ["trouble", "You Only Know Enough to Get in Trouble", "A few things you should consider before investing."],
    ["pay", "Pay Yourself First", "A one-minute rant."],
    ["quick", "Get Rich Quick", "Pick your poison."],
    ["twenty", "The 20-Year Retirement Plan", "What it takes to make work optional 20 years from today."],
    ["rather", "Would You Rather?", "A mini-game show!"],
    ["drag", "The Drag", "Why that triple-leveraged ETF may not be all it's cracked up to be."],
    ["type", "You're Just My Type", "Roth v. traditional. 529. 403(b). And the rest."],
    ["simple", "Simple, Not Easy", "Six-pack abs and a million dollars. Everyone knows how to get both."],
    ["double", "Double, Double!", "How to compound your money."],
    ["tjmaxx", "Should I Buy TJ Maxx Stock?", "You shop there, so should you own it? The room runs one real company through a few simple questions."],
    ["luck", "It's Bad Luck to Be Superstitious", "Lucky socks, hot streaks, and stocks that are \"due.\" How to tell a pattern from a coincidence."],
    ["g24", "The Only Guaranteed 24%", "The one investment with a guaranteed return."],
    ["whats", "Stocks, Brokerages, and Index Funds: What's What!?", "Three terms everyone nods along to. What you own, where it lives, and how to own a little of everything."],
    ["two", "$2 a Year... Forever", "One winner chooses."],
    ["speed", "Speed Run", "Ten frameworks as fast as possible."],
    ["fact", "Fact or Fiction?", "Money claims you've heard your whole life. The room votes, then sees the numbers."],
    ["onepct", "The 1% That Eats Your Money", "Is hiring an advisor worthwhile?"],
    ["shakes", "Shakespeare", "To invest or not to invest, that is the question!"],
    ["tricks", "Tricks", "The known ways to beat a casino."],
    ["freedom", "Freedom!", "Ask any question."],
    ["order", "The Proper Order for Building Wealth", "A discussion."],
    ["risk", "Risk v. Reward", "How the risk/reward curve truly works."],
    ["luckiest", "The Luckiest Person in the Room", "Let's play a game."],
    ["chips", "Invest in Chips, Buy the Dip!", "You have to be in the room for this one."],
    /* From the earlier board. They hold the numbers Daniel left blank until he fills them. */
    ["million", "Who Wants to Be a Millionaire?", "A mini-game show!"],
    ["goats", "A Tribute to the GOATs: Standing on the Shoulders of Giants", "The greatest investors in a few minutes each, and the handful of things they all agreed on."],
    ["once", "You Only Have to Get Rich Once", "Charlie Munger's advice."],
    ["debt", "How to Save the World: Eliminate All Debt?", "What did the old world know that we've forgotten?"],
    ["ideas", "Twenty Business Ideas You Can Steal", "Exactly what it sounds like."],
    /* The bench: on Daniel's big sheet or the earlier board, not on the menu right now. */
    ["price", "Price Is What You Pay, Value Is What You Get", "And advice from Warren Buffett."],
    ["tax", "Tax", ""],
    ["assets", "Stocks, Real Estate, Gold, Crypto, and Art", ""],
    ["landlord", "Landlording: A Single-Family Rental, and the Math", ""],
    ["realestate", "Real Estate: Multifamily and Development", ""],
    ["house", "Save for a House, or Invest in Retirement?", ""],
    ["match", "Employer Match and Other Benefits", ""],
    ["scam", "Spot the Scam", ""]
  ],

  /* Menus. A menu is a list of topic keys in board order. The board numbers them 1, 2, 3, and so on. The Menu button on
     the show screen switches between these, and the Board button picks how many numbers show. board is the size a new
     show starts with on that menu.

     ready     every topic that has its slides, questions, or game built. Add a key here when its topic is finished.
     site      the 23 topics on the public home page since 2026-12-24, in his order. Eight of them are drafts or not
               built yet (type, luck, g24, whats, onepct, order, luckiest, chips), so they stay off "ready".
     standard  Daniel's list of 2026-12-20, in his order. Numbers 1 to 22, 24, 27, and 30 are his. 23, 25, 26, 28, and
               29 were blank on his list.

     To make a menu for one event, add a line here with its own id and name. */
  MENUS: [
    { id: "ready", name: "Ready now", board: 15,
      keys: ["ruin", "trouble", "pay", "quick", "twenty", "rather", "drag", "double", "tjmaxx", "two", "speed", "fact", "shakes", "tricks", "freedom"] },
    { id: "site", name: "Front page 23", board: 23,
      keys: ["ruin", "trouble", "pay", "quick", "twenty", "rather", "drag", "type", "double", "tjmaxx",
        "luck", "g24", "whats", "two", "speed", "fact", "onepct", "shakes", "tricks", "freedom",
        "order", "luckiest", "chips"] },
    { id: "standard", name: "Standard", board: 20,
      keys: ["ruin", "trouble", "pay", "quick", "twenty", "rather", "drag", "type", "simple", "double",
        "tjmaxx", "luck", "g24", "whats", "two", "speed", "fact", "onepct", "shakes", "tricks",
        "freedom", "order", "million", "risk", "goats", "once", "luckiest", "debt", "ideas", "chips"] }
  ],
  /* The menu a new show starts on. */
  START_MENU: "ready",

  /* Surveys. Types: "text" (free answer), "choice" (pick one of options), "scale" (1 to 5 between low and high),
     and "level" (A to E between low and high). Keep each id short, lowercase, and unique across all three lists.

     ONE_QUESTION is the one question everybody can get.
     SURVEY is the full entry survey: the five levels from the corner of Daniel's run-of-show sheet, why are you here,
     and ask anything. What A and E mean is a first draft. */
  ONE_QUESTION: { id: "q", type: "text", label: "What question would you like answered while you're here?" },
  SURVEY: [
    { id: "stk", type: "level", label: "Your level: stocks", low: "Brand new", high: "Could teach it" },
    { id: "tax", type: "level", label: "Your level: taxes", low: "Brand new", high: "Could teach it" },
    { id: "ret", type: "level", label: "Your level: retirement planning", low: "Brand new", high: "Could teach it" },
    { id: "bud", type: "level", label: "Your level: budgeting", low: "Brand new", high: "Could teach it" },
    { id: "inv", type: "level", label: "Your level: investing", low: "Brand new", high: "Could teach it" },
    { id: "why", type: "text", label: "Why are you here?" },
    { id: "q", type: "text", label: "What question would you like answered while you're here?" }
  ],
  /* The exit survey (1:22 on the run of show). First drafts, taken from the rehearsal scripts. */
  EXIT_SURVEY: [
    { id: "xbest", type: "text", label: "Which moment would you tell a friend about on the ride home?" },
    { id: "xlost", type: "text", label: "Where did I lose you, even for a minute?" },
    { id: "xmiss", type: "text", label: "Which number are you annoyed we didn't get to?" }
  ]
};

/* The board itself: [number, title, teaser, key], built from the menu in use. useMenu() swaps it in place. */
(function (S) {
  var by = {};
  S.LIBRARY.forEach(function (t) { by[t[0]] = t; });
  S.TILES = [];
  S.menuById = function (id) { for (var i = 0; i < S.MENUS.length; i++) if (S.MENUS[i].id === id) return S.MENUS[i]; return null; };
  S.useMenu = function (id) {
    var m = S.menuById(id) || S.MENUS[0];
    S.TILES.length = 0;
    m.keys.forEach(function (key) { var t = by[key]; if (t && S.TILES.length < 60) S.TILES.push([S.TILES.length + 1, t[1], t[2], key]); });
    S.MENU = m.keys; S.MENU_ID = m.id; S.BOARD = Math.min(m.board || S.TILES.length, S.TILES.length);
    return m;
  };
  S.useMenu(S.START_MENU);
})(window.SEMINAR);

/* Tile colors: the same wheel the home page board uses. */
window.SEMINAR.shade = function (i, n) {
  var hue = ((i * 11) % n) * (360 / n);
  var modern = window.CSS && CSS.supports && CSS.supports("color", "oklch(0.5 0.1 0)");
  return modern ? "oklch(0.82 0.15 " + hue + ")" : "hsl(" + hue + ", 85%, 68%)";
};
