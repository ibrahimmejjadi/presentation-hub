# Security policy

Presentation Hub works offline, has no account and no server, and sends nothing anywhere by itself. The one exception is the live quiz, below. It asks GitHub for the latest version only when you click *Check for updates*, or at each start if you tick that box. An update is installed only if its SHA-256 fingerprint is the one GitHub publishes for that release file.

## What it protects against

- **Hostile deck files.** A deck is a `.json` file, and AI assistants write them, so the app treats every deck as untrusted text: it is shown, never run. This was tested with a deck that carries attack code in every text field.
- **Code injected into the page.** The page carries a strict Content-Security-Policy: only the app's own script may run, and the page may not load anything from, or send anything to, the internet, except one address: the online quiz room.
- **The phone remote (Windows app only).** It is off until you press "Phone". Then it answers only devices on your local network, with a new key and a 4-digit code each time, a lock that grows after wrong codes, and a short fixed list of commands (next, back, black screen, pause). It uses plain http on your Wi-Fi: on a shared or public network, use your phone's hotspot instead.
- **The live quiz.** It connects only when you open a quiz. The game runs in your app: phones never receive the right answer before the question closes. The online room only passes messages between your app and the phones, over an encrypted connection; it stores no names or answers. A 6-digit code opens it, each player has a secret key, and sizes, speeds and the number of rooms are limited. In the Windows app the same quiz can run on your local network instead: that connection is not encrypted, like the phone remote, so use a network you trust.

## Report a problem

Please report a security problem **privately**, not in a public issue: open the **Security** tab of this repository and choose **Report a vulnerability**. Say what you did, what happened and which version you use. You will get an answer as soon as possible.

## Supported versions

Only the latest release gets security fixes.
