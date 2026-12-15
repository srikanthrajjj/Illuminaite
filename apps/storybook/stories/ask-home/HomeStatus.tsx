import { StatusLabel } from './MyRequests';
import { Glyph } from './icons';
import type { Req } from './requests';
import type { Approval } from './employee-data';

/** Aisha's home: what needs her and where her open requests stand. */
export function HomeStatus({ requests, approvals, onOpenRequest, onOpenApprovals, onAllRequests }: {
  requests: Req[];
  approvals: Approval[];
  onOpenRequest: (id: string) => void;
  onOpenApprovals: () => void;
  onAllRequests: () => void;
}) {
  const open = requests.filter((r) => r.status !== 'completed');
  const needs = [
    ...approvals.filter((a) => a.state === 'waiting' && !a.mine).map((a) => ({
      id: a.id, title: `Approve ${a.title}`, meta: `Asked ${a.asked.toLowerCase()}`, cta: 'Review', go: onOpenApprovals,
    })),
    ...requests.filter((r) => r.status === 'attention').map((r) => ({
      id: r.id, title: r.title, meta: r.latest, cta: 'Reply', go: () => onOpenRequest(r.id),
    })),
  ];
  return (
    <div className="hs">
      <section className="hs-panel" aria-labelledby="hs-req-h">
        <div className="hs-head">
          <h2 id="hs-req-h">Your requests <span className="hs-count">{open.length} open</span></h2>
          <button type="button" className="hs-link" onClick={onAllRequests}>View all</button>
        </div>
        {open.length === 0 ? <p className="hs-empty">No open requests.</p> : (
          <ul className="hs-list">
            {open.slice(0, 3).map((r) => (
              <li key={r.id}>
                <button type="button" className="hs-row" onClick={() => onOpenRequest(r.id)}>
                  <span className="hs-main">
                    <span className="hs-title">{r.title}</span>
                    <span className="hs-meta">{r.id} · {r.latestAt}</span>
                  </span>
                  <StatusLabel status={r.status} text={r.statusText} />
                  <Glyph.chevronRight className="hs-chev" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="hs-panel" aria-labelledby="hs-needs-h">
        <div className="hs-head">
          <h2 id="hs-needs-h">Needs you {needs.length > 0 && <span className="hs-count hs-count-att">{needs.length}</span>}</h2>
        </div>
        {needs.length === 0 ? <p className="hs-empty">You're all caught up.</p> : (
          <ul className="hs-list">
            {needs.map((n) => (
              <li key={n.id} className="hs-need">
                <span className="hs-main">
                  <span className="hs-title">{n.title}</span>
                  <span className="hs-meta hs-clamp">{n.meta}</span>
                </span>
                <button type="button" className="hs-btn" onClick={n.go}>{n.cta}</button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
