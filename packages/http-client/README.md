# @famir/http-client

[![npm version](https://img.shields.io/npm/v/@famir/http-client.svg)](https://www.npmjs.com/package/@famir/http-client)
[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)

Wreq-based HTTP client for the **Famir** platform.

This package provides a shared HTTP client abstraction built around **wreq-js** library. It supports
simple request, streaming response, and websocket connection.

## Purpose

- Adapted for the reverse-proxy pipeline.
- Bypass TLS-fingerprint checks.
- Configurable connection timeout, total timeout and body size limit.
- Result-based error handling instead of exceptions.

## Structure

The package is structured as:

- `src/http-client.ts` — Common types and definitions.
- `src/http-client-stream-limiter.ts` — Stream transform limiter.
- `src/wreq-http-client.ts` — Wreq-based HTTP client implementation.
- `src/wreq-http-client-websocket.ts` — Wreq websocket adapter.
- `src/index.ts` - Package public exports.

And exposes the following dependencies:

- `HttpClient` via `HTTP_CLIENT` token

## Installation

```sh
npm install @famir/http-client
```

## Register in DI container

Example:

```ts
import { DIContainer } from '@famir/common'
import { PinoLogger } from '@famir/logger'
import { WreqHttpClient } from '@famir/http-client'

// Get the global DI container instance.
const container = DIContainer.getInstance()

// Register dependencies:
PinoLogger.register(container)
WreqHttpClient.register(container, {
  //connectTimeout: 10 * 1000,
  //simpleTimeout: 60 * 1000,
  //streamTimeout: 60 * 1000,
  //websocketTimeout: 60 * 1000,
  //bodySizeLimit: 10 * 1024 * 1024,
  //insecure: false,
})
```

## Resolve from DI container

Example:

```ts
import { DIContainer } from '@famir/common'
import { HttpClient, HTTP_CLIENT } from '@famir/domain'

// Get the global DI container instance.
const container = DIContainer.getInstance()

// Resolve dependency:
const httpClient = container.resolve<HttpClient>(HTTP_CLIENT)
```

## Error handling

The client does not throw a regular Error for request failures. Instead, each request returns a
result object with a error field.

```ts
if (result.error) {
  console.error(result.error)
} else {
  // continue result processing
}
```

## Simple request

Performs a simple HTTP request and returns a simple response.

Both the request body and response body are fully loaded into memory. Suitable for small to
medium-sized payloads.

```ts
const result = await httpClient.simple(
  'http://localhost:8080', // proxy
  'GET', // method
  'https://example.com', // url
  { Accept: 'text/plain' }, // requestHeaders
  Buffer.alloc(0) // requestBody
)

if (result.error) {
  console.error(result.error) // `HttpClientError`
} else {
  // `HttpClientSimpleResult`
  console.log(result.status)
  console.log(result.responseHeaders)
  console.log(result.responseBody.toString())
}
```

## Streaming response

Performs a simple HTTP request and returns a streaming response.

The request body is fully loaded into memory, but the response is streamed, allowing large downloads
to be processed incrementally.

```ts
const result = await httpClient.streamResponse(
  'http://localhost:8080', // proxy
  'GET', // method
  'https://example.com/file', // URL
  { Accept: 'application/octet-stream' }, // requestHeaders
  Buffer.alloc(0) // requestBody
)

if (result.error) {
  console.error(result.error) // `HttpClientError`
} else {
  // `HttpClientStreamResult`
  console.log(result.status)
  console.log(result.responseHeaders)

  result.responseStream.on('data', (chunk) => {
    console.log(chunk)
  })
}
```

## Websocket connection

Performs a Websocket connection and returns duplex stream.

```ts
const result = await httpClient.websocket(
  'http://localhost:8080', // proxy
  'https://example.com/file', // URL
  { Accept: 'application/octet-stream' } // requestHeaders
)

if (result.error) {
  console.error(result.error) // `HttpClientError`
} else {
  result.socket.on('data', (chunk) => {
    console.log(chunk)
  })
}
```
