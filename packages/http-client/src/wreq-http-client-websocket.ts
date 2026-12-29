import { HttpClientError } from '@famir/domain'
import { Duplex } from 'node:stream'
import { WebSocket } from 'wreq-js'

/**
 * A duplex adapter for WebSocket from `wreq-js` library.
 */
export class WreqHttpClientWebSocket extends Duplex {
  private wsClosed = false
  private sentBytes = 0
  private receivedBytes = 0

  constructor(
    private readonly ws: WebSocket,
    private readonly sizeLimit: number
  ) {
    super()

    ws.binaryType = 'nodebuffer'

    ws.onmessage = (event) => {
      if (this.destroyed || this.wsClosed) {
        return
      }

      const data = event.data
      let chunk: Buffer

      if (typeof data === 'string') {
        chunk = Buffer.from(data, 'utf8')
      } else if (Buffer.isBuffer(data)) {
        chunk = data
      } else if (data instanceof ArrayBuffer) {
        chunk = Buffer.from(data)
      } else if (ArrayBuffer.isView(data)) {
        chunk = Buffer.from(data.buffer, data.byteOffset, data.byteLength)
      } else {
        this.destroy(new Error(`Unexpected WebSocket data type`))

        return
      }

      if (this.receivedBytes + chunk.length > this.sizeLimit) {
        this.destroy(HttpClientError.badGateway(`Websocket received bytes exceeded limit`))

        return
      }

      this.receivedBytes += chunk.length

      this.push(chunk)
    }

    ws.onclose = () => {
      this.wsClosed = true

      if (!this.destroyed) {
        this.push(null)

        if (!this.writableEnded) {
          this.end()
        }
      }
    }

    ws.onerror = (error) => {
      this.destroy(new Error(`Websocket error`, { cause: error }))
    }
  }

  override _read() {}

  override _write(chunk: Buffer, encoding: BufferEncoding, cb: (err?: Error | null) => void) {
    if (this.destroyed || this.wsClosed) {
      cb(new Error('Websocket is closed'))

      return
    }

    if (this.sentBytes + chunk.length > this.sizeLimit) {
      const error = HttpClientError.badGateway(`Websocket sent bytes exceeded limit`)

      cb(error)

      this.destroy(error)

      return
    }

    this.sentBytes += chunk.length

    if (this.ws.readyState !== 1) {
      cb(new Error('Websocket is closed'))

      return
    }

    try {
      this.ws.send(chunk)

      cb()
    } catch (error) {
      cb(new Error(`Websocket write failed`, { cause: error }))
    }
  }

  override _destroy(error: Error | null, cb: (error?: Error | null) => void) {
    this.wsClosed = true

    try {
      this.ws.close()
    } catch {
      // ignore
    } finally {
      cb(error)
    }
  }

  override _final(cb: (error?: Error | null) => void): void {
    this.destroy()

    cb()
  }
}
