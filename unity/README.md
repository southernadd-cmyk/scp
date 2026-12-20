# The Unity view

This folder is a Unity 6.3 LTS project (6000.3.28f1) that draws the landscape. Nobody needs Unity installed:
GitHub builds it for WebGL whenever anything in this folder changes, and commits the build to
`view3d/`, where the page loads it. Until there is a build, or on a device without WebGL 2, the game
uses its 2D picture instead.

- `Assets/Scripts/Bridge.cs`: the only way in. The page sends the view as JSON; Unity takes no input.
- `Assets/Scripts/Landscape.cs`: builds every shape in code, from the same squares the words describe.
- `Assets/Editor/BuildScript.cs`: makes the scene and the settings in code, then builds.
- `Assets/Plugins/WebGL/bridge.jslib`: tells the page when Unity is ready.
- `../.github/workflows/unity.yml`: the build on GitHub, using [GameCI](https://game.ci).

Unity's own audio is switched off, and its audio module isn't included: the hub's Electron app can
crash on Web Audio, so the game's sound is plain HTML audio.

## One-time setup: the Unity licence

GitHub's build needs a Unity Personal licence (free). Getting the licence file needs **Unity Hub**
once. That's only the small launcher, not the Unity editor, so it fits on a nearly full drive. You can
uninstall it afterwards.

1. Install Unity Hub and sign in with your Unity account (make a free one if you need to).
2. In Unity Hub: **Preferences → Licenses → Add → Get a free personal license**.
3. Open `C:\ProgramData\Unity\Unity_lic.ulf` in Notepad (ProgramData is a hidden folder: type the
   path into File Explorer's address bar). Copy everything in it.
4. On GitHub, open the repository's **Settings → Secrets and variables → Actions** and add three
   repository secrets:
   - `UNITY_LICENSE`: everything you copied from the licence file
   - `UNITY_EMAIL`: your Unity account's email address
   - `UNITY_PASSWORD`: your Unity account's password
5. Sign out of Unity Hub (that's how Unity returns a Personal licence). You can uninstall Unity Hub now.
6. On GitHub, open **Actions → Build the Unity view → Run workflow**. The first build takes about
   20 minutes; later ones are quicker. When it finishes, `view3d/` holds the build.

## Checking the C# before a build

A GitHub build takes 10 minutes or more, so check the code compiles first. `tools/unity-check/check.sh` compiles the scripts against stand-ins for Unity's API (`tools/unity-check/UnityStubs.cs`), using Microsoft's C# compiler from the `Microsoft.Net.Compilers.Toolset` package on nuget.org:

```sh
CSC=/path/to/tasks/net472/csc.exe sh tools/unity-check/check.sh
```

It catches typing mistakes and wrong names in our code. It can't prove Unity's API is what the stand-ins say; the GitHub build is still the real test. When Unity's API is used in a new way, add it to the stand-ins as Unity declares it.
