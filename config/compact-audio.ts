interface Box { type: string; start: number; end: number }

function readBoxes(file: Buffer, start: number, end: number): Box[] {
  const boxes: Box[] = []
  while (start + 8 <= end) {
    const size = file.readUInt32BE(start)
    if (size < 8 || start + size > end) return []
    const type = file.toString('ascii', start + 4, start + 8)
    boxes.push({ type, start, end: start + size })
    start += size
  }
  return start === end ? boxes : []
}

export function compactAudio(file: Buffer): Buffer {
  const boxes = readBoxes(file, 0, file.length)
  // macOS exports can pad the space before the AAC payload to 4 KiB.
  // Only remove that padding in the known single-track layout with a 32-bit offset table.
  if (boxes.map(box => box.type).join() !== 'ftyp,moov,free,mdat') return file
  const [, movie, padding, media] = boxes
  let table = movie
  for (const type of ['trak', 'mdia', 'minf', 'stbl', 'stco']) {
    const children = readBoxes(file, table.start + 8, table.end)
    const matches = children.filter(box => box.type === type)
    if (matches.length !== 1 || children.some(box => box.type === 'co64')) return file
    table = matches[0]
  }

  if (table.end - table.start < 16) return file
  const count = file.readUInt32BE(table.start + 12)
  if (table.start + 16 + count * 4 !== table.end) return file
  const savings = padding.end - padding.start
  const result = Buffer.concat([file.subarray(0, padding.start), file.subarray(padding.end)])
  for (let i = table.start + 16; i < table.end; i += 4) {
    const offset = file.readUInt32BE(i)
    if (offset < media.start + 8 || offset >= media.end) return file
    result.writeUInt32BE(offset - savings, i)
  }
  return result
}
