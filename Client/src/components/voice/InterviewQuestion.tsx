export default function InterviewQuestion({ question, label = 'Active interview question' }: { question: string; label?: string }) {
  return <div className="interview-question"><span className="work-label">{label}</span><h2>{question}</h2></div>;
}
