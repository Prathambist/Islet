using Islet;

namespace Islet.Tests;

public class IdlePainterTests
{
    const double Stay = IdlePainter.Turn - 16;

    static int[] Frame(double t, int w = 233, int h = 43)
    {
        var px = new int[w * h];
        new IdlePainter().Paint(px, w, h, t);
        return px;
    }

    // How different two frames are, 0 to 255 a channel
    static double Change(int[] a, int[] b) => a.Zip(b, (p, q) =>
        (Math.Abs((p >> 16 & 255) - (q >> 16 & 255)) + Math.Abs((p >> 8 & 255) - (q >> 8 & 255)) + Math.Abs((p & 255) - (q & 255))) / 3.0).Average();

    [Fact]
    public void The_scenes_take_turns()
    {
        Assert.Equal((false, 0), (IdlePainter.At(100).Tree, IdlePainter.At(100).Turned));
        Assert.Equal((true, 0), (IdlePainter.At(IdlePainter.Turn + 100).Tree, IdlePainter.At(IdlePainter.Turn + 100).Turned));
        Assert.Equal(0.5, IdlePainter.At(Stay + 8).Turned, 6);
        Assert.Equal(IdlePainter.At(100).Phase, IdlePainter.At(100 + 4 * IdlePainter.Turn).Phase, 6);
    }

    [Fact]
    public void They_change_places_at_midnight_and_midwinter()
    {
        Assert.Equal(36, IdlePainter.At(Stay + 8).Phase, 6);
        Assert.Equal(3, IdlePainter.At(IdlePainter.Turn + Stay + 8).Phase, 6);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(1)]
    public void Nothing_jumps_where_a_blend_starts_or_ends(int turn)
    {
        foreach (double seam in new[] { Stay, IdlePainter.Turn })
        {
            double at = turn * IdlePainter.Turn + seam;
            double usual = Change(Frame(at - 0.3), Frame(at - 0.2)), across = Change(Frame(at - 0.05), Frame(at + 0.05));

            Assert.InRange(across, 0, usual * 2 + 1);
        }
    }

    [Fact]
    public void It_draws_at_any_size_and_moves()
    {
        foreach (double t in new[] { 0, 100, Stay + 8, IdlePainter.Turn + 200, 9876543.2 })
            foreach (var (w, h) in new[] { (210, 38), (43, 43), (72, 30), (64, 24), (314, 57), (3, 2), (1, 1) })
                Frame(t, w, h);

        Assert.NotEqual(Frame(100), Frame(101));
        Assert.Equal(Frame(100), Frame(100));
    }
}
