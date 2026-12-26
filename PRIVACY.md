# Privacy Policy — Persian RTL Assistant

Effective: 26 December 2026

Persian RTL Assistant formats Persian and mixed-direction text on supported websites locally in the user's browser.

## Data handling

- The extension sends no data to external servers and has no telemetry, analytics, advertising, external API calls, or tracking.
- Conversation text is processed transiently in the browser to determine text direction and format tables, numbers and units. Conversation content, credentials and browsing activity are not saved by the extension.
- Only formatting preferences are persisted in `browser.storage.local`.
- On a user-initiated text-selection copy event, the extension removes its own inserted invisible directional formatting marks from the copied text; it does not transmit clipboard content.

The Persian Vazirmatn and Latin Inter fonts are bundled with the extension; they are not requested from a remote font service.

## Permissions and scope

The `storage` permission is necessary to remember preferences. The content script is limited to `https://chatgpt.com/*` and `https://chat.openai.com/*`. The extension neither authenticates users nor accesses their account credentials.

Users can turn formatting off from the popup and uninstall the extension through Firefox. The extension's privacy policy is separate from the privacy policies of Firefox and ChatGPT.

## Contact

The popup includes optional links to the developer’s GitHub profile and Telegram channel. They open external websites only when selected by the user; those websites have their own privacy policies. No conversation data or extension settings are included in these links.

For questions about this extension, open a GitHub issue. Do not post private conversation content, account details, or other sensitive information in public issues.
