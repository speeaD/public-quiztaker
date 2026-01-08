import { ArrowRight } from "lucide-react";

interface QuizCardProps {
  quiz: {
    _id: string;
    settings: {
      title: string;
      description: string;
      coverImage?: string;
      isOpenQuiz?: boolean;
      duration: {
        hours: number;
        minutes: number;
        seconds: number;
      };
    };
    totalPoints: number;
    questionSetCombination: Array<{ _id: string; title: string }>;
  };
  onStartQuiz: (quizId: string) => void;
}

export default function QuizCard({ quiz, onStartQuiz }: QuizCardProps) {
  const formatDuration = (duration: { hours: number; minutes: number; seconds: number }) => {
    const parts = [];
    if (duration.hours > 0) parts.push(`${duration.hours}h`);
    if (duration.minutes > 0) parts.push(`${duration.minutes}m`);
    if (duration.seconds > 0) parts.push(`${duration.seconds}s`);
    return parts.join(' ') || 'No time limit';
  }

  return (
    <div className="bg-white rounded-xl shadow-md hover:shadow-xl transition-shadow overflow-hidden group">
      

      {/* Content */}
      <div className="p-6">
        <div className="flex items-center justify-between gap-6">
        {/* Quiz Info - Left aligned */}
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-[hsl(var(--foreground))] text-base mb-1">
            {quiz.settings.title}
          </h3>
        </div>

        {/* Duration */}
        <div className="text-sm min-w-[80px]">
          <p className="text-[hsl(var(--muted-foreground))] mb-1">Duration</p>
          <p className="font-medium text-[hsl(var(--foreground))]">
            {formatDuration(quiz.settings.duration)}
          </p>
        </div>
        </div>

        {/* Question Sets */}
        <div className="mb-4">
          <p className="text-xs font-semibold text-gray-500 uppercase mb-2">
            Question Sets:
          </p>
          <div className="flex flex-wrap gap-1">
            {quiz.questionSetCombination.slice(0, 2).map((qs) => (
              <span
                key={qs._id}
                className="px-2 py-1 bg-indigo-50 text-indigo-700 text-xs rounded"
              >
                {qs.title.length > 15 ? `${qs.title.substring(0, 15)}...` : qs.title}
              </span>
            ))}
            {quiz.questionSetCombination.length > 2 && (
              <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded">
                +{quiz.questionSetCombination.length - 2} more
              </span>
            )}
          </div>
        </div>
  
        {/* Start Button */}
        <button
          onClick={() => onStartQuiz(quiz._id)}
          className="w-full py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2 group-hover:shadow-lg"
        >
          Start Quiz
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
 
  );
}