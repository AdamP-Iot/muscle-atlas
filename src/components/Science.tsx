import { REFERENCES } from '../data/science';
import { useContent, useT } from '../i18n';

export function ScienceSection() {
  const t = useT();
  const { PRINCIPLES } = useContent();
  return (
    <section className="science shell" id="science" aria-labelledby="science-title">
      <div className="section-line">
        <h2 id="science-title">{t('science.title')}</h2>
        <p className="section-sub">{t('science.sub')}</p>
      </div>
      <div className="principles">
        {PRINCIPLES.map((p, i) => (
          <article className="principle" key={p.id}>
            <span className="principle__n">{i + 1}</span>
            <header className="principle__head">
              <h3>{p.title}</h3>
              <p className="principle__short">{p.short}</p>
            </header>
            <p className="principle__body">{p.body}</p>
            <div className="principle__side">
              <p className="principle__take">{p.takeaway}</p>
              <p className="principle__refs">
                {p.refs.map((r) => (
                  <a
                    key={r}
                    href={`#ref-${r + 1}`}
                    onClick={(e) => {
                      e.preventDefault();
                      const el = document.getElementById(`ref-${r + 1}`);
                      const det = el?.closest('details');
                      if (det) det.open = true;
                      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                  >
                    [{r + 1}]
                  </a>
                ))}
              </p>
            </div>
          </article>
        ))}
      </div>
      <details className="refs">
        <summary>
          {t('science.refs')} ({REFERENCES.length})
        </summary>
        <ol lang="en">
          {REFERENCES.map((r, i) => (
            <li id={`ref-${i + 1}`} key={i}>
              {r}
            </li>
          ))}
        </ol>
      </details>
      <p className="disclaimer">{t('science.disclaimer')}</p>
    </section>
  );
}
