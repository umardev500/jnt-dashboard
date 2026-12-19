import assert from 'node:assert/strict'
import test from 'node:test'
import {
  encodeScannerCursor,
  nextScannerCursor,
  previousScannerCursor,
} from '../src/lib/scanner-cursor.ts'

test('scanner IDs use unpadded Base64 cursors', () => {
  assert.equal(encodeScannerCursor(5), 'NQ')
  assert.equal(encodeScannerCursor(10), 'MTA')
})

test('cursor history supports moving forward and back', () => {
  const second = nextScannerCursor('OA', undefined)
  assert.deepEqual(second, { cursor: 'OA', trail: undefined })

  const third = nextScannerCursor('Ng', second.cursor, second.trail)
  assert.deepEqual(third, { cursor: 'Ng', trail: ['OA'] })

  const back = previousScannerCursor(third.trail)
  assert.deepEqual(back, second)
  assert.deepEqual(previousScannerCursor(back.trail), {
    cursor: undefined,
    trail: undefined,
  })
})
