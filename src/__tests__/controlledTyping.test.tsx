import { act, render, screen } from '@testing-library/react';
import { useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, Text, TextInput } from 'react-native';
import { cursorArrived, cursorGone } from '../dom/cursorGate';
import { dispatchClick, typeValue } from '../dom/pointer';

const POINT = { x: 20, y: 20 };

function NoteBox({ changes }: { changes: string[] }): ReactElement {
  const [note, setNote] = useState('');
  return (
    <>
      <textarea
        data-testid="note"
        aria-label="Note"
        value={note}
        onChange={(event) => {
          changes.push(event.target.value);
          setNote(event.target.value);
        }}
      />
      <button type="button" data-testid="submit" disabled={note === ''}>Submit</button>
    </>
  );
}

function NativeNoteBox({ changes }: { changes: string[] }): ReactElement {
  const [note, setNote] = useState('');
  return (
    <TextInput
      testID="note"
      multiline
      value={note}
      onChangeText={(text) => {
        changes.push(text);
        setNote(text);
      }}
    />
  );
}

function Chip(): ReactElement {
  const [isOn, setIsOn] = useState(false);
  return (
    <Pressable testID="chip" accessibilityRole="button" aria-pressed={isOn} onPress={() => setIsOn((was) => !was)}>
      <Text>Reason</Text>
    </Pressable>
  );
}

describe('typeValue into a controlled React field', () => {
  beforeEach(() => cursorArrived(POINT));
  afterEach(() => cursorGone());

  it.each([
    { kind: 'textarea', page: (changes: string[]) => <NoteBox changes={changes} /> },
    { kind: 'React Native web TextInput', page: (changes: string[]) => <NativeNoteBox changes={changes} /> },
  ])('with the value held in state ($kind), ends equal to the text with one change per letter', async ({ page }) => {
    const changes: string[] = [];
    render(page(changes));
    const note = screen.getByTestId<HTMLTextAreaElement>('note');

    const typed = await act(() => typeValue(note, 'ok go', 0, () => true));

    expect({ typed, value: note.value, changes }).toEqual({ typed: true, value: 'ok go', changes: ['o', 'ok', 'ok ', 'ok g', 'ok go'] });
  });

  it('with the value held in state, turns on the button that waits for it', async () => {
    render(<NoteBox changes={[]} />);

    await act(() => typeValue(screen.getByTestId('note'), 'x', 0, () => true));

    expect(screen.getByTestId('submit')).toBeEnabled();
  });
});

describe('dispatchClick on a React Native web Pressable chip', () => {
  beforeEach(() => cursorArrived(POINT));
  afterEach(() => cursorGone());

  it('with the cursor on the chip, toggles it on', () => {
    render(<Chip />);

    act(() => {
      dispatchClick(screen.getByTestId('chip'), POINT);
    });

    expect(screen.getByTestId('chip')).toHaveAttribute('aria-pressed', 'true');
  });
});
