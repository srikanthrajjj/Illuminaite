import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@illuminaite/ai/styles.css';
import { AskHome } from '../../storybook/stories/ask-home/AskHome';

/*
 * Client demo. One app, two people: switch with "View as" in the sidebar footer.
 * Deep links: ?as=rahul (network support home), ?as=rahul&case=R-2041 (investigation), ?as=rahul&mi=1 (major incident), ?mode=dark.
 * All data is simulated.
 */
const p = new URLSearchParams(location.search);
const agent = /rahul|agent/i.test(p.get('as') ?? '');
const mode = p.get('mode') === 'dark' ? 'dark' : 'light';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AskHome initialPersona={agent ? 'agent' : 'employee'} initialCase={agent && !!p.get('case')} initialIncident={agent && !!p.get('mi')} mode={mode} />
  </StrictMode>,
);
