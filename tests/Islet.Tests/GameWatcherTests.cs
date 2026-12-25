using System.Diagnostics;
using System.IO;
using System.Windows.Forms;
using Islet;

namespace Islet.Tests;

public class GameWatcherTests
{
    [Theory]
    [InlineData(true, BatteryChargeStatus.High, "NVIDIA", "Intel Corporation")]
    [InlineData(true, BatteryChargeStatus.Charging, "Advanced Micro Devices, Inc.", "NVIDIA")]
    [InlineData(false, BatteryChargeStatus.NoSystemBattery, "NVIDIA", "Intel Corporation")]
    [InlineData(false, BatteryChargeStatus.High, "NVIDIA")]
    [InlineData(false, BatteryChargeStatus.High, "Intel Corporation")]
    public void Only_laptops_with_both_kinds_of_graphics_need_it(bool needed, BatteryChargeStatus battery, params string[] makers) =>
        Assert.Equal(needed, GameWatcher.SwitchesGraphics(makers, battery));

    [Theory]
    [InlineData(true, true, true)]
    [InlineData(false, true, false)]
    [InlineData(true, false, false)]
    public void It_reports_a_known_game_starting_once(bool known, bool wanted, bool reported)
    {
        // A stand-in for a game: ping under another name, running for a few seconds
        string game = Path.Combine(Path.GetTempPath(), $"IsletGame{Guid.NewGuid():N}.exe");
        File.Copy(Path.Combine(Environment.SystemDirectory, "ping.exe"), game);

        var seen = new List<string>();
        var watcher = new GameWatcher(_ => wanted);
        watcher.Started += seen.Add;
        HashSet<string> Games() => known ? new(StringComparer.OrdinalIgnoreCase) { game.ToUpperInvariant() } : [];

        watcher.Poll(Games);
        Assert.Empty(seen);

        using var process = Process.Start(new ProcessStartInfo(game, "-n 30 127.0.0.1") { CreateNoWindow = true, UseShellExecute = false })!;

        try
        {
            watcher.Poll(Games);
            watcher.Poll(Games);
            Assert.Equal(reported ? 1 : 0, seen.Count);

            Assert.True(GameWatcher.IsRunning(game.ToUpperInvariant()));
            Assert.False(GameWatcher.IsRunning(Path.Combine(@"C:\Elsewhere", Path.GetFileName(game))));
        }
        finally
        {
            process.Kill();
            process.WaitForExit();
            File.Delete(game);
        }

        Assert.False(GameWatcher.IsRunning(game));
    }

    [Theory]
    [InlineData]
    [InlineData("--after", "12")]
    [InlineData("--return-after-game")]
    public void An_ordinary_start_does_not_wait(params string[] args) => Assert.False(GameWatcher.WaitForGame(args));
}
