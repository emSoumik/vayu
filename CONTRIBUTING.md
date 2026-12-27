# Contributing

Thanks for helping. For anything bigger than a small fix, open an issue first so we can agree on it before you build.

1. Set up with [Run it yourself](README.md#run-it-yourself).
2. Read [Working on Vayu](docs/DEVELOPMENT.md) for where things live and the rules. For anything people see, read [the design guide](docs/DESIGN.md) too.
3. Before you open a pull request, run `npm run verify`, `npm run format:check` and `npm run test:e2e`.
4. Show what changed. For anything visible, add before and after pictures.

Two rules matter most: never invent or upgrade air data, and write all visible text in English and Hindi. If you can't write the Hindi, say so in the pull request.

Use your own keys in `.dev.vars` and never commit them. Pull requests from forks don't get a Cloudflare preview, so say how you tested.

Found a security problem? See [SECURITY.md](SECURITY.md).
