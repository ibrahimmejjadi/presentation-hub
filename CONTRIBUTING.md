# Contributing to Presentation Hub

Thank you for wanting to help. Small and large contributions are welcome: a bug report, an idea, a better example deck, a fix.

## Before you start

- **Found a bug or have an idea?** Open an [issue](https://github.com/ibrahimmejjadi/presentation-hub/issues) first and describe it. For a bug, say what you did, what you expected, and what happened.
- **Want to change the code?** Say so in the issue, so two people do not do the same work.

## Run it

You need [Node.js](https://nodejs.org).

```
npm install
npm run dev        the app at http://localhost:5180/
npm run build      one offline file: dist/presentation-hub.html
```

Keep port 5180: the decks saved in the browser belong to that address.

## Rules that keep the app consistent

- Colors inside slides are theme roles (`fg`, `muted`, `accent`, `surface`), never hex codes.
- Every new field of a deck needs a default value in `src/store.js`, so that older decks still open.
- A new 3D object, theme or icon must also be added to [AI-GUIDE.md](AI-GUIDE.md), so that AI assistants know it exists.
- No red, yellow, orange or other loud colors in the interface.
- Run the app and look at what you changed before you open a pull request.

## Pull requests

1. Make a branch from `main`.
2. Keep one change per pull request, with a short description of what and why.
3. Tell us if an AI assistant helped you write it. It is fine to use one.

## License

By contributing, you agree that your contribution is shared under the same license as the project (see [LICENSE](LICENSE)): it is free to use and change, but not to sell. The author may also license the project to others, including commercially.
