import { useEffect, useRef, useState } from 'react';
import { ArrowRight, MessageSquare, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import AudioWaveform from '@/components/voice/AudioWaveform';


const samples = [
  { title: 'Behavioral', question: 'Tell me about a time you disagreed with a technical decision.', answer: 'We disagreed about caching every request. I measured the five slowest endpoints and proposed caching just two. That cut response times without adding stale data elsewhere.', feedback: 'You explained the trade-off and your contribution. Add the before-and-after latency to make the impact concrete.' },
  { title: 'Technical', question: 'How would you keep an API responsive during a sudden spike in traffic?', answer: 'I would look at the slowest endpoint first, cache reads that repeat, and move expensive work into a queue. I would watch latency while increasing load.', feedback: 'You described a sensible order of operations. Explain how you would detect queue saturation and choose a fallback.' },
];

export default function SessionSample({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState(0);
  const [review, setReview] = useState(false);
  const sample = samples[selected];

  useEffect(() => {
    const element = dialog.current!;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    element.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      element.close();
      document.body.style.overflow = overflow;
      previous?.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog ref={dialog} className="session-dialog" aria-labelledby="sample-title" onCancel={onClose}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="sample-inner">
        <div className="sample-top"><span className="mono"><MessageSquare size={16} /> Artem / Session preview</span><button type="button" autoFocus aria-label="Close sample" onClick={onClose}><X /></button></div>
        <h2 id="sample-title">Inside a <em>session.</em></h2>
        <div className="sample-options" aria-label="Sample interview type">{samples.map((item, i) =>
          <button key={item.title} aria-pressed={selected === i} onClick={() => { setSelected(i); setReview(false); }}>{item.title}</button>)}</div>
        <div className="sample-content" aria-live="polite">
          <span className="mono">{review ? 'Sample feedback' : 'Interviewer prompt'}</span>
          {review ? <div className="sample-result"><p>{sample.feedback}</p></div> :
            <><h3>{sample.question}</h3><AudioWaveform className="sample-wave" barCount={25} state="speaking" candidateVolume={0} interviewerVolume={0.52} />
              <span className="mono">Example answer</span><p>{sample.answer}</p></>}
        </div>
        <div className="sample-actions"><button className="studio-action" onClick={() => setReview(!review)}>{review ? 'Back to answer' : 'View feedback'} <ArrowRight size={16} /></button><Link to="/register" className="text-action">Start practicing</Link></div>
      </div>
    </dialog>
  );
}
