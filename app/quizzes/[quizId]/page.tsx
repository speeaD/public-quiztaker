/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-explicit-any */
// app/public/quiz/[quizId]/page.tsx
"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import { Clock, BookOpen, AlertCircle, ChevronLeft, ChevronRight, Send, AlertTriangle } from "lucide-react";

interface Question {
  _id: string;
  type: 'multiple-choice' | 'essay' | 'true-false' | 'fill-in-the-blanks';
  question: string;
  options?: string[];
  points: number;
  order: number;
}

interface QuestionSet {
  _id: string;
  title: string;
  order: number;
  totalPoints: number;
  questions: Question[];
}

interface Quiz {
  _id: string;
  settings: {
    title: string;
    description: string;
    instructions: string;
    duration: {
      hours: number;
      minutes: number;
      seconds: number;
    };
    displayCalculator: boolean;
    looseFocus: boolean; // Focus loss detection enabled
  };
  questionSets: Array<{
    _id: string;
    title: string;
    order: number;
    totalPoints: number;
    questionCount: number;
  }>;
  totalPoints: number;
}

export default function PublicQuizTakePage() {
  const router = useRouter();
  const params = useParams();
  const quizId = params.quizId as string;

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [currentQuestionSetIndex, setCurrentQuestionSetIndex] = useState(0);
  const [currentQuestionSet, setCurrentQuestionSet] = useState<QuestionSet | null>(null);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [showInstructions, setShowInstructions] = useState(true);
  const [focusLossCount, setFocusLossCount] = useState(0);
  const [showFocusWarning, setShowFocusWarning] = useState(false);

  // Refs to prevent multiple submissions
  const isSubmittingRef = useRef(false);
  const hasSubmittedRef = useRef(false);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Storage keys for persistence
  const STORAGE_KEYS = {
    START_TIME: `quiz_${quizId}_start_time`,
    TIME_REMAINING: `quiz_${quizId}_time_remaining`,
    ANSWERS: `quiz_${quizId}_answers`,
    CURRENT_SET: `quiz_${quizId}_current_set`,
    FOCUS_LOSS_COUNT: `quiz_${quizId}_focus_loss_count`,
    QUIZ_STARTED: `quiz_${quizId}_started`,
  };

  // Load quiz and restore state
  useEffect(() => {
    // Check if student info exists
    const email = sessionStorage.getItem('student_email');
    const name = sessionStorage.getItem('student_name');

    if (!email || !name) {
      router.push('/public');
      return;
    }

    fetchQuiz();
    restoreQuizState();
  }, [quizId, router]);

  // Timer effect
  useEffect(() => {
    if (startTime && timeRemaining > 0 && !showInstructions) {
      timerIntervalRef.current = setInterval(() => {
        setTimeRemaining(prev => {
          const newTime = prev - 1;
          
          // Save time remaining to localStorage
          localStorage.setItem(STORAGE_KEYS.TIME_REMAINING, newTime.toString());
          
          if (newTime <= 0) {
            clearInterval(timerIntervalRef.current!);
            handleAutoSubmit('timeout');
            return 0;
          }
          return newTime;
        });
      }, 1000);

      return () => {
        if (timerIntervalRef.current) {
          clearInterval(timerIntervalRef.current);
        }
      };
    }
  }, [startTime, timeRemaining, showInstructions]);

  // Focus loss detection
  useEffect(() => {
    if (!quiz || !startTime || showInstructions) return;

    const handleVisibilityChange = () => {
      if (document.hidden && quiz.settings.looseFocus && !hasSubmittedRef.current) {
        const currentCount = focusLossCount + 1;
        setFocusLossCount(currentCount);
        localStorage.setItem(STORAGE_KEYS.FOCUS_LOSS_COUNT, currentCount.toString());

        // Show warning
        setShowFocusWarning(true);
        setTimeout(() => setShowFocusWarning(false), 3000);

        // Auto-submit on focus loss if enabled
        handleAutoSubmit('focus-loss');
      }
    };

    const handleBlur = () => {
      if (quiz.settings.looseFocus && !hasSubmittedRef.current) {
        const currentCount = focusLossCount + 1;
        setFocusLossCount(currentCount);
        localStorage.setItem(STORAGE_KEYS.FOCUS_LOSS_COUNT, currentCount.toString());
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
    };
  }, [quiz, startTime, showInstructions, focusLossCount]);

  // Save answers to localStorage whenever they change
  useEffect(() => {
    if (Object.keys(answers).length > 0) {
      localStorage.setItem(STORAGE_KEYS.ANSWERS, JSON.stringify(answers));
    }
  }, [answers]);

  // Prevent page refresh/close during quiz
  useEffect(() => {
    if (startTime && !showInstructions && !hasSubmittedRef.current) {
      const handleBeforeUnload = (e: BeforeUnloadEvent) => {
        e.preventDefault();
        e.returnValue = 'You have an active quiz. Are you sure you want to leave?';
        return e.returnValue;
      };

      window.addEventListener('beforeunload', handleBeforeUnload);
      
      return () => {
        window.removeEventListener('beforeunload', handleBeforeUnload);
      };
    }
  }, [startTime, showInstructions]);

  const restoreQuizState = () => {
    try {
      // Check if quiz was previously started
      const wasStarted = localStorage.getItem(STORAGE_KEYS.QUIZ_STARTED);
      if (!wasStarted) return;

      // Restore start time
      const savedStartTime = localStorage.getItem(STORAGE_KEYS.START_TIME);
      if (savedStartTime) {
        setStartTime(new Date(savedStartTime));
        setShowInstructions(false);
      }

      // Restore time remaining
      const savedTimeRemaining = localStorage.getItem(STORAGE_KEYS.TIME_REMAINING);
      if (savedTimeRemaining) {
        const timeLeft = parseInt(savedTimeRemaining, 10);
        if (timeLeft > 0) {
          setTimeRemaining(timeLeft);
        } else {
          // Time has expired
          handleAutoSubmit('timeout');
        }
      }

      // Restore answers
      const savedAnswers = localStorage.getItem(STORAGE_KEYS.ANSWERS);
      if (savedAnswers) {
        setAnswers(JSON.parse(savedAnswers));
      }

      // Restore current question set
      const savedCurrentSet = localStorage.getItem(STORAGE_KEYS.CURRENT_SET);
      if (savedCurrentSet) {
        const setIndex = parseInt(savedCurrentSet, 10);
        setCurrentQuestionSetIndex(setIndex);
        fetchQuestionSet(setIndex + 1);
      }

      // Restore focus loss count
      const savedFocusLossCount = localStorage.getItem(STORAGE_KEYS.FOCUS_LOSS_COUNT);
      if (savedFocusLossCount) {
        setFocusLossCount(parseInt(savedFocusLossCount, 10));
      }
    } catch (err) {
      console.error('Error restoring quiz state:', err);
    }
  };

  const clearQuizState = () => {
    Object.values(STORAGE_KEYS).forEach(key => {
      localStorage.removeItem(key);
    });
  };

  const fetchQuiz = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(`/api/public/quiz/${quizId}`);

      if (!response.ok) {
        throw new Error('Failed to load quiz');
      }

      const data = await response.json();
      setQuiz(data.quiz);
      
      // Only set time remaining if not restored from storage
      const savedTimeRemaining = localStorage.getItem(STORAGE_KEYS.TIME_REMAINING);
      if (!savedTimeRemaining) {
        const duration = data.quiz.settings.duration;
        const totalSeconds = (duration.hours * 3600) + (duration.minutes * 60) + duration.seconds;
        setTimeRemaining(totalSeconds);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load quiz');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchQuestionSet = async (order: number) => {
    try {
      const response = await fetch(`/api/public/quiz/${quizId}/question-set/${order}`);

      if (!response.ok) {
        throw new Error('Failed to load questions');
      }

      const data = await response.json();
      setCurrentQuestionSet(data.questionSet);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load questions');
    }
  };

  const handleStartQuiz = () => {
    const now = new Date();
    setShowInstructions(false);
    setStartTime(now);
    
    // Save quiz state
    localStorage.setItem(STORAGE_KEYS.QUIZ_STARTED, 'true');
    localStorage.setItem(STORAGE_KEYS.START_TIME, now.toISOString());
    localStorage.setItem(STORAGE_KEYS.TIME_REMAINING, timeRemaining.toString());
    localStorage.setItem(STORAGE_KEYS.CURRENT_SET, '0');
    
    fetchQuestionSet(1);
  };

  const handleAnswerChange = (questionId: string, answer: any) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }));
  };

  const handleNextQuestionSet = () => {
    if (currentQuestionSetIndex < (quiz?.questionSets.length || 0) - 1) {
      const nextIndex = currentQuestionSetIndex + 1;
      setCurrentQuestionSetIndex(nextIndex);
      localStorage.setItem(STORAGE_KEYS.CURRENT_SET, nextIndex.toString());
      fetchQuestionSet(nextIndex + 1);
    }
  };

  const handlePreviousQuestionSet = () => {
    if (currentQuestionSetIndex > 0) {
      const prevIndex = currentQuestionSetIndex - 1;
      setCurrentQuestionSetIndex(prevIndex);
      localStorage.setItem(STORAGE_KEYS.CURRENT_SET, prevIndex.toString());
      fetchQuestionSet(prevIndex + 1);
    }
  };

  const handleAutoSubmit = useCallback(async (reason: 'timeout' | 'focus-loss') => {
    if (isSubmittingRef.current || hasSubmittedRef.current) return;
    
    isSubmittingRef.current = true;
    hasSubmittedRef.current = true;
    setIsSubmitting(true);

    await submitQuiz(reason);
  }, []);

  const handleManualSubmit = async () => {
    if (isSubmittingRef.current || hasSubmittedRef.current) return;
    
    // Confirm submission
    const confirmedSubmit = window.confirm(
      'Are you sure you want to submit your quiz? You cannot change your answers after submission.'
    );
    
    if (!confirmedSubmit) return;

    isSubmittingRef.current = true;
    hasSubmittedRef.current = true;
    setIsSubmitting(true);

    await submitQuiz('manual');
  };

  const submitQuiz = async (submissionType: 'manual' | 'timeout' | 'focus-loss') => {
    const email = sessionStorage.getItem('student_email');
    const name = sessionStorage.getItem('student_name');
    const combination = sessionStorage.getItem('question_set_combination');

    if (!email || !name || !combination) {
      alert('Session expired. Please start over.');
      router.push('/public');
      return;
    }

    if (!startTime) return;

    // Clear timer
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }

    const timeTaken = Math.floor((new Date().getTime() - startTime.getTime()) / 1000);

    // Format answers for submission
    const formattedAnswers = Object.keys(answers).map(questionId => ({
      questionId,
      answer: answers[questionId]
    }));

    try {
      const response = await fetch(`/api/public/quiz/${quizId}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          name,
          questionSetCombination: JSON.parse(combination),
          answers: formattedAnswers,
          timeTaken,
          submissionType,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to submit quiz');
      }

      const data = await response.json();
      
      // Clear quiz state from localStorage
      clearQuizState();
      
      // Store submission ID and navigate to results
      sessionStorage.setItem('submission_id', data.submission.id);
      
      // Show different messages based on submission type
      if (submissionType === 'timeout') {
        alert('Time is up! Your quiz has been automatically submitted.');
      } else if (submissionType === 'focus-loss') {
        alert('You left the quiz window. Your quiz has been automatically submitted.');
      }
      
      router.push(`/results/${data.submission.id}`);
    } catch (err) {
      console.error('Submit error:', err);
      alert(err instanceof Error ? err.message : 'Failed to submit quiz');
      isSubmittingRef.current = false;
      hasSubmittedRef.current = false;
      setIsSubmitting(false);
    }
  };

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    const parts = [];
    if (hours > 0) parts.push(`${hours}h`);
    parts.push(`${minutes}m`);
    parts.push(`${secs}s`);
    
    return parts.join(' ');
  };

  const isLastQuestionSet = currentQuestionSetIndex === (quiz?.questionSets.length || 0) - 1;
  const answeredCount = currentQuestionSet?.questions.filter(q => answers[q._id] !== undefined).length || 0;
  const totalQuestions = currentQuestionSet?.questions.length || 0;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading quiz...</p>
        </div>
      </div>
    );
  }

  if (error || !quiz) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-lg p-8 max-w-md text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Error</h2>
          <p className="text-gray-600 mb-6">{error || 'Quiz not found'}</p>
          <button
            onClick={() => router.push('/public')}
            className="px-6 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  if (showInstructions) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-2xl p-8 max-w-3xl w-full">
          <div className="text-center mb-6">
            <BookOpen className="w-16 h-16 text-indigo-600 mx-auto mb-4" />
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{quiz.settings.title}</h1>
            {quiz.settings.description && (
              <p className="text-gray-600">{quiz.settings.description}</p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-indigo-50 rounded-lg p-4 text-center">
              <Clock className="w-8 h-8 text-indigo-600 mx-auto mb-2" />
              <p className="text-sm text-gray-600">Duration</p>
              <p className="text-lg font-bold text-gray-900">{formatTime(timeRemaining)}</p>
            </div>
            <div className="bg-purple-50 rounded-lg p-4 text-center">
              <BookOpen className="w-8 h-8 text-purple-600 mx-auto mb-2" />
              <p className="text-sm text-gray-600">Question Sets</p>
              <p className="text-lg font-bold text-gray-900">{quiz.questionSets.length}</p>
            </div>
            <div className="bg-green-50 rounded-lg p-4 text-center">
              <Send className="w-8 h-8 text-green-600 mx-auto mb-2" />
              <p className="text-sm text-gray-600">Total Points</p>
              <p className="text-lg font-bold text-gray-900">{quiz.totalPoints}</p>
            </div>
          </div>

          {quiz.settings.looseFocus && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-bold text-red-900 mb-1">Warning: Focus Detection Enabled</h3>
                  <p className="text-sm text-red-700">
                    If you switch tabs, minimize the window, or leave this page during the quiz, 
                    your quiz will be <strong>automatically submitted</strong>. Stay focused!
                  </p>
                </div>
              </div>
            </div>
          )}

          {quiz.settings.instructions && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 mb-6">
              <h3 className="font-bold text-gray-900 mb-2">Instructions:</h3>
              <p className="text-gray-700 whitespace-pre-wrap">{quiz.settings.instructions}</p>
            </div>
          )}

          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <h3 className="font-bold text-gray-900 mb-3">Question Sets:</h3>
            <div className="space-y-2">
              {quiz.questionSets.map((qs, index) => (
                <div key={qs._id} className="flex items-center justify-between">
                  <span className="text-gray-700">
                    {index + 1}. {qs.title}
                  </span>
                  <span className="text-sm text-gray-500">
                    {qs.questionCount} questions • {qs.totalPoints} pts
                  </span>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={handleStartQuiz}
            className="w-full py-4 bg-indigo-600 text-white rounded-lg font-bold text-lg hover:bg-indigo-700 transition-colors shadow-lg hover:shadow-xl"
          >
            Start Quiz
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      {/* Focus Warning Overlay */}
      {showFocusWarning && (
        <div className="fixed top-4 right-4 bg-red-600 text-white px-6 py-4 rounded-lg shadow-2xl z-50 animate-pulse">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-6 h-6" />
            <div>
              <p className="font-bold">Focus Lost!</p>
              <p className="text-sm">Quiz auto-submitted</p>
            </div>
          </div>
        </div>
      )}

      {/* Header with Timer */}
      <header className="bg-white shadow-md border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-gray-900">{quiz.settings.title}</h1>
              <p className="text-sm text-gray-600">
                {currentQuestionSet?.title} ({answeredCount}/{totalQuestions} answered)
              </p>
            </div>
            <div className="flex items-center gap-4">
              {quiz.settings.looseFocus && focusLossCount > 0 && (
                <div className="flex items-center gap-2 px-3 py-2 bg-red-100 text-red-700 rounded-lg text-sm">
                  <AlertTriangle className="w-4 h-4" />
                  <span className="font-semibold">Focus: {focusLossCount}</span>
                </div>
              )}
              <div className={`flex items-center gap-2 px-4 py-2 rounded-lg ${
                timeRemaining < 300 ? 'bg-red-100 text-red-700' : 'bg-indigo-100 text-indigo-700'
              }`}>
                <Clock className="w-5 h-5" />
                <span className="font-bold text-lg">{formatTime(timeRemaining)}</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Question Set Progress */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex gap-2">
            {quiz.questionSets.map((qs, index) => (
              <div
                key={qs._id}
                className={`flex-1 h-2 rounded-full ${
                  index < currentQuestionSetIndex
                    ? 'bg-green-500'
                    : index === currentQuestionSetIndex
                    ? 'bg-indigo-600'
                    : 'bg-gray-200'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Questions */}
      <main className="max-w-4xl mx-auto px-4 py-8">
        {currentQuestionSet && (
          <div className="space-y-6">
            {currentQuestionSet.questions.map((question, index) => (
              <div key={question._id} className="bg-white rounded-xl shadow-md p-6">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-10 h-10 bg-indigo-600 text-white rounded-full flex items-center justify-center font-bold">
                    {index + 1}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-gray-900">{question.question}</h3>
                      <span className="text-sm font-semibold text-indigo-600">
                        {question.points} {question.points === 1 ? 'pt' : 'pts'}
                      </span>
                    </div>

                    {/* Multiple Choice */}
                    {question.type === 'multiple-choice' && question.options && (
                      <div className="space-y-2">
                        {question.options.map((option, optIndex) => (
                          <label
                            key={optIndex}
                            className={`flex items-center p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                              answers[question._id] === option
                                ? 'border-indigo-600 bg-indigo-50'
                                : 'border-gray-200 hover:border-indigo-300 hover:bg-gray-50'
                            }`}
                          >
                            <input
                              type="radio"
                              name={question._id}
                              value={option}
                              checked={answers[question._id] === option}
                              onChange={(e) => handleAnswerChange(question._id, e.target.value)}
                              className="mr-3"
                            />
                            <span className="text-gray-900">{option}</span>
                          </label>
                        ))}
                      </div>
                    )}

                    {/* True/False */}
                    {question.type === 'true-false' && (
                      <div className="space-y-2">
                        {['true', 'false'].map((option) => (
                          <label
                            key={option}
                            className={`flex items-center p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                              answers[question._id] === option
                                ? 'border-indigo-600 bg-indigo-50'
                                : 'border-gray-200 hover:border-indigo-300 hover:bg-gray-50'
                            }`}
                          >
                            <input
                              type="radio"
                              name={question._id}
                              value={option}
                              checked={answers[question._id] === option}
                              onChange={(e) => handleAnswerChange(question._id, e.target.value)}
                              className="mr-3"
                            />
                            <span className="text-gray-900 capitalize">{option}</span>
                          </label>
                        ))}
                      </div>
                    )}

                    {/* Fill in the Blanks */}
                    {question.type === 'fill-in-the-blanks' && (
                      <input
                        type="text"
                        value={answers[question._id] || ''}
                        onChange={(e) => handleAnswerChange(question._id, e.target.value)}
                        placeholder="Enter your answer..."
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-indigo-600"
                      />
                    )}

                    {/* Essay */}
                    {question.type === 'essay' && (
                      <textarea
                        value={answers[question._id] || ''}
                        onChange={(e) => handleAnswerChange(question._id, e.target.value)}
                        placeholder="Type your answer here..."
                        rows={6}
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-indigo-600 resize-none"
                      />
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between mt-8">
          <button
            onClick={handlePreviousQuestionSet}
            disabled={currentQuestionSetIndex === 0}
            className="flex items-center gap-2 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
            Previous Set
          </button>

          {isLastQuestionSet ? (
            <button
              onClick={handleManualSubmit}
              disabled={isSubmitting}
              className="flex items-center gap-2 px-8 py-3 bg-green-600 text-white rounded-lg font-bold hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-lg hover:shadow-xl"
            >
              {isSubmitting ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="w-5 h-5" />
                  Submit Quiz
                </>
              )}
            </button>
          ) : (
            <button
              onClick={handleNextQuestionSet}
              className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition-colors"
            >
              Next Set
              <ChevronRight className="w-5 h-5" />
            </button>
          )}
        </div>
      </main>
    </div>
  );
}