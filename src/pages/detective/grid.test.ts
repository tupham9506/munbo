import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { generateCase } from './case'
import Grid from './panels/Grid'
import { newGame, readRoom } from './state'

it('the board keeps showing every hint received, also after reopening the page', () => {
  const g = newGame('medium', 0, 'hints'), c = generateCase('hints', 0, 4)
  const hints = ['Gợi ý thứ nhất.', 'Gợi ý thứ hai.', 'Gợi ý thứ ba.']
  // stored in the database one by one as h0, h1, h2
  const back = readRoom({ game: { ...g, hints: { h0: hints[0], h1: hints[1], h2: hints[2] } } }).game!
  const html = renderToStaticMarkup(createElement(Grid, { c, g: back, role: 'A', partner: 'Bình', patch: () => {}, onClose: () => {} }))
  const at = hints.map(h => html.indexOf(h))
  expect(at.every(i => i > 0)).toBe(true)
  expect(at).toEqual([...at].sort((a, b) => a - b))
})
