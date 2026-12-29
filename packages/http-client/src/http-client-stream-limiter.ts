import { HttpClientError } from '@famir/domain'
import { Transform, TransformCallback } from 'node:stream'

/**
 * A stream transform that limits the received size of data passing through.
 */
export class HttpClientStreamLimiter extends Transform {
  private receivedBytes = 0

  constructor(private readonly sizeLimit: number) {
    super()
  }

  override _transform(chunk: Buffer, encoding: BufferEncoding, cb: TransformCallback) {
    if (this.receivedBytes + chunk.length > this.sizeLimit) {
      cb(HttpClientError.badGateway(`Stream received bytes exceeded limit`))

      return
    }

    this.receivedBytes += chunk.length

    cb(null, chunk)
  }
}
