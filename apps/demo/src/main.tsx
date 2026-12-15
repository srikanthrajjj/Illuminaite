import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@illuminaite/ai/styles.css';
import { AskHome } from '../../storybook/stories/ask-home/AskHome';

/*
 * Client demo. One app, three people: switch with "View as" in the sidebar footer.
 * Deep links: ?as=admin (platform admin; &page=incidents|problems|agents|rules|audit|incident|integrations|settings), ?as=rahul (network support home), ?as=rahul&case=R-2041 (investigation), ?as=rahul&mi=1 (major incident), ?as=rahul&page=queue or page=escalations, ?as=rahul&page=queue|escalations, ?mode=dark.
 * All data is simulated.
 */
const p = new URLSearchParams(location.search);
const agent = /rahul|agent/i.test(p.get('as') ?? '');
const admin = /daniel|admin/i.test(p.get('as') ?? '');
const page = p.get('page');
const mode = p.get('mode') === 'dark' ? 'dark' : 'light';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AskHome initialPersona={admin ? 'admin' : agent ? 'agent' : 'employee'} initialAdminPage={admin && page ? page : undefined} initialCase={agent && !!p.get('case')} initialIncident={agent && !!p.get('mi')} initialAgentPage={agent && (page === 'queue' || page === 'escalations') ? page : undefined} mode={mode} />
  </StrictMode>,
);
