import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import api from '@/lib/api';
import { ErrorState, LoadingState } from '@/components/ui/StateDisplay';
import { useAuthStore } from '@/stores/authStore';
import VoiceInterviewReport, { type SavedInterview } from '@/components/voice/VoiceInterviewReport';

export default function InterviewReportPage() {
  const { id } = useParams();
  const owner = useAuthStore((state) => state.user?._id);
  const report = useQuery({
    queryKey: ['interview-report', owner, id],
    queryFn: async () => (await api.get<{ data: SavedInterview }>(`/interviews/${id}`)).data.data,
    retry: false,
  });
  return (
    <main className="report-page">
      <Link to="/progress?tab=interviews" className="report-back"><ArrowLeft size={16} /> Interview history</Link>
      {report.isLoading ? <LoadingState text="Loading saved report…" /> : report.isError || !report.data
        ? <ErrorState title="Report unavailable" message="This interview could not be opened for your account." onRetry={() => report.refetch()} />
        : <VoiceInterviewReport interview={report.data} />}
    </main>
  );
}
