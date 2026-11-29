import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight } from 'lucide-react';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import { ErrorState, LoadingState, EmptyState } from '@/components/ui/StateDisplay';
import Button from '@/components/ui/Button';
import { type SavedInterview, isPracticeEstimate } from '@/components/voice/VoiceInterviewReport';

export default function InterviewHistory() {
  const [page, setPage] = useState(1);
  const owner = useAuthStore((state) => state.user?._id);
  const history = useQuery({
    queryKey: ['interviews', 'history', owner, page],
    queryFn: async () => (await api.get<{ data: SavedInterview[]; pagination: { pages: number } }>(
      '/interviews', { params: { finished: true, page, limit: 12 } },
    )).data,
  });
  if (history.isLoading) return <LoadingState text="Loading interviews…" />;
  if (history.isError || !history.data) return <ErrorState title="Could not load interview history" onRetry={() => history.refetch()} />;
  if (!history.data.data.length) return <EmptyState title="No finished interviews yet" description="End a mock interview to find your answers and report here." />;
  return (
    <section aria-label="Saved interviews" className="report-history">
      {history.data.data.map((session) => (
        <Link key={session._id} to={`/ai-interview/reports/${session._id}`} className="history-entry">
          <div><strong>{session.type} interview</strong><p>{session.targetRole} · {session.difficulty} · {new Date(session.createdAt).toLocaleDateString()}</p></div>
          <div className="history-result">{session.status === 'completed' && typeof session.score === 'number'
            ? <span>{isPracticeEstimate(session) ? 'Estimate ' : 'Score '}{session.score}/100</span>
            : <span>{session.status === 'completed' ? 'Completed' : 'Ended early'}</span>}
            <span className="history-open">View report <ArrowUpRight size={15} /></span></div>
        </Link>
      ))}
      {history.data.pagination.pages > 1 && <nav aria-label="Interview history pages" className="report-actions">
        <Button variant="secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
        <span>Page {page} of {history.data.pagination.pages}</span>
        <Button variant="secondary" disabled={page >= history.data.pagination.pages} onClick={() => setPage(page + 1)}>Next</Button>
      </nav>}
    </section>
  );
}
