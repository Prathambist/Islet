using System.Windows;
using Islet;

namespace Islet.Tests;

public class FullScreenLyricsTests
{
    [Fact]
    public void Moving_on_to_the_next_line_does_not_fail()
    {
        Exception? failure = null;

        // WPF drawing needs an STA thread
        var thread = new Thread(() =>
        {
            var before = AppSettings.Current.Performance;

            try
            {
                // Lines are only lit word by word in High
                AppSettings.Current.Performance = PerformanceMode.High;

                var lines = Enumerable.Range(0, 4)
                    .Select(i => new LyricsService.Line(TimeSpan.FromSeconds(10 * i), "line number " + i)).ToList();
                double at = 5;

                var screen = new AlbumScreensaver(
                    () => new NowPlaying(new TrackInfo("Song", "Artist", "", false, null, TimeSpan.FromSeconds(at),
                        TimeSpan.FromSeconds(60), DateTimeOffset.Now, MediaSource.Spotify, "Spotify", "Spotify"), null, lines),
                    new Rect(0, 0, 100, 40));

                // On to the next line, back to an earlier one, and to the last
                foreach (double position in new[] { 5.0, 15, 25, 2, 35 })
                {
                    at = position;
                    screen.PrepareLayout();
                    screen.Step(0.016);
                }
            }
            catch (Exception ex)
            {
                failure = ex;
            }
            finally
            {
                AppSettings.Current.Performance = before;
            }
        });

        thread.SetApartmentState(ApartmentState.STA);
        thread.Start();
        thread.Join();

        Assert.Null(failure);
    }
}
