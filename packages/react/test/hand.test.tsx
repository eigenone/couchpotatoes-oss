// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Hand, type PlayingCard } from '../src/index.js'

afterEach(cleanup)

const cards: PlayingCard[] = [
  { suit: 'hearts', rank: 12 },
  { suit: 'spades', rank: 7 },
  { suit: 'clubs', rank: 1 },
]

function options() {
  return screen.getAllByRole('option')
}

describe('Hand', () => {
  it('names each option so it contains the visible face text (label in name)', () => {
    render(<Hand cards={cards} label="Your hand" width={400} />)
    for (const o of options()) {
      const visible = o.querySelector('.cp-card__face-default')?.textContent ?? ''
      expect(visible).not.toBe('')
      expect(o.getAttribute('aria-label')?.startsWith(visible)).toBe(true)
    }
  })


  it('is a labelled listbox with one option per card and a single tab stop', () => {
    render(<Hand cards={cards} label="Your hand" width={400} />)
    expect(screen.getByRole('listbox', { name: 'Your hand' })).toBeTruthy()
    expect(options().map((o) => o.getAttribute('aria-label'))).toEqual([
      'Q♥, Queen of hearts',
      '7♠, 7 of spades',
      'A♣, Ace of clubs',
    ])
    expect(options().map((o) => o.tabIndex)).toEqual([0, -1, -1])
  })

  it('moves focus with the arrow keys, Home and End', () => {
    render(<Hand cards={cards} label="Your hand" width={400} />)
    fireEvent.keyDown(options()[0]!, { key: 'ArrowRight' })
    expect(document.activeElement).toBe(options()[1])
    expect(options().map((o) => o.tabIndex)).toEqual([-1, 0, -1])
    fireEvent.keyDown(options()[1]!, { key: 'End' })
    expect(document.activeElement).toBe(options()[2])
    fireEvent.keyDown(options()[2]!, { key: 'Home' })
    expect(document.activeElement).toBe(options()[0])
  })

  it('selects with Enter and plays when the selected card is activated again', () => {
    const onPlay = vi.fn()
    render(<Hand cards={cards} label="Your hand" width={400} onPlay={onPlay} />)
    fireEvent.keyDown(options()[0]!, { key: 'ArrowRight' })
    fireEvent.keyDown(options()[1]!, { key: 'Enter' })
    expect(options()[1]!.getAttribute('aria-selected')).toBe('true')
    expect(onPlay).not.toHaveBeenCalled()
    fireEvent.keyDown(options()[1]!, { key: 'Enter' })
    expect(onPlay).toHaveBeenCalledWith([1])
    expect(options()[1]!.getAttribute('aria-selected')).toBe('false')
  })

  it('clears the selection on Escape, then reports cancel', () => {
    const onCancel = vi.fn()
    render(<Hand cards={cards} label="Your hand" width={400} onCancel={onCancel} />)
    fireEvent.keyDown(options()[0]!, { key: ' ' })
    fireEvent.keyDown(options()[0]!, { key: 'Escape' })
    expect(options()[0]!.getAttribute('aria-selected')).toBe('false')
    expect(onCancel).not.toHaveBeenCalled()
    fireEvent.keyDown(options()[0]!, { key: 'Escape' })
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('supports multi-select: Space toggles, Enter plays the selection', () => {
    const onPlay = vi.fn()
    render(<Hand cards={cards} label="Your hand" width={400} selectionMode="multi" onPlay={onPlay} />)
    expect(screen.getByRole('listbox').getAttribute('aria-multiselectable')).toBe('true')
    fireEvent.keyDown(options()[0]!, { key: ' ' })
    fireEvent.keyDown(options()[0]!, { key: 'ArrowRight' })
    fireEvent.keyDown(options()[1]!, { key: 'ArrowRight' })
    fireEvent.keyDown(options()[2]!, { key: ' ' })
    fireEvent.keyDown(options()[2]!, { key: 'Enter' })
    expect(onPlay).toHaveBeenCalledWith([0, 2])
  })

  it('swaps the arrow keys in right-to-left hands', () => {
    render(<Hand cards={cards} label="Your hand" width={400} direction="rtl" />)
    fireEvent.keyDown(options()[0]!, { key: 'ArrowLeft' })
    expect(document.activeElement).toBe(options()[1])
  })

  it('selects, then plays, on click', () => {
    const onPlay = vi.fn()
    render(<Hand cards={cards} label="Your hand" width={400} onPlay={onPlay} />)
    fireEvent.click(options()[2]!)
    expect(options()[2]!.getAttribute('aria-selected')).toBe('true')
    fireEvent.click(options()[2]!)
    expect(onPlay).toHaveBeenCalledWith([2])
  })

  it('keeps a hidden hand anonymous', () => {
    const { container } = render(<Hand cards={[undefined, undefined]} label="Opponent hand" width={300} />)
    expect(options().map((o) => o.getAttribute('aria-label'))).toEqual(['Face-down card', 'Face-down card'])
    expect(container.textContent).toBe('')
  })

  it('does not name face-down cards even when identities are passed', () => {
    const { container } = render(<Hand cards={cards} faceUp={false} label="Hand" width={300} />)
    expect(options()[0]!.getAttribute('aria-label')).toBe('Face-down card')
    expect(container.innerHTML).not.toMatch(/Queen|hearts|♥/)
  })

  it('keeps focus in range when cards are played', () => {
    const { rerender } = render(<Hand cards={cards} label="Your hand" width={400} />)
    fireEvent.keyDown(options()[0]!, { key: 'End' })
    rerender(<Hand cards={cards.slice(0, 2)} label="Your hand" width={400} />)
    expect(options().map((o) => o.tabIndex)).toEqual([-1, 0])
  })

  it('rotates cards in a fan', () => {
    render(<Hand cards={cards} label="Your hand" width={400} layout="fan" />)
    expect(options()[0]!.style.transform).toMatch(/rotate\(-/)
  })
})

describe('Hand drag to play', () => {
  function setup(onDrop = vi.fn(), onPlay = vi.fn()) {
    render(
      <>
        <div data-drop-target="pile" data-testid="pile" />
        <Hand cards={cards} label="Your hand" width={400} onDrop={onDrop} onPlay={onPlay} />
      </>,
    )
    vi.spyOn(screen.getByTestId('pile'), 'getBoundingClientRect').mockReturnValue({
      left: 100, top: 0, width: 100, height: 100, right: 200, bottom: 100, x: 100, y: 0, toJSON: () => ({}),
    })
    return { onDrop, onPlay }
  }
  const drag = (to: { x: number; y: number }) => {
    fireEvent.pointerDown(options()[1]!, { clientX: 10, clientY: 200, pointerType: 'mouse', button: 0 })
    fireEvent.pointerMove(window, { clientX: to.x, clientY: to.y })
    fireEvent.pointerUp(window, { clientX: to.x, clientY: to.y })
  }

  it('reports a play intent when a card is dropped on a target', () => {
    const { onDrop, onPlay } = setup()
    drag({ x: 150, y: 50 })
    expect(onDrop).toHaveBeenCalledWith({ type: 'play', indexes: [1], target: 'pile' })
    expect(onPlay).not.toHaveBeenCalled()
  })

  it('returns the card to the hand when released outside every target', () => {
    const { onDrop } = setup()
    drag({ x: 400, y: 400 })
    expect(onDrop).not.toHaveBeenCalled()
    expect(options()[1]!.getAttribute('data-dragging')).toBeNull()
  })

  it('moves the card with the pointer while dragging and cancels on Escape', () => {
    const { onDrop } = setup()
    fireEvent.pointerDown(options()[1]!, { clientX: 10, clientY: 200, pointerType: 'mouse', button: 0 })
    fireEvent.pointerMove(window, { clientX: 60, clientY: 150 })
    expect(options()[1]!.getAttribute('data-dragging')).toBe('true')
    expect(options()[1]!.style.transform).toBe('translate(50px, -50px)')
    fireEvent.keyDown(window, { key: 'Escape' })
    fireEvent.pointerUp(window, { clientX: 150, clientY: 50 })
    expect(onDrop).not.toHaveBeenCalled()
  })

  it('does not treat the click that ends a drag as a selection', () => {
    setup()
    drag({ x: 400, y: 400 })
    fireEvent.click(options()[1]!)
    expect(options()[1]!.getAttribute('aria-selected')).toBe('false')
  })

  it('reports the dragged card through onDragChange and null when the drag ends', () => {
    const onDragChange = vi.fn()
    render(<Hand cards={cards} label="Your hand" width={400} onDrop={vi.fn()} onDragChange={onDragChange} />)
    fireEvent.pointerDown(options()[2]!, { clientX: 10, clientY: 200, pointerType: 'mouse', button: 0 })
    expect(onDragChange).not.toHaveBeenCalled()
    fireEvent.pointerMove(window, { clientX: 60, clientY: 150 })
    fireEvent.pointerMove(window, { clientX: 70, clientY: 140 })
    expect(onDragChange.mock.calls).toEqual([[2]])
    fireEvent.pointerUp(window, { clientX: 70, clientY: 140 })
    expect(onDragChange.mock.calls).toEqual([[2], [null]])
  })

  it('reports null when a drag is cancelled with Escape', () => {
    const onDragChange = vi.fn()
    render(<Hand cards={cards} label="Your hand" width={400} onDrop={vi.fn()} onDragChange={onDragChange} />)
    fireEvent.pointerDown(options()[0]!, { clientX: 10, clientY: 200, pointerType: 'mouse', button: 0 })
    fireEvent.pointerMove(window, { clientX: 60, clientY: 150 })
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onDragChange.mock.calls).toEqual([[0], [null]])
  })

  it('ignores presses on hidden cards', () => {
    render(<Hand cards={[undefined, cards[0]]} label="Opp" width={400} onDrop={vi.fn()} />)
    fireEvent.pointerDown(options()[0]!, { clientX: 1, clientY: 1, pointerType: 'mouse', button: 0 })
    fireEvent.pointerMove(window, { clientX: 99, clientY: 99 })
    expect(options()[0]!.getAttribute('data-dragging')).toBeNull()
  })
})
