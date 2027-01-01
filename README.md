# SCP: Unremembered

A turn-based strategy game set in the world of the SCP Foundation, played entirely with one or two switches. The silent bell is spreading the Quiet through a winter valley, threatening people's memories and resolve. It is inspired by the turn-based exploration and multi-leader strategy of *The Lords of Midnight*.

**[Play SCP: Unremembered](https://southernadd-cmyk.github.io/scp/)** · [Switch Game Hub](https://southernadd-cmyk.github.io/switch/) · [Hub accessibility guide](https://github.com/southernadd-cmyk/switch/blob/main/accessibility.md)

The game uses switch-access design inspired by [Benny's Hub](https://switchedgames.org/); its current manifest opts into the Switch Game Hub.

- [docs/DESIGN.md](docs/DESIGN.md): the rules, the architecture and the accessibility plan
- [docs/STORY.md](docs/STORY.md): the story outline

## Status

In development. The winter drill, the story campaign and the full campaign are playable with one or two switches. The menus, Settings, the pause menu, How to Play, speech, the switch scanner and the hub connection work. The valley opens with a painted 2D view by default. Under **Settings → Graphics**, choose **High (3D)** or **Standard (3D)** to opt into the Unity view, **Auto (2D)** or **Low (2D)** for painted scenes, or **Words only**. The painted view remains in place while Unity loads and is used if the 3D build or required graphics support is unavailable. The Unity view is presentation only: the same switch choices still control the game.

## How to play

- Start with Training (the winter drill), choose Story campaign for a gentler adventure, or choose Full campaign for the standard challenge.
- During each day, move your commanders through the valley, recruit allies, search locations, secure strongholds and find archive files. Decisions use each commander's daylight and stamina rather than a real-world timer.
- In a campaign, choose **Chart course** and pick a destination. **Save course** remembers it without moving. **March** saves it and starts travelling. Each commander keeps their own destination in your profile. A Hushed sighting marks the last known square.
- The **Commanders** list shows remaining daylight, stamina out of 100, and known warnings (exhausted, hiding, recovering, unable to receive orders, Hushed contact, low resolve and existing night risks). This is a read-only overview, not a prediction that a move will succeed; the same existing commander choices and job descriptions remain.
- Check **Commander orders** from the final dawn report or the Commanders menu when a remembered course is present. Orders are listed as Urgent, Blocked, Reached or Ready with a reason; **Continue course** shows a route preview, and **Review course** explains a course that cannot currently resume. Select **March** when you want to move, or change or clear the destination. Travel stops for discoveries, danger and decisions. Nobody marches automatically at dawn.
- Choose Night when ready: the Hushed move, battles resolve, and the dawn report explains what happened.
- Keep the coalition alive and work towards stopping the bell. Ren's separate journey with the Clapper creates a parallel objective alongside the army's progress.

## Accessibility and saves

- **One switch:** wait for the highlight, then press your switch to choose.
- **Two switches (manual scanning):** Next switch moves the highlight; Select switch chooses.
- Adjust Auto Scan, scan speed, optional text-to-speech, voice, contrast and text size. The game has a words-only option and pictured views; Hear the view, Status and repeatable instructions provide information in words. It observes supported Hub display and speech preferences, with parking, optional pause and speech wait configurable in the Hub.
- How to Play, Settings, Pause and Exit Game are available through choices. Exit Game returns to the Hub when embedded.
- Progress (training and campaign) is stored locally for the selected Hub player profile; standalone records remain separate. Invalid Hub profile launches do not write a new shared save.
- Automated switch, layout and integration checks are not guarantees of WCAG conformance, physical-switch acceptance or speech quality.

The Hub maintainer reported physical one- and two-switch testing of the then-listed versions on 23 December 2026; see the [dated evidence](https://github.com/southernadd-cmyk/switch/blob/main/accessibility.md#evidence-available). This does not establish physical-device acceptance of later builds.

## Offline play through the Switch Game Hub

The game publishes a verified offline package containing the same painted 2D campaign, guides, fonts, and optional Unity 3D view as the online release. Once the Hub offers the download, install it before disconnecting, then choose **Play offline**. High or Standard graphics still require a working Unity/WebGL 2 browser; the painted 2D view remains available if that view cannot run. Game progress is stored per profile separately from the game files, and the browser may remove downloaded files if its storage is cleared or reclaimed.

Offline speech uses an available device-local voice without changing the saved voice preference, or visible text if no local voice is available. **I Need Help** also displays the request as text and attempts only local speech. Device speech availability and audible output vary.

## Running it

```
node tools/serve.cjs 8137
```

Then open http://localhost:8137. To try it inside a stand-in hub, open http://localhost:8137/tools/hub-fixture.html.

## Checking it

- `npm test` runs the switch-contract, save and hub-bridge tests.
- `tools/layout-audit.js` checks that no screen scrolls (see the comment at its top for how to run it in the browser).

## Licence

The [MIT licence](LICENSE) covers this game's own source code only. It does not cover the story, text or other SCP material, or the font.

The SCP Foundation material is from the [SCP Wiki](https://scp-wiki.wikidot.com/), licensed under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). The game's story and text are shared under the same licence. See [ATTRIBUTION.md](ATTRIBUTION.md) for the font, the logo and the articles the game draws on.
