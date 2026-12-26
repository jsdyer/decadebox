#!/usr/bin/env python3
"""Dial a Day on a laptop or Raspberry Pi, using Decade Box's offline 1995 edition."""
import argparse
from datetime import date
import json
from pathlib import Path
import re
import shutil
import struct
import subprocess
import sys

WEB = Path(__file__).resolve().parents[1] / "web"


def dial_date(code):
    if re.fullmatch("[0-9]{4}95", code):
        try:
            return date(1995, int(code[:2]), int(code[2:4]))
        except ValueError:
            pass
    raise ValueError("Dial a real date in 1995 using MMDD95. Try 072395 for July 23.")


class Line95:
    """Read the same local configuration, fixed editions and voice bank as the web page."""

    def __init__(self, web=WEB):
        def load(name):
            return json.loads((web / name).read_text(encoding="utf-8"))

        self.config = load("studio/config.json")
        self.desk = load(self.config["desk"])
        self.book = load(self.config["scores"])
        self.stations = self.desk["stations"]
        self.scores = {}
        for game, (away, away_runs, home_runs, _) in self.book["games"].items():
            self.scores.setdefault(game[7:11], []).append(
                (away, str(away_runs), game[:3], str(home_runs)))
        voice = self.config["voice"]
        segments = load(voice + ".json")
        self.table = segments["cues"]
        self.wav = (web / (voice + ".wav")).read_bytes()
        if (self.wav[:4] != b"RIFF" or self.wav[8:16] != b"WAVEfmt " or
                self.wav[36:40] != b"data" or
                struct.unpack_from("<HHI", self.wav, 20) != (1, 1, segments["rate"]) or
                struct.unpack_from("<H", self.wav, 34)[0] != 8):
            raise ValueError("Expected the mono 8-bit Line 95 voice bank.")
        self.length = struct.unpack_from("<I", self.wav, 40)[0]
        if self.length + 44 > len(self.wav):
            raise ValueError("Truncated voice bank.")

    def bulletin(self, day, station):
        """Keep the order in web/studio/season.mjs, including multiple games per date."""
        place = self.stations[station]
        high = place["days"][day.timetuple().tm_yday - 1][0]
        issue, title, artist, _ = next(row for row in reversed(self.desk["charts"])
                                       if row[0] <= day.isoformat())
        games = self.scores.get(day.strftime("%m%d"), [])
        cues = ["hello", f"w{day.isoweekday() % 7}", f"m{day.month}", f"d{day.day}",
                "year", station]
        if high is None:
            cues.append("missing")
            weather = "Daily high unavailable."
        else:
            whole, fraction = f"{abs(high):.1f}".split(".")
            cues.append("temp")
            if high < 0:
                cues.append("cold")
            cues.extend([whole, "point", fraction, "unit"])
            weather = f"High of {high:.1f}°C."
        cues.extend(["chart", issue, "sports" if games else "rest"])
        lines = [day.isoformat() + " · " + place["label"] + " · " + weather,
                 f"RPM number one · “{title}” by {artist} (issue {issue})"]
        clubs = self.config["clubs"]
        for away, a, home, h in games:
            cues.extend([away, a, home, h])
            lines.append(f"{clubs[away]} {a} · {clubs[home]} {h}")
        if not games:
            lines.append("No Blue Jays or Expos game today.")
        cues.append("bye")
        return cues, lines

    def audio(self, cues):
        # Match the browser's byte offsets and even RIFF padding, including odd lengths.
        out = bytearray(self.wav[:44])
        for key in cues:
            start, size = self.table.get(key, (-1, 0))
            if start < 0 or size <= 0 or start + size > self.length:
                raise ValueError(f"Invalid or missing voice cue {key!r}. Check the edition.")
            out.extend(self.wav[44 + start:44 + start + size])
        struct.pack_into("<I", out, 40, len(out) - 44)
        if len(out) % 2:
            out.append(0)
        struct.pack_into("<I", out, 4, len(out) - 8)
        return bytes(out)


def play(audio, day, memos):
    """Play an optional personal recording separately. It never enters the export."""
    subprocess.run(["aplay", "-q"], input=audio, check=True)
    if memos:
        memo = memos / (day.isoformat() + ".wav")
        if memo.is_file():
            print(f"Playing the local recording for {day}.", flush=True)
            subprocess.run(["aplay", "-q", str(memo.resolve())], check=True)


def keypad():
    """Read a six-key sequence from a keyboard-style USB adapter on a Linux terminal."""
    import termios
    import tty
    fd = sys.stdin.fileno()
    state = termios.tcgetattr(fd)
    try:
        tty.setcbreak(fd)
        digits = ""
        print("Dial MMDD95 · * clears · q ends", flush=True)
        while len(digits) < 6:
            key = sys.stdin.read(1)
            if key in ("", "q", "Q", "\x04"):
                raise EOFError
            if "0" <= key <= "9":
                digits += key
            elif key == "*":
                digits = ""
            elif key in ("\b", "\x7f"):
                digits = digits[:-1]
            print("\r" + digits.ljust(6, "·"), end="", flush=True)
        print()
        return digits
    finally:
        termios.tcsetattr(fd, termios.TCSADRAIN, state)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("code", nargs="?", help="Six digits, MMDD95. Omit for repeated calls.")
    parser.add_argument("--station", help="Seven-character station ID. Default from studio/config.json.")
    parser.add_argument("--list", action="store_true", help="List station IDs and exit.")
    parser.add_argument("--out", type=Path, help="Create a new WAV of the bulletin only, without playback.")
    parser.add_argument("--memos", type=Path, help="Play a local YYYY-MM-DD.wav after the bulletin.")
    parser.add_argument("--auto", action="store_true", help="Dial after six digits on a Linux terminal.")
    args = parser.parse_args()
    state = Line95()
    print(f'Stations and charts {state.desk["retrieved"]} · Baseball {state.book["retrieved"]}')
    if args.list:
        for code, station in sorted(state.stations.items(), key=lambda item: item[1]["label"]):
            print(f'{code}  {station["label"]}, {station["province"]}')
        return
    station = args.station or state.config["station"]
    if station not in state.stations:
        parser.error("Unknown station. Run with --list to see available IDs.")
    if args.out and (args.code is None or args.memos):
        parser.error("--out requires a single date code and cannot include private memos.")
    if args.auto and (args.code is not None or not sys.stdin.isatty() or not sys.platform.startswith("linux")):
        parser.error("--auto requires an interactive Linux terminal with no date argument.")
    if args.memos and not args.memos.is_dir():
        parser.error("The --memos folder must already exist.")
    if args.code is not None:
        dial_date(args.code)
    if not args.out and not shutil.which("aplay"):
        parser.error("Playback needs aplay. Try 072395 --out july23.wav to save a bulletin instead.")
    print(state.book["notice"])
    while True:
        if args.code is None:
            code = keypad() if args.auto else input("Dial MMDD95 (q to quit) > ").strip()
            if code.lower() == "q":
                return
        else:
            code = args.code
        try:
            day = dial_date(code)
        except ValueError as error:
            print(error, file=sys.stderr)
            continue
        cues, lines = state.bulletin(day, station)
        print(*lines, sep="\n", flush=True)
        audio = state.audio(cues)
        if args.out:
            with args.out.open("xb") as output:
                output.write(audio)
            print(f"Saved {args.out}")
        else:
            play(audio, day, args.memos)
        if args.code is not None:
            return


if __name__ == "__main__":
    try:
        main()
    except (KeyboardInterrupt, EOFError):
        print()
    except (OSError, ValueError, KeyError, subprocess.CalledProcessError) as exc:
        sys.exit(f"Dial a Day could not finish. {exc}")
