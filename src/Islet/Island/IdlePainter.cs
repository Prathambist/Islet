using static Islet.PixelCanvas;

namespace Islet
{
    /// <summary>
    /// What the idle island shows when it isn't showing the weather: a tiny island through its days, then
    /// one old tree through its years, and back. They change places at night, when both are dark, blue and
    /// moonlit: snow and mist come in, the sea turns into the valley, and the campfire becomes the lantern
    /// in the tree. It all follows from the time alone, so every view shows the same moment and a change
    /// can just as well pass while the island is showing something else.
    /// </summary>
    sealed class IdlePainter
    {
        const double Blend = 16;

        // Time slows down in the blend, so the night holds still
        const double Slow = 0.4;
        const double Midnight = 36, Midwinter = 3, YearQuarter = 15;

        // Ten days of 48 seconds are as long as eight years of 60, so the scenes take equal turns
        internal const double Turn = 480 + Blend - Blend * Slow;

        // Where the island and the tree stand, and where the island ends. The picture is a little wider than
        // what's shown, so they can be moved to the middle, or clear of the text at the right
        const int Focus = 156, IslandEnd = 199, Spare = 20;

        PixelCanvas canvas = new(232 + Spare, 42), other = new(232 + Spare, 42);

        /// <summary>Which scene it is at this moment, its time of day or season, and how far it has turned into the other.</summary>
        internal static (bool Tree, double Phase, double Turned) At(double t)
        {
            double into = Mod(t, Turn * 2);
            bool tree = into >= Turn;
            into -= tree ? Turn : 0;

            double late = into - (Turn - Blend);
            double sinceMiddle = late >= 0 ? (late - Blend / 2) * Slow : into + Blend / 2 * Slow;

            return (tree, tree ? Mod(Midwinter + sinceMiddle / YearQuarter, 4) : Mod(Midnight + sinceMiddle, 48), Math.Max(0, late / Blend));
        }

        /// <param name="clearLeft">Width of the text at the left, kept darker behind it; the same for the right.</param>
        public void Paint(int[] pixels, int w, int h, double t, double clearLeft = 0, double clearRight = 0)
        {
            int wide = Math.Max(232, w) + Spare, tall = Math.Max(42, h);

            if (canvas.W != wide || canvas.H != tall)
                (canvas, other) = (new(wide, tall), new(wide, tall));

            var (tree, phase, turned) = At(t);

            if (turned > 0)
                PaintBlend(t, (turned - 0.5) * Blend * Slow, tree ? 1 - turned : turned);
            else if (tree)
                SeasonsPainter.Draw(canvas, t, phase);
            else
                IsletPainter.Draw(canvas, t, phase);

            double start = clearRight > 0 ? IslandEnd - (w - clearRight) : Focus - w / 2.0;
            int left = (int)Math.Clamp(start, 0, wide - w), top = (tall - h) / 2;

            Shade(left, clearLeft, 1);
            Shade(left + w - 1, clearRight, -1);
            canvas.CopyTo(pixels, w, h, left, top, 42);
        }

        // Darkest at the edge, and gone a little past the end of the text
        void Shade(int edge, double length, int step)
        {
            for (int d = 0, x = edge; d < length * 1.5 && x >= 0 && x < canvas.W; d++, x += step)
            {
                float keep = (float)(1 - 0.4 * (1 - Smooth(length * 0.8, length * 1.5, d)));

                for (int i = x * 3; i < canvas.Light.Length; i += canvas.W * 3)
                {
                    canvas.Light[i] *= keep;
                    canvas.Light[i + 1] *= keep;
                    canvas.Light[i + 2] *= keep;
                }
            }
        }

        /// <param name="sinceMiddle">Scene seconds since midnight, or midwinter.</param>
        /// <param name="toTree">0 is all island, 1 all tree.</param>
        void PaintBlend(double t, double sinceMiddle, double toTree)
        {
            double hour = Midnight + sinceMiddle, season = Midwinter + sinceMiddle / YearQuarter;

            // One moon for both, gliding from the island's place to the tree's
            var (from, to) = (IsletPainter.Moon(hour), SeasonsPainter.Moon(season));
            double glide = Smooth(0.05, 0.8, toTree);
            var moon = (Mix(from.X, to.X, glide), Mix(from.Y, to.Y, glide));

            IsletPainter.Draw(canvas, t, hour, moon);
            SeasonsPainter.Draw(other, t, season, moon);

            double mist = Smooth(0, 0.3, toTree) * (1 - Smooth(0.72, 1, toTree));

            for (int y = 0; y < canvas.H; y++)
            {
                double low = Math.Exp(-Math.Pow((y - 27) / 11.0, 2));

                for (int x = 0; x < canvas.W; x++)
                {
                    // It closes in from the far sides, and the island and the tree change places last
                    double cloud = Fbm(x / 22.0 - t * 0.07, y / 7.0 + 11, 3);
                    double turn = 0.62 * (1 - Clamp(Math.Abs(x - Focus) / 150.0)) + 0.38 * cloud - (y < 24 ? 0.05 : 0);
                    double k = Smooth(turn - 0.16, turn + 0.16, toTree * 1.32 - 0.16);

                    int i = (y * canvas.W + x) * 3;

                    for (int c = i; c < i + 3; c++)
                        canvas.Light[c] += (float)((other.Light[c] - canvas.Light[c]) * k);

                    // The mist is thickest right where one is turning into the other
                    double thick = mist * (0.8 * 4 * k * (1 - k) * (0.35 + 0.65 * low) + 0.42 * low * Smooth(0.4, 0.7, cloud));
                    canvas.Px(x, y, Mix((Rgb)0x6F8FC4, (Rgb)0xB9CDF0, Smooth(0.35, 0.75, cloud) * (0.5 + 0.5 * low)), Math.Min(thick, 0.85));
                }
            }

            // The fire and the lantern are in the same place: the warm light never goes out
            canvas.Glow(138.5, 26, 12, 0xFF9038, 0.22 * mist);

            // The tree's own winter snow, falling early over the island
            SeasonsPainter.Snow(canvas, t, Smooth(0.02, 0.4, toTree) * (1 - Smooth(0.6, 1, toTree)));
        }
    }
}
