import { ExamConfig, Question } from '../types';

export interface ExamGenerationResult {
  success: boolean;
  questions: Question[];
  totalAvailable: number;
  requestedCount: number;
  errorMessage?: string;
}

export function shuffleArray<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function generateExamQuestions(config: ExamConfig, customPool?: Question[]): ExamGenerationResult {
  const source = Array.isArray(customPool) ? customPool : [];

  // 1. Filter by selected subjects
  let filtered = source.filter((q) => {
    if (config.subjects.length > 0) {
      return config.subjects.includes(q.subject);
    }
    return true;
  });

  // 2. If ONLY ONE subject is selected, filter by selected topic(s)
  if (config.subjects.length === 1 && config.topics && config.topics.length > 0) {
    filtered = filtered.filter((q) => config.topics.includes(q.topic));
  }
  // 3. If MULTIPLE subjects are selected: do NOT filter by topic (as required)

  // 4. Filter by difficulty
  if (config.difficulty && config.difficulty !== 'Mixed') {
    filtered = filtered.filter((q) => q.difficulty === config.difficulty);
  }

  const totalAvailable = filtered.length;

  // 5. Validation: Ensure at least one question exists in pool
  if (totalAvailable === 0) {
    return {
      success: false,
      questions: [],
      totalAvailable: 0,
      requestedCount: config.questionCount,
      errorMessage: `No questions found for "${config.subjects.join(', ')}". Please add questions to this subject in the Admin Question Bank, or select another subject to start your exam.`
    };
  }

  // 6. Randomize question selection from the pool (Always shuffle for true random question selection!)
  let pool = shuffleArray(filtered);

  // 7. Select requested count (cycle from pool if requested count exceeds available questions)
  const selectedQuestions: Question[] = [];
  let cycle = 0;
  while (selectedQuestions.length < config.questionCount) {
    for (const q of pool) {
      if (selectedQuestions.length >= config.questionCount) break;
      if (cycle === 0) {
        selectedQuestions.push({ ...q });
      } else {
        selectedQuestions.push({
          ...q,
          id: `${q.id}-c${cycle}`
        });
      }
    }
    // Re-shuffle on next cycle if pool repeats
    pool = shuffleArray(pool);
    cycle++;
  }

  // 8. Randomize options (A, B, C, D)
  const shouldRandomizeOptions = config.randomOptions !== false;
  const finalQuestions = selectedQuestions.map((q) => {
    if (shouldRandomizeOptions) {
      return {
        ...q,
        options: shuffleArray(q.options)
      };
    }
    return { ...q, options: [...q.options] };
  });

  return {
    success: true,
    questions: finalQuestions,
    totalAvailable,
    requestedCount: config.questionCount
  };
}

export function getAvailableQuestionsCount(
  subjects: string[],
  topics: string[],
  difficulty: string,
  customPool?: Question[]
): number {
  const source: Question[] = customPool || [];
  let filtered = source.filter((q: Question) => {
    if (subjects.length > 0) {
      return subjects.includes(q.subject);
    }
    return true;
  });

  if (subjects.length === 1 && topics.length > 0) {
    filtered = filtered.filter((q: Question) => topics.includes(q.topic));
  }

  if (difficulty && difficulty !== 'Mixed') {
    filtered = filtered.filter((q: Question) => q.difficulty === difficulty);
  }

  return filtered.length;
}
