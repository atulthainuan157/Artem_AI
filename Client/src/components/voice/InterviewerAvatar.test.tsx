import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import InterviewerAvatar from './InterviewerAvatar';

describe('InterviewerAvatar Component', () => {
  it('renders avatar with listening state', () => {
    render(
      <InterviewerAvatar
        state="listening"
        interviewerVolume={0}
        interviewerName="Artem AI Interviewer"
        role="Senior Technical Interviewer"
      />
    );

    expect(screen.getByText('Artem AI Interviewer')).toBeInTheDocument();
    expect(screen.getByText('Senior Technical Interviewer')).toBeInTheDocument();
    expect(screen.getByText('Listening to your answer...')).toBeInTheDocument();
  });

  it('renders speaking status badge when interviewer is speaking', () => {
    render(
      <InterviewerAvatar
        state="speaking"
        interviewerVolume={0.65}
        interviewerName="Artem AI Interviewer"
      />
    );

    expect(screen.getByText('Speaking...')).toBeInTheDocument();
  });

  it('renders thinking state when processing answers', () => {
    render(
      <InterviewerAvatar
        state="processing"
        interviewerVolume={0}
      />
    );

    expect(screen.getByText('Thinking & analyzing...')).toBeInTheDocument();
  });

  it('renders paused state when paused', () => {
    render(
      <InterviewerAvatar
        state="paused"
        interviewerVolume={0}
      />
    );

    expect(screen.getByText('Interview Paused')).toBeInTheDocument();
  });
});
