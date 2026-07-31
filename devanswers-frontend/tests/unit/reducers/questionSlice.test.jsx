import { describe, it, expect } from 'vitest';
import questionReducer, {
  fetchQuestions,
  postQuestion,
} from '../../../src/reducers/questionSlice.js';

const initialState = {
  questions: [],
  currentQuestion: null,
  loading: false,
  error: null,
};

const mockQuestion = {
  _id: 'q-1',
  title: 'How does React work?',
  description: 'Explain the React lifecycle.',
  voteCount: 5,
  upvotes: [],
  downvotes: [],
  answers: [],
  answerCount: 0,
  tags: [],
  author: { _id: 'u-1', name: 'Alice' },
  createdAt: new Date().toISOString(),
};

describe('questionSlice reducer', () => {
  // ── Initial state ─────────────────────────────────────────────────────────
  it('returns the correct initial state', () => {
    const state = questionReducer(undefined, { type: '@@INIT' });
    expect(state.questions).toEqual([]);
    expect(state.currentQuestion).toBeNull();
    expect(state.loading).toBe(false);
    expect(state.error).toBeNull();
  });

  // ── fetchQuestions ────────────────────────────────────────────────────────
  describe('fetchQuestions', () => {
    it('sets loading true and clears error on pending', () => {
      const state = questionReducer(
        { ...initialState, error: 'old error' },
        fetchQuestions.pending('req-1'),
      );
      expect(state.loading).toBe(true);
      expect(state.error).toBeNull();
    });

    it('stores questions and clears loading on fulfilled', () => {
      const pending = questionReducer(initialState, fetchQuestions.pending('req-1'));
      const state = questionReducer(
        pending,
        fetchQuestions.fulfilled([mockQuestion], 'req-1'),
      );
      expect(state.loading).toBe(false);
      expect(state.questions).toEqual([mockQuestion]);
      expect(state.error).toBeNull();
    });

    it('sets error and clears loading on rejected', () => {
      const pending = questionReducer(initialState, fetchQuestions.pending('req-1'));
      const state = questionReducer(
        pending,
        fetchQuestions.rejected(new Error(), 'req-1', undefined, 'Network error'),
      );
      expect(state.loading).toBe(false);
      expect(state.error).toBe('Network error');
      expect(state.questions).toEqual([]);
    });
  });

  // ── postQuestion ──────────────────────────────────────────────────────────
  describe('postQuestion', () => {
    const thunkArg = { title: 'New Question', description: 'Body text', tags: [] };

    it('sets loading true on pending', () => {
      const state = questionReducer(initialState, postQuestion.pending('req-1', thunkArg));
      expect(state.loading).toBe(true);
    });

    it('adds question to list and sets currentQuestion on fulfilled', () => {
      const pending = questionReducer(initialState, postQuestion.pending('req-1', thunkArg));
      const state = questionReducer(
        pending,
        postQuestion.fulfilled(mockQuestion, 'req-1', thunkArg),
      );
      expect(state.loading).toBe(false);
      expect(state.questions).toContainEqual(mockQuestion);
      expect(state.currentQuestion).toEqual(mockQuestion);
    });

    it('sets error and clears loading on rejected', () => {
      const pending = questionReducer(initialState, postQuestion.pending('req-1', thunkArg));
      const state = questionReducer(
        pending,
        postQuestion.rejected(new Error(), 'req-1', thunkArg, 'Unauthorized'),
      );
      expect(state.loading).toBe(false);
      expect(state.error).toBe('Unauthorized');
    });
  });
});

