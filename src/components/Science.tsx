import { REFERENCES } from '../data/science';
import { useContent, useT } from '../i18n';

export function ScienceSection() {
  const t = useT();
  const { PRINCIPLES } = useContent();
  const show = (n: number) => {
    const el = document.getElementById(`ref-${n}`);
    const list = el?.closest('details');
    if (list) list.open = true;
    el?.scrollIntoView({ block: 'center' });
  };
  return (
    <section className="science shell" id="science" aria-labelledby="science-title">
      <header className="head">
        <h2 id="science-title">{t('science.title')}</h2>
        <p>{t('science.sub')}</p>
      </header>
      <div className="principles">
        {PRINCIPLES.map((p) => (
          <article key={p.id}>
            <h3>{p.title}</h3>
            <p>{p.body}</p>
            <p className="principles__do">
              {p.takeaway}{' '}
              {p.refs.map((r) => (
                <a key={r} href={`#ref-${r + 1}`} aria-label={t('science.ref', { n: r + 1 })} onClick={(e) => { e.preventDefault(); show(r + 1); }}>[{r + 1}]</a>
              ))}
            </p>
          </article>
        ))}
      </div>
      <details className="refs">
        <summary>{t('science.refs', { n: REFERENCES.length })}</summary>
        <ol lang="en">{REFERENCES.map((r, i) => <li id={`ref-${i + 1}`} key={r}>{r}</li>)}</ol>
      </details>
      <p className="disclaimer">{t('science.disclaimer')}</p>
    </section>
  );
}
