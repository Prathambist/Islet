using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;
using System.Windows.Threading;

namespace Islet
{
    /// <summary>
    /// Polls the foreground window and reports when an app covers the whole
    /// monitor the island lives on (games, F11 browsers, video players,
    /// PowerPoint slide shows, ...).
    /// </summary>
    public sealed class FullscreenWatcher
    {
        readonly DispatcherTimer timer = new()
        {
            Interval = TimeSpan.FromMilliseconds(400)
        };

        readonly Func<IntPtr> ownWindow;

        // Kept in a field so the garbage collector doesn't free it while Windows still calls it
        readonly WinEventProc onForeground;
        IntPtr foregroundHook;

        public string? ProcessName { get; private set; }
        public string? DisplayName { get; private set; }

        public event Action? Changed;

        /// <summary>Another window came to the front.</summary>
        public event Action? ForegroundChanged;

        public FullscreenWatcher(Func<IntPtr> ownWindow)
        {
            this.ownWindow = ownWindow;
            timer.Tick += (s, e) => Poll();
            onForeground = (hook, type, hwnd, idObject, idChild, thread, time) =>
            {
                // React at once instead of on the next poll
                Poll();
                ForegroundChanged?.Invoke();
            };
        }

        public void Start()
        {
            Poll();
            timer.Start();

            // The polling stays for apps that go full-screen without changing the front window (F11)
            if (foregroundHook == IntPtr.Zero)
                foregroundHook = SetWinEventHook(EVENT_SYSTEM_FOREGROUND, EVENT_SYSTEM_FOREGROUND,
                    IntPtr.Zero, onForeground, 0, 0, WINEVENT_OUTOFCONTEXT);
        }

        public void Stop()
        {
            timer.Stop();

            if (foregroundHook != IntPtr.Zero)
            {
                UnhookWinEvent(foregroundHook);
                foregroundHook = IntPtr.Zero;
            }
        }

        // A game changing resolution can lose the front or its size for a moment. The island coming back
        // on top right then can stop the change, so the app counts as full screen a little longer
        const long SwitchGraceMs = 3000;
        long lastSeen;

        // The app last found full screen, so it's looked up once rather than on every poll
        uint describedPid;
        (string Process, string Display)? described;

        void Poll()
        {
            string? process = null;
            string? display = null;

            try
            {
                var hwnd = DetectFullscreenWindow(out bool leftFullscreen);

                if (hwnd != IntPtr.Zero)
                {
                    lastSeen = Environment.TickCount64;
                    GetWindowThreadProcessId(hwnd, out uint pid);

                    if (described == null || pid != describedPid)
                    {
                        describedPid = pid;
                        described = DescribeProcess(pid);
                    }

                    (process, display) = described.Value;
                }
                else if (described != null && !leftFullscreen &&
                         Environment.TickCount64 - lastSeen < SwitchGraceMs && IsRunning(describedPid))
                {
                    (process, display) = described.Value;
                }
                else
                {
                    // Forgotten once nothing is full screen, so a reused process ID can't be mistaken for it
                    described = null;
                }
            }
            catch
            {
                described = null;
            }

            if (process == ProcessName)
                return;

            ProcessName = process;
            DisplayName = display;
            Changed?.Invoke();
        }

        /// <param name="leftFullscreen">The app that was full screen is still in front, in an ordinary window.</param>
        IntPtr DetectFullscreenWindow(out bool leftFullscreen)
        {
            leftFullscreen = false;
            var hwnd = GetForegroundWindow();
            var own = ownWindow();

            if (hwnd == IntPtr.Zero || hwnd == own || !IsWindowVisible(hwnd))
                return IntPtr.Zero;

            // Islet's own windows (the screensaver covers the whole screen) aren't a game or a film
            GetWindowThreadProcessId(hwnd, out uint owner);

            if (owner == Environment.ProcessId)
                return IntPtr.Zero;

            var className = new StringBuilder(256);
            GetClassName(hwnd, className, className.Capacity);

            switch (className.ToString())
            {
                case "Progman":
                case "WorkerW":
                case "Shell_TrayWnd":
                case "Shell_SecondaryTrayWnd":
                case "Windows.UI.Core.CoreWindow":
                case "XamlExplorerHostIslandWindow":
                    return IntPtr.Zero;
            }

            // Only care about the monitor the island is shown on
            var monitor = MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST);

            if (own != IntPtr.Zero &&
                monitor != MonitorFromWindow(own, MONITOR_DEFAULTTONEAREST))
                return IntPtr.Zero;

            var info = new MONITORINFO { cbSize = Marshal.SizeOf<MONITORINFO>() };

            if (!GetMonitorInfo(monitor, ref info) || !GetWindowRect(hwnd, out var rect))
                return IntPtr.Zero;

            bool captioned = (GetWindowLongPtr(hwnd, GWL_STYLE).ToInt64() & WS_CAPTION) == WS_CAPTION;
            bool wasFullscreen = described != null && owner == describedPid;

            if (LooksFullscreen(rect, info.rcMonitor, captioned, IsZoomed(hwnd), wasFullscreen, IsScreenMode))
                return hwnd;

            leftFullscreen = wasFullscreen && captioned;

            // Exclusive-mode D3D games and presentation mode
            if (SHQueryUserNotificationState(out int state) == 0 &&
                (state == QUNS_RUNNING_D3D_FULL_SCREEN || state == QUNS_PRESENTATION_MODE))
                return hwnd;

            return IntPtr.Zero;
        }

        /// <summary>
        /// Whether a window in front is a full-screen app, or a game on its way to being one: it takes the
        /// size of the resolution it wants before the screen changes to it, and may not cover it until then.
        /// </summary>
        internal static bool LooksFullscreen(RECT window, RECT monitor, bool captioned, bool maximised,
            bool wasFullscreen, Func<int, int, bool> isScreenMode)
        {
            // Out by a pixel or two when Windows scales the sizes it reports, as after a resolution change
            const int Slack = 2;

            // A normal maximised window with an auto-hiding taskbar also
            // covers the monitor; it still has a caption, so skip it.
            if (window.Left <= monitor.Left + Slack && window.Top <= monitor.Top + Slack &&
                window.Right >= monitor.Right - Slack && window.Bottom >= monitor.Bottom - Slack)
                return !(maximised && captioned);

            if (captioned)
                return false;

            return wasFullscreen ||
                   (window.Left == monitor.Left && window.Top == monitor.Top &&
                    isScreenMode(window.Right - window.Left, window.Bottom - window.Top));
        }

        // One of the resolutions the main screen can be set to
        static bool IsScreenMode(int width, int height)
        {
            var mode = new DEVMODE { dmSize = (ushort)Marshal.SizeOf<DEVMODE>() };

            for (int i = 0; EnumDisplaySettings(null, i, ref mode); i++)
            {
                if (mode.dmPelsWidth == width && mode.dmPelsHeight == height)
                    return true;
            }

            return false;
        }

        static bool IsRunning(uint pid)
        {
            try
            {
                using var process = Process.GetProcessById((int)pid);
                return true;
            }
            catch (ArgumentException)
            {
                return false;
            }
        }

        static (string Process, string Display) DescribeProcess(uint pid)
        {
            string name;

            using (var process = Process.GetProcessById((int)pid))
                name = process.ProcessName;

            string display = name;

            try
            {
                if (ProcessImage.PathOf((int)pid) is { } path)
                {
                    var description = FileVersionInfo.GetVersionInfo(path).FileDescription;

                    if (!string.IsNullOrWhiteSpace(description))
                        display = description.Trim();
                }
            }
            catch
            {
                // Protected processes cannot be inspected; the name still says enough
            }

            return (name, display);
        }

        const int MONITOR_DEFAULTTONEAREST = 2;
        const int GWL_STYLE = -16;
        const long WS_CAPTION = 0x00C00000;
        const int QUNS_RUNNING_D3D_FULL_SCREEN = 3;
        const int QUNS_PRESENTATION_MODE = 4;
        const uint EVENT_SYSTEM_FOREGROUND = 0x0003;
        const uint WINEVENT_OUTOFCONTEXT = 0x0000;

        delegate void WinEventProc(IntPtr hook, uint type, IntPtr hwnd,
            int idObject, int idChild, uint thread, uint time);

        [DllImport("user32.dll")]
        static extern IntPtr SetWinEventHook(uint eventMin, uint eventMax, IntPtr module,
            WinEventProc callback, uint process, uint thread, uint flags);

        [DllImport("user32.dll")]
        static extern bool UnhookWinEvent(IntPtr hook);

        [StructLayout(LayoutKind.Sequential)]
        internal struct RECT
        {
            public int Left, Top, Right, Bottom;
        }

        // Only the size is read; the rest is there so it's laid out as Windows expects
        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        struct DEVMODE
        {
            [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)]
            public string dmDeviceName;
            public ushort dmSpecVersion, dmDriverVersion, dmSize, dmDriverExtra;
            public uint dmFields;
            public int dmPositionX, dmPositionY;
            public uint dmDisplayOrientation, dmDisplayFixedOutput;
            public short dmColor, dmDuplex, dmYResolution, dmTTOption, dmCollate;
            [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)]
            public string dmFormName;
            public ushort dmLogPixels;
            public uint dmBitsPerPel, dmPelsWidth, dmPelsHeight, dmDisplayFlags, dmDisplayFrequency;
            public uint dmICMMethod, dmICMIntent, dmMediaType, dmDitherType, dmReserved1, dmReserved2;
            public uint dmPanningWidth, dmPanningHeight;
        }

        [StructLayout(LayoutKind.Sequential)]
        struct MONITORINFO
        {
            public int cbSize;
            public RECT rcMonitor;
            public RECT rcWork;
            public uint dwFlags;
        }

        [DllImport("user32.dll")]
        static extern IntPtr GetForegroundWindow();

        [DllImport("user32.dll")]
        static extern bool IsWindowVisible(IntPtr hWnd);

        [DllImport("user32.dll")]
        static extern bool IsZoomed(IntPtr hWnd);

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        static extern int GetClassName(IntPtr hWnd, StringBuilder name, int max);

        [DllImport("user32.dll")]
        static extern bool GetWindowRect(IntPtr hWnd, out RECT rect);

        [DllImport("user32.dll")]
        static extern IntPtr MonitorFromWindow(IntPtr hWnd, int flags);

        [DllImport("user32.dll")]
        static extern bool GetMonitorInfo(IntPtr monitor, ref MONITORINFO info);

        [DllImport("user32.dll")]
        static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);

        [DllImport("user32.dll")]
        static extern IntPtr GetWindowLongPtr(IntPtr hWnd, int index);

        [DllImport("user32.dll", EntryPoint = "EnumDisplaySettingsW", CharSet = CharSet.Unicode)]
        static extern bool EnumDisplaySettings(string? device, int index, ref DEVMODE mode);

        [DllImport("shell32.dll")]
        static extern int SHQueryUserNotificationState(out int state);
    }
}
