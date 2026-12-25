using Islet;

namespace Islet.Tests;

public class WeatherSceneTests
{
    static readonly DateTimeOffset Rise = new(2026, 6, 1, 6, 0, 0, TimeSpan.Zero);

    static WeatherService.Weather Of(int code, double wind = 10, double cloud = 0) =>
        new(17, code, wind, cloud, true, Rise, Rise.AddHours(12));

    static int[] Frame(WeatherService.Weather weather, double hour, double t = 1, int w = 96, int h = 40)
    {
        var px = new int[w * h];
        WeatherPainter.Paint(px, w, h, weather, Rise.Date.AddHours(hour), t, 40, 30);
        return px;
    }

    [Theory]
    [InlineData(12, 1, 0, 0.5)]
    [InlineData(6, 0.5, 1, 0)]
    [InlineData(18, 0.5, 1, 1)]
    [InlineData(0, 0, 0, 0.5)]
    [InlineData(23, 0, 0, 5 / 12.0)]
    public void The_sky_follows_sunrise_and_sunset(double hour, double light, double glow, double across)
    {
        var sky = WeatherPainter.Sky(Of(0), new DateTimeOffset(Rise.Date, TimeSpan.Zero).AddHours(hour));

        Assert.Equal(light, sky.Light, 3);
        Assert.Equal(glow, sky.Glow, 3);
        Assert.Equal(across, sky.Across, 3);
    }

    [Theory]
    [InlineData(true, 1)]
    [InlineData(false, 0)]
    public void Where_the_sun_does_not_rise_or_set_it_goes_by_day_or_night(bool day, double light) =>
        Assert.Equal(light, WeatherPainter.Sky(new(0, 0, IsDay: day, Sunrise: Rise, Sunset: Rise), Rise).Light);

    [Fact]
    public void Every_kind_of_weather_draws_at_any_size_and_moves()
    {
        foreach (int code in new[] { 0, 1, 2, 3, 45, 48, 51, 57, 61, 65, 71, 75, 77, 80, 82, 85, 86, 95, 99, 1234 })
            foreach (var (w, h) in new[] { (210, 38), (96, 40), (36, 12), (3, 2), (1, 1) })
                foreach (double wind in new[] { 0.0, 200 })
                    Frame(Of(code, wind, 100), 12, 987654.3, w, h);

        Assert.NotEqual(Frame(Of(63), 12, 1), Frame(Of(63), 12, 1.1));
        Assert.Equal(Frame(Of(63), 12, 1), Frame(Of(63), 12, 1));
    }
}
