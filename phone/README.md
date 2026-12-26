# Dial a Day · Offline telephone player

By Jeffrey Dyer · [Try the browser version](https://coolcode.ca/decadebox/dial-a-day/)

Dial **072395** for July 23, 1995. At the Toronto station the high was 28.1°C. The Rembrandts topped the latest RPM chart. The Expos beat Pittsburgh 8–2 and the Blue Jays lost to Seattle 6–4. The player reads the story in a synthetic voice. It uses the same recorded phrases and source editions as the web page.

## Make your first recording

Use Python 3.9 or later. Run these commands on a laptop or Raspberry Pi. Keep the whole checkout together so the player can read the bundled data and voice bank.

```sh
git clone --depth 1 https://github.com/jsdyer/decadebox.git
cd decadebox
python3 phone/dial.py --list
python3 phone/dial.py 072395 --out ~/july23.wav
```

Open the resulting WAV in your usual player. This works offline once downloaded, with the Python standard library alone. If the output file already exists, choose another name. A call uses month, day and year in six digits. Dial **010195** for New Year’s Day, **070195** for Canada Day or **122595** for Christmas.

## Use a USB keypad or keyboard

For direct playback on Raspberry Pi OS or Debian, install the package containing `aplay` if needed. Choose a working default sound output, then try Halifax Stanfield for Canada Day.

```sh
sudo apt install alsa-utils
python3 phone/dial.py --station 8202250 070195
python3 phone/dial.py --station 8202250
```

The last command keeps the line open. Enter six digits and press Enter for each call. Type **q** and Enter to leave. The station ID selects the local weather record. The national song and game results are the same at all stations. Run `--list` to see every available ID.

For an exhibit with a number pad or an adapter that types digits like a USB keyboard, keep the Linux terminal focused. Turn on Num Lock if needed. This version calls automatically when it receives six digits.

```sh
python3 phone/dial.py --auto --station 8202250
```

Use **Backspace** to fix a digit, **\*** to clear or **q** to quit. Wait until a call finishes to dial again. The player expects keyboard input. It has no telephone service, microphone, hook switch or direct rotary-pulse interface.

## Add a family recording

Keep a separate private folder outside the checkout. Put a playable PCM WAV there, named by the full date, for example `1995-07-23.wav`.

```sh
mkdir -p ~/line95
python3 phone/dial.py --memos ~/line95 072395
python3 phone/dial.py --auto --station 8202250 --memos ~/line95
```

The memo plays after the bulletin for its date only. A date with no memo still works. Only enable this option with files you intend visitors to hear. The program reads local files and makes no network calls or recordings. WAV exports contain only the public bulletin. The player rejects `--memos` together with `--out`.

## Editions and checks

The startup line identifies the weather and RPM edition and the baseball edition. [Decade Box source notes](../README.md) explain station gaps, chart timing and credits. The information used here was obtained free of charge from and is copyrighted by Retrosheet. Interested parties may contact Retrosheet at "www.retrosheet.org".

The default station, desk, score file and voice prefix come from [studio/config.json](../web/studio/config.json). Keep its station IDs, team codes, numbers and chart dates synchronized with the voice cues when revising an edition. Arrange the bulletin cues in the same order in [dial.py](dial.py) and [season.mjs](../web/studio/season.mjs). From the repository root, run the following checks after a change.

```sh
python3 -m unittest discover -s tests -p test_phone.py -v
```

The standard tests validate every day at each included station. If Node 24 is present, the tests additionally compare each day’s cue sequence to the browser and compare a complete Toronto WAV byte for byte. Playback tests use a simulated player, so check the speaker and volume on your own exhibit hardware.
