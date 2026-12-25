using static Islet.PixelCanvas;

namespace Islet
{
    /// <summary>
    /// A year around one old tree: spring morning, summer evening gold, autumn sunset, winter moonlight.
    /// The phase runs from 0 (spring) through 1 (summer), 2 (autumn) and 3 (winter) back to 4.
    /// </summary>
    static class SeasonsPainter
    {
        /// <summary>Where each colour is in the season table and in a frame's palette.</summary>
        static class Tone
        {
            public const int Sky0 = 0, Sky3 = 3, CloudL = 4, CloudD = 5, Sun = 6, Glow = 7;
            public const int FarL = 8, FarD = 9, MidL = 10, MidD = 11, ValL = 12, ValD = 13, River = 14, RiverD = 15;
            public const int GrL = 16, GrM = 17, GrD = 18;
            public const int Leaf0 = 19, Leaf2 = 21, Leaf3 = 22, Leaf4 = 23;
            public const int TrD = 24, TrL = 25, Coat = 26, Hat = 27, Scarf = 28, Dogs = 29, Roof = 30, Wall = 31;
        }

        // Every row: spring, summer, autumn, winter
        static readonly Rgb[][] Rows =
        [
            [0x4f97c6, 0x17629a, 0x2c2358, 0x070e2e], // sky, top to bottom
            [0x8cc4de, 0x3fa3b8, 0x8b3a70, 0x14265a],
            [0xd9dfe4, 0xa9d9b4, 0xe8693f, 0x2c4b8c],
            [0xffe3cf, 0xfff0a6, 0xffc258, 0x6d93c8],
            [0xfff6ee, 0xfff6cf, 0xffb067, 0x6684bd], // clouds, lit and shaded
            [0xc3c6dc, 0x6fb3bf, 0x93406c, 0x1f3570],
            [0xfff4d0, 0xfff3b0, 0xffe28a, 0xdfeaff], // sun
            [0xffdca8, 0xffe07a, 0xff8a35, 0x6f98e0], // glow
            [0xc3cbe0, 0x86bfc0, 0xc8607a, 0x8fb0e0], // far range
            [0x93a9cc, 0x4f94a8, 0x7d3f72, 0x3a5896],
            [0xa5cda0, 0x6cb07c, 0xc0604e, 0x5f82c0], // nearer hills
            [0x6fa394, 0x2f7c72, 0x6a3155, 0x263f7c],
            [0xd3e6a6, 0xb2dc78, 0xf2a850, 0x86a4dc], // valley
            [0x86bd92, 0x4f9f72, 0xa34e50, 0x40609f],
            [0xd2eef2, 0xc4f0dc, 0xffd08a, 0xd5e8ff], // river
            [0x7fbfd2, 0x4aa8b0, 0xd9705a, 0x86a8dc],
            [0xd3e67c, 0xb4dc58, 0xffae4a, 0xdfeaff], // grass
            [0x7fb95c, 0x4c9c4c, 0xb8553a, 0x9db8ea],
            [0x2f6d54, 0x164f47, 0x4b1f3e, 0x3e5a9e],
            [0x7a3a74, 0x0f3a3e, 0x4a1636, 0x4a1636], // leaves, darkest to lightest
            [0xb9598f, 0x1b6148, 0x8f2433, 0x8f2433],
            [0xea8db6, 0x3a9148, 0xd4482a, 0xd4482a],
            [0xffc4d6, 0x86c448, 0xf88a2c, 0xf88a2c],
            [0xfff3ee, 0xe6f07c, 0xffd862, 0xffd862],
            [0x3f2a40, 0x24262e, 0x2a1430, 0x0d1433], // trunk
            [0xb08470, 0xa88350, 0xe07a42, 0x8fabe2],
            [0xf06a8c, 0xf4f0dc, 0xc23a2c, 0xe23a40], // coat
            [0x5a3428, 0xf0c85a, 0x5a2c28, 0xf4f4ff], // hat
            [0xf8d8e0, 0x58b8d0, 0xffd060, 0xffffff], // scarf
            [0xfff2da, 0xfff0cc, 0xffe8c0, 0xe0a070], // dog
            [0xc0685c, 0xb85c48, 0x6e2444, 0xe4eeff], // roof
            [0xfff0dc, 0xfff0c8, 0xffd8a0, 0x2f4684], // wall
        ];

        // New leaves, between blossom and summer
        static readonly Rgb[] Fresh = [0x2f6e3a, 0x4f9c3c, 0x86c844, 0xbfe862, 0xf0fca8];

        // ----- Fixed shapes, worked out once -----

        const int MaxW = 400;
        const int RockH = 32;
        const int TreeW = 232;
        const int TreeH = 42;

        // Peaks: x, half width, height; earlier ones stand in front
        static readonly (double X, double HalfW, double Height)[] Peaks =
            [(90, 16, 7), (33, 26, 12), (66, 30, 16), (-4, 44, 10), (136, 26, 8), (236, 22, 11), (213, 34, 16), (170, 32, 11)];

        // The top of each layer of land in every column
        static readonly double[] Far = new double[MaxW];
        static readonly double[] Mid = new double[MaxW];
        static readonly double[] Valley1 = new double[MaxW];
        static readonly double[] Valley2 = new double[MaxW];
        static readonly double[] Valley3 = new double[MaxW];
        static readonly double[] Hill = new double[MaxW];

        static readonly float[] RockLit = new float[MaxW * RockH];
        static readonly float[] RockSnow = new float[MaxW * RockH];

        // Leaf clusters: x, y, radius, back layer?
        static readonly (double X, double Y, double R, bool Back)[] Clusters =
        [
            (127, 18, 5.5, true), (140, 12, 7, true), (156, 9, 7.5, true), (172, 11, 7.4, true), (183, 15, 6.6, true), (150, 16, 5, true), (168, 16, 5, true),
            (133, 15, 6, false), (146, 9.5, 6.4, false), (161, 7.5, 6.6, false), (176, 11, 6.2, false), (187, 18, 5, false), (124, 20, 3.8, false), (140, 18, 4.8, false), (154, 13.5, 5.6, false), (170, 15.5, 5, false),
        ];

        // 0 is no wood, else 1 to 2 where the fraction is how lit the pixel is
        static readonly float[] Wood = new float[TreeW * TreeH];

        static readonly (int X, int Y, int W)[] Houses = [(64, 31, 4), (69, 30, 3), (73, 32, 4), (79, 31, 3), (84, 32, 4), (59, 33, 3)];
        static readonly string[] Girl = ["..hh..", ".hhhh.", ".fkh..", ".ssss.", "..ccs.", "..ccc.", ".cccc."];
        static readonly string[] Dog = ["...d.d.", "...dddd", "...dkdk", ".ddsss.", "ddddd..", "dd.d.d."];

        static SeasonsPainter()
        {
            BuildLand();
            BuildRock();
            BuildTree();
        }

        static void BuildLand()
        {
            for (int x = 0; x < MaxW; x++)
            {
                double best = 0;

                foreach (var (c, w, h) in Peaks)
                    best = Math.Max(best, h * (1 - Math.Abs(x - c) / w));

                Far[x] = 27.5 - best - 1.6 * Noise(x / 3.0, 5);
                Mid[x] = 27.8 - 3.6 * Noise(x / 21.0, 31) * Clamp(Math.Abs(x - 108) / 26.0, .15) - .9 * Noise(x / 3.0, 8);
                Valley1[x] = 29.6 + 1.1 * Math.Sin(x / 17.0 + 1) + .6 * Math.Sin(x / 41.0);
                Valley2[x] = 33.4 + 1.5 * Math.Sin(x / 23.0 + 4) + .5 * Math.Sin(x / 9.0);
                Valley3[x] = 37.5 + 1.3 * Math.Sin(x / 19.0 + 2.2);
                Hill[x] = 34.6 + 8.5 * Math.Pow(Clamp((150 - x) / 92.0), 1.5) + 2.4 * Math.Pow(Clamp((x - 172) / 60.0), 1.6);
            }
        }

        /// <summary>Which side of each mountain face catches the light, and where its snow lies.</summary>
        static void BuildRock()
        {
            for (int y = 0; y < RockH; y++)
                for (int x = 0; x < MaxW; x++)
                {
                    int o = 0;

                    for (int k = 0; k < Peaks.Length; k++)
                        if (y + 1.5 >= 27.5 - Peaks[k].Height * (1 - Math.Abs(x - Peaks[k].X) / Peaks[k].HalfW))
                        {
                            o = k;
                            break;
                        }

                    var (pc, _, ph) = Peaks[o];
                    double dn = y - 27.5 + ph;
                    double sd = x - pc - dn * .32 - 2.6 * (Noise(dn / 2.3, o + 11) - .4);
                    int i = y * MaxW + x;

                    if (sd < 0)
                        RockLit[i] = (float)(Noise((x - y * .9) / 2.6, o) > .66 ? .62 : 1);
                    else
                        RockLit[i] = (float)(Noise((x + y * .9) / 2.8, o + 5) > .7 ? .3 : 0);

                    RockSnow[i] = (float)(ph > 9 ? ph * .42 + 2.4 * Noise(x / 1.6, 9) - dn : -9);
                }
        }

        static void BuildTree()
        {
            // Twigs first so limbs sit over them
            foreach (var (x, y, r, back) in Clusters)
            {
                if (back)
                    continue;

                double s = x < 157 ? -1 : 1;

                for (int k = 0; k < 4; k++)
                {
                    double a = -Math.PI / 2 + s * .35 + (k - 1.5) * .7 + (Rand(k, x) - .5) * .3;
                    double l = r * (.8 + .25 * Rand(x, k));
                    double ex = x + Math.Cos(a) * l, ey = y + 1 + Math.Sin(a) * l * .9;
                    double bx = x + Math.Cos(a) * l * .45, by = y + 1.5 + Math.Sin(a) * l * .3;
                    Limb(x, y + 2, bx, by + .6, ex, ey, .6, .4);

                    for (int f = -1; f <= 1; f += 2)
                    {
                        double b = a + f * .75;
                        Limb(bx, by, bx + Math.Cos(a) * l * .25, by + Math.Sin(a) * l * .25, bx + Math.Cos(b) * l * .62, by + Math.Sin(b) * l * .56, .5, .4);
                    }
                }
            }

            // Boughs
            Limb(156, 24, 145, 23, 133, 17, 1.7, .7);
            Limb(142, 21, 134, 22, 124, 21, 1, .6);
            Limb(157, 23, 150, 18, 146, 11, 1.6, .7);
            Limb(150, 20, 144, 20, 140, 19, .9, .6);
            Limb(159, 22, 157, 15, 161, 9, 1.6, .7);
            Limb(158, 17, 155, 14, 155, 11, .9, .6);
            Limb(160, 23, 170, 19, 176, 12, 1.7, .7);
            Limb(161, 24, 174, 21, 197, 18, 1.7, .8);
            Limb(167, 18, 170, 16, 170, 14, .9, .6);

            // Trunk and roots
            Limb(158, 36, 156.5, 29, 158.5, 22, 3.1, 2.4);
            Limb(157, 32, 155.5, 35, 151, 36, 1.7, .6);
            Limb(159, 32, 160.5, 35, 165, 36, 1.7, .6);
            Limb(158, 33, 158, 35, 156, 37, 1.8, 1);
        }

        /// <summary>A curved, tapering piece of wood.</summary>
        static void Limb(double x0, double y0, double cx, double cy, double x1, double y1, double r0, double r1)
        {
            for (int i = 0; i <= 60; i++)
            {
                double u = i / 60.0, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u;
                double x = a * x0 + b * cx + c * x1, y = a * y0 + b * cy + c * y1, r = r0 + (r1 - r0) * u;
                double e = r < .75 ? 0 : r;

                for (int py = (int)Math.Floor(y - e); py <= y + e; py++)
                    for (int px = (int)Math.Floor(x - e); px <= x + e; px++)
                    {
                        if (px < 0 || py < 0 || px >= TreeW || py >= TreeH)
                            continue;

                        double dx = px + .5 - x, dy = py + .5 - y;

                        if (r > .75 && dx * dx + dy * dy > r * r)
                            continue;

                        Wood[py * TreeW + px] = (float)(1.05 + .9 * Clamp(.5 - (dx * .8 + dy * .5) / (r + .3) * .6));
                    }
            }
        }

        // ----- A frame -----

        /// <summary>What every part of one picture shares: the time of year and where the lights are.</summary>
        readonly record struct Frame(
            double T, double P, Rgb[] C, int W,
            double Spring, double Summer, double Autumn, double Winter, double Night,
            double Risen, double Sx, double Sy, double Mx, double My);

        internal static void Draw(PixelCanvas g, double t, double phase, (double X, double Y)? moon = null)
        {
            var f = Setup(g, t, Mod(phase, 4), moon ?? Moon(phase));

            Sky(g, f);
            Stars(g, f);
            SunAndMoon(g, f);
            Geese(g, f);
            Land(g, f);
            River(g, f);
            Village(g, f);
            Mist(g, f);
            Shafts(g, f);
            Meadow(g, f);
            Ground(g, f);

            double sway = Math.Sin(t * .55) * .6 + Math.Sin(t * .23 + 1) * .5;
            Foliage(g, f, sway, true);
            Trunk(g, f, sway);
            Foliage(g, f, sway, false);

            Lantern(g, f);
            Fence(g, f);
            DogAndSwing(g, f);
            Petals(g, f);
            Fireflies(g, f);
            Snow(g, t, f.Winter);
        }

        /// <summary>Where the moon stands at this time of year; it only shows in the dark half.</summary>
        internal static (double X, double Y) Moon(double phase) => (92 + 4 * (Mod(Mod(phase, 4) - 2, 4) - 1), 9);

        static Frame Setup(PixelCanvas g, double t, double p, (double X, double Y) moon)
        {
            var c = new Rgb[Rows.Length];

            for (int i = 0; i < c.Length; i++)
                c[i] = Blend(Rows[i], p);

            // The sun climbs from the left horizon and sets beside the tree; the moon simply brightens as the sky darkens
            double u = Mod(p + .62, 4);
            double day = Clamp(u / 3.05);

            return new(
                t, p, c, Math.Min(g.W, MaxW),
                Spring: Bump(p, 0, .3, .75),
                Summer: Bump(p, 1.05, .3, .75),
                Autumn: Bump(p, 2, .35, .8),
                Winter: Bump(p, 3, .3, .75),
                Night: Bump(p, 3, .25, .8),
                Risen: Smooth(0, .3, u) * (1 - Smooth(3.7, 4, u)),
                Sx: 64 + 46 * day,
                Sy: 30 - 21 * Math.Sin(Math.PI * Math.Pow(day, .85)),
                Mx: moon.X,
                My: moon.Y);
        }

        /// <summary>A row of the season table at this time of year.</summary>
        static Rgb Blend(Rgb[] row, double p)
        {
            p = Mod(p, 4);
            int i = (int)Math.Floor(p);
            double f = Smooth(.2, .8, p - i);
            var q = Mix(row[i], row[(i + 1) & 3], f);

            if (i != 2)
                return q;

            // Orange to navy averages to grey: keep it a rich twilight
            double l = (q.R + q.G + q.B) / 3, k = 3.2 * f * (1 - f);
            return new(
                Clamp(l + (q.R - l) * (1 + k * .5), 0, 255),
                Clamp(l + (q.G - l) * (1 + k * .5) - 10 * k, 0, 255),
                Clamp(l + (q.B - l) * (1 + k * .5) + 14 * k, 0, 255));
        }

        /// <summary>1 near the centre season, fading to 0, measured round the season ring.</summary>
        static double Bump(double p, double centre, double full, double end)
        {
            double d = Math.Abs(p - centre);
            return 1 - Smooth(full, end, Math.Min(d, 4 - d));
        }

        static double Round(double v) => Math.Floor(v + .5);

        static void Sky(PixelCanvas g, in Frame f)
        {
            int w = f.W;
            Span<Rgb> row = stackalloc Rgb[30];

            for (int y = 0; y < 30; y++)
            {
                double v = y / 27.0 * 3;
                int i = Math.Min(2, (int)Math.Floor(v));
                row[y] = Mix(f.C[Tone.Sky0 + i], f.C[Tone.Sky0 + i + 1], Smooth(0, 1, v - i) * .5 + Clamp(v - i) * .5);
            }

            // Cloud thickness first, so each pixel can compare itself with its neighbour for shading
            var den = new double[25 * w];

            for (int y = 0; y < 25; y++)
                for (int x = 0; x < w; x++)
                    den[y * w + x] = y > Far[x] ? 0 : Fbm((x - f.T * .55) / 21, y / 7.5 + 40, 3) + .05 * Math.Sin(y * .5);

            double sunUp = (1 - f.Night) * f.Risen;

            for (int y = 0; y < 30; y++)
                for (int x = 0; x < w; x++)
                {
                    if (y > Far[x] + 1)
                        continue;

                    var q = row[y];
                    double ds = Hypot(x - f.Sx, (y - f.Sy) * 1.25), dm = Hypot(x - f.Mx, y - f.My);
                    double sunGlow = sunUp * Math.Exp(-ds / 26) * .75, moonGlow = f.Night * Math.Exp(-dm / 15) * .55;
                    q = Mix(q, f.C[Tone.Glow], Clamp(sunGlow + moonGlow));

                    if (y < 25)
                    {
                        double d = den[y * w + x], a = Smooth(.52, .66, d) * (1 - y / 30.0) * (.85 - .35 * f.Winter);

                        if (a > .02)
                        {
                            double lit = Clamp((d - den[Math.Max(0, y - 2) * w + Math.Max(0, x - 1)]) * 7 + .45 + sunGlow * .6 + moonGlow * .7);
                            q = Mix(q, Mix(f.C[Tone.CloudD], f.C[Tone.CloudL], Round(lit * 4) / 4), a);
                        }
                    }

                    g.Px(x, y, q);
                }
        }

        static void Stars(PixelCanvas g, in Frame f)
        {
            for (int i = 0; i < 46; i++)
            {
                double x = Rand(i, 3) * f.W, y = Rand(i, 4) * 21;

                if (Hypot(x - f.Mx, y - f.My) > 9)
                    g.Add(x, y, 0xdfe8ff, f.Night * (.25 + .6 * Rand(i, 5) * Rand(i, 6)) * (.75 + .25 * Math.Sin(f.T * (.5 + Rand(i, 7)) + i)));
            }
        }

        static void SunAndMoon(PixelCanvas g, in Frame f)
        {
            double sunR = 3.6 + 1.6 * Smooth(12, 26, f.Sy) * Smooth(1, 2, f.P);
            Orb(g, f.Sx, f.Sy, sunR, f.C[Tone.Sun], (1 - Smooth(.3, .7, f.Night)) * f.Risen);

            Orb(g, f.Mx, f.My, 4.4, 0xeef4ff, f.Night);
            g.Disc(f.Mx - 1, f.My - 1, 1, 0xc3d2f2, f.Night * .8);
            g.Disc(f.Mx + 2, f.My + 1.5, .9, 0xc9d7f4, f.Night * .8);
        }

        /// <summary>A disc with a soft edge.</summary>
        static void Orb(PixelCanvas g, double cx, double cy, double r, Rgb colour, double a)
        {
            for (int y = (int)Math.Floor(cy - r - 1); y <= cy + r + 1; y++)
                for (int x = (int)Math.Floor(cx - r - 1); x <= cx + r + 1; x++)
                    g.Px(x, y, colour, a * Clamp(r + .5 - Hypot(x + .5 - cx, y + .5 - cy)));
        }

        // Geese head south through autumn, from edge to edge
        static void Geese(PixelCanvas g, in Frame f)
        {
            double gu = f.P - 1.62;

            if (gu <= 0 || gu >= 1)
                return;

            for (int i = 0; i < 7; i++)
            {
                int k = i > 0 ? (i + 1) >> 1 : 0;
                double bx = 262 - gu * 300 + k * 5;
                double by = 6 + ((i & 1) != 0 ? k * 1.6 : -k * 1.1) + Math.Sin(gu * 9) * 1.2;
                int wing = Math.Sin(f.T * 5 + i * .9) > 0 ? 1 : 0;
                g.Px(bx, by, 0x2a1638, .85);
                g.Px(bx - 1, by - wing, 0x2a1638, .75);
                g.Px(bx + 1, by - wing, 0x2a1638, .75);
            }
        }

        /// <summary>The far range, the hills in front of it and the valley floor.</summary>
        static void Land(PixelCanvas g, in Frame f)
        {
            var snowy = Mix(f.C[Tone.FarL], f.C[Tone.Sun], .7);
            var sky = f.C[Tone.Sky3];
            double sunUp = (1 - f.Night) * f.Risen;

            for (int x = 0; x < f.W; x++)
            {
                double m = Mid[x], haze = Math.Exp(-Math.Abs(x - f.Sx) / 26) * sunUp;

                for (int y = (int)Math.Floor(Far[x]); y < g.H; y++)
                {
                    if (y < m)
                    {
                        int i = y * MaxW + x;
                        double lit = RockLit[i];
                        var q = Mix(f.C[Tone.FarD], f.C[Tone.FarL], lit);

                        if (RockSnow[i] > 1.6 * f.Summer)
                            q = Mix(q, snowy, .3 + .6 * lit);

                        g.Px(x, y, Mix(q, sky, Clamp((y - 15) / 13.0) * .5 + haze * .3));
                    }
                    else if (y < Valley1[x])
                    {
                        g.Px(x, y, Mix(Mix(f.C[Tone.MidD], f.C[Tone.MidL], y - m < 1 ? .85 : .15), sky, .1 + haze * .35));
                    }
                    else
                    {
                        int k = y < Valley2[x] ? 0 : y < Valley3[x] ? 1 : 2;
                        double d = y - (k == 0 ? Valley1[x] : k == 1 ? Valley2[x] : Valley3[x]);
                        double l = 1 - d * .24 + haze * .3 - (Noise(x / 13.0 + k * 9, y / 2.2) > .62 ? .22 : 0);
                        l = Round(Clamp(l) * 4) / 4;
                        g.Px(x, y, Mix(Mix(f.C[Tone.ValD], f.C[Tone.ValL], l), sky, .24 - k * .1));
                    }
                }
            }
        }

        /// <summary>Where the river is at a height: its middle and half width.</summary>
        static (double Middle, double Half) RiverAt(double y)
        {
            double v = (y - 28) / 13;
            return (108 - 44 * v + 11 * Math.Sin(v * 6.2) * (1 - v * .2), 1.5 + 6.6 * v * v);
        }

        // The river mirrors the sky; the frozen one stops glittering
        static void River(PixelCanvas g, in Frame f)
        {
            for (int y = 28; y < g.H; y++)
            {
                var (cx, w) = RiverAt(y + .5);

                for (int x = (int)Math.Floor(cx - w); x <= cx + w; x++)
                {
                    double e = Math.Abs(x + .5 - cx) / w;
                    double s = Mix(Math.Exp(-Math.Abs(x - f.Sx) / 14) * f.Risen, Math.Exp(-Math.Abs(x - f.Mx) / 14), f.Night);
                    var q = Mix(f.C[Tone.RiverD], f.C[Tone.River], Clamp(.6 + s * .6 - (e > .8 ? .6 : 0)));
                    g.Px(x, y, q, Clamp(w + .5 - Math.Abs(x + .5 - cx)));

                    double twinkle = Noise(x * .9 + 5, y * 1.7 + f.T * 1.3);
                    g.Add(x, y, f.C[Tone.Glow], Smooth(.62, .85, twinkle) * .7 * (1 - f.Winter));
                }
            }
        }

        static void Village(PixelCanvas g, in Frame f)
        {
            var midD = f.C[Tone.MidD];
            var valL = f.C[Tone.ValL];

            // Small trees, kept off the river, the hill and the houses
            var leaf = Mix(midD, f.C[Tone.ValD], .25);

            for (int i = 0; i < 34; i++)
            {
                double x = 46 + Rand(i, 21) * 186, y = 29 + Rand(i, 22) * 5;
                var (rx, rw) = RiverAt(y);

                if (Math.Abs(x - rx) < rw + 2 || y > Hill[(int)Math.Floor(x)] || (x > 56 && x < 90 && y > 28.5))
                    continue;

                g.Px(x, y, leaf);
                g.Px(x + 1, y, Mix(leaf, 0x000820, .18));
                g.Px(x, y - 1, Mix(leaf, valL, .55));
            }

            Rgb lamplight = 0xffd070;
            var wall = f.C[Tone.Wall];
            var roof = f.C[Tone.Roof];
            var smoke = Mix(f.C[Tone.CloudL], 0xffffff, .3);
            double on = Clamp(f.Autumn * .8 + f.Night);
            double fires = Clamp(f.Autumn * .7 + f.Winter + f.Spring * .35);

            for (int i = 0; i < Houses.Length; i++)
            {
                var (x, y, w) = Houses[i];
                g.Rect(x, y - 1, w, 2, wall);
                g.Rect(x + w - 1, y - 1, 1, 2, Mix(wall, midD, .5));
                g.Rect(x, y - 2, w, 1, roof);
                g.Rect(x + 1, y - 3, w - 2, 1, Mix(roof, f.C[Tone.Sun], .25));
                g.Px(x + 1, y - 1 + (i & 1), Mix(midD, lamplight, on));
                g.Glow(x + 1.5, y, 4, 0xff9a3c, .3 * on);

                if (i % 2 != 0)
                    continue;

                // Chimney smoke
                for (int k = 0; k < 9; k++)
                {
                    double u = Mod(k / 9.0 + f.T * .05, 1);
                    g.Px(x + w - 1 + Math.Sin(u * 5 + i + f.T * .2) * u * 1.6 + u * 3, y - 3 - u * 9, smoke, (1 - u) * .5 * Smooth(0, .1, u) * fires);
                }
            }

            // Church tower
            g.Rect(77, 28, 2, 4, wall);
            g.Rect(77, 26, 1, 2, roof);
            g.Px(78, 27, roof);
            g.Px(77, 29, Mix(midD, lamplight, Clamp(f.Autumn + f.Night)));
        }

        // Mist lies in the valley when the light is low
        static void Mist(PixelCanvas g, in Frame f)
        {
            var colour = Mix(f.C[Tone.Sky3], f.C[Tone.Sun], .3);
            double amount = .5 * f.Spring + .32 * f.Autumn + .3 * f.Winter;

            for (int y = 24; y < 40; y++)
                for (int x = 0; x < f.W; x++)
                {
                    double a = amount * Smooth(.42, .75, Noise(x / 24.0 - f.T * .035, y / 3.0 + 7)) * (1 - Math.Abs(y - 30) / 10.0);

                    if (a > .01)
                        g.Px(x, y, colour, a);
                }
        }

        // Light shafts fan from the sun
        static void Shafts(PixelCanvas g, in Frame f)
        {
            double low = Smooth(8, 24, f.Sy);
            double shaft = (.1 * f.Summer + .24 * f.Autumn) * low + .05 * f.Summer;

            if (shaft <= .005)
                return;

            for (int y = 0; y < g.H; y++)
                for (int x = 60; x < f.W; x++)
                {
                    double dx = x - f.Sx, dy = y - f.Sy, d = Hypot(dx, dy);

                    if (d < 5 || d > 95)
                        continue;

                    double b = Smooth(.45, .75, Noise(Math.Atan2(dy, dx) * 7 + 50, f.T * .06));
                    g.Add(x, y, f.C[Tone.Glow], b * shaft * (1 - d / 95) * Smooth(5, 16, d));
                }
        }

        /// <summary>The grass of the near hill, with its tufts and the tree's shadow.</summary>
        static void Meadow(PixelCanvas g, in Frame f)
        {
            // The season creeps across the grass in bands rather than changing all at once
            Span<Rgb> dark = stackalloc Rgb[8];
            Span<Rgb> middle = stackalloc Rgb[8];
            Span<Rgb> light = stackalloc Rgb[8];

            for (int k = 0; k < 8; k++)
            {
                double q = f.P + (k - 3.5) * .05;
                dark[k] = Blend(Rows[Tone.GrD], q);
                middle[k] = Blend(Rows[Tone.GrM], q);
                light[k] = Blend(Rows[Tone.GrL], q);
            }

            for (int x = 40; x < f.W; x++)
            {
                double h = Hill[x];
                int top0 = (int)Math.Floor(h);
                double wind = Math.Sin(x * .21 - f.T * 1.1) + .6 * Math.Sin(x * .47 - f.T * .7 + 2);
                bool tuft = Rand(x, 90) > .55 && Math.Abs(x - 158) > 6;

                for (int y = top0 - 1; y < g.H; y++)
                {
                    int top = y - top0;

                    if (top < 0)
                    {
                        if (tuft)
                            g.Px(x, y, middle[3], .75 * (1 - .8 * f.Winter));

                        continue;
                    }

                    int k = (int)Math.Floor(Noise(x / 4.0, y / 1.6 + 200) * 7.99);
                    double n = Noise(x / 5.0 + y, y / 1.3 + 90);
                    double shade = Clamp(1.25 - Hypot((x - 177) / 40.0, (y - 36.5) / 3.6)) * 1.3 * (1 - .3 * f.Winter);
                    double l = 1.45 - top * .2 + n * .5 + (top == 0 ? .5 : 0) + .12 * wind - Clamp(shade) * .95 - Smooth(170, 232, x) * .3;
                    l = Clamp(Round(l * 3) / 3, 0, 2);
                    g.Px(x, y, l < 1 ? Mix(dark[k], middle[k], l) : Mix(middle[k], light[k], l - 1));
                }
            }
        }

        // Flowers in spring, fallen leaves in autumn
        static void Ground(PixelCanvas g, in Frame f)
        {
            double drop = Bump(f.P, 2.35, .25, .55); // gone before the snow settles

            for (int i = 0; i < 60; i++)
            {
                double x = 104 + Rand(i, 41) * 126;
                double y = Math.Floor(Hill[(int)Math.Floor(x)]) + 1 + Rand(i, 42) * 6;
                g.Px(x, y, i % 3 != 0 ? 0xffd3e2 : 0xfff7c8, f.Spring * .85 * Smooth(i / 90.0, i / 90.0 + .3, f.Spring));

                if (Math.Abs(x - 160) < 48)
                    g.Px(x, y, f.C[i % 3 != 0 ? Tone.Leaf3 : Tone.Leaf2], drop * .9);
            }
        }

        /// <summary>One layer of the tree's leaves: blossom, then green, then turned, then bare.</summary>
        static void Foliage(PixelCanvas g, in Frame f, double sway, bool back)
        {
            Span<Rgb> pal = stackalloc Rgb[5];

            for (int n = 0; n < Clusters.Length; n++)
            {
                var (cx, cy, r, isBack) = Clusters[n];

                if (isBack != back)
                    continue;

                // Each cluster turns a little before or after its neighbours
                double q = f.P + (Rand(n, 61) - .5) * .3 + (cx - 156) * -.003;
                double w4 = Mod(q, 4);
                double cover = w4 < 3 ? 1 - Smooth(1.95, 2.72, w4) : Smooth(3.3, 3.85, w4);

                if (cover <= 0)
                    continue;

                double tint = w4 > 2 && w4 < 3.2 ? 2 : w4 >= 3.2 ? 0 : q;

                for (int k = 0; k < 5; k++)
                    pal[k] = Blend(Rows[Tone.Leaf0 + k], tint);

                double turn = f.P < 1 ? Clamp((f.P - .16 - .4 * Rand(n, 62)) / .24) : -1;
                double ripe = Smooth(.58, .97, f.P);
                double ox = Round(sway * (1 - cy / 26) * 1.1 + .45 * Math.Sin(f.T * .8 + n * 1.7));
                double reach = r + 1.5;

                for (int y = Math.Max(0, (int)Math.Floor(cy - reach)); y <= cy + reach; y++)
                    for (int x = (int)Math.Floor(cx - reach); x <= cx + reach; x++)
                    {
                        double u = (x + .5 - cx) / r, v = (y + .5 - cy) / (r * .82);
                        double e = Math.Sqrt(u * u + v * v) + (Noise(x / 1.7 + n * 9, y / 1.5) - .5) * .5;

                        if (e > 1)
                            continue;

                        double a = Clamp((cover * 1.25 - Rand(x + n * 31, y)) * 5);

                        if (a <= 0)
                            continue;

                        double l = 2.1 - u * 1.25 - v * 1.6 + (Noise(x / 1.9 + n * 7, y / 1.4 + 3) - .5) * 1.9 - (back ? 1.3 : 0) + (156 - cx) * .012 - (cy - 10) * .05;
                        int k = (int)Round(Clamp(l, 0, 4));
                        var colour = pal[k];

                        // Spring: blossom gives way leaf by leaf to new green
                        if (turn >= 0)
                        {
                            var row = Rows[Tone.Leaf0 + k];
                            colour = Mix(row[0], Mix(Fresh[k], row[1], ripe), Clamp((turn * 1.2 - Rand(x, y + n * 17)) * 5));
                        }

                        g.Px(x + ox, y, colour, a);
                    }
            }
        }

        static void Trunk(PixelCanvas g, in Frame f, double sway)
        {
            double snow = Bump(f.P, 3, .32, .7);

            for (int y = 0; y < 37; y++)
                for (int x = 115; x < 205; x++)
                {
                    double w = Wood[y * TreeW + x];

                    if (w == 0)
                        continue;

                    double l = w - 1;
                    double bark = y > 31 ? .25 : Noise(x / 1.1, y / 4.0 + 20) * .35;
                    double ox = y < 12 ? Round(sway * .5) : 0;
                    g.Px(x + ox, y, Mix(f.C[Tone.TrD], f.C[Tone.TrL], Clamp(Round((l * 1.25 - bark) * 4) / 4)));

                    // Snow settles on top edges
                    if (y > 0 && y < 33 && Wood[(y - 1) * TreeW + x] == 0 && Wood[y * TreeW + x - 1] != 0 && Wood[y * TreeW + x + 1] != 0)
                        g.Px(x + ox, y, 0xe6f0ff, snow * .92);
                }
        }

        // A lantern on the left bough is the warm heart of the dark half of the year
        static void Lantern(PixelCanvas g, in Frame f)
        {
            double lamp = Clamp(f.Night + f.Autumn * .75 + f.Summer * .15);
            int x0 = 138 + (int)Round(Math.Sin(f.T * .9) * .6);
            double flicker = .92 + .08 * Math.Sin(f.T * 2.1);
            var frame = f.C[Tone.TrD];

            g.Line(138, 21, x0, 23, frame);
            g.Rect(x0 - 1, 24, 3, 3, Mix((Rgb)0x8a5a4a, 0xffc65a, lamp));
            g.Px(x0, 25, Mix((Rgb)0xd0a070, 0xfff6c8, lamp));
            g.Rect(x0 - 1, 23, 3, 1, frame);
            g.Glow(x0 + .5, 25.5, 13, 0xff8a30, .6 * lamp * flicker);

            // Its pool of light on the grass
            for (int x = 118; x < 160; x++)
                for (int y = (int)Math.Floor(Hill[x]); y < g.H; y++)
                {
                    double dx = (x - x0) / 10.0, dy = (y - 34) / 5.0;
                    g.Px(x, y, 0xffc071, .75 * lamp * flicker * Math.Exp(-(dx * dx) - dy * dy));
                }
        }

        static void Fence(PixelCanvas g, in Frame f)
        {
            var dark = f.C[Tone.TrD];
            var light = f.C[Tone.TrL];

            for (int i = 0; i < 6; i++)
            {
                int x = 207 + i * 5, y = (int)Math.Floor(Hill[x]);
                g.Rect(x, y - 3, 1, 4, dark);
                g.Px(x, y - 4, Mix(light, 0xffffff, f.Winter * .8));

                if (i >= 5)
                    continue;

                for (int k = 1; k < 5; k++)
                {
                    int yy = (int)Math.Floor(Hill[x + k]);
                    g.Px(x + k, yy - 3, light);
                    g.Px(x + k, yy - 1, Mix(dark, light, .4));
                }
            }
        }

        static void DogAndSwing(PixelCanvas g, in Frame f)
        {
            var coat = f.C[Tone.Coat];
            var fur = f.C[Tone.Dogs];
            var dark = f.C[Tone.TrD];
            var light = f.C[Tone.TrL];

            // The dog wears a coat in the colder half
            const int dogY = 29;
            Sprite(g, 174, dogY, Dog, "dks", [fur, 0x2a1a20, Mix(fur, coat, Clamp(f.Autumn + f.Winter))]);
            double wag = Math.Sin(f.T * 6) * Smooth(-.2, .5, Math.Sin(f.T * .4));
            g.Px(173, dogY + 3 + (wag > 0 ? 0 : 1), fur);

            double swing = Math.Sin(f.T * 1.35) * (.2 + .04 * Math.Sin(f.T * .17));
            const int pivot = 192, length = 13;
            double hx = pivot + Math.Sin(swing) * length, hy = 18.5 + Math.Cos(swing) * length;
            int gx = (int)Round(hx) - 3, gy = (int)Round(hy) - 7;

            // Far rope, girl, near rope, seat, then her legs
            g.Line(pivot + 1, 19, gx + 5, gy + 6, Mix(dark, light, .3));
            Sprite(g, gx, gy, Girl, "hfksc", [f.C[Tone.Hat], 0xffd2b0, 0xffd2b0, f.C[Tone.Scarf], coat]);
            g.Line(pivot - 1, 19, gx + 1, gy + 5, Mix(dark, light, .55));
            g.Rect(gx, gy + 7, 6, 1, dark);

            int kick = swing < 0 ? 1 : 0;
            g.Px(gx, gy + 6, coat);
            g.Px(gx - kick, gy + 7, Mix(dark, 0x6a4a5a, .5));
            g.Px(gx - kick, gy + 8 - kick, 0x3a2438);
        }

        /// <summary>Rows of text; a letter takes the colour at its place in keys, anything else is see-through.</summary>
        static void Sprite(PixelCanvas g, int x, int y, string[] rows, string keys, ReadOnlySpan<Rgb> colours)
        {
            for (int j = 0; j < rows.Length; j++)
                for (int i = 0; i < rows[j].Length; i++)
                    if (keys.IndexOf(rows[j][i]) is >= 0 and var k)
                        g.Px(x + i, y + j, colours[k]);
        }

        // Blossom in spring, leaves in autumn
        static void Petals(PixelCanvas g, in Frame f)
        {
            bool autumn = f.Autumn > f.Spring;
            var first = autumn ? f.C[Tone.Leaf3] : Rows[Tone.Leaf3][0];
            var second = autumn ? f.C[Tone.Leaf4] : Rows[Tone.Leaf4][0];
            double leaves = Bump(f.P, 2.2, .45, .75);

            for (int i = 0; i < 46; i++)
            {
                double time = 7 + 5 * Rand(i, 70), s = f.T / time + Rand(i, 71);
                int k = (int)Math.Floor(s);
                double u = s - k;
                double a = Math.Max(f.Spring * .95, i < 26 ? leaves : 0) * Smooth(0, .1, u) * (1 - Smooth(.88, 1, u));

                if (a < .02)
                    continue;

                double x = 128 + Rand(i, k) * 66 + u * 34 * (Rand(i, k + 500) - .15) * -1 + Math.Sin(u * 9 + i) * 2.5;
                double y0 = 8 + Rand(i, k + 900) * 12;
                double y1 = Hill[(int)Clamp(Math.Floor(x), 0, f.W - 1)] + 1 + Rand(i, k + 77) * 5;
                double y = y0 + (y1 - y0) * Math.Pow(Math.Min(1, u * 1.12), 1.2);
                g.Px(x, y, i % 2 == 0 ? first : second, a);

                // A second pixel that flips as the leaf tumbles
                if (autumn && i % 3 != 0)
                {
                    bool flat = Math.Sin(u * 14 + i) > 0;
                    g.Px(x + (flat ? 1 : 0), y + (flat ? 0 : 1), f.C[Tone.Leaf2], a);
                }
            }
        }

        // Summer evenings
        static void Fireflies(PixelCanvas g, in Frame f)
        {
            double amount = Bump(f.P, 1.2, .25, .6);

            if (amount <= .01)
                return;

            for (int i = 0; i < 20; i++)
            {
                double x = 110 + Rand(i, 80) * 116 + 5 * Math.Sin(f.T * (.2 + .15 * Rand(i, 81)) + i);
                double y = 23 + Rand(i, 82) * 16 + 2.2 * Math.Sin(f.T * (.3 + .2 * Rand(i, 83)) + i * 2);
                double a = amount * Math.Pow(.5 + .5 * Math.Sin(f.T * (.7 + .5 * Rand(i, 84)) + i * 2.4), 2);
                g.Glow(Math.Floor(x), Math.Floor(y), 3.5, 0xd8f050, .45 * a);
                g.Px(x, y, 0xfbffc0, a);
            }
        }

        /// <summary>Falling snow, near flakes and far; amount fades it in and out.</summary>
        internal static void Snow(PixelCanvas g, double t, double amount)
        {
            if (amount <= .01)
                return;

            double wind = 1 + .3 * Math.Sin(t * .1);

            // The area the flakes wrap round in grows with the canvas
            double wrapW = Math.Max(250, g.W + 18), wrapH = Math.Max(46, g.H + 4);

            for (int i = 0; i < 95; i++)
            {
                bool near = i < 26;
                double v = near ? 5.5 + Rand(i, 91) * 2 : 2.6 + Rand(i, 91) * 1.6;
                double y = Mod(Rand(i, 92) * wrapH + t * v, wrapH) - 2;
                double x = Mod(Rand(i, 93) * wrapW - t * v * .35 * wind + 2 * Math.Sin(t * .6 + i), wrapW) - 9;
                g.Px(x, y, near ? 0xffffff : 0xbcd0f4, amount * (near ? .95 : .55));
            }
        }
    }
}
