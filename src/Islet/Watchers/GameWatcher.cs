using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Windows.Threading;
using Microsoft.Win32;

namespace Islet
{
    /// <summary>
    /// On laptops where NVIDIA moves the screen from the built-in graphics to its own card for a game, any
    /// running WPF app stops it ("Unable to change display mode"), even one drawing without the graphics
    /// card. So there Islet closes as a game starts, before the game reaches for the screen, and leaves a
    /// copy of itself waiting, without a window, to come back when the game has closed.
    /// </summary>
    sealed class GameWatcher
    {
        const string ReturnArgument = "--return-after-game";

        readonly DispatcherTimer timer = new() { Interval = TimeSpan.FromMilliseconds(250) };
        readonly Func<string, bool> stepsAsideFor;
        HashSet<int> running = [];

        /// <summary>A game has started: the full path of its exe.</summary>
        public event Action<string>? Started;

        /// <param name="stepsAsideFor">Whether to report the game with this process name.</param>
        public GameWatcher(Func<string, bool> stepsAsideFor)
        {
            this.stepsAsideFor = stepsAsideFor;
            timer.Tick += (s, e) => Poll(KnownGames);
        }

        /// <summary>Starts watching, on the laptops that need it. A game already running is left alone.</summary>
        public void Start()
        {
            if (!NeededHere)
                return;

            running = ProcessIds();
            timer.Start();
        }

        public void Stop() => timer.Stop();

        internal void Poll(Func<HashSet<string>> knownGames)
        {
            var now = ProcessIds();
            var started = now.Where(id => !running.Contains(id)).Select(ProcessImage.PathOf).OfType<string>().ToList();
            running = now;

            if (started.Count == 0)
                return;

            var games = knownGames();

            if (started.Find(path => games.Contains(path) && stepsAsideFor(Path.GetFileNameWithoutExtension(path))) is { } game)
                Started?.Invoke(game);
        }

        /// <summary>Whether this PC may switch its screen between two graphics cards.</summary>
        public static bool NeededHere =>
            SwitchesGraphics(DisplayAdapters(), System.Windows.Forms.SystemInformation.PowerStatus.BatteryChargeStatus);

        /// <summary>A laptop with an NVIDIA card beside the graphics built into its processor.</summary>
        internal static bool SwitchesGraphics(IReadOnlyCollection<string> adapterMakers, System.Windows.Forms.BatteryChargeStatus battery)
        {
            bool Has(string maker) => adapterMakers.Any(m => m.Contains(maker, StringComparison.OrdinalIgnoreCase));

            return !battery.HasFlag(System.Windows.Forms.BatteryChargeStatus.NoSystemBattery) &&
                   Has("NVIDIA") && (Has("Intel") || Has("Advanced Micro Devices") || Has("AMD"));
        }

        static List<string> DisplayAdapters() => ReadKeys(Registry.LocalMachine,
            @"SYSTEM\CurrentControlSet\Control\Class\{4d36e968-e325-11ce-bfc1-08002be10318}", "ProviderName");

        // The programs Windows itself has recognised as games
        static HashSet<string> KnownGames() => new(
            ReadKeys(Registry.CurrentUser, @"System\GameConfigStore\Children", "MatchedExeFullPath"), StringComparer.OrdinalIgnoreCase);

        static List<string> ReadKeys(RegistryKey root, string path, string value)
        {
            var found = new List<string>();

            try
            {
                using var parent = root.OpenSubKey(path);

                foreach (string name in parent?.GetSubKeyNames() ?? [])
                {
                    try
                    {
                        using var key = parent!.OpenSubKey(name);

                        if (key?.GetValue(value) is string text)
                            found.Add(text);
                    }
                    catch (System.Security.SecurityException)
                    {
                        // Some of these are for administrators only
                    }
                }
            }
            catch (Exception ex)
            {
                Log.Error($"Reading {path} failed", ex);
            }

            return found;
        }

        static HashSet<int> ProcessIds()
        {
            var ids = new int[4096];
            return EnumProcesses(ids, ids.Length * sizeof(int), out int bytes) ? [.. ids.AsSpan(0, bytes / sizeof(int))] : [];
        }

        // ----- Coming back -----

        /// <summary>Leaves a copy waiting for the game to close. False if it couldn't be started.</summary>
        public static bool ReturnAfter(string game)
        {
            try
            {
                var start = new ProcessStartInfo(Environment.ProcessPath!) { UseShellExecute = false };
                start.ArgumentList.Add(ReturnArgument);
                start.ArgumentList.Add(game);
                using var waiting = Process.Start(start);
                return waiting != null;
            }
            catch (Exception ex)
            {
                Log.Error("Couldn't leave a copy waiting for the game to close", ex);
                return false;
            }
        }

        /// <summary>In that copy: returns once the game has closed. False in an ordinary start.</summary>
        public static bool WaitForGame(string[] args)
        {
            if (args is not [ReturnArgument, var game])
                return false;

            // Some games close and start again by themselves, so it has to stay closed for a moment
            for (int closed = 0; closed < 2;)
            {
                Thread.Sleep(3000);

                // Opened by hand during the game: this copy would only get in the way of an update
                if (Mutex.TryOpenExisting(App.InstanceName, out var open))
                {
                    open.Dispose();
                    return true;
                }

                closed = IsRunning(game) ? 0 : closed + 1;
            }

            Log.Info($"{game} has closed, coming back");
            return true;
        }

        // By path, as every Java game is called javaw. One that can't be looked at counts as the game
        internal static bool IsRunning(string game)
        {
            bool running = false;

            foreach (var process in Process.GetProcessesByName(Path.GetFileNameWithoutExtension(game)))
            {
                using (process)
                    running |= (ProcessImage.PathOf(process.Id) ?? game).Equals(game, StringComparison.OrdinalIgnoreCase);
            }

            return running;
        }

        [DllImport("psapi.dll", SetLastError = true)]
        static extern bool EnumProcesses([Out] int[] ids, int size, out int needed);
    }
}
