# @famir/database

## 0.0.16

### Patch Changes

- Database models renamed to entities.
- Remove connection settings from target entity.
- Updated dependencies:
  - @famir/common@0.0.12
  - @famir/domain@0.0.9
  - @famir/http-tools@0.0.20

## 0.0.15

### Patch Changes

- Small fixes.
- Updated dependencies:
  - @famir/http-tools@0.0.19
  - @famir/domain@0.0.8

## 0.0.14

### Patch Changes

- Update redis dep.
- Refactor redis-functions.
- Implement campaign-limiter.
- Updated dependencies:
  - @famir/http-tools@0.0.18
  - @famir/domain@0.0.7

## 0.0.13

### Patch Changes

- Correct handling of empty labels for the target.
- Fabric methods inheritance fix.
- Updated dependencies:
  - @famir/http-tools@0.0.15
  - @famir/common@0.0.11

## 0.0.12

### Patch Changes

- Update redis dep.
- Updated dependencies:
  - @famir/http-tools@0.0.14
  - @famir/common@0.0.10

## 0.0.11

### Patch Changes

- Rewrite package docs.
- Updated dependencies:
  - @famir/http-tools@0.0.13
  - @famir/common@0.0.9
  - @famir/domain@0.0.5

## 0.0.10

### Patch Changes

- Target and redirector content via assets.
- Implement persistent campaign flags.
- Update redis dep.
- Moved to single target label.
- Implement ephemeral target flags.
- Updated dependencies:
  - @famir/http-tools@0.0.11
  - @famir/domain@0.0.4
  - @famir/common@0.0.8

## 0.0.9

### Patch Changes

- Clear campaign message history.
- Updated dependencies:
  - @famir/domain@0.0.3

## 0.0.8

### Patch Changes

- Added history for sessions and messages.
- Session revocation logic added.
- Updated dependencies:
  - @famir/http-tools@0.0.9
  - @famir/domain@0.0.2

## 0.0.7

### Patch Changes

- Moved domain layer to separate package.
- Updated dependencies:
  - @famir/http-tools@0.0.8
  - @famir/common@0.0.7
  - @famir/domain@0.0.1

## 0.0.6

### Patch Changes

- Clean error handling, DatabaseError static helpers.
- Refactor connect/close methods in RedisDatabaseConnector.
- Fix typedoc build warnings.
- Updated dependencies:
  - @famir/validator@0.0.6
  - @famir/common@0.0.6
  - @famir/config@0.0.5
  - @famir/logger@0.0.5
  - @famir/http-proto@0.0.4
