# Fake Mirrors

[![Build and Deploy](https://github.com/bitnoize/famir/actions/workflows/main.yml/badge.svg)](https://github.com/bitnoize/famir/actions/workflows/main.yml)

**Famir (Fake Mirrors)** is an open-source platform for creating a multi-tenant reverse proxy
servers with dynamic configuration.

The platform is intended for **authorized security research**, including the analysis of web
application behavior, HTTP interactions, and security mechanisms in a controlled environment.

## Stack

- **Runtime:** Node.js (TypeScript)
- **Database:** Redis
- **Storage:** S3‑compatible storage
- **Edge server:** Nginx, Caddy

## Packages

This monorepo contains the following packages:

- [`@famir/domain`](https://www.npmjs.com/package/@famir/domain)
- [`@famir/common`](https://www.npmjs.com/package/@famir/common)
- [`@famir/validator`](https://www.npmjs.com/package/@famir/validator)
- [`@famir/config`](https://www.npmjs.com/package/@famir/config)
- [`@famir/logger`](https://www.npmjs.com/package/@famir/logger)
- [`@famir/templater`](https://www.npmjs.com/package/@famir/templater)
- [`@famir/database`](https://www.npmjs.com/package/@famir/database)
- [`@famir/storage`](https://www.npmjs.com/package/@famir/storage)
- [`@famir/producer`](https://www.npmjs.com/package/@famir/producer)
- [`@famir/consumer`](https://www.npmjs.com/package/@famir/consumer)
- [`@famir/http-client`](https://www.npmjs.com/package/@famir/http-client)
- [`@famir/http-server`](https://www.npmjs.com/package/@famir/http-server)
- [`@famir/http-tools`](https://www.npmjs.com/package/@famir/http-tools)
- [`@famir/repl-server`](https://www.npmjs.com/package/@famir/repl-server)
- [`@famir/console-app`](https://www.npmjs.com/package/@famir/console-app)
- [`@famir/reverse-app`](https://www.npmjs.com/package/@famir/reverse-app)
- [`@famir/actions-app`](https://www.npmjs.com/package/@famir/actions-app)

## Demo project

The demonstration [project](https://github.com/bitnoize/famir-demo) shows how to configure the
platform, connect tenant hooks, and start the main applications. It can be used as a project
structure example or as the basis for your own deployment.

## Links

- [Website](https://fake-mirrors.ru/)
- [TypeDoc](https://docs.fake-mirrors.ru/)
- [NPM Org](https://www.npmjs.com/org/famir)
