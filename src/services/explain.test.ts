import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  buildMockExplanation,
  countSentences,
  isWithinSentenceLimit,
  isWithinOutputLength,
  requestExplanation,
  FALLBACK_EXPLANATION,
  MAX_EXPLANATION_SENTENCES,
  MAX_INPUT_LENGTH,
  MAX_OUTPUT_LENGTH,
} from '@/services/explain';

const VALID_INPUT = {
  roomName: 'Room 101',
  available: true,
  reasons: [],
  start: 660,
  end: 720,
};

afterEach(() => {
  vi.useRealTimers();
});

describe('mock explanation generation', () => {
  it('produces at most two sentences for an available slot', () => {
    const text = buildMockExplanation(VALID_INPUT);
    expect(countSentences(text)).toBeLessThanOrEqual(MAX_EXPLANATION_SENTENCES);
    expect(text).toMatch(/Room 101/);
    expect(text).toMatch(/11:00/);
  });

  it('produces at most two sentences for an unavailable slot and uses the first reason', () => {
    const text = buildMockExplanation({
      ...VALID_INPUT,
      available: false,
      reasons: ['Conflicts with "Standup" (10:00–11:00). Touching endpoints are OK.'],
    });
    expect(countSentences(text)).toBeLessThanOrEqual(MAX_EXPLANATION_SENTENCES);
    expect(text).toMatch(/unavailable/);
  });
});

describe('output validation', () => {
  it('counts sentences and rejects texts over the two-sentence budget', () => {
    expect(isWithinSentenceLimit('One sentence here.')).toBe(true);
    expect(isWithinSentenceLimit('First. Second. Third.')).toBe(false);
    expect(countSentences('No terminator')).toBe(0);
  });

  it('rejects overly long text with no punctuation, which sentence counting cannot see', () => {
    expect(isWithinOutputLength('A'.repeat(MAX_OUTPUT_LENGTH))).toBe(true);
    expect(isWithinOutputLength('A'.repeat(MAX_OUTPUT_LENGTH + 1))).toBe(false);
  });

  it('rejects an oversized roomName as invalid input', async () => {
    const outcome = await requestExplanation({
      ...VALID_INPUT,
      roomName: 'A'.repeat(MAX_INPUT_LENGTH + 1),
    });
    expect(outcome).toEqual({ ok: false, fallback: FALLBACK_EXPLANATION });
  });

  it('rejects an oversized reason string as invalid input', async () => {
    const outcome = await requestExplanation({
      ...VALID_INPUT,
      available: false,
      reasons: ['r'.repeat(MAX_INPUT_LENGTH + 1)],
    });
    expect(outcome).toEqual({ ok: false, fallback: FALLBACK_EXPLANATION });
  });

  it('accepts input fields exactly at the length limit', async () => {
    const outcome = await requestExplanation({
      ...VALID_INPUT,
      roomName: 'R'.repeat(MAX_INPUT_LENGTH),
    });
    expect(outcome.ok).toBe(true);
  });

  it('degrades to the fallback when valid fields combine into an over-budget output', async () => {
    // Both fields individually pass the 200-char input cap, but the generated
    // text exceeds the 400-char output cap, so the output check must reject it.
    const outcome = await requestExplanation({
      ...VALID_INPUT,
      available: false,
      roomName: 'R'.repeat(MAX_INPUT_LENGTH),
      reasons: ['r'.repeat(MAX_INPUT_LENGTH)],
    });
    expect(outcome).toEqual({ ok: false, fallback: FALLBACK_EXPLANATION });
  });
});

describe('requestExplanation failure handling', () => {
  it('returns the generated text on success, within the sentence budget', async () => {
    const outcome = await requestExplanation(VALID_INPUT, { timeoutMs: 1000 });
    expect(outcome.ok).toBe(true);
    if (outcome.ok) expect(isWithinSentenceLimit(outcome.text)).toBe(true);
  });

  it('degrades to the fallback on adapter error', async () => {
    const outcome = await requestExplanation(VALID_INPUT, { mode: 'error', timeoutMs: 1000 });
    expect(outcome).toEqual({ ok: false, fallback: FALLBACK_EXPLANATION });
  });

  it('degrades to the fallback when the adapter exceeds the deadline', async () => {
    vi.useFakeTimers();
    const pending = requestExplanation(VALID_INPUT, { mode: 'timeout', timeoutMs: 50 });
    const assertion = expect(pending).resolves.toEqual({
      ok: false,
      fallback: FALLBACK_EXPLANATION,
    });
    await vi.advanceTimersByTimeAsync(60);
    await assertion;
  });

  it('degrades to the fallback when the input is invalid', async () => {
    const outcome = await requestExplanation({ ...VALID_INPUT, roomName: '' });
    expect(outcome).toEqual({ ok: false, fallback: FALLBACK_EXPLANATION });
  });
});
