"""Offline phone regressions. CI has Node for cross-checking the shared browser edition."""
from datetime import date, timedelta
from io import BytesIO
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import call, patch
import wave

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "phone"))
from dial import Line95, dial_date, play


class PhoneTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.phone = Line95()

    def test_only_real_six_digit_1995_dates(self):
        for code in ("1995-07-23", "72395", "000095", "022995", "133295", "073196",
                     "123195\n", "０７２３95", "abcd95"):
            with self.subTest(code=code), self.assertRaises(ValueError):
                dial_date(code)
        self.assertEqual(dial_date("010195"), date(1995, 1, 1))
        self.assertEqual(dial_date("123195"), date(1995, 12, 31))

    def test_score_order_and_voice(self):
        cues, lines = self.phone.bulletin(dial_date("072395"), "6158350")
        self.assertEqual(cues, [
            "hello", "w0", "m7", "d23", "year", "6158350", "temp", "28", "point", "1", "unit",
            "chart", "1995-07-17", "sports", "MON", "8", "PIT", "2", "SEA", "6", "TOR", "4", "bye"
        ])
        self.assertIn("The Rembrandts", lines[1])
        with wave.open(BytesIO(self.phone.audio(cues))) as wav:
            self.assertEqual((wav.getframerate(), wav.getnchannels(), wav.getsampwidth()), (11025, 1, 1))
            self.assertEqual(wav.getnframes(), sum(self.phone.table[k][1] for k in cues))
        with self.assertRaisesRegex(ValueError, "voice cue"):
            self.phone.audio(["no-such-cue"])

    def test_all_station_days_have_voice_fragments(self):
        self.assertGreaterEqual(len(self.phone.stations), 17)
        for station, row in self.phone.stations.items():
            for i in range(len(row["days"])):
                day = date(1995, 1, 1) + timedelta(days=i)
                cues, _ = self.phone.bulletin(day, station)
                for key in cues:
                    start, size = self.phone.table[key]
                    self.assertTrue(start >= 0 and size > 0 and start + size <= self.phone.length)

    @unittest.skipUnless(shutil.which("node"), "Optional browser parity check needs Node")
    def test_identical_browser_cues_and_wav(self):
        run = subprocess.run(["node", "--input-type=module", "-e", """
            import {readFileSync} from 'node:fs';
            import {season,bulletin,waveBuffer} from './web/studio/season.mjs';
            const load = path => JSON.parse(readFileSync('web/' + path));
            const cfg=load('studio/config.json'), desk=load(cfg.desk), games=load(cfg.scores);
            const all={};
            for(const [id, station] of Object.entries(desk.stations)){
              all[id]=season(desk,games,id).map(row=>bulletin(row,station.label,cfg.clubs).cues);
            }
            const file = readFileSync('web/'+cfg.voice+'.wav');
            const wav = file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength);
            const line = waveBuffer(all['6158350'][203],load(cfg.voice+'.json'),wav);
            console.log(JSON.stringify({all,sample:Buffer.from(line).toString('hex')}));
        """], cwd=ROOT, check=True, capture_output=True)
        reference = json.loads(run.stdout)
        for station, days in reference["all"].items():
            for i, expected in enumerate(days):
                day = date(1995, 1, 1) + timedelta(days=i)
                actual, _ = self.phone.bulletin(day, station)
                self.assertEqual(actual, expected, (station, day))
        self.assertEqual(self.phone.audio(reference["all"]["6158350"][203]),
                         bytes.fromhex(reference["sample"]))

    def test_memos_only_play_after_bulletin_and_only_for_matching_date(self):
        with tempfile.TemporaryDirectory() as directory, patch("dial.subprocess.run") as runner:
            root = Path(directory)
            memo = root / "1995-07-23.wav"
            memo.write_bytes(b"a local recording")
            play(b"first", dial_date("072295"), root)
            play(b"second", dial_date("072395"), root)
            self.assertEqual(runner.call_args_list, [
                call(["aplay", "-q"], input=b"first", check=True),
                call(["aplay", "-q"], input=b"second", check=True),
                call(["aplay", "-q", str(memo.resolve())], check=True)
            ])

    def test_cli_offline_render_and_existing_file_guard(self):
        with tempfile.TemporaryDirectory() as directory:
            out = Path(directory) / "July23.wav"
            cmd = [sys.executable, str(ROOT / "phone/dial.py"), "--station", "8202250",
                   "072395", "--out", str(out)]
            result = subprocess.run(cmd, cwd=directory, capture_output=True, check=True)
            self.assertIn(b"Halifax Stanfield", result.stdout)
            self.assertTrue(out.read_bytes().startswith(b"RIFF"))
            again = subprocess.run(cmd, cwd=directory, capture_output=True)
            self.assertNotEqual(again.returncode, 0)
            self.assertNotIn(b"Traceback", again.stderr)
