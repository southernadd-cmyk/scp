# SCP: Unremembered — design document

Draft 2, 2026-12-19. The story is in [STORY.md](STORY.md).

## What this game is

A turn-based strategy and exploration game for one player, set in the world of the SCP Foundation. You look out over a winter valley in first person, move your commanders a day at a time, win people over to your side and try to stop the Quiet. The game is played entirely with one or two switches.

It's an original game in the style of the 1984 game *The Lords of Midnight*. We use the same kind of mechanics:
- a first-person view in eight directions
- many leaders across one large map
- days of movement and nights of enemy action
- a race between an army and a lone quest

We don't copy any of its code, map, data, names, characters, text or look. The disassembly at mrcook/lords-of-midnight-disassembly is a reference for how such systems can work, nothing more.

## The game's rules

The numbers here are starting points for playtesting, not final values. They're our own: where the genre has a well-known rule, we've written our version of it in our own terms.

### The map

- **Size:** 64 × 64 squares. Each square is one kind of terrain, and may also hold a place and a thing to find.
- **The edge:** the Reach is ringed by the Perimeter, which can't be crossed.
- **Who makes it:** the layout of the important places (Lanternhold, the Undercroft, the outposts, the dam, the observatory) is fixed by the story. The terrain between them is generated from a seed. The story campaign always uses the same seed, and a custom game can roll a new valley.

| Terrain | Moving in costs | Notes |
|---|---|---|
| Moor | the base cost | open ground, not drawn in the view (like empty sky) |
| Fell | +½ hour | low hills |
| Pine forest | +1½ hours | hides small groups from the Hushed |
| Mountain | +2 hours | |
| Frozen lake | the base cost | flat and exposed |
| The Perimeter | can't enter | |

| Place | What it is |
|---|---|
| Site (Lanternhold, the Undercroft and two others) | major strongholds, with a big garrison |
| Outpost | minor strongholds, with a small garrison |
| Relay mast, watchtower | landmarks; a relay mast held by the coalition pushes the Quiet back nearby |
| Ruined village, chapel, sanatorium, depot, dam, observatory | places to search, and some commanders' homes |
| Standing stones, cold spots | the Reach's older anomalies: something to find, good or bad |

### The view

- **Eight directions:** north, north-east, east and so on, one step of 45° at a time.
- **What it shows:** a wedge about 130° wide and up to six squares deep, drawn as a panorama.
  - The horizon is fixed.
  - Things sit lower and larger the nearer they are, and shrink smoothly into the haze with distance.
  - Near things hide far ones.
- **Who's in front:** the square directly ahead shows who's standing there: commanders, a unit of Hushed, or a loose anomaly.
- **Light:** the sky follows the hour, from a pale dawn to a dark blue dusk. The Quiet is a grey veil whose thickness matches its strength at that square.
- **The words:** each view is also described in words: the direction, what's ahead (the first thing that isn't open moor, up to three squares away), and anything notable further off. "Hear the view" gives the long version.

### Time

- **A day is eight hours of daylight.** Each commander has their own eight hours, so moving one doesn't spend another's.
- **Moving one square costs one hour,** or one and a half on a diagonal, plus the terrain cost. A commander on foot pays double, and a commander with a vehicle (found at depots and some outposts) pays the normal cost.
- **Stamina:** moving also spends stamina, for the commander and their unit. A commander with no stamina can't move until dawn.
- **Free actions:** searching, hiding, recruiting and posting a guard cost no time.
- **Night:** when the player chooses Night, every commander rests. Rest restores stamina, and more of it for a commander who stopped early. Then the Hushed move, then battles are fought, and then a dawn report is read.

### Resolve and the Quiet

- **The Quiet has a strength at every square.** It's strongest at the Undercroft. It's weaker near Mara, because of the Anchor, and near relay masts the coalition holds. It weakens everywhere as the coalition takes back strongholds. It also weakens as the Clapper gets nearer the bell, because the bell falters.
- **Resolve:** each commander has a base resolve. Their resolve at any moment is that base minus the Quiet where they stand, shown on an eight-step scale in words, from "utterly lost" to "utterly resolute".
  - At the bottom step, the commander can't lead an attack.
  - The Hushed fight harder where the Quiet is strong.
- **Ren isn't affected.** Ren's resolve never drops. Anyone who travels with Ren deep in the north faces a very strong Quiet, so the quiet path is best walked alone.

### Commanders and units

- **Each commander has:**
  - their own time and stamina
  - a base resolve
  - personal skill in a fight
  - hardiness, which affects how likely they are to come back from a defeat
  - an optional vehicle and one carried item
  - a unit made of two kinds of troops: **field agents** (fast, strong in the open) and **security** (slower, strong behind walls)
- **Recruiting:** two commanders on the same square, one already on your side. Each commander belongs to one or more **circles of trust** (Foundation, Coalition, Hand, Valley folk), and a recruiter can win over only the circles they're trusted by:
  - Mara is trusted by Foundation and Valley folk.
  - Moth only answers to Ren.
  - Commander Varga only answers to Mara.
- **Raising troops:** at a stronghold your side holds, a commander can take 100 people from the garrison, if the garrison has at least 125 and their troop type matches.
- **Posting a guard:** a commander can leave 100 people as a garrison.
- **Hiding:** a commander with no troops can hide. They can't move or search while hidden, and the Hushed walk past them.
- **The Anchor:** while Mara is active, the player can switch to any recruited commander from the Commanders list. If Mara is lost, recruited commanders keep their positions but can't be given orders. Ren and Mara can still be played.

### Battles

Battles are fought at night, at every square where the coalition and the Hushed stand together.
- **Each side's units get a fighting chance:** troop type, stamina, walls (more at a site than an outpost), terrain (field agents are weaker on mountains), and, for the Hushed, the strength of the Quiet there.
- **The commanders go first:** each commander takes a few personal turns, based on their skill.
- **Then the units:** two rounds each, alternating, until one side has no one left standing or the rounds run out. If the rounds run out, the battle continues the next night.
- **Strongholds change hands** when the defenders lose.
- **A commander on the losing side is pushed back** to a neighbouring square, and may lose their vehicle. Depending on hardiness and stamina, they may be **lost to the Quiet** (or, with "Losing people: Brought home", sent back to Lanternhold).
- **Commanders who fought lose stamina.**
- **The dawn report says what happened in plain words:** where, who, how many on each side were scattered, and who holds the place now.

### The Hushed

- **Their units:** about a hundred, each with orders.
  - **Hold** a place.
  - **Wander.**
  - **Pursue** a commander. They won't pursue Ren.
  - **March** along a route of places that leads, branch by branch, south towards Lanternhold.
- **Speed:** each night, units on foot move about three open squares, and faster units about six. Forest and mountain slow them a lot.
- **What they notice:** only what's on the next square. If a coalition commander is standing next to them, they turn and attack.
- **Their route-finding is deliberately simple:** they head roughly towards their goal and avoid forest and mountain, so a clever player can steer around them.

### Ren's path

- **What protects Ren:** the Hushed don't pursue Ren. SCP-106 hunts the Clapper from the first night, so it's the danger on the quiet path.
- **What Ren can't do:** hide, recruit or lead troops.
- **The win:** Ren wins by reaching the bell chamber in the Undercroft carrying the Clapper.

### The loose anomalies

Each anomaly uses a different part of the game, so meeting one is a puzzle rather than just a dice roll. They're all turn-based, with no reaction timing. Every warning is in the spoken view description as well as the picture, and whatever an anomaly does by day is written on the status line as well as spoken. Before night, if anyone is in danger from an anomaly tonight, the game always asks first and says why, even with "Ask before night" off.

**SCP-173 (watching)**
- **What it does:** it moves only when no commander within three squares is facing it. At night it always moves, up to three squares, towards the nearest commander.
- **Reaching a commander:** if it reaches a commander's square, that commander is lost, as in a lost battle. Troops don't help.
- **Counter:**
  - Keep facing it. The view says "The sculpture is two squares ahead. It can't move while you watch it."
  - A commander with a security unit, standing next to it and facing it, can **Recontain** it at the depot cell. That takes the rest of the day.
- **The risk:** turning or moving away is the choice that matters. The game warns before you turn away ("Turning will let it move. Turn anyway?", with the safe choice first).

**SCP-096 (not looking)**
- **What sets it off:** facing a square that holds it, within six squares, so it's in view.
- **What happens next:** it pursues the commander who saw it for two nights, crossing any terrain at six squares a night. Troops are scattered if they're in its way.
- **How to escape:** reach a site, or carry the **opaque hood** kit and use **Recontain** when it arrives.
- **Fair warning:** when it's in a neighbouring direction, the description says "Something pale sits to the north-east. Don't look north-east." The turn choice that would face it asks first.

**SCP-682 (avoid or drive off)**
- **Where it roams:** the lake and dam region, and it never leaves it.
- **Fighting it:** any fight with it scatters the commander's unit. It can't be destroyed. A combined force of at least 500 people on its square at night drives it off for three nights, at a heavy cost.
- **The puzzle:** the dam garrison (Sergeant Baptiste) is inside its range, so recruiting her is a puzzle.

**SCP-106 (the hunter)**
- **When it acts:** only at night. It moves through anything, walls and strongholds included.
- **Who it hunts:** it heads for whoever carries the Clapper, five squares a night (four in the story campaign). Ren has to keep moving and use places with deep cells (named in the view) to break its trail. Deep cells are at Lanternhold, Site Corran, Hethel Sanatorium and the Kestrel, Rime, Merrow and Black Tarn outposts. When its trail breaks, or after it takes someone, it sinks and comes up again at least 24 squares away.
- **A commander it reaches is "taken":**
  - they vanish for two to four days, then reappear on a random square with no stamina;
  - their unit is left where it was, with no one leading it;
  - the Clapper is never lost: SCP-106 doesn't want it, it wants whoever is carrying it.

**SCP-049 (the physician: neither ally nor enemy)**

It's never recruited, and the player never controls it. It has its own goal: cure the Quiet, which it calls "the pestilence". The player can only talk to it, point it somewhere, and live with what it does.
- **What it does each night:**
  - It walks up to three squares towards where the Quiet is strongest, or towards the place it was last pointed at.
  - Any unit of Hushed it meets, it "treats". The unit is taken out of the war and counted as brought home, but the end report notes that the physician's patients "don't remember who they were before".
- **The danger:**
  - Any commander near it, within one square, whose resolve has fallen to the bottom two steps ("lost", "very lost"), shows the pestilence in its eyes. It takes them for treatment, and they're lost.
  - Commanders with higher resolve are safe. So the Anchor, relay masts and SCP-999 all protect against it.
- **Its regard for you:**
  - A hidden number that rises when you let it work (point it at the Hushed, walk on) and falls when you refuse it or send it away.
  - High regard: it warns you at dawn which of your commanders it thinks are "unwell".
  - Low regard: its threshold widens to the bottom three steps of resolve.
- **Speaking to it:** a commander on its square gets "Speak with the physician" under Actions. That opens:
  - **Point it north:** it heads for the strongest Quiet.
  - **Point it at the Hushed nearest Lanternhold:** it heads there instead, which is useful in a crisis.
  - **Ask it to leave this valley alone:** its regard falls, and it goes back to the sanatorium for three days.
  - **Walk on.**
- **First meeting:** the first time a commander reaches it or speaks to it, the file "The Physician's Offer" is read aloud, so the player understands the bargain before making it.
- **Fair warning:** whenever it's within two squares of a commander, the view description says so ("The physician is one square east. Your resolve is low; it will notice.").

**SCP-3008 (the endless store)**
- **What it is:** the warehouse door, and four other doors across the Reach, all open into the same endless store.
- **By day:** a commander who enters can come out of any other door after one hour.
- **At night:** a commander still inside at nightfall meets the staff. They're lost unless they carry a light kit, in which case they're thrown out of a random door with no stamina.
- **Ren:** gets no immunity here. It's the fast, risky route north.

**SCP-999 (the companion)**
- **What it does:** it travels with one commander as a companion, like a carried item but in its own slot. It raises their resolve by two steps and, at the top of the scale, a nearby commander's too.
- **Passing it on:** it can be handed to a commander on the same square.
- **Losing it:** if its commander loses a battle, it's left on the square to be found again. It's never lost for good, because it's the one thing the game never takes away.

### Things to find (Search)

| Find | Effect |
|---|---|
| Archive file | Part of the story; read aloud, kept in the Files list |
| Supply cache | Restores some stamina to the commander and unit |
| Vehicle | The commander moves at the faster rate |
| SCP-500 | Single use: restores a commander's stamina fully, or brings a lost commander back |
| Cold spot | Drains stamina to nothing |
| Spare hours | A forgotten timetable: the commander gets a fresh eight hours today |
| Lost hours | The commander's day ends now |
| Field kit: opaque hood, light kit, containment crate | Lets a commander deal with SCP-096, survive SCP-3008 at night, or carry out Recontain |
| Rumour | A hint: where a commander is, or something about the bell |

### Winning and losing

These are as in [STORY.md](STORY.md), checked at the start of every night.
- **Win:** Ren rings the bell true, or the coalition takes the Undercroft.
- **Lose:** Lanternhold falls, or Mara and Ren are both lost.

The end report lists the day count, who was lost, places retaken, Hushed brought home and files found. It's read aloud one page at a time.

## Architecture: Unity plus HTML menus

```
index.html (the game page, served from GitHub Pages)
├── HTML shell (JavaScript, no framework)
│   ├── menus, settings, pause, How to Play: real <button>s
│   ├── switch scanner: blank stop, Auto Scan, brake, parking, speech wait
│   ├── hub bridge: postMessage to the switch hub and Benny's hub
│   ├── speech: the browser's speechSynthesis
│   ├── sound: plain HTML <audio>, never Web Audio
│   ├── saves: localStorage, including the profile save contract
│   └── the game rules: world, time, movement, recruitment, battle, enemy
└── Unity WebGL canvas (aria-hidden; a text description sits beside it)
    └── draws the procedural landscape, sky, Quiet and map overview
```

### The rules live in JavaScript, and Unity draws

The game's state and rules are plain JavaScript modules in the shell. Unity is the renderer: the shell tells it "draw the view from this place, facing this way, at this hour", and Unity draws it. This is the most important architecture decision, for five reasons.
1. **Tests run without Unity.** The rules can be tested with `node --test`, the same way as the other hub games, and the switch-safety and WCAG audit scripts work on the real buttons.
2. **The game works if WebGL doesn't.** A school laptop or Raspberry Pi that can't run the Unity build can still play with a simple 2D panorama, or with text and speech only. That's what Benny's "Graphics quality: Low" setting is for.
3. **There's only one source of truth.** Unity never decides anything, so the speech, the status text and the picture can't disagree.
4. **The picture is optional; the words aren't.** Every view is also described in words (for example, "Facing north-east. Ahead, pine forest. Far off, the Kestrel outpost."). A player who doesn't look at the screen gets the same information.
5. **Smaller Unity work.** Unity needs no UI, no input handling and no save code, so the build stays smaller and simpler.

### The Unity side

- **Version:** Unity 6.3 LTS (6000.3.28f1; the 6.0 line is now Extended LTS, which needs a paid licence), with URP (the Universal Render Pipeline), built for WebGL 2.
- **Built on GitHub, not on a PC:** the development PC has no room for the Unity editor, so GitHub Actions builds the project with GameCI and commits the build to `view3d/`. Nothing is set up by hand in the editor: the build script makes the scene and the settings in code. See `unity/README.md`.
- **No Unity audio at all:** the audio module isn't in the project, and "Disable Unity Audio" is set.
- **Graphics setting:** Auto, High and Standard use the Unity view once it has loaded (High at the screen's full resolution, Standard at three quarters); Low uses the 2D picture; Words only draws nothing. The 2D picture also stands in while Unity loads, before the first build, and on devices without WebGL 2.
- **Shapes built in code:** terrain, trees, buildings, towers and the anomalies are generated at runtime. Surfaces may use CC0 textures (see the visual upgrade below). The page sends the landscape around the player with every view.
- **Audio off:** Unity's audio is disabled in Project Settings. Benny's guide warns that a Web Audio `AudioContext` can crash the hub's Electron desktop build, and Unity's WebGL audio uses Web Audio. The shell plays every sound through `<audio>` instead.
- **Input off:** Unity never reads the keyboard. Its canvas never takes focus, so switch presses can't go missing inside it.
- **Talking to the shell:** a small `.jslib` plugin. The shell calls `unityInstance.SendMessage('View', 'Show', json)`, and Unity replies with "ready" and "frame drawn".
- **Graphics quality:** High, Standard and Low change draw distance, tree density, shadows and resolution. Off means no Unity at all, just a 2D canvas panorama drawn by the shell.
- **Reduced motion:** turning and moving cut straight to the new view, with no pan.
- **Size budget:** aim for under 15 MB compressed (Brotli), with a loading bar and spoken progress. The menus work while it loads.

### The visual upgrade (AAA look)

Agreed on 20 December 2026: the 3D view and the menus aim for a AAA look on a good PC. School tablets and weak machines use Standard (lighter effects) or Low (the 2D picture). Shapes stay built in code; CC0 (public-domain) textures and skies from Poly Haven and ambientCG are allowed, and credited in ATTRIBUTION.md anyway. Motion is allowed, and Reduce motion (the hub's setting, the device's, or the game's own) always gives still pictures.

In stages, each one built on GitHub and checked on the live site:

1. **Foundation.** URP (Universal Render Pipeline) in place of the built-in pipeline: a real sun with soft shadows, a sky that follows the time of day, ACES tonemapping, bloom, colour grading and vignette. The Quiet drains colour as well as adding fog. Unity is sent the landscape around the player (terrain and things, in map coordinates) instead of a list of what's ahead, so it can build real terrain and later move through it. High contrast stays: white shapes on dark grey ground under a black sky, with no effects.
2. **Surfaces.** CC0 snow, rock, bark, concrete and metal textures, and a photographed winter sky. Better pines, ground scatter (rocks, dead grass through the snow), detailed buildings. Also: turning turns on the spot, and anything on the player's own square (such as SCP-999) stands in front of them.
3. **Story, onboarding and the dossier look.** Added on 20 December 2026, after the first play of stage 1: a new player didn't know who they were or what they were doing, and it felt like a tech demo. Decided with the user: the player **is Mara Hale**; pictures are **illustrated in code**; the opening gets **all four** pieces below; and it's built **together with the Foundation-file menu look**. Pieces, in build order:
   1. **The dossier look.** Menus and text screens restyled as Foundation documents: a header strip with the logo and "Secure. Contain. Protect.", document labels, a stamp, and redaction bars. Stamps and redactions are decoration only (`aria-hidden`), never hiding anything the player needs. Contrast, sizes, the highlight, scan order and "no scrolling above 600 × 420" don't change; high contrast stays black and white.
   2. **Illustrated panels.** A small SVG scene kit in JavaScript: layered silhouettes, a cold palette with one warm accent (lamplight), grain and vignette; a high-contrast version in white line on black. Each panel has a short text alternative. On wide screens the picture sits beside the words; on short ones above them, smaller. They work on every graphics setting, including Low and Words only (where they're skipped).
   3. **A longer prologue, about 8 pages,** each with a panel. Draft:
      1. *The longest night.* Lanternhold at dusk, one lit window.
      2. *A signal of silence.* Mara at the command handset; Captain Fenwick reports that the Undercroft has stopped answering.
      3. *The archive.* Ren among the shelves as the lights flicker; Ren remembers every day of their life.
      4. *The bell.* A bronze bell with no clapper, in a chamber far below the Undercroft, rung on purpose. Who rang it stays a mystery for the files.
      5. *The Quiet.* A grey fog spilling south over the valley. It takes away what people are sure of.
      6. *The Hushed.* Figures walking south through the snow, in a line, not looking up.
      7. *The Clapper.* The bell's missing clapper, in a box in Lanternhold's archive, and the one person the bell can't touch.
      8. *Your command.* Mara at the map table: hold Lanternhold, get Ren to the bell, bring people home.
   4. **The briefing file,** straight after the prologue (and later from Pause): who you are; the situation; your objectives (Ren rings the bell true, or the coalition retakes the Undercroft; both is best); how you can lose (Lanternhold falls, or Mara and Ren are both lost to the Quiet); and how a day works (look, move, Actions, Night).
   5. **A guided first day.** A short hint the first time the player meets each thing: the view and its words, turning, moving and daylight, Actions, a commander to recruit, the first anomaly, an archive file, evening, Night, and the dawn report. Each hint is spoken, has "Got it" first and "Turn hints off" second, and is never timed. A Hints setting turns them on or off; which ones have been seen is saved with the profile.
   6. **Objectives,** from Pause at any time: what you're trying to do, where Ren is and how far from the Undercroft, who holds the Undercroft and Lanternhold, files found, and Hushed brought home.
   7. **How to Play rewritten** for the game as it is now, replacing the early-build text.
   8. **Checks:** the layout audit at 600 × 420, 800 × 480 and 1280 × 720, in both contrasts and large text; every new screen spoken and scannable; tests for the hints' triggers and the objectives' figures.
   **Taken from another build (20 December 2026).** The user had another agent make a version with tactical battles, a roguelite layer, encounters, sounds and a map. Chosen with the user: keep the strategy game, and bring in only six more archive files (f10 to f14 found at places, f15 in the bell chamber when the bell rings) with fuller wording for f1 to f8; **Chart course** (pick one of up to four targets and march as far as the day allows, stopping at places, anomalies and the Hushed; at first capped at four squares, lifted the same day); and a **valley map** that shows only the Hushed your commanders can see.
   **Sharper decisions (from Astra's review, 20 December 2026).** Astra read the code and argued for fewer routine presses and harder, clearer choices, not more systems. Chosen with the user:
   - **A shorter opening.** Three story pages and a one-page briefing, then play. The full story and briefing stay in Objectives, under Briefing and story.
   - **Route preview.** Chart course says, before you go, how far you'll get today, the hours and stamina it costs, and any Hushed or anomaly you know of near the way.
   - **Night forecast.** Choosing Night shows what you can predict: the fights tonight with their odds, where the Hushed you can see are heading and roughly when they'll arrive, the anomaly warnings, and who still has daylight. Odds come from running the battle many times on a copy, using only what your commanders can see.
   - **A choice before each battle.** For each fight: Press the attack (better odds of taking the place, more losses and stamina), Hold (as before) or Withdraw (pull back a square before the Hushed arrive; a garrison fights alone).
   - **Files and recruits that matter.** Six files do something when found: deep cells marked for the Clapper (f2), containment kits marked (f4), the valley's people trust any Foundation commander (f10), Moth answers to Mara (f13), and every Hushed column visible for two nights (f6, f14). Some recruits come with terms: Price wants Wythe guarded, Baptiste leaves 100 security at the dam, Varga takes the rest of your day, Vos waits for Varga, and the Kells give you their sledge.
   **Training range, field guide and help (from user feedback, 20 December 2026).** Players were left to click about: buttons were unexplained, and squads, troops and battles weren't taught. So:
   - **The winter drill** (js/rules/drill.js): a guided training level a week before the story, on Lanternhold's small fenced range (18 by 18, drawn by hand in js/rules/map.js). New game offers it first (recommended); it's also on the main menu, and Skip training in Pause leaves it. Eighteen steps, about 15 minutes, each a page that explains one thing and then a task: turning, moving, recruiting, raising troops and posting guard, switching commanders, Chart course, attacking, searching, Files, the map, Before nightfall and stances, the dawn report, then SCP-999, a planned SCP-173 breach, SCP-3008's doors, Ren and the Clapper (SCP-106), and the field guide. It ends with the first silent signal, which leads into the story's opening. The enemy is the grey team, a drill team standing in for the Hushed; no one can be lost (a "hit" sends them back to Lanternhold), there is no Quiet, and the other anomalies are off the range. The drill has its own save (`drill`), so it never touches the campaign.
   - **The field guide**: every anomaly and the Hushed, one page each, shown in the view (Unity or 2D) with what it does and how to deal with it. From the main menu, Pause and the drill. It also lets us check each one's artwork.
   - **A help line** under the choices says what the highlighted, hovered or focused choice does, from HELP in js/content.js; in the drill it shows the task when nothing is highlighted. Screen readers get it as each button's description.
   - **How to Play** gained Your squad, Troops and places, and Battles.
   - **Chart course** now marches as far as the day allows, not four squares.
   - **The coach** (added after more feedback that the drill was confusing): each step page lists its task as numbered steps (hidden under 460 px tall), and on every drill screen a "Next" line above the choices names the one choice to make now; the highlight starts on it and it is said after the screen. Each step has a plan in js/rules/drill.js (which commander, where to walk, what to face, which choice through which menus); `coach(s, choices)` turns it into the next choice on whatever screen is showing, or the way back. Walking is coached turn by turn. The whole drill plays through by pressing only the highlighted choice.
   **Organic anomalies (20 December 2026).** The field guide showed SCP-106, SCP-682 and SCP-3008 were crude. SCP-096, SCP-106, SCP-682 and SCP-999 are now smooth bodies, built from distance fields (tapered capsules and ellipsoids joined with a smooth minimum, roughened by 3D noise; unity/Assets/Scripts/Organic.cs) and turned into meshes by surface nets (MeshKit.Field), the same idea as marching cubes. SCP-682 is a reptile on splayed legs with an open jaw, a spined back and dim eyes; SCP-106 an old man melting into a ragged slick; SCP-096 gaunt and hunched; SCP-999 a lumpy jelly. SCP-049 gained a cape, gloves, a doctor's bag and mask eyes; the store (SCP-3008's doors) is now a long store front with a sign band, a lit glass front, lamp posts and abandoned trolleys. The 2D drawings follow the same silhouettes. tools/shape-preview.html ray-marches a copy of the fields in the browser, to check shapes before a Unity build.
4. **Motion and weather.** Gliding moves and turns on the spot are done (stages 1 and 2). Still to come: falling snow, drifting spindrift, wind in the trees, and a Reduce motion setting in the game's own Settings, as well as the hub's and the device's.
5. **Polish and performance.** Frame-rate checks on High and Standard, loading screen, and making sure the 2D picture still matches.

### Hub integration (both hubs)

| Requirement | How |
|---|---|
| Exit returns to the hub | Exit Game sends `{action:'focusBackButton'}` to the parent |
| Shared scan and voice settings | Answer and send `narbe-scan-settings-*` and `narbe-voice-settings-*`. Read `narbe-scan-settings` and `narbe-voice-settings` from storage when standalone |
| Switch hub display settings | Request `switch-hub-display-settings-request`; read `switch-hub-v1` as a fallback |
| Per-player saves (switch hub) | `profileSaves: 1`: use `switch-hub-save-v1:<hubProfile>:unremembered:<record>` after checking the parent's origin and `/switch/` path |
| Achievements (switch hub) | Declared in `hub.config.json`, sent with `hub-achievement-unlocked` |
| Manifest | `hub.config.json` with `hubs.switch` and `hubs.benny` both **false** until someone has tested it with a physical switch |
| Benny's catalogue entry | A `games.json` entry with a description of at most 120 characters, and genres from the existing list (Strategy, Adventure) |
| Keyboard mode | `keyboardNavigation: 1` only once native Tab and Enter journeys are tested |

## Switch access

The game follows Benny's choice-scan contract (§4 of `bennyshub/ACCESSIBILITY.md`) and the switch hub's input contract (§2 of `switch/accessibility.md`). These two agree except on one default: Benny's hub starts with Auto Scan off, and the switch hub starts with it on. The game takes whichever the hub sends, and defaults to off when standalone.

**Every state is a CHOICE.** Nothing in the game moves unless the player chooses it. The enemy's night turn plays out by itself, but it only needs watching, and its report waits until the player moves on.

### Input

- **Two switches:** Space moves the highlight and Enter chooses. Holding Space scans backwards.
- **One switch:** Auto Scan moves the highlight and Enter chooses. Space is the brake when it's on.
- **Every screen has a blank stop (−1):** it sits between the last choice and the first, in both directions, and Enter does nothing there.
- **Parking, Wait for Speech, the brake and Input Sensitivity:** all as both hubs define them, read from the hub, never duplicated in the game's own Settings.
- **Acting on release, ignoring auto-repeat, and clearing held keys on blur or a new screen:** as in footballManager's hub-standard-shape work, which we'll reuse.
- **Mouse and touch:** every choice is a real button, so pointer, touch, eye-gaze and iOS/Android Switch Control all work too.

### Keeping scan lists short

The trap in a game like this is a scan list with twenty stops. Each screen keeps to about six choices plus the blank, and bigger lists are split into two steps (a group, then an item), as Benny's guide prefers.

### The screens and their scan lists

Each list starts at the blank stop. Choices that can't be used right now aren't shown, rather than being shown greyed out and skipped.

| Screen | Choices, in scan order |
|---|---|
| Main menu | New game, Continue (with a save), How to Play, Settings, Achievements, Exit Game |
| New game | Story campaign, Full campaign, Custom game, Back |
| The view (where most play happens) | Move ahead, Turn right, Turn left, Actions, Commanders, Night, Pause |
| Actions | Hear the view, Status, Search, Recruit, Raise troops / Post guard, Attack, Fight, Recontain, Speak with the physician, Hide, Back (only the ones that apply right now) |
| Commanders | Five per page, nearest first, each read with where they are and how much day they have left; More, Back |
| Night? | Only when commanders still have more than half their day left: "Wait, keep going" first, then "End the day" |
| Dawn report | Next, Hear it again, Continue (one page per event) |
| Files | Five per page; choosing one reads it aloud; Back |
| Pause | Continue, Settings, I Need Help, How to Play, Files, Main menu, Exit Game |
| Settings | Text to speech, Voice, Contrast, Text size, Graphics quality, Auto Scan (One Switch / Two Switches), Scan speed, Sound effects, Reset progress (two steps), Back |

- **Pause is always in the play scan,** and it's last, so it isn't in the way of moving. No hold-to-pause is needed.
- **The Night question** guards against a mis-scan that would throw away everyone's unused day. It speaks its question when it opens, and the safe choice comes first. A setting can turn it off.
- **Back returns to the choice that opened the screen,** as in footballManager.

## Accessibility beyond switches (WCAG 2.2 AA)

- **Screen layout:** no scrolling on screens wider than 600 px and taller than 420 px. Buttons are at least 64 px tall on tablets. Pages instead of scrolling lists.
- **Display:** high contrast and larger text follow the hub, with the game's own override. The highlight is colour and thickness together, in the hub's chosen colour. No meaning is carried by colour alone: the Quiet's strength is written down as well as shown.
- **Status text:** a live status region outside the scan list says what's happening, for screen readers and for anyone who doesn't hear the speech.
- **Speech:** short scan labels (two or three words). The longer description of the view, a commander's state, a file or a report is a separate "Hear it again" choice.
- **No flashing, no time limits on reading,** and nothing is lost when speech is cut off.
- **The landscape:** the Unity canvas is `aria-hidden`, and a visible text line describes the current view in words.

## Difficulty, and a game for the whole range

Benny's guide asks for a no-fail option and adjustable difficulty, labelled by what they change rather than who they're for.

| Setting | Values | What it changes |
|---|---|---|
| The Quiet | Slow / Standard / Relentless | How fast the Hushed march and how hard the Quiet pushes on resolve |
| Losing people | Lost for good / Brought home | With "Brought home", a lost commander reappears at Lanternhold after two days instead of being gone |
| Lanternhold can fall | Yes / No | With "No", there is no defeat; the game continues until the Quiet is ended |

The no-fail combination ("Slow", "Brought home", "Lanternhold can fall: No") is offered as a named start: **Story campaign**. "Full campaign" uses the standard settings.

**Editor (later, optional):** a scenario editor for carers, which chooses the map seed, map size, number of days and which commanders appear. It needs a mouse and keyboard, so it sits behind Benny's spoken warning dialog, with the safe choice first.

## Saves

- **When it saves:** automatically at every dawn and after every action, so a tired player can stop at any time.
- **Save slots:** one campaign save per player profile, and one for the winter drill while it's in progress. The main menu shows Continue when there's a save, and Continue training for an unfinished drill.
- **Reset progress:** two steps, as in both hubs. It deletes the campaign and any drill in progress.

## Licence

- **Code:** MIT, unless you prefer otherwise.
- **SCP-derived content:** the story text, archive files and anything else drawn from the SCP Wiki is CC BY-SA 3.0, with an attribution screen (How to Play, then About) and an ATTRIBUTION.md listing each article and author.

## Build order

1. **Design and story:** this document and STORY.md, reviewed by you.
2. **The HTML shell:** menus, Settings, pause, How to Play, the scanner, the hub bridge, speech and saves. It's playable as a shell with a placeholder 2D view, and has tests and audits.
3. **The rules:** map generation, time, movement, the eight-direction view description, recruitment, battle, the enemy's night and the quest. Playable in text and speech only.
4. **Unity:** a project with the procedural landscape renderer, the bridge and the WebGL build, built on GitHub (see `unity/README.md`).
5. **The story content:** commanders, archive files, endings and the attribution page.
6. **Hub listing:** the manifest and the Benny's catalogue entry, with the flags left false until a physical switch test.

## Commanders' jobs

Every commander has one job only they do (`JOBS` and each commander's `job` in `js/rules/world.js`; `W.hasJob(c, job)` is the check). The job shows in their help line under Commanders, when they are recruited, and on the "Commanders' jobs" pages of How to Play.

| Commander | Job | Where the rule lives |
|---|---|---|
| Mara | Command | `controllable` |
| Ren | The bell | `immune` |
| Fenwick | Assault: always hits as if pressing, with no extra losses or tiredness | `night.battle` (`press`, `open`) |
| Tate | Scout: sees the Hushed 2 squares further | `route.seenHushed` |
| Baptiste | Holdfast: his troops have walls (16) anywhere | `night.battle` |
| Harker | Fortifier: at a place, double walls (16 at least) and a quarter of hits on your side miss | `night.battle` |
| Lisle | Medic: her square wakes fully rested, after the night's battles | `night.night` |
| Fenn | Hardy: her troops' stamina never falls | `spend`, `night.battle` |
| Price | Shepherd: raises 50 once at each village or chapel (`s.villagers`) | `villageHere`, `raise` |
| Marsh | Local: an empty search tells her the nearest find | `search` → `tip` |
| Varga | Coalition: raises 200 at a time | `raiseSize` |
| Vos | Pathfinder: forest and fells cost no extra | `moveCost` |
| Rowe | Mechanic: rigs a sled for someone on her square, for half her day | `rigFor`, `rig` |
| Kells | Sled: brings a vehicle | `terms` (gift) |
| Okafor | Second in command: without Mara, commanders within 6 squares of her take orders | `controllable` |
| Dace | Containment: recontains SCP-173 with no troops or crate | `anomalies.canRecontain` |
| Quill | Researcher: anomaly warnings at double range; the physician's regard moves in his favour | `anomalies.warnings`, `speak049` |
| Abara | Hunter: SCP-096 is contained if it reaches anyone on her square | `anomalies.night` |
| Imrie | Investigator: a file he finds shows all the Hushed that day (`s.intel`) | `search` |
| Moth | Smuggler: hides with her people, and moves while hidden | `canHide`, `moveBlock` |

Marsh's first proposed job ("the valley trusts her") already held, since she is of the valley, so she got the finds tip instead. Balance: over 40 passive 40-night campaigns, jobs on or off end within about 2% in troops and garrisons. In a single defence against 250 Hushed, Harker's place wins about 50% (7.5% without him; pressing the attack wins about 86%).
