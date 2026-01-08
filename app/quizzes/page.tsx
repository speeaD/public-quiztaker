"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, ArrowLeft } from "lucide-react";
import QuizCard from "../components/QuizCard";
import DashboardHeader from "../components/DashboardHeader";

interface Quiz {
  _id: string;
  settings: {
    title: string;
    description: string;
    coverImage?: string;
    duration: {
      hours: number;
      minutes: number;
      seconds: number;
    };
  };
  totalPoints: number;
  questionSetCombination: Array<{ _id: string; title: string }>;
}

export default function PublicQuizzesPage() {
  const router = useRouter();
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [studentInfo, setStudentInfo] = useState({ email: '', name: '' });

  useEffect(() => {
    // Get student info from session storage
    const email = sessionStorage.getItem('student_email');
    const name = sessionStorage.getItem('student_name');
    const combination = sessionStorage.getItem('question_set_combination');

    if (!email || !name || !combination) {
      router.push('/');
      return;
    }

    setStudentInfo({ email, name });

    // Fetch available quizzes
    fetchQuizzes(JSON.parse(combination));
  }, [router]);

  const fetchQuizzes = async (questionSetCombination: string[]) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch('/api/public/available', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ questionSetCombination }),
      });

      if (!response.ok) {
        throw new Error('Failed to fetch quizzes');
      }

      const data = await response.json();
      setQuizzes(data.quizzes || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load quizzes');
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartQuiz = (quizId: string) => {
    router.push(`/quizzes/${quizId}`);
  };

  const handleGoBack = () => {
    sessionStorage.clear();
    router.push('/');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading available quizzes...</p>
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
      <main className="max-w-7xl mx-auto px-4 py-8">
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-700 font-medium">{error}</p>
          </div>
        )}

        {quizzes.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gray-100 rounded-full mb-4">
              <BookOpen className="w-10 h-10 text-gray-400" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">No Quizzes Available</h2>
            <p className="text-gray-600 mb-6">
              There are currently no open exams matching your question set combination.
            </p>
            <button
              onClick={handleGoBack}
              className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Try Different Combination
            </button>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <h2 className="text-lg font-semibold text-gray-900">
                {quizzes.length} {quizzes.length === 1 ? 'Exam' : 'Exams'} Found
              </h2>
              <p className="text-sm text-gray-600">Select an exam to begin</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {quizzes.map((quiz) => (
                <QuizCard
                  key={quiz._id}
                  quiz={quiz}
                  onStartQuiz={handleStartQuiz}
                />
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}