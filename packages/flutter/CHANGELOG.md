## 0.8.5

### Patch Changes

- 038bc43: Twenty-nine icons from the everyday domains are redrawn. Seventeen sat off centre in their frame (among them the crescent moon, the bath, the roof, the pins and the warning triangles), six read smaller than the set (the pipette and toothbrush now lie on the diagonal, the doormat is drawn in perspective), and six turned into a blot at 16 px (the bookshelf, sheet music, hall, oven, holiday apartment and street view carry fewer strokes). Names, exports and sizes are unchanged.

## 0.8.4

### Patch Changes

- ci: publish iconmind_flutter to pub.dev on each release

## 0.8.3

### Patch Changes

- fix(web): move the Vercel build command into a script

## 0.8.0

Fifteen hundred new icons, 5,287 in all, and six new domains: travel, weather, health,
education, home and social — the everyday half of a product that the AI half sits
inside, 250 icons each. A kitchen drawn as the tool you pick up rather than the same
bowl with a different dot in it; a house room by room; people, events, sport, games and
the things people do with an evening. Three earlier rounds went back on the board first,
because the contact sheets showed shapes fusing at 16 px instead of reading as objects.

## 0.7.0

Five hundred new icons, 3,787 in all, and two new domains. Commerce: the storefront,
the cart and the basket, the product box, the price tag on the diagonal, the payment
card, the ticket and the receipt, the delivery truck and the warehouse, the rosette,
the gift, the till and the listing. Finance: the bank as a portico, the folded slip,
the wallet and the budget envelope, coins, the money bag, the piggy bank, the candle of
a price chart, gold ingots, the gauge, the rocket, the umbrella and what stands under
it, the T-account and the rubber stamp. More of these icons are things you can point
at than in any round before.

## 0.6.4

Eight hundred and fifty new icons, 3,287 in all: containers and images, observability
(spans on a rail, logs on a receipt, profiles in the machine), metrics and alerts (a proper
bell of their own), incidents and on-call, CI/CD (a flanged pipe for the pipeline), testing
(the flask, the run card, the bracket pair), application security (the open padlock),
identity (tokens on a ticket), privacy (the eye and the folder), FinOps (the receipt and the
banknote), multimodal AI (photo frame, camcorder, speech bubble, cube), context and memory
(the context window's brackets, memory in a tray), safety and evaluation (the judge is a
scale), RAG depth (the lattice and the lens), and MCP orchestration (servers in the rack,
agents in the ring, tools on the plug). Every icon holds its qualifier inside one body.

## 0.6.3

No new icons — around a hundred and fifty redrawn. Every icon that used to sit beside
its qualifier now carries it inside one body: keys got a fob head, clocks a timer dial,
checkpoints a full-size flag, goals a trophy, money a banknote, lists a clipboard,
notifications a bell dome, mail an opened envelope, code blocks their bracket pair, and
runs and events each a card of their own. The filter family pours instead — the state
sits below the funnel's stem, as what came through. Same names, same count, steadier set.

## 0.6.2

A hundred and fifty icons across three rounds, and two new subcategories.

**Relational databases and SQL** (`data/relational`) — the vocabulary a person writing
queries has on screen: transactions and savepoints, the four joins, isolation levels and
the two kinds of lock, explain plans, slow queries and the N+1 problem, keys and
constraints, index bloat and covering indexes.

**Data modelling, migrations and warehousing** (`data/modelling`) — what sits between the
source and the dashboard: migrations up and down, star and snowflake schemas, fact and
dimension tables, incremental and full loads, watermarks and late-arriving rows, soft and
hard deletes, time travel, and lineage at both grains.

**Networking and protocols** — what a request meets between one machine and another: mTLS
and certificate rotation, sockets and keep-alive, TCP, UDP, QUIC and HTTP/3, DNS records
and TTLs, NAT, BGP and anycast, proxies forward and reverse, traceroute, MTU and QoS.

2,287 → 2,437 icons, 13,722 → 14,622 cells.

## 0.6.0

Sixteen devices — the hardware people kept asking other icon sets for: mouse, printer,
router, laptop, tablet, speaker, gamepad, headset, USB, SIM and SD cards, ethernet, cable,
motherboard, battery charging and a satellite dish. Twenty-one more names now resolve to
icons that already existed (a smartphone is `phone`, a watch is `smartwatch`, the pointer
arrow is `cursor`, a map pin is `location`). 2,287 icons, 13,722 drawings.

## 0.5.0

The generic layer, family by family — 230 new icons on the bodies the set already had:
documents, folders, people, chats, calendars, clocks, panels, layouts, alignment, lists,
text, arrows, chevrons, corners, git, clipboards, monitors, mail, databases, bells,
shields, clouds and charts. Lucide's names resolve here too: 100-odd of them became
aliases on the icons that already existed (file-plus is document-add, panel-left is
sidebar, cloud-download is download-cloud), so searching by the name you know finds the
drawing. 2,271 icons, 13,626 drawings. Same API.

## 0.4.1

Six icons redrawn so that no two in the set render the same: vote (a ballot going into
the box — it was stash's tray and arrow), agentic-rag (the retrieval loop — it was
agent-search's lens), taint (the alert as a badge on the node — it was model-alert
without the chamfer), semantic (a speech bubble with two waves — it was mcp with one end
rounded), command (the return arrow — it was cli one unit over) and priority (two
chevrons up — it was arrow-up's arrow over more-vertical's column). Same names, same API.

## 0.4.0

One thousand new icons — the set grows from 1,041 to 2,041 (12,246 drawings): the generative
stack, agents at their desks, the furniture of a screen, keys, pins, flags and targets with the
mark that qualifies them. Every icon description is now a full sentence written for search.
Unused icons are still tree-shaken out of release builds.

## 0.3.3

Adds the example app: a small gallery with live variant, weight and size
controls — the whole API on one screen.

## 0.3.2

First release of `iconmind_flutter`: 1,041 icons × outline/duotone × three
weights, as tree-shakeable compile-time constants painted by a small
`CustomPaint` runtime. Version-aligned with the npm packages.
