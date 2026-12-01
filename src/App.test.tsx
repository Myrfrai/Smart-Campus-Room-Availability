// @vitest-environment jsdom
import { afterEach, describe, it, expect } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import App from '@/App';

afterEach(cleanup);

function visibleRoomNames(): string[] {
  return screen
    .queryAllByRole('button', { name: /Cap\./ })
    .map((card) => card.querySelector('p')?.textContent ?? '');
}

describe('room filtering in the app', () => {
  it('lists all four rooms by default', () => {
    render(<App />);
    expect(visibleRoomNames()).toEqual([
      'Huddle Room Alpha',
      'Seminar Room B',
      'Boardroom C',
      'Auditorium D',
    ]);
  });

  it('narrows the room list when the attendee count changes', () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText('Attendees'), { target: { value: '15' } });
    expect(visibleRoomNames()).toEqual(['Boardroom C', 'Auditorium D']);
  });

  it('narrows the room list when required equipment is checked', () => {
    render(<App />);
    fireEvent.click(screen.getByLabelText('Whiteboard'));
    expect(visibleRoomNames()).toEqual(['Huddle Room Alpha', 'Seminar Room B', 'Boardroom C']);

    fireEvent.click(screen.getByLabelText('Video Conf'));
    expect(visibleRoomNames()).toEqual(['Boardroom C']);
  });

  it('shows the empty state when no room matches, and recovers when filters are relaxed', () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText('Attendees'), { target: { value: '100' } });
    expect(visibleRoomNames()).toEqual([]);
    expect(screen.getByText('No rooms match your filters')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Attendees'), { target: { value: '10' } });
    expect(visibleRoomNames()).toEqual(['Seminar Room B', 'Boardroom C', 'Auditorium D']);
  });

  it('recalculates availability for the newly selected room with its own bookings', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Seminar Room B/ }));
    fireEvent.change(screen.getByLabelText('Start time'), { target: { value: '12:00' } });
    fireEvent.change(screen.getByLabelText('End time'), { target: { value: '12:30' } });
    expect(screen.getByRole('status').textContent).toMatch(/Unavailable/);

    fireEvent.click(screen.getByRole('button', { name: /Auditorium D/ }));
    expect(screen.getByRole('status').textContent).toMatch(/Available/);
  });

  it('reports a blocked room as unavailable', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Boardroom C/ }));
    expect(screen.getByRole('status').textContent).toMatch(/Unavailable/);
    expect(screen.getByRole('status').textContent).toMatch(/blocked/);
  });
});

describe('explain availability feature', () => {
  // The default slot (10:30–11:30 on Huddle Room Alpha) overlaps an existing
  // booking, so a bookable slot is set up before each check.
  function selectBookableSlot() {
    fireEvent.click(screen.getByRole('button', { name: /Auditorium D/ }));
    fireEvent.change(screen.getByLabelText('Start time'), { target: { value: '11:00' } });
    fireEvent.change(screen.getByLabelText('End time'), { target: { value: '12:00' } });
  }

  it('shows no explanation until the user clicks the button', () => {
    render(<App />);
    selectBookableSlot();
    expect(screen.queryByTestId('ai-explanation')).toBeNull();
    expect(screen.queryByText('Generating explanation…')).toBeNull();
  });

  it('generates an explanation matching the official result when the button is clicked', async () => {
    render(<App />);
    selectBookableSlot();
    fireEvent.click(screen.getByRole('button', { name: /Explain availability/ }));
    expect(screen.getByText('Generating explanation…')).toBeTruthy();
    const card = await screen.findByTestId('ai-explanation');
    expect(card.textContent).toMatch(/AI-generated explanation/);
    expect(card.textContent).toMatch(/Not official/);
    expect(await screen.findByText(/free between/)).toBeTruthy();
    expect(screen.getByTestId('ai-explanation').textContent).not.toMatch(/Generating/);
    expect(screen.getByRole('status').textContent).toMatch(/Available/);
  });

  it('hides the explanation when inputs change and disables the button for invalid ranges', async () => {
    render(<App />);
    selectBookableSlot();
    fireEvent.click(screen.getByRole('button', { name: /Explain availability/ }));
    await screen.findByTestId('ai-explanation');

    fireEvent.change(screen.getByLabelText('Start time'), { target: { value: '11:30' } });
    expect(screen.queryByTestId('ai-explanation')).toBeNull();

    fireEvent.change(screen.getByLabelText('Start time'), { target: { value: '99:99' } });
    expect(screen.getByLabelText('Start time').getAttribute('aria-invalid')).toBe('true');
    expect(
      screen.getByRole('button', { name: /Explain availability/ }).hasAttribute('disabled')
    ).toBe(true);
  });

  it('hides the explanation and disables the button when no room is selected', () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText('Attendees'), { target: { value: '100' } });
    expect(screen.getByRole('button', { name: /Explain availability/ }).hasAttribute('disabled')).toBe(true);
    expect(screen.queryByTestId('ai-explanation')).toBeNull();
  });
});
