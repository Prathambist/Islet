namespace Islet
{
    /// <summary>A colour as light, 0 to 255 a channel. Glows may go past 255; it's cut off when shown.</summary>
    readonly record struct Rgb(double R, double G, double B)
    {
        public static implicit operator Rgb(int hex) => new(hex >> 16 & 255, hex >> 8 & 255, hex & 255);

        public static Rgb operator *(Rgb c, double k) => new(c.R * k, c.G * k, c.B * k);

        public static Rgb operator *(Rgb c, Rgb k) => new(c.R * k.R, c.G * k.G, c.B * k.B);

        public static Rgb operator +(Rgb a, Rgb b) => new(a.R + b.R, a.G + b.G, a.B + b.B);
    }

    /// <summary>What the idle scenes are painted on, and the sums they share. Anything off the edge is ignored.</summary>
    sealed class PixelCanvas(int width, int height)
    {
        static readonly int[] Bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

        public int W { get; } = width;
        public int H { get; } = height;

        /// <summary>Red, green and blue for each pixel, row by row.</summary>
        public float[] Light { get; } = new float[width * height * 3];

        public Rgb Get(int x, int y)
        {
            int i = (Math.Clamp(y, 0, H - 1) * W + Math.Clamp(x, 0, W - 1)) * 3;
            return new(Light[i], Light[i + 1], Light[i + 2]);
        }

        public void Px(double x, double y, Rgb c, double a = 1)
        {
            int px = (int)Math.Floor(x), py = (int)Math.Floor(y);

            if (px < 0 || py < 0 || px >= W || py >= H || a <= 0)
                return;

            int i = (py * W + px) * 3;
            Light[i] += (float)((c.R - Light[i]) * a);
            Light[i + 1] += (float)((c.G - Light[i + 1]) * a);
            Light[i + 2] += (float)((c.B - Light[i + 2]) * a);
        }

        public void Add(double x, double y, Rgb c, double a = 1)
        {
            int px = (int)Math.Floor(x), py = (int)Math.Floor(y);

            if (px < 0 || py < 0 || px >= W || py >= H || a <= 0)
                return;

            int i = (py * W + px) * 3;
            Light[i] += (float)(c.R * a);
            Light[i + 1] += (float)(c.G * a);
            Light[i + 2] += (float)(c.B * a);
        }

        public void Rect(double x, double y, int w, int h, Rgb c, double a = 1)
        {
            for (int j = 0; j < h; j++)
                for (int i = 0; i < w; i++)
                    Px(x + i, y + j, c, a);
        }

        public void Disc(double cx, double cy, double r, Rgb c, double a = 1) => Disc(cx, cy, r, (_, _) => c, a);

        /// <param name="shade">The colour at a place in the disc, each way from -1 to 1.</param>
        public void Disc(double cx, double cy, double r, Func<double, double, Rgb> shade, double a = 1)
        {
            for (double y = Math.Floor(cy - r); y <= cy + r; y++)
                for (double x = Math.Floor(cx - r); x <= cx + r; x++)
                    if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r)
                        Px(x, y, shade((x - cx) / r, (y - cy) / r), a);
        }

        public void Glow(double cx, double cy, double r, Rgb c, double a = 1)
        {
            for (double y = Math.Floor(cy - r); y <= cy + r; y++)
                for (double x = Math.Floor(cx - r); x <= cx + r; x++)
                    if (Hypot(x - cx, y - cy) / r is < 1 and var d)
                        Add(x, y, c, a * (1 - d) * (1 - d));
        }

        public void Line(double x0, double y0, double x1, double y1, Rgb c, double a = 1)
        {
            int n = (int)Math.Max(1, Math.Ceiling(Math.Max(Math.Abs(x1 - x0), Math.Abs(y1 - y0))));

            for (int i = 0; i <= n; i++)
                Px(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c, a);
        }

        /// <summary>
        /// The part of the picture starting at (left, top), as screen colours. Dithering between a few
        /// steps of each colour is what makes it look like pixel art.
        /// </summary>
        public void CopyTo(int[] pixels, int w, int h, int left, int top, int levels)
        {
            double step = 255.0 / levels;

            for (int y = 0; y < h; y++)
                for (int x = 0; x < w; x++)
                {
                    int sx = Math.Clamp(x + left, 0, W - 1), sy = Math.Clamp(y + top, 0, H - 1), i = (sy * W + sx) * 3;
                    double dither = (Bayer[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
                    int Channel(float v) => Math.Min(255, (int)(Math.Floor(Math.Clamp(v, 0, 255) / step + dither) * step + 0.5));
                    pixels[y * w + x] = Channel(Light[i]) << 16 | Channel(Light[i + 1]) << 8 | Channel(Light[i + 2]);
                }
        }

        // ----- The sums -----

        public static double Clamp(double v, double low = 0, double high = 1) => v < low ? low : v > high ? high : v;

        public static double Smooth(double a, double b, double v)
        {
            v = Clamp((v - a) / (b - a));
            return v * v * (3 - 2 * v);
        }

        public static double Mix(double a, double b, double t) => a + (b - a) * t;

        public static Rgb Mix(Rgb a, Rgb b, double t) => new(a.R + (b.R - a.R) * t, a.G + (b.G - a.G) * t, a.B + (b.B - a.B) * t);

        public static double Mod(double a, double b) => (a % b + b) % b;

        public static double Hypot(double a, double b) => Math.Sqrt(a * a + b * b);

        /// <summary>The same number from 0 to 1 every time for the same pair.</summary>
        public static double Rand(double n, double m = 0)
        {
            unchecked
            {
                int h = ((int)Math.Floor(n) ^ (int)0x9E3779B9) * 374761393 + ((int)Math.Floor(m) + 1013) * 668265263;
                h = (h ^ (int)((uint)h >> 13)) * 1274126177;
                return (uint)(h ^ (int)((uint)h >> 16)) / 4294967296.0;
            }
        }

        public static double Noise(double x, double y = 0)
        {
            double i = Math.Floor(x), j = Math.Floor(y), u = x - i, v = y - j;
            u = u * u * (3 - 2 * u);
            v = v * v * (3 - 2 * v);
            double a = Rand(i, j), b = Rand(i + 1, j), c = Rand(i, j + 1), d = Rand(i + 1, j + 1);
            return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
        }

        /// <summary>Noise with finer noise on top: clouds, mist.</summary>
        public static double Fbm(double x, double y, int octaves)
        {
            double sum = 0, a = 0.5, most = 0;

            for (int k = 0; k < octaves; k++)
            {
                sum += a * Noise(x, y);
                most += a;
                a *= 0.5;
                x = x * 2 + 17.3;
                y = y * 2 + 9.1;
            }

            return sum / most;
        }
    }
}
