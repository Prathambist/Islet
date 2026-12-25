using static Islet.PixelCanvas;

namespace Islet
{
    /// <summary>
    /// A tiny islet with a hut, palms and a fishing boat, through one 48 s day:
    /// phase 0 is dawn, 12 noon, 24 dusk and 36 midnight.
    /// </summary>
    static class IsletPainter
    {
        const int Day = 48;
        const int Horizon = 27;
        const int BoatX = 64;
        const int MaxWidth = 400;
        const int MilkyRows = 24;

        /// <summary>The colours of the day at one moment.</summary>
        readonly record struct Key(double Time, Rgb Top, Rgb Mid, Rgb Low, Rgb CloudShade, Rgb CloudLight, Rgb Deep, Rgb Ambient);

        static readonly Key[] Keys =
        [
            new(0, 0x38488c, 0xa4709f, 0xffb184, 0x75629c, 0xffc7a2, 0x2c4a78, 0x8f7f9e),
            new(3.5, 0x3f83cc, 0x8fc4e2, 0xffe3b4, 0x8fa9d0, 0xfff1d8, 0x1f6d9c, 0x9aa8bc),
            new(12, 0x1c6ec6, 0x4fb0ea, 0xbdeef2, 0x8dbfe6, 0xffffff, 0x0f6fae, 0xa4bccc),
            new(19, 0x3472be, 0x8eb4cc, 0xffdc92, 0x8d93bd, 0xffeab8, 0x20648f, 0xa89f9c),
            new(22.3, 0x3d3f8e, 0xc9607f, 0xffa04e, 0x7a4a86, 0xffb06a, 0x3b4275, 0x8c6a80),
            new(25, 0x231f5c, 0x83437f, 0xf4776a, 0x43306e, 0xe0727c, 0x2a2c60, 0x574a78),
            new(28.5, 0x0d1440, 0x282a68, 0x6a4680, 0x1c2050, 0x4e4a86, 0x121c48, 0x30406e),
            new(36, 0x050a22, 0x0c1d48, 0x1e4672, 0x0f1f48, 0x41639a, 0x071634, 0x283c68),
            new(43, 0x0a1438, 0x22316e, 0x5a5890, 0x1c2756, 0x54609c, 0x0e2048, 0x324470),
            new(46, 0x202c6c, 0x6a5492, 0xe88a88, 0x4c4684, 0xd98f98, 0x1e3462, 0x5e5c88),
            // Dawn again, so the night runs into it
            new(48, 0x38488c, 0xa4709f, 0xffb184, 0x75629c, 0xffc7a2, 0x2c4a78, 0x8f7f9e),
        ];

        /// <summary>Start x, base y, size, speed in pixels a second, seed.</summary>
        static readonly (double X, double Y, double Size, double Speed, int Seed)[] Clouds =
        [
            (25, 25, .8, .3, 1),
            (118, 26, 1, .3, 2),
            (196, 25, .7, .3, 3),
            (262, 26, 1.05, .3, 4),
            (66, 13, .8, .8, 5),
            (150, 9, .5, .8, 9),
            (250, 12, .9, .8, 7),
        ];

        static readonly (double X, double Y, double R)[][] Puffs = BuildPuffs();

        static readonly double[] MilkyWay = BuildMilkyWay();

        /// <summary>Palm fronds: angle, share of the length, whether it's in front. Back row first.</summary>
        static readonly (double Angle, double Length, bool Front)[] Fronds =
        [
            (3.05, .8, false),
            (.1, .78, false),
            (1.72, .66, false),
            (3.75, .72, true),
            (-.62, .72, true),
            (2.72, 1.08, true),
            (.42, 1.08, true),
            (2.1, .92, true),
            (1.02, .9, true),
        ];

        static readonly (int Dx, int Dy)[] Twinkle = [(1, 0), (-1, 0), (0, 1), (0, -1)];
        static readonly int[] Stilts = [2, 6, 11];
        static readonly (int Dx, int Dy)[] Coconuts = [(-1, 2), (1, 2), (0, 3)];
        static readonly (double X, double Y, double R)[] Rocks = [(193, 30, 3.2), (198, 31.5, 2.2), (115, 31.5, 1.7)];
        static readonly (int X, int Y, double R, Rgb Colour)[] Bushes = [(167, 23, 2.6, 0x3f9a4c), (184, 24, 3, 0x3a8f4a), (159, 26, 2.1, 0x58ac4c)];
        static readonly (int X, int Y, Rgb Colour)[] Flowers = [(166, 22, 0xff7a8a), (168, 23, 0xffd8e0), (184, 23, 0xff7a8a), (186, 24, 0xffb04a), (159, 25, 0xffd8e0)];
        static readonly (int X, int Y, double Width, double Strength)[] WaterLights = [(139, 34, 5, .6), (102, 34, 2, .55), (BoatX + 14, 33, 1.6, .55), (174, 35, 2, .35)];

        /// <summary>Everything about one moment that more than one part of the picture needs.</summary>
        sealed class Frame
        {
            public readonly PixelCanvas G;
            public readonly double T, D;
            public readonly Key Sky;
            public readonly double Elevation, Night, Lamp, SunX, SunY, MoonX, MoonY, DayLight, MoonUp, Warm, Flick, Sway;
            public readonly int Bob;
            public readonly Rgb SunColour, MoonColour = 0xbcd4ff;

            /// <summary>Which pixels belong to the islet and boat, for their reflection.</summary>
            public readonly bool[] Own;

            readonly Rgb ambient;
            readonly (double X, double Y) sunDir, moonDir;
            readonly (double X, double Y, double R, double Strength, Rgb Colour)[] lamps;

            public Frame(PixelCanvas g, double t, double phase, (double X, double Y)? moon)
            {
                G = g;
                T = t;
                D = Mod(phase, Day);
                Sky = KeyAt(D);
                Elevation = Math.Sin(Math.Tau * D / Day);
                Night = Smooth(-.12, -.6, Elevation);
                Lamp = Smooth(.22, -.12, Elevation);
                ambient = Sky.Ambient * (1.0 / 200);

                (SunX, SunY) = Arc(D > 36 ? (D - 48) / 24 : D / 24);
                (MoonX, MoonY) = moon ?? Moon(D);

                DayLight = Smooth(0, .22, Elevation);
                MoonUp = Smooth(0, .3, -Elevation);
                Warm = 1 - Smooth(.1, .75, Elevation);
                SunColour = Mix((Rgb)0xfff6dc, 0xff9c48, Warm);
                sunDir = Toward(SunX, SunY);
                moonDir = Toward(MoonX, MoonY);

                Flick = .9 + .1 * Math.Sin(t * 3.1) * Math.Sin(t * 1.7 + 1);
                Bob = (int)Round(Math.Sin(t * .9) * .8);
                Sway = Math.Sin(t * .8) * .6 + Math.Sin(t * .47 + 1) * .4;

                // Campfire, hut window, jetty lantern, boat lantern
                lamps =
                [
                    (139, 29, 21, 1.05 * Flick, new(1, .5, .18)),
                    (175, 20, 13, .9, new(1, .66, .28)),
                    (102, 24, 13, 1, new(1, .68, .3)),
                    (BoatX + 13, 26 + Bob, 13, 1.5, new(1, .68, .3)),
                ];

                Own = new bool[g.W * g.H];
            }

            /// <summary>A surface colour under the ambient, sun, moon and lamp light, given which way it faces.</summary>
            public Rgb Lit(double x, double y, Rgb c, double nx = 0, double ny = -.7)
            {
                double sun = Math.Max(0, nx * sunDir.X + ny * sunDir.Y) * DayLight * .95;
                double moon = Math.Max(0, nx * moonDir.X + ny * moonDir.Y) * MoonUp * .5;
                Rgb light = ambient + SunColour * (sun / 255) + MoonColour * (moon / 255);

                if (Lamp > 0)
                {
                    foreach (var l in lamps)
                    {
                        double k = 1 - Hypot(x - l.X, (y - l.Y) * 1.2) / l.R;

                        if (k > 0)
                            light += l.Colour * (k * k * l.Strength * Lamp);
                    }
                }

                return c * light;
            }

            /// <summary>Draws a pixel and remembers it's part of the islet.</summary>
            public void Set(double x, double y, Rgb c)
            {
                int px = (int)Math.Floor(x), py = (int)Math.Floor(y);

                if (px < 0 || py < 0 || px >= G.W || py >= G.H)
                    return;

                Own[py * G.W + px] = true;
                G.Px(px, py, c);
            }

            /// <summary>The same, lit.</summary>
            public void Paint(double x, double y, Rgb c, double nx = 0, double ny = -.7) =>
                Set(x, y, Lit(Math.Floor(x), Math.Floor(y), c, nx, ny));
        }

        /// <summary>Where the moon is at this time of day; it's below the sea when y is large.</summary>
        internal static (double X, double Y) Moon(double phase)
        {
            double d = Mod(phase, Day);
            return Arc((d < 12 ? d + 24 : d - 24) / 24);
        }

        internal static void Draw(PixelCanvas g, double t, double phase, (double X, double Y)? moon = null)
        {
            var f = new Frame(g, t, phase, moon);

            DrawSky(f);
            DrawStars(f);
            DrawSunAndMoon(f);
            DrawClouds(f);
            DrawHorizon(f);
            DrawSea(f);

            DrawPalm(f, 186, 25, 194, 13, 1.5, 8, 5);
            DrawIslet(f);
            DrawRocks(f);
            DrawHut(f);
            DrawBushes(f);
            DrawPalm(f, 158, 27, 159, 15, 2, 8.5, 2);
            DrawPalm(f, 149, 27, 134, 10, -4, 14.5, 0);
            DrawCampLogs(f);
            DrawJetty(f);
            DrawBoat(f);

            DrawReflection(f);
            DrawFoam(f);
            DrawLampsOnWater(f);
            DrawFire(f);
            DrawFireflies(f);
            DrawMist(f);
            DrawGulls(f);
            DrawFish(f);
        }

        // ----- Setting out -----

        static (double X, double Y, double R)[][] BuildPuffs()
        {
            var all = new (double X, double Y, double R)[Clouds.Length][];

            for (int c = 0; c < Clouds.Length; c++)
            {
                double s = Clouds[c].Size;
                int n = Clouds[c].Seed;
                all[c] = new (double X, double Y, double R)[15];

                // Three rows of puffs, each narrower and higher than the one below
                for (int i = 0; i < 15; i++)
                {
                    int row = i < 8 ? 0 : i < 13 ? 1 : 2;
                    int count = row == 0 ? 8 : row == 1 ? 5 : 2;
                    int first = row == 0 ? 0 : row == 1 ? 8 : 13;
                    double u = (i - first + .5) / count * 2 - 1;
                    double peak = (Rand(n, 50) - .5) * 9;
                    double r = ((row == 0 ? 2.1 : row == 1 ? 2.7 : 2.6) + 1.5 * Rand(n, i)) * s;
                    double x = (u * (row == 0 ? 18 : row == 1 ? 9.5 : 3.5) + peak * row * .5 + Rand(i, n) * 2) * s;
                    double y = (-(row == 0 ? .8 : row == 1 ? 4.1 : 7.2) - Rand(n, i + 20) * 1.5) * s;
                    all[c][i] = (x, y, r);
                }
            }

            return all;
        }

        static double[] BuildMilkyWay()
        {
            var band = new double[MaxWidth * MilkyRows];

            for (int y = 0; y < MilkyRows; y++)
            {
                for (int x = 0; x < MaxWidth; x++)
                {
                    double b = (y - 24 + (x - 20) * .13) / 6;
                    band[y * MaxWidth + x] = Math.Exp(-b * b) * Smooth(.35, .8, Fbm(x / 11.0, y / 5.0 + 40, 3));
                }
            }

            return band;
        }

        static Key KeyAt(double d)
        {
            int i = 0;

            while (i < 9 && d >= Keys[i + 1].Time)
                i++;

            Key a = Keys[i], b = Keys[i + 1];
            double u = (d - a.Time) / (b.Time - a.Time);

            return new(d, Mix(a.Top, b.Top, u), Mix(a.Mid, b.Mid, u), Mix(a.Low, b.Low, u), Mix(a.CloudShade, b.CloudShade, u),
                Mix(a.CloudLight, b.CloudLight, u), Mix(a.Deep, b.Deep, u), Mix(a.Ambient, b.Ambient, u));
        }

        /// <summary>Where the sun or moon is, 0 rising to 1 setting.</summary>
        static (double X, double Y) Arc(double q) => (62 + 48 * q + 104 * q * q, 30 - 24 * Math.Sin(Math.PI * q));

        /// <summary>The direction from the islet to a light in the sky.</summary>
        static (double X, double Y) Toward(double x, double y)
        {
            double a = (x - 155) / 60, b = (y - 34) / 30, l = Math.Sqrt(a * a + b * b + .35 * .35);
            return (a / l, b / l);
        }

        /// <summary>Halves go up, not to the even number.</summary>
        static double Round(double v) => Math.Floor(v + .5);

        static double Bump(double v) => Math.Exp(-v * v);

        /// <summary>Where the beach meets the water, or 0 beside the islet.</summary>
        static double ShoreY(int x)
        {
            double u = (x - 155) / 43.0;
            return Math.Abs(u) >= 1 ? 0 : 30 + 3.6 * Math.Sqrt(1 - u * u);
        }

        static double HillY(int x) => 30 - 8.5 * Bump((x - 172) / 15.0) - 5 * Bump((x - 148) / 11.0) - .8 * Noise(x * .7, 4);

        // ----- Sky -----

        static void DrawSky(Frame f)
        {
            var g = f.G;
            double low = 1 - Smooth(.15, .6, Math.Abs(f.Elevation));
            double sunOn = Smooth(-.3, .02, f.Elevation);
            double rays = sunOn * low;
            var sun = f.SunColour;

            for (int y = 0; y < Horizon; y++)
            {
                double v = y / (Horizon - 1.0);
                Rgb band = v < .55 ? Mix(f.Sky.Top, f.Sky.Mid, v / .55) : Mix(f.Sky.Mid, f.Sky.Low, (v - .55) / .45);

                for (int x = 0; x < g.W; x++)
                {
                    double dx = x - f.SunX, dy = y - Math.Min(f.SunY, 30), r = Hypot(dx * .6, dy);
                    double halo = sunOn * (Math.Exp(-r / 14) * (.5 - .2 * low) + Math.Exp(-r / 4) * .2);
                    double ray = rays <= 0 ? 0 : rays * Smooth(.42, .8, Noise(Math.Atan2(dy, dx) * 6 + 20, f.T * .05)) * Math.Exp(-r / 32) * .34;
                    double rm = Hypot(x - f.MoonX, y - f.MoonY);
                    double moon = f.MoonUp * (Math.Exp(-rm / 9) * .28 + Math.Exp(-rm / 30) * .12);
                    double h = halo + ray;

                    g.Px(x, y, new(band.R + h * sun.R + moon * 110, band.G + h * sun.G * .8 + moon * 150, band.B + h * sun.B * .55 + moon * 210));
                }
            }
        }

        static void DrawStars(Frame f)
        {
            if (f.Night <= 0)
                return;

            var g = f.G;

            for (int y = 0; y < MilkyRows; y++)
            {
                for (int x = 0; x < Math.Min(g.W, MaxWidth); x++)
                {
                    double k = MilkyWay[y * MaxWidth + x];

                    if (k > .02)
                        g.Add(x, y, 0x5a63b0, k * f.Night * .55);
                }
            }

            for (int i = 0; i < 95; i++)
            {
                double x = Math.Floor(Rand(i, 3) * g.W), y = Math.Floor(Math.Pow(Rand(i, 4), 1.4) * 24), b = Math.Pow(Rand(i, 5), 3);

                if (Hypot(x - f.MoonX, y - f.MoonY) < 7)
                    continue;

                double a = f.Night * (.22 + .75 * b) * (.82 + .18 * Math.Sin(f.T * (.6 + Rand(i, 6)) + i));
                g.Add(x, y, Rand(i, 7) > .75 ? 0xffd9b0 : 0xcfe0ff, a);

                if (b > .62)
                {
                    foreach (var (dx, dy) in Twinkle)
                        g.Add(x + dx, y + dy, 0x9fbcff, a * .28);
                }
            }

            // A shooting star, once a night
            double s = (f.D - 33) / 1.5;

            if (s > 0 && s < 1)
            {
                for (int i = 0; i < 16; i++)
                    g.Add(212 - s * 40 + i, 3 + s * 9 - i * .28, 0xe6f0ff, Math.Sin(s * Math.PI) * (1 - i / 16.0) * .9);
            }
        }

        static void DrawSunAndMoon(Frame f)
        {
            var g = f.G;

            if (f.SunY < 34)
            {
                Rgb upper = Mix((Rgb)0xffffff, 0xfff6c8, f.Warm), lower = Mix((Rgb)0xfffbe0, 0xffb060, f.Warm);
                g.Disc(f.SunX, f.SunY, 4.6, (_, v) => Mix(upper, lower, v * .5 + .5));
            }

            if (f.MoonY < 34)
            {
                double strength = .25 + .75 * Smooth(0, .3, -f.Elevation);

                g.Disc(f.MoonX, f.MoonY, 3.9, (u, v) =>
                {
                    double crater = Noise(u * 2.4 + 5, v * 2.4 + 9) > .6 ? .84 : 1;
                    return Mix(f.Sky.Low, u + v * .4 > .35 ? 0xdfe6f2 : 0xf6f3e2, strength * crater);
                });
            }
        }

        /// <summary>Each puff is shaded by whichever of sun or moon is up.</summary>
        static void DrawClouds(Frame f)
        {
            var g = f.G;
            // Wider than the strip, so clouds wrap round out of sight
            double lane = g.W + 90;

            for (int n = 0; n < Clouds.Length; n++)
            {
                var (x0, by, s, speed, _) = Clouds[n];
                double cx = Math.Floor(Mod(x0 + f.T * speed, lane) - 45);
                double reach = 24 * s;
                double lx = (f.DayLight >= f.MoonUp ? f.SunX : f.MoonX) - cx;
                double side = Clamp(lx / 60, -1, 1) * Math.Max(f.DayLight, f.MoonUp);
                double far = n < 4 ? .3 : 0;

                for (double y = Math.Floor(by - 14 * s); y <= by; y++)
                {
                    for (double x = cx - Math.Ceiling(reach); x <= cx + reach; x++)
                    {
                        double best = 0, nx = 0, ny = 0;

                        foreach (var p in Puffs[n])
                        {
                            double u = (x + .5 - cx - p.X) / p.R, v = (y + .5 - by - p.Y) / p.R, k = 1 - u * u - v * v;

                            if (k > best)
                            {
                                best = k;
                                nx = u;
                                ny = v;
                            }
                        }

                        if (best <= 0)
                            continue;

                        double height = (by - y) / (11 * s);
                        double light = .2 + .42 * height - ny * .36 + nx * side * .36;
                        light = Math.Floor(Clamp(light) * 6) / 5;
                        Rgb c = Mix(f.Sky.CloudShade, f.Sky.CloudLight, Clamp(light));
                        g.Px(x, y, Mix(c, f.Sky.Low, far + (y >= by ? .25 : 0)), y >= by ? .55 : .94);
                    }
                }
            }
        }

        /// <summary>Far islands and a sail.</summary>
        static void DrawHorizon(Frame f)
        {
            var g = f.G;
            Rgb land = Mix(f.Sky.Deep, f.Sky.CloudShade, .5);

            for (int x = 0; x < g.W; x++)
            {
                double a = 6.5 * Bump((x - 33) / 11.0) + 3.6 * Bump((x - 53) / 9.0) + 6 * Bump((x - 226) / 10.0) - 1.6 + Noise(x * .5, 8) * 1.2;

                for (int j = 0; j < a; j++)
                    g.Px(x, Horizon - 1 - j, Mix(land, f.Sky.Low, .28 - j * .03));
            }

            double sailX = Math.Floor(Mod(f.T * 1.1 + 30, g.W + 40) - 20);
            Rgb sail = Mix(f.Sky.CloudLight, f.Sky.Low, .15);

            for (int j = 0; j < 5; j++)
                g.Rect(sailX - Math.Floor(j * .6), Horizon - 6 + j, 1 + (int)Math.Floor(j * .6), 1, sail);

            g.Rect(sailX + 1, Horizon - 4, 1, 3, f.Sky.CloudShade);
            g.Rect(sailX - 3, Horizon - 1, 6, 1, Mix(f.Sky.Deep, 0x000000, .3));
        }

        // ----- Sea -----

        /// <summary>The mirrored sky, the lagoon, ripples and the paths of light.</summary>
        static void DrawSea(Frame f)
        {
            var g = f.G;
            double t = f.T;
            var sky = g.Light;
            Rgb lagoon = f.Sky.Ambient * new Rgb(.2, 1.12, .98);
            Rgb ambient = f.Sky.Ambient * (1.0 / 200);
            double low = 1 - Smooth(.15, .6, Math.Abs(f.Elevation));
            double sunOn = Smooth(-.3, .02, f.Elevation);

            for (int y = Horizon; y < g.H; y++)
            {
                int r = y - Horizon;
                double p = r / (double)(g.H - Horizon), stretch = .34 / (1 + r * .16);
                int mirrorY = (int)Clamp(Math.Floor(Horizon - 1 - r * 1.65), 0, Horizon - 1);

                for (int x = 0; x < g.W; x++)
                {
                    double n = Noise(x * stretch * .55 + t * .22 + r * 9.7, r * 3.7 + t * .4);
                    int mirrorX = (int)Clamp(Math.Floor(x + (n - .5) * (2 + r)), 0, g.W - 1);
                    int i = (mirrorY * g.W + mirrorX) * 3;
                    Rgb c = Mix(new Rgb(sky[i], sky[i + 1], sky[i + 2]), f.Sky.Deep, .38 + .32 * p);

                    double e = Hypot((x - 153) / 62.0, (y - 31.5) / 6.2), shallow = Smooth(1.08, .55, e + (n - .5) * .22);

                    if (shallow > 0)
                        c = Mix(c, lagoon, shallow * .72);

                    double ripple = (n - .5) * (16 + 26 * (1 - Math.Abs(p - .5)));
                    c += ambient * ripple;

                    if (r == 0)
                        c = Mix(c, f.Sky.Low, .35);

                    g.Px(x, y, c);

                    double s = Noise(x * stretch * 1.5 + r * 5.3 - t * .15, t * .85 + r * 4.1);

                    if (sunOn > 0)
                        DrawLightPath(g, x, y, r, s, f.SunX, 4 + 5 * f.DayLight, sunOn * (.5 + .35 * low), f.SunColour);

                    if (f.MoonUp > 0)
                        DrawLightPath(g, x, y, r, s, f.MoonX, 3.5, f.MoonUp * .68, f.MoonColour);

                    double sparkle = Smooth(.78, .9, s) * f.DayLight * (1 - f.Warm) * .3;

                    if (sparkle > 0)
                        g.Add(x, y, 0xffffff, sparkle);
                }
            }
        }

        static void DrawLightPath(PixelCanvas g, int x, int y, int r, double s, double lightX, double width, double strength, Rgb colour)
        {
            double b = Bump((x - lightX) / (width + r * 1.15)) * strength * (Smooth(.5, .72, s) + .16);

            if (b > .01)
                g.Add(x, y, colour, b);
        }

        // ----- The islet -----

        static void DrawPalm(Frame f, double x0, double y0, double x1, double y1, double bend, double length, int seed)
        {
            double crownX = x1 + f.Sway * length * .09, crownY = y1;
            int steps = (int)Math.Ceiling(y0 - y1) * 2;

            // Trunk
            for (int i = 0; i <= steps; i++)
            {
                double u = i / (double)steps;
                double x = x0 + (crownX - x0) * u + bend * Math.Sin(Math.PI * u);
                double y = y0 + (crownY - y0) * u;
                int width = length > 10 ? (u < .12 ? 3 : 2) : (u < .3 ? 2 : 1);
                bool ring = (int)Math.Floor(y) % 3 == 0;

                for (int k = 0; k < width; k++)
                    f.Paint(x + k, y, ring ? 0x6e4a38 : k == 0 ? 0xa87850 : 0x8a5e44, k == 0 ? -.8 : .8, -.3);
            }

            for (int k = 0; k < Fronds.Length; k++)
            {
                var (angle, share, front) = Fronds[k];
                double a = angle + f.Sway * .07 + Math.Sin(f.T * 1.3 + k * 1.9 + seed) * .045;
                double len = length * share, dx = Math.Cos(a);
                int m = (int)Math.Ceiling(len * 1.4);

                for (int i = 0; i <= m; i++)
                {
                    double u = i / (double)m;
                    double x = crownX + dx * len * u;
                    double y = crownY - Math.Sin(a) * len * .8 * u + len * .56 * u * u;
                    double hang = Round((length > 10 ? 2.7 : 1.7) * Math.Sin(Math.PI * Math.Min(1, u * .8 + .12)));

                    // Ragged leaflets under the rib
                    for (int j = 1; j <= hang; j++)
                    {
                        if ((i + j) % 3 != 0 || j == 1)
                            f.Paint(x + dx * j * .35, y + j, front ? (j == 1 ? 0x3f9a4c : 0x2a7348) : 0x1f5a44, dx * .7, .1);
                    }

                    f.Paint(x, y, front ? 0x8ed05a : 0x3a8a4c, dx * .55, -.75);
                }
            }

            if (length > 10)
            {
                foreach (var (i, j) in Coconuts)
                    f.Paint(crownX + i, crownY + j, 0x8a5230, i * .6, -.3);
            }
        }

        static void DrawIslet(Frame f)
        {
            for (int x = 112; x < 199; x++)
            {
                double shore = ShoreY(x);

                if (shore == 0)
                    continue;

                double top = HillY(x);
                double wash = Math.Sin(f.T * .7 + x * .05) * .6;
                double end = Math.Floor(shore + wash * .5);
                double slope = Clamp((HillY(x + 2) - HillY(x - 2)) * -.25, -.8, .8);
                bool grass = 30 - top > 1.6;

                for (double y = Math.Floor(grass ? top : 29.5 + Math.Abs(x - 155) / 60.0); y <= end; y++)
                {
                    double depth = y - top, edge = 28.4 + 1.3 * Noise(x * .45, 2);

                    if (grass && y < edge)
                    {
                        double n = Noise(x * .55, y * .8 + 3);
                        f.Paint(x, y, depth < 1 ? 0x8ecb58 : depth < 2.4 ? 0x6cb84e : n > .55 ? 0x469a4a : 0x2f7a46, -slope, depth < 1.5 ? -.9 : -.45);
                    }
                    else
                    {
                        Rgb sand = y >= end ? 0xc79a6c : grass && y < edge + 1 ? 0xc8a468 : Noise(x * .8, y * 2) > .62 ? 0xe4c084 : 0xf0d49c;
                        f.Paint(x, y, sand, (x - 155) / 60.0, -.75);
                    }
                }
            }
        }

        static void DrawRocks(Frame f)
        {
            foreach (var (x, y, r) in Rocks)
            {
                for (int j = -4; j <= 1; j++)
                {
                    for (int i = -4; i <= 4; i++)
                    {
                        double u = i / r, v = j / r;

                        if (u * u + v * v <= 1)
                            f.Paint(x + i, y + j, v < -.45 ? 0xa9a2a6 : u + v > .3 ? 0x5c5a70 : 0x7f7a88, u, v - .2);
                    }
                }
            }
        }

        static void DrawHut(Frame f)
        {
            const int X = 169, Y = 14;

            foreach (int i in Stilts)
            {
                for (int j = 8; j < 10; j++)
                    f.Paint(X + i, Y + j, 0x5a3c34);
            }

            // Walls and floor
            for (int j = 2; j < 8; j++)
            {
                for (int i = 2; i < 12; i++)
                    f.Paint(X + i, Y + j, j == 2 ? 0x6b4434 : i % 3 == 0 ? 0x9c6a46 : 0xc08a58, i < 7 ? -.6 : .6, -.25);
            }

            for (int i = 0; i < 14; i++)
                f.Paint(X + i, Y + 8, 0xd8a870, 0, -.8);

            // Thatched roof
            for (int j = 0; j < 6; j++)
            {
                int a = (int)Round(4.2 - j * 1.05), b = 13 - a;

                for (int i = a; i <= b; i++)
                {
                    bool edge = i == a || i == b;
                    Rgb thatch = j == 0 ? 0xf0cf80 : j == 5 ? ((i & 1) != 0 ? 0x8a6238 : 0xb8874a) : edge ? 0xd8ac60 : (i * 2 + j * 3) % 5 == 0 ? 0xa87840 : 0xcf9f56;
                    f.Paint(X + i, Y + j - 3, thatch, i < 7 ? -.7 : .7, -.6);
                }
            }

            // Window and door, glowing once the lamps are on
            Rgb window = Mix(f.Lit(174, 19, 0x3a3040), new Rgb(255, 208, 112), f.Lamp);
            Rgb hot = Mix(f.Lit(174, 19, 0x4c4454), new Rgb(255, 238, 170), f.Lamp);
            f.Set(X + 4, Y + 4, hot);
            f.Set(X + 5, Y + 4, window);
            f.Set(X + 4, Y + 5, window);
            f.Set(X + 5, Y + 5, window);

            for (int j = 4; j < 8; j++)
            {
                for (int i = 8; i < 10; i++)
                    f.Set(X + i, Y + j, Mix(f.Lit(178, 19, 0x4a2e30), new Rgb(226, 128, 58), f.Lamp * (.6 + .08 * j)));
            }
        }

        static void DrawBushes(Frame f)
        {
            foreach (var (x, y, r, colour) in Bushes)
            {
                for (int j = -3; j <= 2; j++)
                {
                    for (int i = -3; i <= 3; i++)
                    {
                        double u = i / r, v = j / r;

                        if (u * u + v * v <= 1)
                        {
                            Rgb leaf = v < -.3 ? Mix(colour, 0xb8e868, .4) : v > .35 ? Mix(colour, 0x1c4c44, .55) : colour;
                            f.Paint(x + i, y + j, leaf, u, v - .3);
                        }
                    }
                }
            }

            foreach (var (x, y, colour) in Flowers)
                f.Paint(x, y, colour);
        }

        static void DrawCampLogs(Frame f)
        {
            for (int x = 137; x <= 141; x++)
                f.Paint(x, 30, x % 2 == 1 ? 0x6a4436 : 0x8a5c40);
        }

        static void DrawLantern(Frame f, int x, int y)
        {
            f.Set(x, y, Mix(f.Lit(x, y, 0xc8a060), new Rgb(255, 226, 140), f.Lamp));
            f.Set(x, y + 1, Mix(f.Lit(x, y, 0xa87c48), new Rgb(255, 176, 80), f.Lamp));
        }

        static void DrawJetty(Frame f)
        {
            for (int x = 101; x < 121; x++)
            {
                f.Paint(x, 30, x % 4 == 0 ? 0x8a6248 : 0xd0a074, 0, -.9);

                if (x % 6 == 5 || x == 102)
                {
                    for (int y = 31; y < 34; y++)
                        f.Paint(x, y, 0x5c4038, .4, 0);
                }
                else
                {
                    f.Paint(x, 31, 0x6e4c3c, 0, .2);
                }
            }

            // Lantern post
            for (int y = 23; y < 30; y++)
                f.Paint(101, y, 0x6e4c3c, -.6, 0);

            f.Paint(102, 23, 0x6e4c3c);
            DrawLantern(f, 102, 24);
        }

        static void DrawBoat(Frame f)
        {
            var g = f.G;
            int x = BoatX, y = 30 + f.Bob;

            // Hull
            for (int j = 0; j < 3; j++)
            {
                for (int i = j; i < 15 - j; i++)
                    f.Paint(x + i, y + j, j == 0 ? 0xf0cc94 : j == 1 ? 0xd2553f : 0x8c3440, i < 7 ? -.5 : .5, j != 0 ? 0 : -.8);
            }

            f.Paint(x - 1, y - 1, 0xf0e2c4);
            f.Paint(x + 15, y - 1, 0xf0e2c4);
            f.Paint(x + 14, y - 1, 0x6e4c3c);
            f.Paint(x + 14, y - 2, 0x6e4c3c);
            DrawLantern(f, x + 14, y - 4);

            // The fisher
            for (int i = 7; i < 10; i++)
            {
                f.Paint(x + i, y - 1, 0xc8b8a0, -.4, -.2);
                f.Paint(x + i, y - 2, 0xf4ead4, i == 7 ? -.6 : .3, -.3);
            }

            f.Paint(x + 6, y - 2, 0xe0a078);
            f.Paint(x + 7, y - 3, 0xd89468);
            f.Paint(x + 8, y - 3, 0xa86a4c);

            for (int i = 5; i < 11; i++)
                f.Paint(x + i, y - 4, i < 9 ? 0xf0c860 : 0xc89440, 0, -.8);

            f.Paint(x + 7, y - 5, 0xa83c3c);
            f.Paint(x + 8, y - 5, 0xa83c3c);
            f.Paint(x + 7, y - 6, 0xf0c860);
            f.Paint(x + 8, y - 6, 0xd8a84c);

            // Rod, line and float: too thin to reflect
            for (int i = 0; i < 9; i++)
                g.Px(x + 6 - i, y - 2 - i * .55, f.Lit(x, y, 0x8a6a4a));

            for (int line = y - 6; line < y + 2; line++)
                g.Px(x - 3, line, f.Sky.CloudLight, .35);

            g.Px(x - 3, y + 2, f.Lit(x, 34, 0xff5a4a));
        }

        // ----- On and above the water -----

        static void DrawReflection(Frame f)
        {
            var g = f.G;
            var snap = g.Light;

            for (int y = 31; y < g.H; y++)
            {
                for (int x = 70; x < 212; x++)
                {
                    if (f.Own[y * g.W + x])
                        continue;

                    double edge = x >= 112 && x < 199 && ShoreY(x) != 0 ? ShoreY(x) : 32.5;
                    double r = y - edge;

                    if (r < 0)
                        continue;

                    double wobble = (Noise(x * .2 + f.T * .3, y * 2.3 + f.T * .5) - .5) * (1 + r * .35);
                    int fromX = (int)Math.Floor(Clamp(x + wobble, 0, g.W - 1));
                    int fromY = (int)Math.Floor(edge - .5 - r * 2.3);

                    if (fromY < 0 || !f.Own[fromY * g.W + fromX])
                        continue;

                    int i = (fromY * g.W + fromX) * 3;
                    g.Px(x, y, Mix(new Rgb(snap[i], snap[i + 1], snap[i + 2]), f.Sky.Deep, .3), .74 - r * .03);
                }
            }
        }

        /// <summary>Surf along the shore, glowing blue at night.</summary>
        static void DrawFoam(Frame f)
        {
            var g = f.G;
            double t = f.T;
            Rgb foam = Mix(f.Sky.CloudLight, 0xffffff, .4 * f.DayLight);

            // Stops short of the big rock
            for (int x = 111; x <= 189; x++)
            {
                double shore = ShoreY(x), wash = Math.Sin(t * .7 + x * .05) * .6;
                double y = Math.Floor((shore == 0 ? 31 : shore) + wash * .5) + 1;
                double n = Noise(x * .3 + t * .12, 7 + t * .1);
                g.Px(x, y, foam, .35 + .5 * Smooth(.35, .7, n));

                double n2 = Smooth(.5, .75, Noise(x * .16 - t * .1, 17 + t * .16));
                g.Px(x, y + 2, f.Sky.CloudLight, n2 * .4);

                if (f.Night > 0)
                {
                    g.Add(x, y, 0x28e0d8, f.Night * .5 * n);
                    g.Add(x, y + 2, 0x18b8d8, f.Night * .5 * n2);
                    g.Add(x, y + 1, 0x1090b0, f.Night * .3 * n);
                }
            }
        }

        static void DrawLampsOnWater(Frame f)
        {
            if (f.Lamp <= 0)
                return;

            var g = f.G;

            foreach (var (lx, y0, width, strength) in WaterLights)
            {
                for (int y = y0; y < g.H; y++)
                {
                    for (int x = lx - 10; x <= lx + 10; x++)
                    {
                        if (f.Own[y * g.W + x])
                            continue;

                        double u = (x - lx + (Noise(y * 1.7, f.T * .8) - .5) * 3) / (width + (y - y0) * .22);
                        double a = Bump(u) * strength * f.Lamp * (.35 + .8 * Noise(x * .3, y * 2.1 - f.T * .9)) * (1 - (y - y0) / 12.0);
                        g.Add(x, y, 0xff9a40, a);
                    }
                }
            }
        }

        /// <summary>The campfire, the lamps' glow and sparks going up.</summary>
        static void DrawFire(Frame f)
        {
            if (f.Lamp <= 0)
                return;

            var g = f.G;
            double lamp = f.Lamp;

            for (int i = -2; i <= 2; i++)
            {
                double tall = (6.2 - Math.Abs(i) * 2.2 + 1.8 * Noise(f.T * 2 + i * 3, i + 9)) * lamp;

                for (int j = 0; j < tall; j++)
                {
                    double e = j / tall;
                    g.Px(139 + i, 29 - j, e < .35 && Math.Abs(i) < 2 ? 0xfff6c0 : e < .65 ? 0xffb83c : 0xff5a28, Clamp(tall - j));
                }
            }

            g.Glow(139, 27, 17, 0xff9038, .2 * lamp * f.Flick);
            g.Glow(174, 18, 9, 0xff9038, .3 * lamp);
            g.Glow(102, 24, 8, 0xff9038, .42 * lamp);
            g.Glow(BoatX + 14, 26 + f.Bob, 7, 0xff9038, .46 * lamp);

            for (int i = 0; i < 5; i++)
            {
                double u = Mod(f.T * .3 + i / 5.0, 1);
                g.Add(139 + Math.Sin(u * 5 + i * 2) * 2 + u * 3, 26 - u * 13, 0xffa050, Math.Sin(u * Math.PI) * .7 * lamp);
            }
        }

        static void DrawFireflies(Frame f)
        {
            if (f.Night <= 0)
                return;

            for (int i = 0; i < 9; i++)
            {
                double x = 150 + i * 5.3 + 4 * Math.Sin(f.T * .31 + i * 2.3);
                double y = 23 + 3 * Math.Sin(f.T * .43 + i * 1.7);
                double a = f.Night * Smooth(-.1, .8, Math.Sin(f.T * .9 + i * 2.4));
                f.G.Px(x, y, 0xe8ff90, a * .9);
                f.G.Glow(x, y, 3, 0x90c840, a * .3);
            }
        }

        static void DrawMist(Frame f)
        {
            double d = f.D;
            double mist = Math.Max(Smooth(44, 47.5, d), 1 - Smooth(1, 6, d)) * (d > 40 || d < 7 ? 1 : 0);

            if (mist <= 0)
                return;

            var g = f.G;
            Rgb colour = Mix(f.Sky.CloudLight, f.Sky.Low, .4);

            for (int y = 21; y < 38; y++)
            {
                double band = Bump((y - 28.5) / 3.6);

                for (int x = 0; x < g.W; x++)
                {
                    double k = band * Smooth(.38, .72, Fbm(x / 26.0 + f.T * .06, y / 5.0 + 3, 3));
                    g.Px(x, y, colour, k * mist * .62);
                }
            }
        }

        /// <summary>By day, crossing from edge to edge.</summary>
        static void DrawGulls(Frame f)
        {
            var g = f.G;
            Rgb body = Mix((Rgb)0xffffff, f.Sky.CloudShade, .1);
            Rgb tip = Mix(f.Sky.CloudShade, 0x40507a, .55);

            for (int i = 0; i < 4; i++)
            {
                double u = (f.D - 3.5 - i * .5 - (i > 2 ? 5 : 0)) / 14;

                if (u <= 0 || u >= 1)
                    continue;

                double x = Math.Floor(-8 + u * (g.W + 16));
                int height = i switch { 0 => 0, 1 => 3, 2 => -2, _ => 5 };
                double y = Math.Floor(8 + height + 2.5 * Math.Sin(u * 7 + i));
                double flap = Round(Math.Sin(f.T * 5 + i * 1.4) * (Math.Sin(f.T * .8 + i) > -.2 ? 1 : .3));
                int lift = flap > 0 ? 1 : 0;

                g.Px(x, y, body);
                g.Px(x + 1, y, body);
                g.Px(x - 1, y - lift, body);
                g.Px(x + 2, y - lift, body);
                g.Px(x - 2, y - flap, tip);
                g.Px(x + 3, y - flap, tip);
            }
        }

        /// <summary>A fish leaps once a day, with a ring where it leaves the water and where it lands.</summary>
        static void DrawFish(Frame f)
        {
            const double Leap = 1.5;
            const int X = 58;
            var g = f.G;
            double u = (f.D - 15.5) / Leap;

            if (u > 0 && u < 1)
            {
                for (int i = 0; i < 6; i++)
                {
                    double v = u - i * .045, x = X + v * 15, y = 36 - 34 * v * (1 - v);

                    if (v <= 0 || y >= 35)
                        continue;

                    g.Px(x, y, f.Lit(x, y, 0xdff0f4, 0, -.9));

                    if (i > 0 && i < 4)
                        g.Px(x, y + 1, f.Lit(x, y, 0x6fa0b8));

                    if (i == 5)
                        g.Px(x, y - 1, f.Lit(x, y, 0x8fb8cc));
                }
            }

            DrawSplash(g, X, f.D - 15.5);
            DrawSplash(g, X + 15, f.D - 15.5 - Leap);
        }

        static void DrawSplash(PixelCanvas g, int x, double s)
        {
            if (s <= 0 || s >= 2.4)
                return;

            double r = 1 + s * 3.6, a = (1 - s / 2.4) * Math.Min(1, s * 5);

            for (int k = 0; k < 40; k++)
                g.Px(x + Math.Cos(k / 40.0 * Math.Tau) * r, 36 + Math.Sin(k / 40.0 * Math.Tau) * r * .28, 0xf0ffff, a * .4);

            if (s < .7)
            {
                for (int k = -2; k <= 2; k++)
                    g.Px(x + k * (1 + s * 3), 35 - Math.Sin(s / .7 * Math.PI) * (4 - Math.Abs(k)), 0xf0ffff, .8);
            }
        }
    }
}
