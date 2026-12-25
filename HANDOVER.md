# Islet handover

As of 25 December 2026. Branch `main`, latest release v2.9.0.

## Committed earlier

| Change | Commit |
| --- | --- |
| Resolution change fix for games, new README GIF | `fdbaf14` |
| Pixel-art weather scene and bug fixes | `b4646b5` |
| False Bluetooth battery alert fix (v2.9.0 was released from here) | `1246549` |
| Clipboard cleanup, safe saving and pin icon (issues 6, 7, 8); **not in a release yet** | `c187fe6` |

## New work, for v2.9.1

**1. NVIDIA "Unable to change display mode"**
- On some NVIDIA laptops, Islet stopped the screen from switching to the NVIDIA card when Rocket League started. NVIDIA's message listed only Islet.
- Islet now closes when a known game starts. A small copy without a window waits, then reopens Islet after the game closes.
- Why it closes completely: drawing without the graphics card was reported not to help other apps built with WPF, the Windows toolkit Islet uses ([dotnet/wpf#9286](https://github.com/dotnet/wpf/issues/9286)).
- It applies only to laptops with NVIDIA and built-in graphics. It can be turned off in Settings, under Full-screen apps.
- Main code: `src/Islet/Watchers/GameWatcher.cs`, `App.xaml.cs`, `StepAsideFor` in `MainWindow.xaml.cs`.

**2. Idle scenes**
- In High performance mode, the idle island shows a small island or an old tree, with a 16-second blend between them.
- Clock + weather keeps the real weather, and uses these scenes only when no location is set.
- Scenes pause while the display is off or the taskbar is hidden.
- Main code: `IdlePainter.cs`, `IsletPainter.cs`, `SeasonsPainter.cs`, `PixelCanvas.cs` and `WeatherScene.cs` in `src/Islet/Island/`.
- All twelve designs are kept in `docs/idle-scenes/`.

**3. Taskbar size**
- In the taskbar, Islet keeps the size it has outside. If that doesn't fit, it uses the closest size that does.
- Main code: `src/Islet/Island/MainWindow.Dock.cs`.

## Testing

- All 533 automated tests pass (`dotnet test -c Release`).
- With a stand-in game, Islet closed in 0.3 to 0.4 seconds. The finished build also came back by itself after the game closed.
- The NVIDIA fix was confirmed by the owner on the affected laptop with Rocket League.
- Idle layouts were checked in a test copy of the island window.

**Not tested:** other games with anti-cheat, the new sizing on a real taskbar, and battery use.

## Known limits

- The NVIDIA fix needs Windows to recognise the game, and Islet to have seen it full screen before. The message can still appear the first time a game is played.
- Islet stays open during a game if a timer is running or the game is set to Show.

## Next steps

1. Commit and push the work to `main`, and wait for the CI and CodeQL checks to pass.
2. Try the idle scenes and taskbar size on a real desktop.
3. Release v2.9.1. Pushing a `v*` tag publishes it straight away; see `docs/RELEASING.md`.
