import { ArrowUpRight, Check, MessageSquare } from 'lucide-react';
import InterviewQuestion from '@/components/voice/InterviewQuestion';

export default function InterviewPreview({ openSample }: { openSample: () => void }) {
  return <div className="interview-preview">
    <div className="preview-sheet">
      <div className="preview-title"><span><MessageSquare size={15}/> Mock interview</span><span className="mono">Sample</span></div>
      <div className="question-sheet">
        <InterviewQuestion label="Behavioral interview" question="Tell me about a time you disagreed with a technical decision."/>
        <div className="review-note"><span className="review-mark"><Check size={16}/></span><div><strong>Feedback focus</strong><p>Explain the trade-off, your contribution, and the outcome.</p></div></div>
      </div>
      <button className="preview-open" onClick={openSample}><span>Explore this example</span><ArrowUpRight size={18}/></button>
    </div>
    <div className="preview-caption"><span className="mono">Interview workspace</span><ArrowUpRight size={14}/></div>
  </div>;
}
