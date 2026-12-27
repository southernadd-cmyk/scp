# SCP: Unremembered

A turn-based strategy game set in the world of the SCP Foundation, played entirely with one or two switches. It's built for [Benny's hub](https://github.com/NARBEHOUSE/Narbehouse.github.io) and the switch hub.

Play it: https://southernadd-cmyk.github.io/scp/

- [docs/DESIGN.md](docs/DESIGN.md): the rules, the architecture and the accessibility plan
- [docs/STORY.md](docs/STORY.md): the story outline

## Status

In development. The winter drill, the story campaign and the full campaign are playable with one or two switches. The menus, Settings, the pause menu, How to Play, speech, the switch scanner and the hub connection work. The valley can be shown in words, as a 2D picture, or in the Unity view.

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
