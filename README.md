<p align="center"><img src="site/pics/logo.png" width="120" alt="GX Track Texture Studio logo"></p>
<h1 align="center">GX Track Texture Studio</h1>
<p align="center">Give F-Zero GX tracks a new look: textures, skies, scenery, roads and light, in a 3D view.</p>
<p align="center"><a href="https://github.com/vSamGX/gx-track-texture-studio/releases/latest/download/GX-Track-Texture-Studio.zip"><b>Download for Windows</b></a> · <a href="https://github.com/vSamGX/gx-track-texture-studio/releases/latest/download/GX-Track-Texture-Studio-Linux-Mac.tar.gz"><b>Linux and Mac</b></a> · <a href="https://vsamgx.github.io/gx-track-texture-studio/">Visual guide</a> · <a href="CHANGELOG.md">What's new</a></p>

![The editor with a new theme on Twist Road](site/pics/editor.jpg)

This is an early version and it changes often. It is a fan project, not made or approved by Nintendo.
**It contains no game files. You need your own copy of F-Zero GX.**

## What it does

- **Whole themes.** Give a track the look of another venue, or mix sky, scenery and road yourself. 42 extra themes made with AI (Claude) are included but hidden: turn them on with **Include Claude Themes** in the settings.
- **Any texture.** Click a surface to recolour it, replace it with your own picture, or use a texture from another track.
- **Objects.** Move, turn, resize, copy and delete scenery. Import your own 3D models (GLB, FBX, OBJ, DAE, STL and more).
- **Roads and rails.** Use another track's road style or guard rails. The shape of the road never changes.
- **Paint.** Draw straight onto the track with a brush.
- **Light and effects.** Colour mood, brightness, road glow, rain, lightning, fog, meteors, fireworks, tornadoes, snowstorms.
- **Water.** Raise or lower the sea on the Big Blue tracks; tunnels stay dry.
- **Custom tracks.** Import tracks made with [Manifold](https://github.com/RaphaelTetreault/ManifoldProject) and restyle them too.
- **Memory meter.** Shows whether a track still fits in a GameCube's memory.
- **Moving objects.** Spin, swing, float, blink, or follow a path you draw. Roofs and tunnels can keep the rain out.
- **Test and export.** Start the track in Dolphin with one button, export the files for your own copy of the game, make a mod pack that Dolphin plays as it is, or build a complete ISO from your own disc with the tracks and mods you tick.
- **Undo and automatic saves.** Every step can be taken back.

| | |
|---|---|
| ![Thunderhead theme](site/pics/thunderhead.jpg) | ![White Land theme](site/pics/white-land.jpg) |
| ![Bowser Castle 3 theme](site/pics/bowser-castle.jpg) | ![Rainbow Road X theme](site/pics/rainbow-road.jpg) |

## Getting started

You need a 64-bit Windows 10 or 11 PC, a Mac or a Linux computer, a current browser such as Chrome or Edge, and your own F-Zero GX disc image (`.iso`, `.gcm`, `.ciso` or `.gcz`). Only the US version has been tested.

1. [Download the zip](https://github.com/vSamGX/gx-track-texture-studio/releases/latest/download/GX-Track-Texture-Studio.zip) and unzip all of it.
2. Double-click **Start Track Studio.bat**. If Windows asks, choose *More info*, then *Run anyway*. Keep the black window open.
3. Choose your game. The Studio only reads it and never changes it.

**On Linux or a Mac:** take the [Linux and Mac download](https://github.com/vSamGX/gx-track-texture-studio/releases/latest/download/GX-Track-Texture-Studio-Linux-Mac.tar.gz), unpack it, and start `Start Track Studio.sh` (Linux) or `Start Track Studio.command` (Mac). A Mac asks first: allow it under *System Settings > Privacy & Security > Open Anyway*. Both need Python 3.8 or newer, which nearly every Linux has and a Mac offers to install. These versions are new, so please say how it goes.

There is nothing else to install on Windows. Everything runs on your own PC. If it doesn't start, see [READ ME.txt](studio/READ%20ME.txt).

## Good to know

- Tracks have been raced in Dolphin with the console's normal memory. Nobody has tried them on a real GameCube yet.
- The folders the Studio makes while you work (`originals`, `export`, `edits` and others) can hold data from the game. Don't share them. Share the zip instead.
- Found a problem? [Open an issue](https://github.com/vSamGX/gx-track-texture-studio/issues) and say which track and which theme. Please don't attach game files.

## In this repository

| Folder | What it holds |
|---|---|
| `studio/` | The program: a small Python server and a web page, with no outside libraries |
| `studio/styles/` | The extra themes, original art made with AI (Claude), hidden until you turn them on |
| `site/` | The visual guide |
| `tools/` | Scripts that build the download and the guide |

To run it from source, install Python 3.8 or newer and start `studio/Start Track Studio.bat` (Windows), `.sh` (Linux) or `.command` (Mac).
Every change on `main` updates the guide by itself. A new version number in `studio/app/version.js` also makes a new download.

## Thanks

To Raphaël Tetreault and everyone who documented the game's file formats, and to the F-Zero GX modding community.

F-Zero is a trademark of Nintendo. No licence has been chosen for this project yet, so please ask before reusing its code or art.
