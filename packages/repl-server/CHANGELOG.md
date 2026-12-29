# @famir/repl-server

## 0.0.11

### Patch Changes

- Update yargs-parser dep.
- Updated dependencies:
  - @famir/common@0.0.12
  - @famir/domain@0.0.9

## 0.0.10

### Patch Changes

- Refactor router logic.

## 0.0.9

### Patch Changes

- Fabric methods inheritance fix.
- Simplify router API to add/get/overview/names methods.
- Updated dependencies:
  - @famir/common@0.0.11

## 0.0.8

### Patch Changes

- Rewrite package docs.
- Updated dependencies:
  - @famir/common@0.0.9
  - @famir/domain@0.0.5

## 0.0.7

### Patch Changes

- Store banners in assets.
- Remove command manual.
- Updated dependencies:
  - @famir/domain@0.0.4
  - @famir/common@0.0.8

## 0.0.6

### Patch Changes

- Re-work a server from node:repl to node:readline
- Moved domain layer to separate package.
- Updated dependencies:
  - @famir/common@0.0.7
  - @famir/domain@0.0.1

## 0.0.5

### Patch Changes

- Clean error handling, ReplServerError static helpers.
- Refactor listen/close methods in NetReplServer.
- Extracting command logic into a separate class.
- Added assets map wrapper.
- Fix typedoc build warnings.
- Updated dependencies:
  - @famir/validator@0.0.6
  - @famir/common@0.0.6
  - @famir/config@0.0.5
  - @famir/logger@0.0.5
