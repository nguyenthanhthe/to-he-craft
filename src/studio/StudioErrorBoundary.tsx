'use client';

import { Component, type ReactNode } from 'react';
import type { StudioLang } from './copy';
import { getStudioUi } from './studioI18n';

interface Props {
  lang?: StudioLang;
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class StudioErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    const ui = getStudioUi(this.props.lang ?? 'vi').errorBoundary;
    return (
      <main className="studio-error-screen" role="alert">
        <div className="studio-error-card">
          <p className="info-modal-eyebrow">TÒ HE STUDIO</p>
          <h1>{ui.title}</h1>
          <p>{ui.body}</p>
          <div className="studio-error-actions">
            <button
              type="button"
              className="info-btn-primary"
              onClick={() => window.location.reload()}
            >
              {ui.reload}
            </button>
            <button
              type="button"
              className="info-btn-secondary"
              onClick={() => {
                try {
                  window.localStorage.removeItem('tohe_studio_economy_v1');
                  window.localStorage.removeItem('tohe_onboarded_v1');
                } catch {}
                window.location.reload();
              }}
            >
              {ui.reset}
            </button>
          </div>
        </div>
      </main>
    );
  }
}
