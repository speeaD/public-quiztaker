// app/public/page.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Search, User, Mail } from "lucide-react";
import DashboardHeader from "../components/DashboardHeader";

interface QuestionSet {
  _id: string;
  title: string;
}

export default function PublicHomePage({ questionSets }: { questionSets: QuestionSet[] }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [selectedQuestionSets, setSelectedQuestionSets] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleQuestionSetToggle = (questionSetId: string) => {
    setSelectedQuestionSets(prev => {
      if (prev.includes(questionSetId)) {
        return prev.filter(id => id !== questionSetId);
      } else if (prev.length < 4) {
        return [...prev, questionSetId];
      } else {
        alert('You can only select 4 question sets');
        return prev;
      }
    });
  };

  const handleSearchQuizzes = () => {
    if (!email.trim()) {
      setError("Please enter your email");
      return;
    }

    if (!name.trim()) {
      setError("Please enter your name");
      return;
    }

    if (selectedQuestionSets.length !== 4) {
      setError("Please select exactly 4 question sets");
      return;
    }

    setError(null);
    setIsLoading(true);

    // Store user info in session storage
    sessionStorage.setItem('student_email', email);
    sessionStorage.setItem('student_name', name);
    sessionStorage.setItem('question_set_combination', JSON.stringify(selectedQuestionSets));

    // Navigate to quiz list
    router.push(`/quizzes?combination=${selectedQuestionSets.join(',')}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      {/* Header */}
      <div className="max-w-7xl mx-auto space-y-6 py-5">
        <DashboardHeader />
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-12">
        <div className="bg-white rounded-2xl shadow-xl p-8 md:p-12">
          {/* Welcome Section */}
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-indigo-100 rounded-full mb-4">
              <div className="w-15 h-15 bg-blue-bg rounded-xl flex items-center justify-center">
                <span className="text-white font-bold text-2xl">B</span>
              </div>
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-3">
              Welcome to BJOT
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Enter your information and select your subject combination to find available exams.
            </p>
          </div>

          {/* Form */}
          <div className="space-y-6">
            {/* Email Input */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Email Address *
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="email"
                  placeholder="your.email@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* Name Input */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Full Name (firstname and lastname) *
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="John Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* Question Set Selection */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Select Your Question Set Combination * (Choose exactly 4)
              </label>
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm text-gray-600">
                  Selected: <span className="font-semibold text-indigo-600">{selectedQuestionSets.length}/4</span>
                </p>
                {selectedQuestionSets.length === 4 && (
                  <span className="text-sm text-green-600 font-semibold">✓ Complete</span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto border border-gray-200 rounded-lg p-4 bg-gray-50">
                {questionSets.map((qs) => (
                  <label
                    key={qs._id}
                    className={`flex items-center p-4 rounded-lg cursor-pointer transition-all ${selectedQuestionSets.includes(qs._id)
                        ? 'bg-indigo-600 text-white shadow-md transform scale-105'
                        : 'bg-white border-2 border-gray-200 hover:border-indigo-300 hover:shadow-sm'
                      }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedQuestionSets.includes(qs._id)}
                      onChange={() => handleQuestionSetToggle(qs._id)}
                      disabled={isLoading || (!selectedQuestionSets.includes(qs._id) && selectedQuestionSets.length >= 4)}
                      className="rounded border-gray-300 mr-3"
                    />
                    <div className="flex-1 min-w-0">
                      <p className={`font-medium truncate ${selectedQuestionSets.includes(qs._id) ? 'text-white' : 'text-gray-900'
                        }`}>
                        {qs.title}
                      </p>
                    </div>
                    {selectedQuestionSets.includes(qs._id) && (
                      <span className="ml-2 px-2.5 py-1 bg-white text-indigo-600 text-xs font-bold rounded-full">
                        #{selectedQuestionSets.indexOf(qs._id) + 1}
                      </span>
                    )}
                  </label>
                ))}
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-700 font-medium">{error}</p>
              </div>
            )}

            {/* Submit Button */}
            <button
              onClick={handleSearchQuizzes}
              disabled={isLoading || !email || !name || selectedQuestionSets.length !== 4}
              className="w-full py-4 bg-indigo-600 text-white rounded-lg font-semibold text-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 shadow-lg hover:shadow-xl"
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Loading...
                </>
              ) : (
                <>
                  <Search className="w-5 h-5" />
                  Find Exam
                </>
              )}
            </button>
          </div>

          {/* Info Box */}
          <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h3 className="text-sm font-semibold text-blue-900 mb-2">How it works:</h3>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>1. Enter your email and name</li>
              <li>2. Select exactly 4 subjects that match your subject combination</li>
              <li>3. Browse available exams matching your selection</li>
              <li>4. Take exam and view your results instantly</li>
            </ul>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-12 pb-8 text-center text-sm text-gray-500">
        <p>© 2025 BJOT. All rights reserved.</p>
      </footer>
    </div>
  );
}