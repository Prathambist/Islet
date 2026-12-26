using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Windows;
using System.Windows.Interop;
using System.Windows.Media;
using System.Windows.Threading;
using Windows.Media;

namespace Islet
{
    public partial class MainWindow
    {
        static PerformanceProfile Profile => PerformanceProfile.For(Settings.Performance);

        // Shown instead of moving bars in Low mode
        static readonly double[] StillBars = { 0.25, 0.55, 0.8, 0.45, 0.7, 0.35, 0.2 };

        readonly DispatcherTimer trimTimer = new() { Interval = TimeSpan.FromSeconds(20) };

        bool barsStill;

        void ApplyPerformance()
        {
            var profile = Profile;

            RenderOptions.ProcessRenderMode = profile.GraphicsCard ? RenderMode.Default : RenderMode.SoftwareOnly;

            // Low has no full-screen player or screensaver; one open when it's chosen closes
            bool low = Settings.Performance == PerformanceMode.Low;
            FullScreenButton.Visibility = low ? Visibility.Collapsed : Visibility.Visible;

            if (low)
                screensaver?.Dismiss();
            hoverTimer.Interval = TimeSpan.FromMilliseconds(profile.HoverDelayMs);
            collapseTimer.Interval = TimeSpan.FromMilliseconds(profile.CollapseDelayMs);
            visualizer.MinInterval = TimeSpan.FromMilliseconds(profile.AudioIntervalMs);
            barsStill = false;

            if (!profile.Marquee)
                StopTitleMarquee();
            else if (surface == Surface.ExpandedMusic)
                StartTitleMarquee();

            if (lyrics == null && track != null && profile.Lyrics != LyricsStyle.None)
                _ = LoadLyricsAsync(trackKey, track);

            ResetLyric();
            ScheduleMemoryTrim();
            SyncAlert();
            RefreshTimerFaces();
        }

        // The analysis only runs while something on screen uses it
        void SyncVisualizer(Surface shown)
        {
            bool barsShown = shown is Surface.CompactMusic or Surface.SmallMusic or Surface.ExpandedMusic or Surface.Peek or Surface.DockedMusic;
            visualizer.SetActive(Settings.RealAudioVisualizer && Profile.RealAudio && playing && barsShown);
        }

        bool ApplyStillBars()
        {
            if (barsStill)
                return false;

            barsStill = true;

            for (int i = 0; i < barLevels.Length; i++)
            {
                double level = StillBars[i % StillBars.Length];
                barLevels[i] = level;
                SetBarHeights(i, level, hiddenToo: true);
            }

            return false;
        }

        // Only the view on screen: resizing hidden bars lays them out all the same, for nothing
        void SetBarHeights(int i, double level, bool hiddenToo = false)
        {
            Set(compactMusicPanel, compactBars, 3 + level * 17);
            Set(smallMusicPanel, smallBars, 2 + level * 13);
            Set(tinyMusicPanel, tinyBars, 1.5 + level * 9);
            Set(miniMusicPanel, miniBars, 2 + level * 11);
            Set(expandedMusicPanel, expandedBars, 3.5 + level * 22);
            Set(peekMusicPanel, peekBars, 3 + level * 17);
            Set(dockedMusicPanel, dockedBars, 2.5 + level * 14);

            void Set(Panel panel, System.Windows.Shapes.Rectangle[] bars, double height)
            {
                if (i < bars.Length && (hiddenToo || panel.Element.Visibility == Visibility.Visible))
                    bars[i].Height = height;
            }
        }

        // ================= Memory =================

        [DllImport("kernel32.dll")]
        static extern bool SetProcessWorkingSetSize(IntPtr process, nint min, nint max);

        bool bigWindowClosed;

        void ScheduleMemoryTrim()
        {
            trimTimer.Stop();

            if (Profile.TrimMemory || bigWindowClosed)
                trimTimer.Start();
        }

        // A full-screen view or Settings leaves far more behind than the island itself uses, so that's
        // handed back in every mode
        void TrimAfterBigWindow()
        {
            bigWindowClosed = true;
            ScheduleMemoryTrim();
        }

        // Hands back what opening the card or changing songs used; the next hover reloads it
        void TrimMemory()
        {
            trimTimer.Stop();

            if (!Profile.TrimMemory && !bigWindowClosed || surface is Surface.ExpandedMusic or Surface.ExpandedAmbient)
                return;

            // Another is open: its closing starts the wait again
            if (screensaver != null || wrapped != null || settingsWindow != null)
                return;

            // Never in the way of someone about to use the island
            if (hovering)
            {
                trimTimer.Start();
                return;
            }

            bigWindowClosed = false;

            Task.Run(() =>
            {
                // Aggressive also gives the emptied memory back to Windows. It holds everything up while it
                // works, but there's so little to go through that it's over within a frame or two
                GC.Collect(2, GCCollectionMode.Aggressive, blocking: true, compacting: true);
                SetProcessWorkingSetSize(Process.GetCurrentProcess().Handle, -1, -1);
            });
        }

        // ================= Song change flair =================

        void PlaySongFlair()
        {
            if (!Profile.SongFlair)
                return;

            artPop.Snap(0.84);
            artPop.Target = 1;
            peekLift.Snap(10);
            peekLift.Target = 0;
        }

        void ApplyFlair()
        {
            AlbumArtPop.ScaleX = AlbumArtPop.ScaleY = artPop.Value;
            PeekArtPop.ScaleX = PeekArtPop.ScaleY = artPop.Value;
            PeekTextShift.Y = peekLift.Value;
            PeekText.Opacity = Math.Clamp(1 - peekLift.Value / 10, 0, 1);

            double open = openRows.Value;
            HeaderShift.Y = 5 * open;
            LyricStageShift.Y = 10 * open;
            ProgressShift.Y = 14 * open;
            ControlsShift.Y = 18 * open;
        }

        // ================= Shuffle / repeat =================

        static readonly Brush ModeOn = Brushes.White;
        static readonly Brush ModeOff = FrozenBrush(0x80, 0x80, 0x80);

        void UpdatePlaybackModes(TrackInfo info)
        {
            ShuffleButton.IsEnabled = info.CanShuffle;
            ShuffleButton.Opacity = info.CanShuffle ? 1 : 0.3;
            ShuffleButton.Foreground = info.Shuffle == true ? ModeOn : ModeOff;
            ShuffleDot.Visibility = info.Shuffle == true ? Visibility.Visible : Visibility.Hidden;

            var repeat = info.Repeat ?? MediaPlaybackAutoRepeatMode.None;

            RepeatButton.IsEnabled = info.CanRepeat;
            RepeatButton.Opacity = info.CanRepeat ? 1 : 0.3;
            RepeatButton.Foreground = repeat == MediaPlaybackAutoRepeatMode.None ? ModeOff : ModeOn;
            RepeatButton.Content = repeat == MediaPlaybackAutoRepeatMode.Track ? "" : "";
            RepeatDot.Visibility = repeat == MediaPlaybackAutoRepeatMode.None ? Visibility.Hidden : Visibility.Visible;
        }

        async void Shuffle_Click(object sender, RoutedEventArgs e)
        {
            if (track == null)
                return;

            await media.SetShuffleAsync(track.Shuffle != true);
            QueueTrackUpdate();
        }

        async void Repeat_Click(object sender, RoutedEventArgs e)
        {
            if (track == null)
                return;

            await media.SetRepeatAsync(MediaController.RepeatAfter(track.Repeat));
            QueueTrackUpdate();
        }
    }
}
