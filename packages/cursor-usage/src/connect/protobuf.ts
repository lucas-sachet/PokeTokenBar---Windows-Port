export function encodeVarint(value: bigint | number): Buffer {
  let number = typeof value === "bigint" ? value : BigInt(value)
  if (number < 0n) throw new Error("negative varint")
  const bytes: number[] = []
  while (number > 127n) {
    bytes.push(Number(number & 127n) | 128)
    number >>= 7n
  }
  bytes.push(Number(number))
  return Buffer.from(bytes)
}

export function encodeKey(fieldNumber: number, wireType: number): Buffer {
  return encodeVarint((fieldNumber << 3) | wireType)
}

export function encodeIntField(fieldNumber: number, value: bigint | number): Buffer {
  const number = typeof value === "bigint" ? value : BigInt(value)
  if (number === 0n) return Buffer.alloc(0)
  return Buffer.concat([encodeKey(fieldNumber, 0), encodeVarint(number)])
}

export function encodeBytesField(fieldNumber: number, bytes: Buffer): Buffer {
  return Buffer.concat([encodeKey(fieldNumber, 2), encodeVarint(bytes.length), bytes])
}

export function encodeStringField(fieldNumber: number, value: string): Buffer {
  return encodeBytesField(fieldNumber, Buffer.from(value, "utf8"))
}

export function encodeDoubleField(fieldNumber: number, value: number): Buffer {
  const buffer = Buffer.alloc(8)
  buffer.writeDoubleLE(value, 0)
  return Buffer.concat([encodeKey(fieldNumber, 1), buffer])
}

export function encodeMessage(fields: Buffer[]): Buffer {
  return Buffer.concat(fields.filter((part) => part.length > 0))
}

export interface ProtoField {
  fieldNumber: number
  wireType: number
  varint?: bigint
  bytes?: Buffer
  fixed64?: Buffer
  fixed32?: Buffer
}

export class ProtoReader {
  offset = 0

  constructor(private readonly buffer: Buffer) {}

  remaining(): boolean {
    return this.offset < this.buffer.length
  }

  readVarint(): bigint {
    let result = 0n
    let shift = 0n
    while (this.offset < this.buffer.length) {
      const byte = this.buffer[this.offset++]
      if (byte === undefined) throw new Error("truncated varint")
      result |= BigInt(byte & 127) << shift
      if ((byte & 128) === 0) return result
      shift += 7n
      if (shift > 70n) throw new Error("varint too long")
    }
    throw new Error("truncated varint")
  }

  readBytes(length: number): Buffer {
    const end = this.offset + length
    if (end > this.buffer.length) throw new Error("truncated bytes")
    const slice = this.buffer.subarray(this.offset, end)
    this.offset = end
    return slice
  }

  readFields(): ProtoField[] {
    const fields: ProtoField[] = []
    while (this.remaining()) {
      const tag = this.readVarint()
      const fieldNumber = Number(tag >> 3n)
      const wireType = Number(tag & 7n)
      if (wireType === 0) {
        fields.push({ fieldNumber, wireType, varint: this.readVarint() })
      } else if (wireType === 1) {
        fields.push({ fieldNumber, wireType, fixed64: this.readBytes(8) })
      } else if (wireType === 2) {
        fields.push({ fieldNumber, wireType, bytes: this.readBytes(Number(this.readVarint())) })
      } else if (wireType === 5) {
        fields.push({ fieldNumber, wireType, fixed32: this.readBytes(4) })
      } else {
        throw new Error(`unknown wire type ${wireType}`)
      }
    }
    return fields
  }
}

export function readDouble(fixed64: Buffer): number {
  return new DataView(fixed64.buffer, fixed64.byteOffset, 8).getFloat64(0, true)
}
