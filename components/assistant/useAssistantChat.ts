"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";

import type { ResolvedEvidence } from "@/lib/ai/context/portfolioFacts";

import { buildCompletedHistory } from "./assistant.logic";
import type { MessageItem } from "./types";

type ChatState = {
  messages: MessageItem[];
  loading: boolean;
};

type ChatAction =
  | { type: "start_question"; userMessage: MessageItem }
  | { type: "start_retry_latest"; errorMessageId: string }
  | {
    type: "start_retry_paired";
    errorMessageId: string;
    pairedUserId: string | null;
    userMessage: MessageItem;
  }
  | { type: "finish_turn"; assistantMessage: MessageItem }
  | { type: "set_loading"; loading: boolean }
  | { type: "clear" };

function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case "start_question":
      return {
        messages: [...state.messages, action.userMessage],
        loading: true,
      };
    case "start_retry_latest":
      return {
        messages: state.messages.filter(
          (msg) => msg.id !== action.errorMessageId,
        ),
        loading: true,
      };
    case "start_retry_paired":
      return {
        messages: [
          ...state.messages.filter(
            (msg) =>
              msg.id !== action.errorMessageId &&
              msg.id !== action.pairedUserId,
          ),
          action.userMessage,
        ],
        loading: true,
      };
    case "finish_turn":
      return {
        messages: [...state.messages, action.assistantMessage],
        loading: false,
      };
    case "set_loading":
      return state.loading === action.loading
        ? state
        : { ...state, loading: action.loading };
    case "clear":
      return { messages: [], loading: false };
  }
}

type UseAssistantChatOptions = {
  pathname: string;
  activeChapterId?: string;
};

/** Manages portfolio assistant messages, draft input, retries, and request cancellation. */
export function useAssistantChat({
  pathname,
  activeChapterId,
}: UseAssistantChatOptions) {
  const [state, dispatch] = useReducer(chatReducer, {
    messages: [],
    loading: false,
  });
  const [input, setInput] = useState("");
  const nextIdRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesRef = useRef<MessageItem[]>(state.messages);

  useEffect(() => {
    messagesRef.current = state.messages;
  }, [state.messages]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current !== null) {
        const controller = abortControllerRef.current;
        abortControllerRef.current = null;
        controller.abort();
      }
    };
  }, []);

  const stopGeneration = useCallback(() => {
    const controller = abortControllerRef.current;
    if (!controller) {
      return;
    }
    controller.abort();
  }, []);

  const runAssistantRequest = useCallback(
    async (
      question: string,
      historyPayload: Array<{ role: "user" | "assistant"; text: string }>,
    ) => {
      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const response = await fetch("/api/assistant", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            question,
            pathname,
            ...(activeChapterId ? { chapterId: activeChapterId } : {}),
            history: historyPayload,
          }),
        });

        if (abortControllerRef.current !== controller) {
          return;
        }

        const payload = (await response.json().catch(() => ({}))) as {
          answer?: string;
          evidence?: ResolvedEvidence[];
          followUps?: string[];
          outOfScope?: boolean;
          error?: string;
          code?: string;
        };

        if (!response.ok) {
          const message =
            payload.error ||
            "Could not get an answer right now. Please try again shortly.";
          const errorMsg: MessageItem = {
            id: `assistant-${++nextIdRef.current}`,
            role: "assistant",
            text: message,
            evidence: [],
            followUps: [],
            error: true,
            retryQuestion: question,
          };
          dispatch({ type: "finish_turn", assistantMessage: errorMsg });
          return;
        }

        const assistantMsg: MessageItem = {
          id: `assistant-${++nextIdRef.current}`,
          role: "assistant",
          text: payload.answer ?? "",
          evidence: Array.isArray(payload.evidence) ? payload.evidence : [],
          followUps: Array.isArray(payload.followUps) ? payload.followUps : [],
          outOfScope: Boolean(payload.outOfScope),
        };

        dispatch({ type: "finish_turn", assistantMessage: assistantMsg });
      } catch {
        if (abortControllerRef.current !== controller) {
          return;
        }

        if (controller.signal.aborted) {
          const stoppedMsg: MessageItem = {
            id: `assistant-${++nextIdRef.current}`,
            role: "assistant",
            text: "Generation stopped.",
            evidence: [],
            followUps: [],
            error: true,
            cancelled: true,
            retryQuestion: question,
          };
          dispatch({ type: "finish_turn", assistantMessage: stoppedMsg });
          return;
        }

        const networkErrorMsg: MessageItem = {
          id: `assistant-${++nextIdRef.current}`,
          role: "assistant",
          text: "Network error while reaching the assistant. Please check your connection and try again.",
          evidence: [],
          followUps: [],
          error: true,
          retryQuestion: question,
        };
        dispatch({ type: "finish_turn", assistantMessage: networkErrorMsg });
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
          dispatch({ type: "set_loading", loading: false });
        }
      }
    },
    [activeChapterId, pathname],
  );

  const askQuestion = useCallback(
    async (rawText: string) => {
      const question = rawText.trim();
      if (!question || abortControllerRef.current !== null || state.loading) {
        return;
      }

      setInput("");

      const userMsg: MessageItem = {
        id: `user-${++nextIdRef.current}`,
        role: "user",
        text: question,
      };

      const historyPayload = buildCompletedHistory(messagesRef.current);
      dispatch({ type: "start_question", userMessage: userMsg });
      await runAssistantRequest(question, historyPayload);
    },
    [runAssistantRequest, state.loading],
  );

  const retryTurn = useCallback(
    async (errorMessageId: string, rawRetryQuestion?: string) => {
      const question = rawRetryQuestion?.trim();
      if (!question || abortControllerRef.current !== null || state.loading) {
        return;
      }

      const currentMessages = messagesRef.current;
      const errorIdx = currentMessages.findIndex(
        (msg) => msg.id === errorMessageId,
      );
      if (errorIdx === -1) {
        await askQuestion(question);
        return;
      }

      const isLatestTurn = errorIdx === currentMessages.length - 1;
      if (isLatestTurn) {
        const priorMessages = currentMessages.slice(
          0,
          Math.max(0, errorIdx - 1),
        );
        const historyPayload = buildCompletedHistory(priorMessages);
        dispatch({ type: "start_retry_latest", errorMessageId });
        await runAssistantRequest(question, historyPayload);
        return;
      }

      const pairedUserId =
        errorIdx > 0 &&
          currentMessages[errorIdx - 1]?.role === "user" &&
          currentMessages[errorIdx - 1]?.text === question
          ? (currentMessages[errorIdx - 1]?.id ?? null)
          : null;

      const remaining = currentMessages.filter(
        (msg) => msg.id !== errorMessageId && msg.id !== pairedUserId,
      );
      const historyPayload = buildCompletedHistory(remaining);
      const freshUserMsg: MessageItem = {
        id: `user-${++nextIdRef.current}`,
        role: "user",
        text: question,
      };

      dispatch({
        type: "start_retry_paired",
        errorMessageId,
        pairedUserId,
        userMessage: freshUserMsg,
      });
      await runAssistantRequest(question, historyPayload);
    },
    [askQuestion, runAssistantRequest, state.loading],
  );

  const clearChat = useCallback(() => {
    if (abortControllerRef.current !== null) {
      const controller = abortControllerRef.current;
      abortControllerRef.current = null;
      controller.abort();
    }
    dispatch({ type: "clear" });
  }, []);

  return {
    messages: state.messages,
    loading: state.loading,
    input,
    setInput,
    askQuestion,
    retryTurn,
    stopGeneration,
    clearChat,
  };
}