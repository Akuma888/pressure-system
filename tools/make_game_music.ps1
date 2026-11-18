# Original chiptunes for Pressure System (all written for the game, synthesized here):
#   music_day.m4a    "Bayside Breeze"     120 BPM, C major, bright, plays after music.m4a in the daytime
#   music_night.m4a  "Porchlight Lullaby"  84 BPM, F major, soft, after dark
#   music_storm.m4a  "Low Pressure"       156 BPM, E minor, tense, during protests, twisters and real rain
# Output goes to assets\. The game switches between them automatically.
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$base = Split-Path $PSScriptRoot
$assets = Join-Path $base 'assets'
$tmp = Join-Path $env:TEMP 'ps_music'
New-Item -ItemType Directory -Force $tmp | Out-Null

$src = @'
using System;
using System.IO;

public static class GameChip
{
    const int SR = 22050;
    static Random rng = new Random(2026);
    static double Hz(int midi) { return 440.0 * Math.Pow(2, (midi - 69) / 12.0); }

    static void Square(float[] b, double t0, double dur, int midi, double vel, double duty, double vib)
    {
        double f = Hz(midi); int s0 = (int)(t0 * SR); int n = (int)(dur * SR); double ph = 0;
        for (int i = 0; i < n && s0 + i < b.Length; i++)
        {
            double t = (double)i / SR;
            ph += f * (1 + vib * Math.Sin(2 * Math.PI * 6 * t) * Math.Min(1, t / 0.15)) / SR;
            double env = (0.7 + 0.3 * Math.Exp(-t / 0.08)) * Math.Min(1, (n - i) / (0.008 * SR)) * Math.Min(1, i / (0.002 * SR));
            b[s0 + i] += (float)(vel * env * ((ph % 1.0) < duty ? 1 : -1));
        }
    }

    static void Tri(float[] b, double t0, double dur, int midi, double vel)
    {
        double f = Hz(midi); int s0 = (int)(t0 * SR); int n = (int)(dur * SR);
        for (int i = 0; i < n && s0 + i < b.Length; i++)
        {
            double ph = (f * i / SR) % 1.0;
            double v = ph < 0.5 ? 4 * ph - 1 : 3 - 4 * ph;
            v = Math.Round(v * 8) / 8;
            b[s0 + i] += (float)(vel * v * Math.Min(1, (n - i) / (0.004 * SR)));
        }
    }

    static void Drum(float[] b, double t0, string kind, double vel)
    {
        int s0 = (int)(t0 * SR); double len = kind == "hat" ? 0.03 : kind == "snare" ? 0.12 : kind == "shaker" ? 0.06 : 0.14; int n = (int)(len * SR);
        double hold = 0; int every = kind == "snare" ? 3 : kind == "shaker" ? 2 : 1; double ph = 0;
        for (int i = 0; i < n && s0 + i < b.Length; i++)
        {
            double t = (double)i / SR;
            double env = kind == "shaker" ? Math.Sin(Math.PI * t / len) : Math.Exp(-t / (len / 3));
            double v;
            if (kind == "kick") { ph += 2 * Math.PI * (55 + 140 * Math.Exp(-t / 0.02)) / SR; v = Math.Sin(ph) > 0 ? 1 : -1; }
            else { if (i % every == 0) hold = rng.NextDouble() * 2 - 1; v = hold; }
            b[s0 + i] += (float)(vel * env * v);
        }
    }

    static void Write(string path, float[] buf, double gain)
    {
        using (var w = new BinaryWriter(new FileStream(path, FileMode.Create)))
        {
            int dataLen = buf.Length * 2;
            w.Write("RIFF".ToCharArray()); w.Write(36 + dataLen); w.Write("WAVE".ToCharArray());
            w.Write("fmt ".ToCharArray()); w.Write(16); w.Write((short)1); w.Write((short)1);
            w.Write(SR); w.Write(SR * 2); w.Write((short)2); w.Write((short)16);
            w.Write("data".ToCharArray()); w.Write(dataLen);
            foreach (float v in buf) w.Write((short)Math.Round(Math.Max(-1, Math.Min(1, v * gain)) * 32767 * 0.9));
        }
    }

    // Plays one melody bar (8 eighths); a note holds through following rests (up to 3 eighths)
    static void Melody(float[] buf, double t, double eighth, int[] mel, double vel, double duty, double vib, int shift)
    {
        for (int e = 0; e < 8; e++)
        {
            if (mel[e] <= 0) continue;
            int len = 1; while (e + len < 8 && mel[e + len] == 0 && len < 3) len++;
            Square(buf, t + e * eighth, len * eighth * 0.9, mel[e] + shift, vel, duty, vib);
        }
    }

    // "Bayside Breeze": sunny, bouncy, C - Am - F - G, then a lift to F - G - Em - Am
    public static void Day(string path)
    {
        double beat = 60.0 / 120, eighth = beat / 2, bar = 4 * beat;
        int[][] A1 = { new[] { 72, 76, 79, 76, 77, 76, 74, 72 }, new[] { 69, 72, 76, 72, 74, 0, 72, 0 },
                       new[] { 77, 0, 76, 74, 72, 74, 76, 77 }, new[] { 79, 0, 74, 0, 71, 74, 79, 0 } };
        int[][] A2 = { new[] { 72, 76, 79, 84, 83, 79, 76, 79 }, new[] { 81, 0, 79, 76, 72, 0, 76, 0 },
                       new[] { 77, 81, 84, 81, 79, 77, 76, 74 }, new[] { 74, 0, 79, 0, 72, 0, 0, 0 } };
        int[][] B = { new[] { 77, 0, 81, 0, 84, 81, 77, 81 }, new[] { 79, 0, 83, 0, 86, 83, 79, 74 },
                      new[] { 76, 79, 83, 79, 76, 0, 74, 76 }, new[] { 72, 0, 76, 0, 81, 79, 76, 72 },
                      new[] { 77, 76, 77, 81, 79, 77, 76, 74 }, new[] { 74, 76, 79, 83, 86, 0, 83, 79 },
                      new[] { 84, 0, 79, 0, 76, 79, 84, 0 }, new[] { 84, 0, 0, 0, 72, 0, 0, 0 } };
        int[][] form = new int[24][];
        for (int i = 0; i < 4; i++) { form[i] = A1[i]; form[4 + i] = A2[i]; form[16 + i] = A1[i]; form[20 + i] = A2[i]; }
        for (int i = 0; i < 8; i++) form[8 + i] = B[i];
        int[] rootsA = { 48, 45, 41, 43 }, rootsB = { 41, 43, 40, 45, 41, 43, 48, 48 };
        var buf = new float[(int)((24 * bar + 0.5) * SR)];
        for (int k = 0; k < 24; k++)
        {
            double t = k * bar;
            bool inB = k >= 8 && k < 16;
            int root = inB ? rootsB[k - 8] : rootsA[k % 4];
            Melody(buf, t, eighth, form[k], 0.2, 0.25, 0.004, 0);
            if (k >= 16) Melody(buf, t + eighth / 2, eighth, form[k], 0.06, 0.5, 0, -12);   // echo on the last pass
            // Bouncy bass: root, fifth, octave, fifth
            int[] walk = { 0, 7, 12, 7 };
            for (int q = 0; q < 4; q++) { Tri(buf, t + q * beat, eighth * 0.9, root + walk[q], 0.3); Tri(buf, t + q * beat + eighth, eighth * 0.5, root + walk[q], 0.18); }
            // Off-beat chord stabs, like a ukulele strum
            bool minor = root == 45 || root == 40;
            int[] chord = { root + 24, root + 24 + (minor ? 3 : 4), root + 31 };
            for (int q = 0; q < 4; q++) foreach (int c in chord) Square(buf, t + q * beat + eighth, eighth * 0.4, c, 0.035, 0.125, 0);
            for (int q = 0; q < 4; q++) { Drum(buf, t + q * beat, q % 2 == 0 ? "kick" : "snare", q % 2 == 0 ? 0.3 : 0.15); Drum(buf, t + q * beat + eighth, "hat", 0.05); }
        }
        Write(path, buf, 1.6);
    }

    // "Porchlight Lullaby": slow and soft, F - Dm - Bb - C, gentle arpeggios and a shaker
    public static void Night(string path)
    {
        double beat = 60.0 / 84, eighth = beat / 2, bar = 4 * beat;
        int[][] M = { new[] { 77, 0, 0, 76, 74, 0, 72, 0 }, new[] { 74, 0, 0, 72, 69, 0, 0, 0 },
                      new[] { 70, 0, 74, 0, 77, 0, 74, 0 }, new[] { 72, 0, 0, 0, 76, 0, 0, 0 },
                      new[] { 77, 0, 81, 0, 79, 77, 76, 0 }, new[] { 74, 0, 77, 0, 81, 0, 0, 0 },
                      new[] { 82, 0, 81, 0, 79, 0, 77, 74 }, new[] { 77, 0, 0, 0, 0, 0, 0, 0 } };
        int[] roots = { 41, 38, 34, 36 };
        int[][] chords = { new[] { 65, 69, 72, 77 }, new[] { 62, 65, 69, 74 }, new[] { 58, 62, 65, 70 }, new[] { 60, 64, 67, 72 } };
        var buf = new float[(int)((16 * bar + 1.5) * SR)];
        for (int k = 0; k < 16; k++)
        {
            double t = k * bar;
            int c = k % 4;
            Melody(buf, t, eighth, M[k % 8], k < 8 ? 0.13 : 0.11, 0.5, 0.006, k < 8 ? 0 : 12);
            if (k >= 8) Melody(buf, t + eighth, eighth, M[k % 8], 0.04, 0.5, 0, 0);   // soft echo
            Tri(buf, t, beat * 1.9, roots[c], 0.3); Tri(buf, t + 2 * beat, beat * 1.9, roots[c] + 7, 0.24);
            for (int e = 0; e < 8; e++) Square(buf, t + e * eighth, eighth * 0.8, chords[c][new[] { 0, 1, 2, 3, 2, 1, 2, 1 }[e]], 0.03, 0.5, 0);
            for (int q = 0; q < 4; q++) Drum(buf, t + q * beat + eighth, "shaker", 0.035);
        }
        Write(path, buf, 1.7);
    }

    // "Low Pressure": fast and tense, E minor riff over Em - C - D - B, driving sixteenth bass
    public static void Storm(string path)
    {
        double beat = 60.0 / 156, eighth = beat / 2, sixteenth = beat / 4, bar = 4 * beat;
        int[][] A = { new[] { 76, 0, 76, 79, 76, 74, 71, 0 }, new[] { 72, 0, 72, 76, 72, 71, 67, 0 },
                      new[] { 74, 0, 74, 78, 74, 72, 69, 0 }, new[] { 71, 75, 78, 75, 83, 0, 78, 0 } };
        int[][] B = { new[] { 76, 79, 83, 79, 88, 0, 83, 79 }, new[] { 84, 0, 83, 79, 76, 0, 72, 0 },
                      new[] { 86, 0, 84, 83, 81, 78, 74, 0 }, new[] { 83, 0, 0, 78, 75, 0, 71, 0 } };
        int[] roots = { 40, 36, 38, 35 };
        int bars = 32;
        var buf = new float[(int)((bars * bar + 0.5) * SR)];
        for (int k = 0; k < bars; k++)
        {
            double t = k * bar;
            int sec = (k / 4) % 4;   // A A B B, twice
            int[] mel = sec < 2 ? A[k % 4] : B[k % 4];
            bool intro = k < 4;
            if (!intro) Melody(buf, t, eighth, mel, 0.18, 0.25, 0, 0);
            if (sec >= 2) Melody(buf, t, eighth, mel, 0.06, 0.5, 0, -12);
            int root = roots[k % 4];
            for (int s = 0; s < 16; s++) Tri(buf, t + s * sixteenth, sixteenth * 0.8, root + (s % 4 == 2 ? 12 : 0), 0.3);
            // A warbling "siren" pad on the long notes of each phrase
            if (k % 4 == 3) Square(buf, t + 2 * beat, 2 * beat, root + 31, 0.04, 0.5, 0.03);
            for (int q = 0; q < 4; q++)
            {
                Drum(buf, t + q * beat, "kick", 0.32);
                if (q % 2 == 1) Drum(buf, t + q * beat, "snare", 0.2);
                if (k % 8 == 7 && q == 3) for (int r = 1; r < 4; r++) Drum(buf, t + q * beat + r * sixteenth, "snare", 0.14);   // fill
            }
            for (int s = 0; s < 16; s++) Drum(buf, t + s * sixteenth, "hat", s % 2 == 0 ? 0.05 : 0.03);
        }
        Write(path, buf, 1.5);
    }
}
'@
Add-Type -TypeDefinition $src -Language CSharp
[GameChip]::Day((Join-Path $tmp 'music_day.wav'))
[GameChip]::Night((Join-Path $tmp 'music_night.wav'))
[GameChip]::Storm((Join-Path $tmp 'music_storm.wav'))

# Convert to AAC .m4a with the encoder built into Windows
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
$null = [Windows.Storage.StorageFolder, Windows.Storage, ContentType = WindowsRuntime]
$null = [Windows.Media.Transcoding.MediaTranscoder, Windows.Media.Transcoding, ContentType = WindowsRuntime]
$null = [Windows.Media.MediaProperties.MediaEncodingProfile, Windows.Media.MediaProperties, ContentType = WindowsRuntime]
$asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 }
function Await($op, [Type]$result) {
    $m = $asTask | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' }
    $t = $m.MakeGenericMethod($result).Invoke($null, @($op)); $t.Wait(-1) | Out-Null; $t.Result
}
function AwaitAction($op) {
    $m = $asTask | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncActionWithProgress`1' }
    $t = $m.MakeGenericMethod([double]).Invoke($null, @($op)); $t.Wait(-1) | Out-Null
}
$outFolder = Await ([Windows.Storage.StorageFolder]::GetFolderFromPathAsync($assets)) ([Windows.Storage.StorageFolder])
foreach ($n in 'music_day', 'music_night', 'music_storm') {
    $in = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync((Join-Path $tmp "$n.wav"))) ([Windows.Storage.StorageFile])
    $out = Await ($outFolder.CreateFileAsync("$n.m4a", [Windows.Storage.CreationCollisionOption]::ReplaceExisting)) ([Windows.Storage.StorageFile])
    $p = [Windows.Media.MediaProperties.MediaEncodingProfile]::CreateM4a([Windows.Media.MediaProperties.AudioEncodingQuality]::Medium)
    $p.Audio = [Windows.Media.MediaProperties.AudioEncodingProperties]::CreateAac(44100, 1, 96000)
    $tc = New-Object Windows.Media.Transcoding.MediaTranscoder
    $prep = Await ($tc.PrepareFileTranscodeAsync($in, $out, $p)) ([Windows.Media.Transcoding.PrepareTranscodeResult])
    if (-not $prep.CanTranscode) { throw "can't transcode $n ($($prep.FailureReason))" }
    AwaitAction ($prep.TranscodeAsync())
    "{0}.m4a {1:N0} KB" -f $n, ((Get-Item (Join-Path $assets "$n.m4a")).Length / 1KB)
}
