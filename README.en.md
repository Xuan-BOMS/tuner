# Tingyin

[Use online](https://xuan-boms.github.io/tuner/) · [简体中文](README.md) · [Report an issue](https://github.com/Xuan-BOMS/tuner/issues)

Tingyin is a browser-based instrument tuner and sound explorer. Microphone input is processed locally.

- **Instrument tuner** detects stable pitches and shows tuning deviation in cents. It includes open-string presets for violin, viola, cello, double bass, guitar, bass, ukulele, and erhu, plus chromatic tuning and reference tones.
- **Sound explorer** tracks the strongest frequency over the last ten seconds and shows a live spectrum with up to three peaks. Adjust sensitivity, pause, and pick a point to inspect its spectrum and save a labeled reading. Try a sliding metal headband, a plucked ruler, or a gently tapped glass.
- **Notation** maps detected frequencies to nearby notes on a staff or in numbered notation. Both displays are optional. The default A4 reference is 440 Hz.

The explorer's strongest peak can differ from the fundamental. A noisy signal may have no clear peak. Only settings and manually saved readings persist in the browser.

## Run locally

```sh
git clone https://github.com/Xuan-BOMS/tuner.git
cd tuner
python -m http.server 8000 --bind 127.0.0.1
```

Open [localhost:8000](http://localhost:8000) and allow microphone access. Use HTTPS or localhost to enable capture. Run `node --test` with Node.js 22 or newer.

## License

The source is available under the [PolyForm Noncommercial License 1.0.0](LICENSE). Retain the license information and [required attribution notice](NOTICE) when redistributing. Commercial use requires separate permission.
