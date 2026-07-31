import { describe, it, expect, beforeEach } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import { http, HttpResponse } from 'msw';
import { server } from '../mocks/server.js';
import questionReducer, {
  fetchQuestions,
  fetchQuestionById,
  postQuestion,
  voteQuestion,
  voteAnswer,
  postAnswer,
} from '../../src/reducers/questionSlice.js';
import userReducer from '../../src/reducers/userSlice.js';
import { mockQuestions, mockAnswers, mockUsers } from '../mocks/mockData.js';

const mockUserInfo = {
  userId: mockUsers.user1.userId,
  name: mockUsers.user1.name,
  token: mockUsers.user1.token,
};

const createTestStore = () =>
  configureStore({
    reducer: { question: questionReducer, user: userReducer },
    preloadedState: {
      user: { userInfo: mockUserInfo, login: { status: 'idle', error: null }, registration: { status: 'idle', error: null } },
    },
  });

describe('Question Flow Integration Tests', () => {
  let store;

  beforeEach(() => {
    store = createTestStore();
  });

  describe('fetchQuestions', () => {
    it('fetches all questions and stores them in state', async () => {
      await store.dispatch(fetchQuestions());
      const state = store.getState().question;
      expect(state.questions).toHaveLength(mockQuestions.length);
      expect(state.questions[0].title).toBe(mockQuestions[0].title);
      expect(state.loading).toBe(false);
      expect(state.error).toBeNull();
    });
  });

  describe('fetchQuestionById', () => {
    it('fetches a single question and sets currentQuestion', async () => {
      await store.dispatch(fetchQuestionById('question-1'));
      const state = store.getState().question;
      expect(state.currentQuestion).not.toBeNull();
      expect(state.currentQuestion._id).toBe('question-1');
      expect(state.currentQuestion.title).toBe(mockQuestions[0].title);
      expect(state.loading).toBe(false);
    });

    it('sets error state for a non-existent question', async () => {
      await store.dispatch(fetchQuestionById('non-existent-id'));
      const state = store.getState().question;
      expect(state.error).toBeTruthy();
      expect(state.currentQuestion).toBeNull();
    });
  });

  describe('postQuestion', () => {
    it('creates a new question and adds it to the list', async () => {
      const payload = {
        title: 'How does Redux Toolkit work?',
        description: 'Explain RTK.',
        tags: ['tag-1'],
      };
      await store.dispatch(postQuestion(payload));
      const state = store.getState().question;
      expect(state.questions.some((q) => q.title === payload.title)).toBe(true);
      expect(state.currentQuestion.title).toBe(payload.title);
      expect(state.loading).toBe(false);
    });
  });

  describe('voteQuestion', () => {
    it('upvotes a question and increases its voteCount', async () => {
      await store.dispatch(fetchQuestionById('question-1'));
      const currentQ = store.getState().question.currentQuestion;
      const initialVoteCount = currentQ.voteCount;

      await store.dispatch(voteQuestion({ question: currentQ, voteType: 'upvote' }));

      const state = store.getState().question;
      expect(state.currentQuestion.voteCount).toBe(initialVoteCount + 1);
      expect(state.loading).toBe(false);
    });

    it('downvotes a question and decreases its voteCount', async () => {
      await store.dispatch(fetchQuestionById('question-1'));
      const currentQ = store.getState().question.currentQuestion;
      const initialVoteCount = currentQ.voteCount;

      await store.dispatch(voteQuestion({ question: currentQ, voteType: 'downvote' }));

      const state = store.getState().question;
      expect(state.currentQuestion.voteCount).toBe(initialVoteCount - 1);
    });
  });

  describe('voteAnswer', () => {
    it('upvotes an answer and increases its voteCount in currentQuestion', async () => {
      await store.dispatch(fetchQuestionById('question-1'));
      const answer = store.getState().question.currentQuestion.answers.find(
        (a) => a._id === mockAnswers[0]._id,
      );
      const initialVoteCount = answer.voteCount;

      await store.dispatch(voteAnswer({ answer, voteType: 'upvote' }));

      const answers = store.getState().question.currentQuestion.answers;
      const updated = answers.find((a) => a._id === mockAnswers[0]._id);
      expect(updated.voteCount).toBe(initialVoteCount + 1);
    });

    it('downvotes an answer and decreases its voteCount in currentQuestion', async () => {
      await store.dispatch(fetchQuestionById('question-1'));
      const answer = store.getState().question.currentQuestion.answers.find(
        (a) => a._id === mockAnswers[0]._id,
      );
      const initialVoteCount = answer.voteCount;

      await store.dispatch(voteAnswer({ answer, voteType: 'downvote' }));

      const answers = store.getState().question.currentQuestion.answers;
      const updated = answers.find((a) => a._id === mockAnswers[0]._id);
      expect(updated.voteCount).toBe(initialVoteCount - 1);
    });
  });

  describe('postAnswer', () => {
    it('posts an answer and appends it to currentQuestion', async () => {
      // Add MSW handler for the backend-correct path
      server.use(
        http.post('http://localhost:3000/api/questions/question-1/answers', async ({ request }) => {
          const body = await request.json();
          return HttpResponse.json(
            {
              data: {
                _id: 'new-answer-1',
                answerText: body.answerText,
                author: { _id: body.author, name: mockUsers.user1.name },
                voteCount: 0,
                upvotes: [],
                downvotes: [],
                createdAt: new Date().toISOString(),
              },
            },
            { status: 201 },
          );
        }),
      );

      await store.dispatch(fetchQuestionById('question-1'));
      const initialAnswerCount = store.getState().question.currentQuestion.answerCount;

      await store.dispatch(
        postAnswer({
          questionId: 'question-1',
          answerText: 'This is a test answer.',
        }),
      );

      const state = store.getState().question;
      expect(
        state.currentQuestion.answers.some((a) => a.answerText === 'This is a test answer.'),
      ).toBe(true);
      expect(state.currentQuestion.answerCount).toBe(initialAnswerCount + 1);
    });
  });
});
