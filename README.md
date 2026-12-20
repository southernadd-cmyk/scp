# SCP: Unremembered

A turn-based strategy game set in the world of the SCP Foundation, played entirely with one or two switches. It's built for [Benny's hub](https://github.com/NARBEHOUSE/Narbehouse.github.io) and the switch hub.

Play it: https://southernadd-cmyk.github.io/scp/

- [docs/DESIGN.md](docs/DESIGN.md): the rules, the architecture and the accessibility plan
- [docs/STORY.md](docs/STORY.md): the story outline

## Status

Early build: the menus, Settings, the pause menu, How to Play, the switch scanner and the hub connection work. The landscape is a 2D stand-in, and the valley's rules come next. The Unity renderer comes after that.

## Running it

```
node tools/serve.cjs 8137
```

Then open http://localhost:8137. To try it inside a stand-in hub, open http://localhost:8137/tools/hub-fixture.html.

## Checking it

- `npm test` runs the switch-contract, save and hub-bridge tests.
- `tools/layout-audit.js` checks that no screen scrolls (see the comment at its top for how to run it in the browser).

## Licence

The SCP Foundation material is from the [SCP Wiki](https://scp-wiki.wikidot.com/), licensed under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). The game's story and text are shared under the same licence. See [ATTRIBUTION.md](ATTRIBUTION.md) for the font, the logo and the articles the game draws on.
