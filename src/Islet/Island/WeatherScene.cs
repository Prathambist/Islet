using System.Globalization;
using System.Runtime.InteropServices;
using System.Windows;
using System.Windows.Automation.Peers;
using System.Windows.Documents;
using System.Windows.Interop;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Threading;

namespace Islet
{
    /// <summary>
    /// The weather outside as a tiny moving pixel-art coast. The sky follows the real sunrise and
    /// sunset, the wind pushes the clouds, rain and waves, and the lighthouse is lit when it's dark out.
    /// Without weather it shows the idle scenes instead.
    /// </summary>
    public sealed class WeatherScene : FrameworkElement
    {
        readonly DispatcherTimer timer = new();

        readonly IdlePainter idle = new();

        WeatherService.Weather? weather;
        bool shown;
        string left = "", right = "";
        WriteableBitmap? bitmap;
        int[] pixels = [];
        double cell = 1;
        Vector nudge;

        public WeatherScene()
        {
            RenderOptions.SetBitmapScalingMode(this, BitmapScalingMode.NearestNeighbor);
            IsHitTestVisible = false;
            timer.Tick += (s, e) =>
            {
                if (Environment.TickCount64 >= PausedUntil && !displayOff && OutOfSight?.Invoke() != true)
                    Repaint();
            };
            IsVisibleChanged += (s, e) => Sync();
            Unloaded += (s, e) => timer.Stop();
        }

        /// <summary>Holds still until this moment (in system ticks), while the window itself is on the move.</summary>
        public long PausedUntil { get; set; }

        /// <summary>Whether it's off the screen although its window is showing, so there's no need to move.</summary>
        public Func<bool>? OutOfSight { get; set; }

        static bool displayOff;

        /// <summary>Has Windows tell this window as the display turns off and on, so the scenes rest meanwhile.</summary>
        public static void WatchDisplay(HwndSource window)
        {
            window.AddHook(OnPowerMessage);
            var display = new Guid("6fe69556-704a-47a0-8f24-c28d936fda47");
            RegisterPowerSettingNotification(window.Handle, ref display, 0);
        }

        // The only setting asked for. Its value, 0 for off, comes after the setting's id and the value's size
        static IntPtr OnPowerMessage(IntPtr hwnd, int message, IntPtr kind, IntPtr setting, ref bool handled)
        {
            const int WM_POWERBROADCAST = 0x218, PBT_POWERSETTINGCHANGE = 0x8013;

            if (message == WM_POWERBROADCAST && kind == PBT_POWERSETTINGCHANGE)
                displayOff = Marshal.ReadInt32(setting, 20) == 0;

            return IntPtr.Zero;
        }

        [DllImport("user32.dll")]
        static extern IntPtr RegisterPowerSettingNotification(IntPtr window, ref Guid setting, int flags);

        /// <summary>Puts the left text in the middle, for the views too small for text at the ends.</summary>
        public bool Centered { get; set; }

        /// <summary>The weather to draw, or null for the idle scenes, with text at either end.</summary>
        public void Show(WeatherService.Weather? now, string leftText, string rightText)
        {
            if (shown && weather == now && left == leftText && right == rightText)
                return;

            (shown, weather, left, right) = (true, now, leftText, rightText);
            System.Windows.Automation.AutomationProperties.SetName(this, $"{leftText} {rightText} {now?.Description}".Trim() is { Length: > 0 } name ? name : "Islet");
            InvalidateVisual();
            Sync();
        }

        protected override AutomationPeer OnCreateAutomationPeer() => new FrameworkElementAutomationPeer(this);

        void Sync()
        {
            // With Windows' animations turned off it's a still picture
            bool moving = IsVisible && shown && SystemParameters.ClientAreaAnimation;

            // Each frame redraws the island's whole window, which is nearly all an idle Islet costs, so it only
            // runs quickly for rain and snow; clouds, stars and waves move too slowly to need it
            var pace = TimeSpan.FromMilliseconds(weather == null ? 100 : WeatherPainter.Falling(weather.Code) != (0, 0) ? 50 : 166);

            if (timer.Interval != pace)
                timer.Interval = pace;

            if (timer.IsEnabled != moving)
                timer.IsEnabled = moving;

            if (IsVisible)
                Repaint();
        }

        protected override void OnRenderSizeChanged(SizeChangedInfo info)
        {
            base.OnRenderSizeChanged(info);
            Repaint();
        }

        protected override void OnDpiChanged(DpiScale oldDpi, DpiScale newDpi) => Repaint();

        void Repaint()
        {
            if (!shown || ActualWidth < 1 || ActualHeight < 1)
                return;

            // A whole number of screen pixels each, whatever the display's or the island's own size, and lined
            // up with them: half a pixel off, some would be drawn twice and others dropped. The spare column and
            // row cover the far edges once it's moved.
            double dpi = VisualTreeHelper.GetDpi(this).DpiScaleX * MainWindow.SizeScale;
            double size = Math.Max(1, Math.Round(dpi)) / dpi;
            int w = (int)Math.Ceiling(ActualWidth / size) + 1, h = (int)Math.Ceiling(ActualHeight / size) + 1;

            if (bitmap == null || bitmap.PixelWidth != w || bitmap.PixelHeight != h || cell != size)
            {
                cell = size;
                bitmap = new WriteableBitmap(w, h, 96, 96, PixelFormats.Bgr32, null);
                pixels = new int[w * h];
                InvalidateVisual();
            }

            if (PresentationSource.FromVisual(this) is { RootVisual: { } root, CompositionTarget: { } target })
            {
                var at = target.TransformToDevice.Transform(TransformToAncestor(root).Transform(new Point()));
                var off = new Vector(Math.Floor(at.X + 0.01) - at.X, Math.Floor(at.Y + 0.01) - at.Y) / dpi;

                if ((off - nudge).Length > 0.01)
                {
                    nudge = off;
                    InvalidateVisual();
                }
            }

            double seconds = Environment.TickCount64 / 1000.0;

            if (weather == null)
                idle.Paint(pixels, w, h, seconds, Centered && left != "" ? w : Clear(left) / size, Clear(right) / size);
            else
                WeatherPainter.Paint(pixels, w, h, weather, DateTimeOffset.Now, seconds, Clear(left) / size, Clear(right) / size);

            bitmap.WritePixels(new Int32Rect(0, 0, w, h), pixels, w * 4, 0);
        }

        const double Inset = 12;

        // How much room the text takes at its end of the scene
        double Clear(string text) => text == "" ? 0 : Inset + Text(text, Brushes.White).Width;

        FormattedText Text(string text, Brush brush) => new(
            text, CultureInfo.InvariantCulture, FlowDirection.LeftToRight,
            new Typeface(TextElement.GetFontFamily(this), FontStyles.Normal, FontWeights.SemiBold, FontStretches.Normal),
            13.5, brush, VisualTreeHelper.GetDpi(this).PixelsPerDip);

        static readonly Brush Cream = (Brush)new SolidColorBrush(Color.FromRgb(0xFF, 0xF6, 0xE2)).GetAsFrozen();
        static readonly Brush TextShadow = (Brush)new SolidColorBrush(Color.FromArgb(0x90, 0, 0, 0)).GetAsFrozen();

        protected override void OnRender(DrawingContext dc)
        {
            if (bitmap == null)
                return;

            dc.DrawImage(bitmap, new Rect(nudge.X, nudge.Y, bitmap.PixelWidth * cell, bitmap.PixelHeight * cell));

            foreach (var (brush, drop) in new[] { (TextShadow, 1.0), (Cream, 0.0) })
            {
                var (start, end) = (Text(left, brush), Text(right, brush));
                double y = (ActualHeight - start.Height) / 2 - 0.5 + drop;
                dc.DrawText(start, new Point(Centered ? (ActualWidth - start.Width) / 2 : Inset, y));
                dc.DrawText(end, new Point(ActualWidth - Inset - end.Width, y));
            }
        }
    }

    /// <summary>Draws one frame of the scene. The same weather and moment always give the same picture.</summary>
    static class WeatherPainter
    {
        static readonly int[] Bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

        /// <summary>How hard it rains and snows, 0 to 1, for a WMO weather code.</summary>
        internal static (double Rain, double Snow) Falling(int code) => code switch
        {
            51 or 56 => (0.15, 0),
            53 => (0.25, 0),
            55 or 57 => (0.35, 0),
            61 or 66 or 80 => (0.4, 0),
            63 or 81 => (0.65, 0),
            65 or 67 or 82 => (1, 0),
            71 or 77 => (0, 0.3),
            73 or 85 => (0, 0.6),
            75 or 86 => (0, 1),
            95 => (0.8, 0),
            > 95 => (1, 0),
            _ => (0, 0)
        };

        /// <summary>
        /// How light the sky is (0 night, 1 day), how much sunrise or sunset colour it has, and how far
        /// the sun (or at night the moon) is across it.
        /// </summary>
        internal static (double Light, double Glow, double Across) Sky(WeatherService.Weather weather, DateTimeOffset now)
        {
            // In a polar day or night the sun doesn't rise or set
            if (weather.Sunrise is not { } rise || weather.Sunset is not { } set || set <= rise)
                return (weather.IsDay ? 1 : 0, 0, 0.5);

            double day = (set - rise).TotalMinutes, night = 1440 - day;
            double risen = (now - rise).TotalMinutes, left = (set - now).TotalMinutes;
            double above = Math.Min(risen, left);

            double across = above >= 0 ? risen / day : risen < 0 ? 1 + risen / night : -left / night;

            return (Math.Clamp((above + 30) / 60, 0, 1), Math.Clamp(1 - Math.Abs(above) / 50, 0, 1), Math.Clamp(across, 0, 1));
        }

        /// <param name="clearLeft">Width of the text at the left, kept calm behind it; the same for the right.</param>
        internal static void Paint(int[] px, int w, int h, WeatherService.Weather weather, DateTimeOffset now, double t,
            double clearLeft = 0, double clearRight = 0)
        {
            var (light, glow, across) = Sky(weather, now);
            var (rain, snow) = Falling(weather.Code);
            bool storm = weather.Code >= 95, fog = weather.Code is 45 or 48, falling = rain > 0 || snow > 0;
            double wind = Math.Clamp(weather.Wind / 40, 0, 1);

            double cover = Math.Clamp(Math.Max(weather.Cloud / 100, falling ? 0.95 : weather.Code switch { 2 => 0.45, 3 => 0.9, _ => 0 }), 0, 1);
            double grey = storm ? 1 : falling ? 0.85 : fog ? 0.8 : weather.Code == 3 ? 0.6 : 0;

            void Dot(int x, int y, int color, double alpha = 1)
            {
                if (x >= 0 && y >= 0 && x < w && y < h && alpha > 0)
                    px[y * w + x] = alpha >= 1 ? color : Mix(px[y * w + x], color, alpha);
            }

            // By day, dusk and night, then dulled by the cloud
            int Lit(int night, int day, int dusk, double duskAmount = 0.6) => Mix(Mix(night, day, light), dusk, glow * duskAmount * (1 - grey));

            // ----- Sky -----
            double dim = storm ? 0.6 : 1;
            int top = Mix(Lit(0x0B1536, 0x2C7CC0, 0x3A3474, 0.85), Mix(0x0C1019, Mix(0, 0x5D6B7E, dim), light), grey);
            int low = Mix(Lit(0x33558F, 0xBFE4EE, 0xFFA868, 0.95), Mix(0x232A3A, Mix(0, 0xA3B0BE, dim), light), grey);

            int horizon = (int)Math.Round(h * 0.6);

            // A fine dither between close shades, like paint
            for (int y = 0; y < h; y++)
                for (int x = 0; x < w; x++)
                {
                    double f = Math.Min(1, (double)y / horizon);
                    px[y * w + x] = Mix(top, low, Math.Min(1, Math.Floor((f * f * 0.45 + f * 0.55) * 14 + Bayer[y % 4 * 4 + x % 4] / 16.0) / 14));
                }

            // ----- Stars -----
            for (int i = 0; i < w * h / 55; i++)
            {
                double twinkle = 0.6 + 0.4 * Math.Sin(t * (0.6 + Rand(i, 3) * 1.6) + i);
                Dot((int)(Rand(i, 1) * w), (int)(Rand(i, 2) * h * 0.55), 0xE6ECFF,
                    twinkle * (0.3 + 0.7 * Rand(i, 4)) * Math.Clamp(1 - light * 2, 0, 1) * (1 - cover));
            }

            // ----- Sun or moon, crossing between the texts and sinking into the sea -----
            // The lighthouse stands near the right, clear of any text there
            int tower = (int)(w - (clearRight > 0 ? clearRight + 15 : 17)), cliff = tower - 15;
            double middleFrom = clearLeft + 9, middleTo = Math.Max(middleFrom + 6, cliff - 2);
            double cx = middleFrom + (middleTo - middleFrom) * (0.2 + 0.6 * across);
            double cy = horizon + 4 - Math.Pow(Math.Sin(Math.PI * across), 0.7) * (horizon - 6);
            bool rises = weather.Sunset > weather.Sunrise;
            bool sun = rises ? weather.Sunrise <= now && now <= weather.Sunset : weather.IsDay;
            double shining = Math.Clamp(1 - grey * 1.8, 0, 1);
            int orb = sun ? Mix(0xFFF3CC, 0xFFB46A, glow * 0.8) : 0xF8E8C4;

            if (shining > 0)
                for (int y = 0; y < horizon; y++)
                    for (int x = (int)cx - 18; x <= cx + 18; x++)
                    {
                        double dx = x - cx, dy = y - cy, d = Math.Sqrt(dx * dx + dy * dy);
                        double halo = Math.Max(0, 1 - d / 18);
                        Dot(x, y, sun ? orb : 0x9DB4E8, Math.Floor(halo * halo * 6 + Bayer[(y & 3) * 4 + (x & 3)] / 16.0) / 6 * (sun ? 0.6 : 0.4) * shining);

                        // The moon has its seas; both blend at the edge over one pixel
                        bool mare = !sun && ((dx + 2) * (dx + 2) + (dy + 1.5) * (dy + 1.5) < 2.6 || (dx - 1.5) * (dx - 1.5) + (dy - 2) * (dy - 2) < 2 || (dx - 2) * (dx - 2) + (dy + 2.5) * (dy + 2.5) < 0.9);
                        Dot(x, y, mare ? 0xDCC9A6 : orb, Math.Clamp(6 - d, 0, 1) * shining);
                    }

            // ----- Lightning, one strike every few seconds -----
            double strike = t % 6;

            if (storm && strike < 0.5)
            {
                for (int i = 0; i < px.Length; i++)
                    px[i] = Mix(px[i], 0xC9CEF5, 0.3 * (1 - strike / 0.5));

                int bolt = (int)(t / 6 % 100000);
                double x = middleFrom + (middleTo - middleFrom) * Rand(bolt, 7);

                for (int y = 6; y < horizon; y++)
                {
                    x += (Rand(bolt * 97 + y / 3, 8) - 0.5) * 2.6;
                    Dot((int)x, y, 0xFFFBE6, 1 - strike);
                    Dot((int)x - 1, y, 0xBDB8FF, 0.45 - strike * 0.6);
                    Dot((int)x + 1, y, 0xBDB8FF, 0.45 - strike * 0.6);
                }
            }

            // ----- Clouds: puffs lit from above, the far ones smaller, slower and fainter -----
            int bright = Mix(Lit(0x4C5A8C, 0xFFFFFF, 0xFFD3B0), Mix(0x2E3548, Mix(0, 0xC3CCD6, dim), light), grey);
            int shade = Mix(Lit(0x232C55, 0xA9C4E2, 0xB0688A), Mix(0x171C29, Mix(0, 0x76828F, dim), light), grey);
            int clouds = fog ? 0 : (int)Math.Round(cover * w / (cover > 0.8 ? 7 : 11));

            for (int i = 0; i < clouds; i++)
            {
                double near = (i + 1.0) / clouds, scale = 0.6 + 0.5 * near, span = w + 44;
                double x0 = ((Rand(i, 13) + i * 0.618) * span + t * (0.8 + 9 * wind) * scale) % span - 22;
                double y0 = 3 + Rand(i, 14) * h * 0.2;

                for (int y = (int)(y0 - 4 * scale); y <= y0 + 5.5 * scale; y++)
                    for (int x = (int)x0 - 18; x <= x0 + 18; x++)
                    {
                        double inside = 0, up = 0;

                        for (int k = 0; k < 5; k++)
                        {
                            double r = (k == 2 ? 5 : 2.6 + 1.8 * Rand(i * 5 + k, 15)) * scale;
                            double dx = x - x0 - (k - 2) * 4.6 * scale, dy = y - y0 - (4.5 * scale - r * 0.75);
                            double depth = r - Math.Sqrt(dx * dx + dy * dy);

                            if (depth > inside)
                                (inside, up) = (depth, (dy + dx * 0.25) / r);
                        }

                        // A flat base, and four clear tones
                        if (inside > 0)
                            Dot(x, y, Mix(bright, shade, Math.Round(Math.Clamp(up * 0.6 + 0.4, 0, 1) * 3) / 3),
                                Math.Min(1, inside * 1.6) * (0.55 + 0.45 * near));
                    }
            }

            // ----- Gulls, on a fair day -----
            if (light > 0.6 && !falling && !fog)
                for (int i = 0; i < 3; i++)
                {
                    int x = (int)((t * 1.6 + Rand(i, 91) * 14 + i * 9) % (w + 40)) - 20, y = (int)(h * 0.2 + i * 2 + Math.Sin(t * 0.7 + i) * 1.5);
                    int flap = Math.Sin(t * 5 + i * 2) > 0 ? -1 : 0;
                    Dot(x, y, 0x24405C, 0.8);
                    Dot(x - 1, y + flap, 0x24405C, 0.7);
                    Dot(x + 1, y + flap, 0x24405C, 0.7);
                }

            // ----- Land far off, almost the colour of the air -----
            for (int x = 0; x < w; x++)
                for (int y = horizon - 1 - (int)(Noise(x / 13.0, 52) * 4 + Noise(x / 4.0, 53)); y < horizon; y++)
                    Dot(x, y, Mix(Lit(0x1C2F5E, 0x5E94B4, 0x8A5C7C), low, 0.35 + 0.35 * grey));

            // ----- The sea -----
            int seaFar = Mix(Lit(0x27467E, 0x5FB0C6, 0xC27A78), Mix(0x1E2638, Mix(0, 0x74889A, dim), light), grey);
            int seaNear = Mix(Lit(0x0D1C42, 0x1A6A90, 0x3E3868), Mix(0x0E1420, Mix(0, 0x3C5062, dim), light), grey);
            int crest = Lit(0x5B7DB8, 0xD6F3F4, 0xFFC79E);

            for (int y = horizon; y < h; y++)
            {
                double near = (y - horizon + 1.0) / (h - horizon);
                double drift = t * (0.25 + 0.9 * wind) * (y % 2 == 0 ? 1 : -0.6) + 1000;

                for (int x = 0; x < w; x++)
                {
                    int color = Mix(seaFar, seaNear, Math.Floor(near * 6 + Bayer[y % 4 * 4 + x % 4] / 16.0) / 6);

                    // Long flat wavelets, longer towards us, neighbouring rows sliding past each other
                    double wave = Noise(x / (1.6 + 4 * near) + drift, 200 + y);

                    if (wave > 0.8 - 0.22 * wind)
                        color = Mix(color, crest, 0.22 + 0.3 * wind);
                    else if (wave < 0.22)
                        color = Mix(color, seaNear, 0.4);

                    px[y * w + x] = color;

                    // The light's path on the water, broken into flickering dashes, widening towards us
                    double off = Math.Abs(x - cx) / (2.5 + 7 * near);

                    if (shining > 0 && off < 1)
                    {
                        double glint = Noise(x / (0.9 + 1.6 * near) + (int)(t * 4 + Rand(y, 92) * 9) % 5000 * 7.3, 300 + y) + 0.5 * (1 - off * off) - (y % 2 == 0 ? 0 : 0.16);

                        if (glint > 0.68)
                            Dot(x, y, orb, shining * (glint > 0.95 ? 0.95 : 0.55));
                    }
                }
            }

            // ----- Rock: slate in clear facets, lit on the side towards the sun or moon -----
            int rockLit = Mix(Lit(0x4C5F8E, 0xA99C96, 0xD08E78), 0x59626E, grey * 0.6 * light);
            int rockMid = Mix(Lit(0x26345E, 0x6E6A74, 0x7C5468), 0x3E4854, grey * 0.6 * light);
            int rockDeep = Mix(Lit(0x121C3C, 0x3B4254, 0x40304E), 0x262E38, grey * 0.6 * light);
            int moss = snow > 0 ? Lit(0x9AA8D6, 0xFFFFFF, 0xFFDCC8) : Mix(Lit(0x1D3B46, 0x6FA84C, 0x7A6E44), 0x33463F, grey * 0.35);
            int leaf = Mix(Lit(0x0E2230, 0x2B6A4A, 0x36403E), 0x20302F, grey * 0.35);

            // side runs from -1 (the left edge) to 1; lightFrom is -1 or 1
            int Rock(int x, int y, double side, int lightFrom, int salt)
            {
                double tone = side * lightFrom * 0.55 + (Noise(x / 2.4 + 0.12 * y, salt) - 0.5) * 1.1 + (Noise(y / 1.7 + Noise(x / 5.0, salt + 5) * 3, salt + 6) - 0.5) * 0.9 + (Rand(x * 7 + y / 2, salt) - 0.5) * 0.5;
                return tone > 0.32 ? rockLit : tone > -0.25 ? rockMid : rockDeep;
            }

            void Foam(int x, int y, int salt)
            {
                if (Math.Sin(x * 1.1 + t * 1.6 + salt) > -0.2)
                    Dot(x, y, crest, 0.75);
            }

            void Pine(double x, int foot, int tall, int color)
            {
                double sway = Math.Sin(t * (1.1 + 2 * wind) + x) * wind * 1.6;

                for (int y = 0; y < tall; y++)
                {
                    double up = (double)y / tall, half = (1 - up) * tall * 0.24 + (1 - up * 3.5 % 1) * 0.9 - 0.2;
                    int mid = (int)Math.Round(x + sway * up * up);

                    for (int dx = -(int)half; dx <= (int)half; dx++)
                        Dot(mid + dx, foot - y, snow > 0 && dx <= 0 && up * 3.5 % 1 < 0.35 ? moss : dx > 0 ? Mix(color, 0x050B18, 0.35) : color);
                }
            }

            // ----- Sea stacks, with their reflections -----
            void Stack(double x, double half, int tall, int foot, double haze, int salt)
            {
                int from = cx < x ? -1 : 1;

                for (int dx = -(int)half - 1; dx <= half + 1; dx++)
                {
                    int px0 = (int)x + dx;
                    int peak = tall - (int)(Noise(dx / 1.9 + 20, salt) * tall * 0.3 + Math.Pow(Math.Abs(dx) / (half + 1), 3) * tall * 0.35);

                    for (int up = 0; up < peak; up++)
                    {
                        // Sheer sides that lean in a little and spread at the foot
                        double width = half * (1 - 0.25 * up / tall) + (up < 2 ? 1 : 0) + Noise(up / 2.0, salt + 1) - 0.5;

                        if (Math.Abs(dx) > width)
                            continue;

                        int color = up >= peak - (haze > 0.3 ? 1 : 2) ? moss : Rock(px0, foot - up, dx / (half + 0.5), from, salt + 2);
                        Dot(px0, foot - up, Mix(color, low, haze));
                    }

                    for (int down = 1; down <= tall / 3; down++)
                        if ((down + (int)(t * 1.5)) % 3 != 0)
                            Dot(px0 + (int)Math.Round(Math.Sin(t * 1.4 + down * 1.3)), foot + down, rockDeep, 0.45 * (1 - (double)down / (tall / 3 + 1)));

                    Foam(px0, foot + 1, salt);
                }

                if (haze < 0.3)
                    for (int i = 0; i < half - 1; i++)
                        Pine(x - half / 2 + i * 1.8, foot - tall + 3 + (int)(Noise((i * 1.8 - half / 2) / 1.9 + 20, salt) * tall * 0.3), 4 + (int)(Rand(i, salt + 3) * 3), leaf);
            }

            double reach = cliff - clearLeft, size = h / 45.0;

            // Small ones far out, then the big ones, in the open water between the text and the cliff
            Stack(clearLeft * 0.35, 1.6 * size, (int)(6 * size), horizon + 1, 0.5, 101);
            Stack(clearLeft * 0.62, 2.4 * size, (int)(8 * size), horizon + 2, 0.4, 111);

            if (reach > 70)
            {
                Stack(clearLeft + reach * 0.30, 2 * size, (int)(8 * size), horizon + 1, 0.42, 121);
                Stack(clearLeft + reach * 0.80, 4 * size, (int)(13 * size), horizon + 3, 0.15, 131);
                Stack(clearLeft + reach * 0.92, 2 * size, (int)(7 * size), horizon + 2, 0.35, 141);
            }

            Stack(clearLeft + Math.Min(reach * 0.2, 9), 4.6 * size, (int)(17 * size), horizon + 4, 0, 151);

            // ----- The cliff, running off the right -----
            int Top(int x)
            {
                double climb = Math.Clamp((x - cliff) / 11.0, 0, 1);
                return (int)Math.Round(horizon + 5 * size - climb * (2 - climb) * 13 * size + (Noise(x / 3.0, 161) - 0.5) * (climb < 1 ? 2 : 0) + 1.6 * Math.Max(0, (x - tower - 14) / 14.0));
            }

            for (int x = cliff; x < w; x++)
            {
                int foot = (int)(horizon + 6 * size + Noise(x / 5.0, 162) * 2);

                for (int y = Top(x); y < foot; y++)
                    Dot(x, y, y <= Top(x) + (x > tower - 5 ? 1 : 0) ? moss
                        : y == Top(x) + 2 && Rand(x, 163) < 0.5 ? leaf
                        : Rock(x, y, Math.Clamp(1 - (x - cliff) / 9.0, -0.6, 1) * -1, -1, 164));

                for (int down = 0; down < 4; down++)
                    Dot(x, foot + down, rockDeep, 0.4 - down * 0.1);

                Foam(x, foot, 165);
            }

            // ----- The lighthouse and its keeper's cottage -----
            double lamp = Math.Clamp(Math.Max(1 - light * 1.6, grey - 0.6), 0, 1);
            int white = Mix(Lit(0x8E9CC4, 0xFFF8EC, 0xFFD0AC), 0x9AA2AC, grey * 0.4 * light), red = Mix(Lit(0x7A3148, 0xD8492F, 0xB8433C), 0x7A4440, grey * 0.4 * light);
            int stand = Top(tower), tall = Math.Max(5, (int)(12 * size)), lantern = stand - tall - 1;

            for (int up = 0; up < tall; up++)
                for (int dx = -1; dx <= (up < tall / 2 ? 2 : 1); dx++)
                    Dot(tower + dx, stand - up, Mix(up / 3 % 2 == 0 ? white : red, 0x0A1230, dx > 0 ? 0.3 : 0));

            for (int dx = -2; dx <= 2; dx++)
                Dot(tower + dx, lantern + 1, rockDeep);

            for (int dx = -1; dx <= 1; dx++)
            {
                Dot(tower + dx, lantern, Mix(0x7FB4CC, 0xFFE9A0, lamp));
                Dot(tower + dx, lantern - 1, Mix(0x7FB4CC, 0xFFE9A0, lamp));
                Dot(tower + dx, lantern - 2, red);
            }

            Dot(tower, lantern - 3, red);

            int home = tower + 5, floor = Math.Min(Top(home), Top(home + 6));

            for (int y = floor - 5; y < floor + 3; y++)
                for (int x = 0; x < 7; x++)
                    if (y >= floor - 2 ? x is > 0 and < 6 && y < Top(home + x) : x >= floor - 2 - y - 1 && x <= 7 - (floor - 2 - y))
                        Dot(home + x, y, y >= floor - 2 ? Mix(white, 0x0A1230, x > 3 ? 0.25 : 0) : snow > 0 && y == floor - 5 ? moss : red);

            Dot(home + 2, floor - 1, Mix(0x3E5E78, 0xFFD873, lamp));
            Dot(home + 4, floor - 1, Mix(0x3E5E78, 0xFFD873, lamp));

            // Its beam sweeps round: long to one side, then short as it points at us, then to the other
            if (lamp > 0)
            {
                double turn = Math.Cos(t * 0.7), length = Math.Abs(turn) * w * 0.4;

                for (int d = 2; d < length; d++)
                    for (int y = -(int)(d * 0.11); y <= (int)(d * 0.11); y++)
                        Dot(tower + Math.Sign(turn) * d, lantern + y, 0xFFEFB8, lamp * 0.42 * (1 - d / length));

                for (int y = -6; y <= 6; y++)
                    for (int x = -6; x <= 6; x++)
                        Dot(tower + x, lantern + y, 0xFFE7A0, lamp * (0.75 - 0.4 * Math.Abs(turn)) * Math.Pow(Math.Max(0, 1 - Math.Sqrt(x * x + y * y) / 6), 2));
            }

            // ----- The near shore: a line of surf, sand, then dark grass and pines framing the view -----
            int bank = snow > 0 ? Lit(0x5C6CA0, 0xE9F2FA, 0xE8BFB4) : Mix(Lit(0x0A1730, 0x23573F, 0x2E3044), 0x1C2B2C, grey * 0.35);

            int Shore(double x) => (int)Math.Round(h - 3.5 * size + 2 * size * Math.Sin(x * 0.045 + 1.9) - 2 * size * Math.Max(0, 1 - x / 16));

            for (int x = 0; x < w; x++)
            {
                int edge = Shore(x), surf = edge - 1 - (int)Math.Round(0.8 + 0.8 * Math.Sin(t * 0.9 + x * 0.09));

                for (int y = surf; y < edge; y++)
                    Dot(x, y, y == surf ? crest : Lit(0x2E3E68, 0xCDB88E, 0xA8786C), y == surf ? 0.7 : 0.8);

                for (int y = edge - (Rand(x, 171) < 0.35 ? 1 : 0); y < h; y++)
                    Dot(x, y, y <= edge ? Mix(bank, moss, 0.35) : bank);
            }

            int pine = Mix(Lit(0x081328, 0x17442F, 0x24283C), 0x162424, grey * 0.35);

            foreach (var (x, height) in new[] { (2.0, 13), (6.5, 9), (10.0, 6), (w - 3.0, 11), (w - 7.5, 7) })
                Pine(x, Shore(x), (int)(height * size), pine);

            // ----- Fog, in slow banks -----
            if (fog)
                for (int y = 0; y < h; y++)
                    for (int x = 0; x < w; x++)
                    {
                        double mist = Noise(x / 20.0 + t * 0.12 + y * 0.03, 61 + y / 9) * (1 - y % 9 / 9.0) + Noise(x / 20.0 + t * 0.12 + y * 0.03, 62 + y / 9) * (y % 9 / 9.0);
                        Dot(x, y, Mix(0x3E475C, 0xD5DCE2, light), (0.2 + 0.7 * mist) * Math.Min(1, y / (h * 0.35)));
                    }

            // ----- Rain, slanted by the wind: faint far off, brighter and quicker near -----
            int drops = (int)(rain * w * 0.9);

            for (int i = 0; i < drops; i++)
            {
                double near = Rand(i, 34), lean = 0.08 + wind * 0.7, length = 3 + 3 * near * (0.5 + rain / 2);
                double fall = Rand(i, 31) + t * (45 + 40 * near) / (h + 8), y = fall % 1 * (h + 8) - 2;
                double x = Rand(i * 131 + (int)(fall % 100000), 33) * (w + h * lean) - h * lean + y * lean;
                int land = horizon + 2 + (int)(near * (h - horizon - 2));

                if (y > land)
                {
                    // A quick splash where it lands
                    Dot((int)x - 1, land - 1, 0xDCEBFF, 0.35 * near);
                    Dot((int)x + 1, land - 1, 0xDCEBFF, 0.35 * near);
                    continue;
                }

                for (int k = 0; k < length; k++)
                    Dot((int)Math.Floor(x - k * lean), (int)y - k, 0xCFE4FF, (0.2 + 0.45 * near) * (1 - k / length));
            }

            // ----- Snow, drifting: small and slow far off -----
            for (int i = 0; i < snow * w * 1.1; i++)
            {
                double near = Rand(i, 44), fall = Rand(i, 41) + t * (5 + 7 * near) / h, y = fall % 1 * h;
                double x = Rand(i * 131 + (int)(fall % 100000), 43) * (w + h * wind) - h * wind + y * wind + Math.Sin(t * 0.9 + i) * 2;
                Dot((int)Math.Floor(x), (int)y, 0xFFFFFF, 0.35 + 0.65 * near);

                if (near > 0.8)
                    Dot((int)Math.Floor(x) + 1, (int)y, 0xFFFFFF, 0.5);
            }

            // ----- A soft shade behind the text, so it reads over any sky -----
            for (int x = 0; x < w; x++)
            {
                double under = Math.Max(
                    clearLeft > 0 ? Math.Clamp((clearLeft + 30 - x) / 42, 0, 1) : 0,
                    clearRight > 0 ? Math.Clamp((clearRight + 30 - (w - 1 - x)) / 42, 0, 1) : 0);

                for (int y = 0; under > 0 && y < h; y++)
                    Dot(x, y, 0x0A1428, 0.3 * under * under * (3 - 2 * under));
            }
        }

        static double Noise(double x, int salt)
        {
            int i = (int)Math.Floor(x);
            double f = x - i;
            return Rand(i, salt) + (Rand(i + 1, salt) - Rand(i, salt)) * f * f * (3 - 2 * f);
        }

        static int Mix(int a, int b, double t)
        {
            int Channel(int shift)
            {
                int from = a >> shift & 255;
                return (int)(from + ((b >> shift & 255) - from) * t) << shift;
            }

            return Channel(16) | Channel(8) | Channel(0);
        }

        // The same number for the same drop, star or tree every frame
        static double Rand(int i, int salt)
        {
            uint n = unchecked((uint)i * 374761393u + (uint)salt * 668265263u);
            n = unchecked((n ^ n >> 13) * 1274126177u);
            return (n ^ n >> 16) / 4294967296.0;
        }
    }
}
