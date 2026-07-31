import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  getAllQuestions,
  getQuestionById,
  createQuestion,
  upvoteQuestion,
  downvoteQuestion,
  createAnswerForQuestion,
} from "../services/questionService.js";
import { upvoteAnswer, downvoteAnswer } from "../services/answerService.js";

const initialState = {
  questions: [],
  currentQuestion: null,
  loading: false,
  error: null,
};

export const fetchQuestions = createAsyncThunk(
  "question/fetchQuestions",
  async (_, { rejectWithValue }) => {
    try {
      return await getAllQuestions();
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          "Failed to fetch questions",
      );
    }
  },
);

export const fetchQuestionById = createAsyncThunk(
  "question/fetchQuestionById",
  async (id, { rejectWithValue }) => {
    try {
      return await getQuestionById(id);
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          "Failed to fetch question",
      );
    }
  },
);

export const postQuestion = createAsyncThunk(
  "question/postQuestion",
  async ({ title, description, tags }, { rejectWithValue, getState }) => {
    try {
      const { userInfo } = getState().user;
      return await createQuestion(
        { title, description, tags, author: userInfo.userId },
        userInfo.token,
      );
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          "Failed to create question",
      );
    }
  },
);

export const voteQuestion = createAsyncThunk(
  "question/voteQuestion",
  async ({ question, voteType }, { rejectWithValue, getState }) => {
    try {
      const { token } = getState().user.userInfo;
      if (voteType === "upvote") {
        return await upvoteQuestion(question._id, token);
      }
      return await downvoteQuestion(question._id, token);
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          "Failed to vote on question",
      );
    }
  },
);

export const voteAnswer = createAsyncThunk(
  "question/voteAnswer",
  async ({ answer, voteType }, { rejectWithValue, getState }) => {
    try {
      const { token } = getState().user.userInfo;
      if (voteType === "upvote") {
        return await upvoteAnswer(answer._id, token);
      }
      return await downvoteAnswer(answer._id, token);
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          "Failed to vote on answer",
      );
    }
  },
);

export const postAnswer = createAsyncThunk(
  "question/postAnswer",
  async ({ questionId, answerText }, { rejectWithValue, getState }) => {
    try {
      const { token } = getState().user.userInfo;
      return await createAnswerForQuestion(questionId, answerText, token);
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          "Failed to post answer",
      );
    }
  },
);

const questionSlice = createSlice({
  name: "question",
  initialState,
  extraReducers: (builder) => {
    builder
      .addCase(fetchQuestions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchQuestions.fulfilled, (state, action) => {
        state.loading = false;
        state.questions = action.payload;
      })
      .addCase(fetchQuestions.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error.message;
      })
      .addCase(fetchQuestionById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchQuestionById.fulfilled, (state, action) => {
        state.loading = false;
        state.currentQuestion = action.payload;
      })
      .addCase(fetchQuestionById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error.message;
      })
      .addCase(postQuestion.pending, (state) => {
        state.loading = true;
      })
      .addCase(postQuestion.fulfilled, (state, action) => {
        state.loading = false;
        state.questions.push(action.payload);
        state.currentQuestion = action.payload;
      })
      .addCase(postQuestion.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error.message;
      });
    builder
      .addCase(voteQuestion.pending, (state) => {
        state.loading = true;
      })
      .addCase(voteQuestion.fulfilled, (state, action) => {
        state.loading = false;
        const { _id, upvotes, downvotes, voteCount } = action.payload;
        if (state.currentQuestion?._id === _id) {
          state.currentQuestion.upvotes = upvotes;
          state.currentQuestion.downvotes = downvotes;
          state.currentQuestion.voteCount = voteCount;
        }
        const qIdx = state.questions.findIndex((q) => q._id === _id);
        if (qIdx !== -1) {
          state.questions[qIdx].upvotes = upvotes;
          state.questions[qIdx].downvotes = downvotes;
          state.questions[qIdx].voteCount = voteCount;
        }
      })
      .addCase(voteQuestion.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error.message;
      })
      .addCase(voteAnswer.pending, (state) => {
        state.loading = true;
      })
      .addCase(voteAnswer.fulfilled, (state, action) => {
        state.loading = false;
        if (state.currentQuestion) {
          const aIdx = state.currentQuestion.answers.findIndex(
            (a) => a._id === action.payload._id,
          );
          if (aIdx !== -1) {
            state.currentQuestion.answers[aIdx].upvotes = action.payload.upvotes;
            state.currentQuestion.answers[aIdx].downvotes = action.payload.downvotes;
            state.currentQuestion.answers[aIdx].voteCount = action.payload.voteCount;
          }
        }
      })
      .addCase(voteAnswer.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error.message;
      })
      .addCase(postAnswer.pending, (state) => {
        state.loading = true;
      })
      .addCase(postAnswer.fulfilled, (state, action) => {
        state.loading = false;
        if (state.currentQuestion) {
          state.currentQuestion.answers.push(action.payload);
          state.currentQuestion.answerCount += 1;
        }
      })
      .addCase(postAnswer.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error.message;
      });
  },
});

export default questionSlice.reducer;
