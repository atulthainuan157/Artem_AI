import api from '@/lib/api';

export interface BankQuestionItem {
  _id: string;
  title: string;
  description: string;
  category: string;
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  answer?: string;
  tags?: string[];
  company?: string;
  bookmarked?: boolean;
  completed?: boolean;
}

export interface QuestionsListResponse {
  success: boolean;
  data: BankQuestionItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

/**
 * Fetches every page from GET /api/questions so QuestionBank and Practice
 * display the complete catalog regardless of backend page size limits.
 */
export async function fetchAllQuestions(): Promise<QuestionsListResponse> {
  const byId = new Map<string, BankQuestionItem>();
  let page = 1;
  let totalPages = 1;
  let totalCount = 0;

  while (page <= 50) {
    const res = await api.get('/questions', { params: { page, limit: 200 } });
    const batch: BankQuestionItem[] = Array.isArray(res.data?.data) ? res.data.data : [];
    for (const item of batch) {
      byId.set(item._id, item);
    }

    totalPages = Math.max(1, Number(res.data?.pagination?.pages) || 1);
    totalCount = Math.max(totalCount, Number(res.data?.pagination?.total) || 0);

    if (batch.length === 0) break;
    if (page >= totalPages && (totalCount === 0 || byId.size >= totalCount)) break;
    page += 1;
  }

  const allQuestions = Array.from(byId.values());

  return {
    success: true,
    data: allQuestions,
    pagination: {
      page: 1,
      limit: allQuestions.length,
      total: allQuestions.length,
      pages: 1,
    },
  };
}

