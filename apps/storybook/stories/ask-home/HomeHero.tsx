import { type FormEvent, type ReactNode, type Ref } from 'react';
import { Glyph } from './icons';

/*
 * One hero for every home (employee and engineer): headline, ask bar, shortcut chips and an
 * optional live hint. Same type scale, heights and spacing everywhere.
 */
type GlyphName = keyof typeof Glyph;
export interface HeroChip { icon: GlyphName; label: string; onClick: () => void }
export interface HomeHeroProps {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  placeholder: string;
  /** Optional shortcuts under the ask bar. Both homes currently pass none (user asked to remove them). */
  chips?: HeroChip[];
  hint?: ReactNode;
  inputRef?: Ref<HTMLTextAreaElement>;
  id?: string;
}

export function HomeHero({ value, onChange, onSubmit, placeholder, chips = [], hint, inputRef, id = 'hx' }: HomeHeroProps) {
  const submit = (e?: FormEvent) => { e?.preventDefault(); onSubmit(); };
  return (
    <section className="hx" aria-labelledby={`${id}-h1`}>
      <h1 id={`${id}-h1`}>What can I help with <span>today?</span></h1>
      <form className="ah-ask hx-ask" data-filled={value.trim() ? true : undefined} onSubmit={submit} role="search" aria-label="Ask Illuminaite">
        <Glyph.search className="hx-ask-ico" />
        <label htmlFor={`${id}-input`} className="ah-sr">{placeholder}</label>
        <textarea id={`${id}-input`} ref={inputRef} rows={1} value={value} placeholder={placeholder} aria-describedby={`${id}-hint`}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); } }} />
        <div className="ah-ask-tools">
          <button type="button" className="ah-tool" aria-label="Attach a file or screenshot"><Glyph.paperclip /></button>
          <button type="submit" className="ah-send" aria-label="Send"><Glyph.send /></button>
        </div>
      </form>
      {chips.length > 0 && <ul className="hx-chips" aria-label="Shortcuts">
        {chips.map((c) => { const I = Glyph[c.icon]; return (
          <li key={c.label}><button type="button" className="hx-chip" onClick={c.onClick}><I />{c.label}</button></li>
        ); })}
      </ul>}
      <p id={`${id}-hint`} className="hx-hint" aria-live="polite">{hint}</p>
    </section>
  );
}
