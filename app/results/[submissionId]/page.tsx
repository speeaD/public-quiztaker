/* eslint-disable @typescript-eslint/no-explicit-any */
// app/public/results/[submissionId]/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Award, Clock, CheckCircle, XCircle, Home, FileText } from "lucide-react";
import DashboardHeader from "@/app/components/DashboardHeader";

interface Answer {
  question: string;
  type: string;
  yourAnswer: any;
  correctAnswer: any;
  isCorrect: boolean | null;
  pointsAwarded: number;
  pointsPossible: number;
}

interface QuestionSetAnswers {
  questionSetTitle: string;
  order: number;
  answers: Answer[];
}

interface Submission {
  id: string;
  score: number;
  totalPoints: number;
  percentage: number;
  timeTaken: number;
  submittedAt: string;
  status: string;
  studentName: string;
  studentEmail: string;
  answersByQuestionSet?: QuestionSetAnswers[];
}

export default function PublicResultsPage() {
  const router = useRouter();
  const params = useParams();
  const submissionId = params.submissionId as string;

  const [submission, setSubmission] = useState<Submission | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAnswers, setShowAnswers] = useState(false);

  useEffect(() => {
    fetchResults();
  }, [submissionId]);

  const fetchResults = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(`/api/public/submission/${submissionId}`);

      if (!response.ok) {
        throw new Error('Failed to load results');
      }

      const data = await response.json();

      setSubmission(data.submission);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load results');
    } finally {
      setIsLoading(false);
    }
  };

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    const parts = [];
    if (hours > 0) parts.push(`${hours}h`);
    if (minutes > 0) parts.push(`${minutes}m`);
    if (secs > 0 || parts.length === 0) parts.push(`${secs}s`);
    
    return parts.join(' ');
  };

  const getGradeColor = (percentage: number) => {
    if (percentage >= 90) return 'text-green-600';
    if (percentage >= 80) return 'text-blue-600';
    if (percentage >= 70) return 'text-yellow-600';
    if (percentage >= 60) return 'text-orange-600';
    return 'text-red-600';
  };

  const getGradeLabel = (percentage: number) => {
    if (percentage >= 90) return 'Top 10%!';
    if (percentage >= 80) return 'Sabi person... Genius!';
    if (percentage >= 70) return 'Average!';
    if (percentage >= 60) return 'Ehhhh...Not bad';
    return 'Needs Serious Improvement';
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading results...</p>
        </div>
      </div>
    );
  }

  if (error || !submission) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-lg p-8 max-w-md text-center">
          <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Error</h2>
          <p className="text-gray-600 mb-6">{error || 'Results not found'}</p>
          <button
            onClick={() => router.push('/')}
            className="px-6 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      {/* Header */}
      <div className="max-w-7xl mx-auto space-y-6 py-5">
        <DashboardHeader />
      </div>
      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Score Card */}
        <div className="bg-white rounded-2xl shadow-2xl p-8 md:p-12 mb-8">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full mb-4 shadow-lg">
              <Award className="w-12 h-12 text-white" />
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">
              {getGradeLabel(submission.percentage)}
            </h2>
            <p className="text-gray-600">Your exam has been submitted successfully</p>
          </div>

          {/* Score Display */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-xl p-6 text-center">
              <p className="text-sm font-semibold text-indigo-600 uppercase mb-2">Score</p>
              <p className="text-4xl font-bold text-indigo-900">
                {submission.score}/{submission.totalPoints}
              </p>
            </div>
            <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6 text-center">
              <p className="text-sm font-semibold text-purple-600 uppercase mb-2">Percentage</p>
              <p className={`text-4xl font-bold ${getGradeColor(submission.percentage)}`}>
                {submission.percentage}%
              </p>
            </div>
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 text-center">
              <p className="text-sm font-semibold text-blue-600 uppercase mb-2">Time Taken</p>
              <p className="text-4xl font-bold text-blue-900">
                {formatTime(submission.timeTaken)}
              </p>
            </div>
          </div>

          {/* Status */}
          <div className={`p-4 rounded-lg border-2 ${
            submission.status === 'pending-manual-grading'
              ? 'bg-yellow-50 border-yellow-200'
              : 'bg-green-50 border-green-200'
          }`}>
            <div className="flex items-center gap-2">
              {submission.status === 'pending-manual-grading' ? (
                <>
                  <Clock className="w-5 h-5 text-yellow-600" />
                  <div>
                    <p className="font-semibold text-yellow-900">Pending Manual Grading</p>
                    <p className="text-sm text-yellow-700">
                      Your essay answers are being reviewed. Final score may change.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  <div>
                    <p className="font-semibold text-green-900">Grading Complete</p>
                    <p className="text-sm text-green-700">
                      All answers have been graded automatically.
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* View Detailed Answers */}
        {submission.answersByQuestionSet && (
          <div className="bg-white rounded-xl shadow-md p-6 mb-8">
            <button
              onClick={() => setShowAnswers(!showAnswers)}
              className="w-full flex items-center justify-between text-left"
            >
              <div className="flex items-center gap-3">
                <FileText className="w-6 h-6 text-indigo-600" />
                <div>
                  <h3 className="text-xl font-bold text-gray-900">Detailed Answers</h3>
                  <p className="text-sm text-gray-600">
                    Review your answers and correct solutions
                  </p>
                </div>
              </div>
              <div className={`transform transition-transform ${showAnswers ? 'rotate-180' : ''}`}>
                <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </button>

            {showAnswers && (
              <div className="mt-6 space-y-6">
                {submission.answersByQuestionSet.map((questionSet) => (
                  <div key={questionSet.order} className="border-t pt-6 first:border-t-0 first:pt-0">
                    <h4 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                      <span className="inline-flex items-center justify-center w-8 h-8 bg-indigo-600 text-white rounded-full text-sm font-bold">
                        {questionSet.order}
                      </span>
                      {questionSet.questionSetTitle}
                    </h4>

                    <div className="space-y-4">
                      {questionSet.answers.map((answer, index) => (
                        <div
                          key={index}
                          className={`border-2 rounded-lg p-4 ${
                            answer.isCorrect === true
                              ? 'border-green-200 bg-green-50'
                              : answer.isCorrect === false
                              ? 'border-red-200 bg-red-50'
                              : 'border-gray-200 bg-gray-50'
                          }`}
                        >
                          <div className="flex items-start gap-3 mb-3">
                            {answer.isCorrect === true ? (
                              <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0 mt-0.5" />
                            ) : answer.isCorrect === false ? (
                              <XCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
                            ) : (
                              <Clock className="w-6 h-6 text-gray-600 flex-shrink-0 mt-0.5" />
                            )}
                            <div className="flex-1">
                              <p className="font-semibold text-gray-900 mb-2">{answer.question}</p>
                              
                              <div className="space-y-2 text-sm">
                                <div>
                                  <span className="font-semibold text-gray-700">Your Answer: </span>
                                  <span className={`${
                                    answer.isCorrect === true
                                      ? 'text-green-700'
                                      : answer.isCorrect === false
                                      ? 'text-red-700'
                                      : 'text-gray-700'
                                  }`}>
                                    {answer.type === 'essay' 
                                      ? answer.yourAnswer || 'No answer provided'
                                      : String(answer.yourAnswer || 'No answer')}
                                  </span>
                                </div>

                                {answer.isCorrect === false && answer.correctAnswer && (
                                  <div>
                                    <span className="font-semibold text-gray-700">Correct Answer: </span>
                                    <span className="text-green-700">
                                      {String(answer.correctAnswer)}
                                    </span>
                                  </div>
                                )}

                                <div>
                                  <span className="font-semibold text-gray-700">Points: </span>
                                  <span className={`font-bold ${
                                    answer.pointsAwarded === answer.pointsPossible
                                      ? 'text-green-600'
                                      : answer.pointsAwarded > 0
                                      ? 'text-yellow-600'
                                      : 'text-red-600'
                                  }`}>
                                    {answer.pointsAwarded}/{answer.pointsPossible}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-4">
          <button
            onClick={() => {
              sessionStorage.clear();
              localStorage.clear();
              router.push('/');
            }}
            className="flex-1 py-4 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2 shadow-lg hover:shadow-xl"
          >
            <Home className="w-5 h-5" />
            Take Another Exam
          </button>
          <button
            onClick={() => window.print()}
            className="flex-1 py-4 border-2 border-indigo-600 text-indigo-600 rounded-lg font-semibold hover:bg-indigo-50 transition-colors flex items-center justify-center gap-2"
          >
            <FileText className="w-5 h-5" />
            Print Results
          </button>
        </div>
      </main>
    </div>
  );
}