import {randomBytes} from 'node:crypto'
import type {Cheerio} from 'cheerio'
import type {AnyNode, Element} from 'domhandler'

/**
 * Minimal HTML → Portable Text conversion, tailored to the askimhelse.no content.
 * Supports paragraphs, h1–h6 (→ h2/h3), bullet and numbered lists, <br>, bold, italic and links.
 * Everything else (images, iframes, icons, buttons) is skipped.
 */

export type Span = {_type: 'span'; _key: string; text: string; marks: string[]}
export type LinkDef = {_type: 'link'; _key: string; href: string}
export type Block = {
  _type: 'block'
  _key: string
  style: string
  markDefs: LinkDef[]
  children: Span[]
  listItem?: 'bullet' | 'number'
  level?: number
}

export const key = () => randomBytes(6).toString('hex')

const SKIP = new Set(['script', 'style', 'noscript', 'img', 'iframe', 'button', 'svg', 'form', 'input', 'picture', 'video'])
const BLOCK_TAGS = new Set([
  'p', 'div', 'section', 'article', 'blockquote', 'ul', 'ol', 'li',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'table', 'header', 'footer', 'figure',
])
const HEADING: Record<string, string> = {h1: 'h2', h2: 'h2', h3: 'h3', h4: 'h3', h5: 'h3', h6: 'h3'}
const SHORTCODE = /\[\/?(?:vc_|rev_slider|contact-form)[^\]]*\]/g

const isElement = (n: AnyNode): n is Element => n.type === 'tag' || n.type === 'script' || n.type === 'style'
const isIcon = (el: Element) => el.name === 'i' && /\bfa[srb]?\b|\bfa-/.test(el.attribs.class ?? '')

function hasBlockChildren(el: Element): boolean {
  return el.children.some((c) => isElement(c) && (BLOCK_TAGS.has(c.name) || (!SKIP.has(c.name) && hasBlockChildren(c))))
}

/** Samler inline-innhold fra noder til spans + markDefs. */
function collectInline(nodes: AnyNode[], marks: string[], out: {children: Span[]; markDefs: LinkDef[]}) {
  for (const node of nodes) {
    if (node.type === 'text') {
      const text = node.data.replace(SHORTCODE, '').replace(/\s+/g, ' ')
      if (text) out.children.push({_type: 'span', _key: key(), text, marks})
      continue
    }
    if (!isElement(node) || SKIP.has(node.name) || isIcon(node)) continue
    switch (node.name) {
      case 'br':
        out.children.push({_type: 'span', _key: key(), text: '\n', marks})
        break
      case 'strong':
      case 'b':
        collectInline(node.children, [...marks, 'strong'], out)
        break
      case 'em':
      case 'i':
        collectInline(node.children, [...marks, 'em'], out)
        break
      case 'a': {
        const href = node.attribs.href?.trim()
        if (href && href !== '#') {
          const def: LinkDef = {_type: 'link', _key: key(), href}
          out.markDefs.push(def)
          collectInline(node.children, [...marks, def._key], out)
        } else {
          collectInline(node.children, marks, out)
        }
        break
      }
      default:
        collectInline(node.children, marks, out)
    }
  }
}

/** Merges equal spans, tidies whitespace around line breaks and trims. Returns null if empty. */
function finalizeBlock(block: Block): Block | null {
  const merged: Span[] = []
  for (const span of block.children) {
    const prev = merged.at(-1)
    if (prev && prev.marks.join() === span.marks.join()) prev.text += span.text
    else merged.push({...span})
  }
  for (const span of merged) span.text = span.text.replace(/ *\n */g, '\n').replace(/ /g, ' ').replace(/ {2,}/g, ' ')
  // trim the start and end of the block
  while (merged.length && !merged[0].text.replace(/^[\s\n]+/, '')) merged.shift()
  while (merged.length && !merged.at(-1)!.text.replace(/[\s\n]+$/, '')) merged.pop()
  if (!merged.length) return null
  merged[0].text = merged[0].text.replace(/^[\s\n]+/, '')
  merged[merged.length - 1].text = merged[merged.length - 1].text.replace(/[\s\n]+$/, '')
  const usedKeys = new Set(merged.flatMap((s) => s.marks))
  return {...block, children: merged, markDefs: block.markDefs.filter((d) => usedKeys.has(d._key))}
}

function inlineBlock(nodes: AnyNode[], style: string, extra: Partial<Block> = {}): Block | null {
  const out = {children: [] as Span[], markDefs: [] as LinkDef[]}
  collectInline(nodes, [], out)
  return finalizeBlock({_type: 'block', _key: key(), style, ...out, ...extra})
}

function walk(nodes: AnyNode[], blocks: Block[], listLevel = 0) {
  let pendingInline: AnyNode[] = []
  const flush = () => {
    if (pendingInline.length) {
      const b = inlineBlock(pendingInline, 'normal')
      if (b) blocks.push(b)
      pendingInline = []
    }
  }

  for (const node of nodes) {
    if (!isElement(node)) {
      if (node.type === 'text') pendingInline.push(node)
      continue
    }
    if (SKIP.has(node.name)) continue
    if (!BLOCK_TAGS.has(node.name) && !hasBlockChildren(node)) {
      pendingInline.push(node)
      continue
    }
    flush()

    if (node.name in HEADING) {
      const b = inlineBlock(node.children, HEADING[node.name])
      if (b) blocks.push(b)
    } else if (node.name === 'ul' || node.name === 'ol') {
      const items = node.children.filter((c): c is Element => isElement(c) && c.name === 'li')
      // The WordPress pages use <ol start="2"><li>Title</li></ol> as numbered headings
      if (node.name === 'ol' && items.length === 1 && listLevel === 0) {
        const n = Number(node.attribs.start ?? 1)
        const b = inlineBlock(items[0].children, 'h2')
        if (b) {
          b.children[0].text = `${n}. ${b.children[0].text}`
          blocks.push(b)
        }
        continue
      }
      for (const li of items) {
        const nested = li.children.filter((c) => isElement(c) && (c.name === 'ul' || c.name === 'ol'))
        const inline = li.children.filter((c) => !nested.includes(c))
        const b = inlineBlock(inline, 'normal', {
          listItem: node.name === 'ol' ? 'number' : 'bullet',
          level: listLevel + 1,
        })
        if (b) blocks.push(b)
        if (nested.length) walk(nested, blocks, listLevel + 1)
      }
    } else if (node.name === 'p' && !hasBlockChildren(node)) {
      const b = inlineBlock(node.children, 'normal')
      if (b) blocks.push(b)
    } else if (hasBlockChildren(node)) {
      walk(node.children, blocks, listLevel)
    } else {
      const b = inlineBlock(node.children, 'normal')
      if (b) blocks.push(b)
    }
  }
  flush()
}

/**
 * A "list" written as dashed lines ("-Barseltrening<br>-Hypopressiv trening")
 * is turned into a real bullet list. Only applies to blocks without formatting.
 */
function splitDashLists(blocks: Block[]): Block[] {
  return blocks.flatMap((b) => {
    if (b.listItem || b.style !== 'normal' || b.children.length !== 1) return [b]
    const lines = b.children[0].text.split('\n')
    const dashed = lines.filter((l) => /^\s*[-–•]\s*\S/.test(l))
    if (dashed.length < 2) return [b]
    const span = (text: string): Span => ({_type: 'span', _key: key(), text, marks: []})
    return lines.map((line): Block => {
      const isItem = /^\s*[-–•]\s*\S/.test(line)
      return {
        _type: 'block',
        _key: key(),
        style: 'normal',
        markDefs: [],
        children: [span(isItem ? line.replace(/^\s*[-–•]\s*/, '') : line.trim())],
        ...(isItem ? {listItem: 'bullet' as const, level: 1} : {}),
      }
    })
  })
}

export function htmlToBlocks(selection: Cheerio<AnyNode>): Block[] {
  const blocks: Block[] = []
  walk(selection.toArray(), blocks)
  return splitDashLists(blocks)
}

export const blocksToPlainText = (blocks: Block[]) =>
  blocks.map((b) => b.children.map((c) => c.text).join('')).join('\n\n')
