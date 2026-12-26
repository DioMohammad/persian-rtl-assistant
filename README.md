# Persian RTL Assistant

**Version 1.0.3** · Firefox Desktop 140+ · [MIT License](LICENSE)

![Persian RTL Assistant icon](extension/icons/icon-96.png)

A free Firefox extension that makes Persian and mixed Persian–English conversations easier to read in ChatGPT, without sending conversation data to any external service.

[راهنمای فارسی](README.fa.md) · [Privacy](PRIVACY.md) · [Changelog](CHANGELOG.md) · [MIT License](LICENSE)

## Features

- **Smart direction detection:** Persian text is right-to-left, while English paragraphs remain left-to-right.
- **Mixed text:** correctly handles Persian sentences that begin with an English word, including inline bold text.
- **Persian tables:** columns follow the table language, with right-aligned cell content and independently readable English values.
- **Numbers and units:** keeps quantities such as `15,234 kg`, `1,694 m/s`, and `−25°C` in their intended order.
- **Code and mathematics:** code blocks, inline code and mathematical expressions retain their left-to-right formatting.
- **Message composer:** optional right-to-left alignment while typing.
- **Persian settings panel:** smart, always RTL, and off modes, with separate table, numeric and composer settings.

## Install

The initial public release, 1.0.3, has been submitted to Firefox Add-ons for review. The official store installation link will be added when publication is confirmed.

### Temporary installation from source

1. Download or clone this repository.
2. In Firefox Desktop (140 or later), open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on** and select `extension/manifest.json`.
4. Refresh ChatGPT and open the extension's popup from the toolbar.

Temporary installations are removed when Firefox restarts. Permanent installation in standard Firefox requires Mozilla signing. Firefox for Android has not been tested or declared compatible.

## Development

The extension uses plain JavaScript, CSS, HTML and native Firefox WebExtension APIs. It does not need a bundler, dependency installation or code compilation.

```bash
git clone https://github.com/DioMohammad/persian-rtl-assistant.git
cd persian-rtl-assistant
```

Run the dependency-free JavaScript unit tests with Node.js:

```bash
node tests/unit.cjs
```

For an optional rendering-order check using the system FriBidi library, run the following with Python 3 and Node.js installed:

```bash
python tests/check_bidi.py
```

The checks cover direction detection, Persian and English table direction, numeric grouping, settings, and the Unicode bidirectional algorithm. The live ChatGPT interface should also be tested in Firefox after any UI changes.

Create an unsigned extension ZIP (Python 3 required):

```bash
python scripts/build.py
```

The ZIP will be written to `dist/`. The build script copies the extension files unchanged and includes the MIT license. This is equivalent extension source, not a byte-for-byte copy of the previously submitted ZIP; it remains unsigned.

## Project structure

```text
extension/          Firefox WebExtension source and icons
scripts/build.py    Package the extension
tests/              Unit and optional Unicode bidi tests
README.md           English documentation
README.fa.md        Persian documentation
PRIVACY.md          Privacy policy
CHANGELOG.md        Release history
LICENSE             MIT license
```

## Privacy and permissions

Text formatting takes place locally. No conversation content, browsing history, credentials or analytics are sent to external services. The `storage` permission is used only for display settings. The content script runs only on `chatgpt.com` and `chat.openai.com`. See [the privacy policy](PRIVACY.md) for details.

## Contributing

Bug reports and contributions are welcome. For display issues, include your Firefox version, the extension version, the relevant type of text (mixed text, table or numbers), and a screenshot with private conversation content removed. Please test changes to Persian and English text before opening a pull request.

## License

MIT. See [LICENSE](LICENSE).

Persian RTL Assistant is an independently developed extension. It is not affiliated with or endorsed by OpenAI or Mozilla.
