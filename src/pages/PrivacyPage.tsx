import { PageBreadcrumbs } from "../components/PageNavigation";
import privacyContent from "../features/privacy/privacyContent.json";
import { openPrivacyPreferences } from "../features/privacy/privacyChoice";
import { useLocale } from "../locales/LocaleProvider";
import { Link } from "../router";

export default function PrivacyPage() {
  const { locale } = useLocale();
  const copy = privacyContent[locale];
  return (
    <section className="privacy-page container">
      <PageBreadcrumbs current={copy.title} />
      <header className="official-page__header">
        <h1>{copy.title}</h1>
        <p>{copy.intro}</p>
        <p className="privacy-page__date">{copy.updated}</p>
      </header>
      <div className="privacy-page__body">
        <aside className="privacy-page__operator" aria-labelledby="privacy-operator-title">
          <h2 id="privacy-operator-title">{copy.operatorTitle}</h2>
          <dl>
            {copy.operator.map((row) => <div key={row.label}>
              <dt>{row.label}</dt>
              <dd>{row.href ? <a className="inline-link" href={row.href}>{row.value}</a> : row.value}</dd>
            </div>)}
          </dl>
        </aside>
        <nav className="privacy-page__toc" aria-labelledby="privacy-toc-title">
          <h2 id="privacy-toc-title">{copy.tocLabel}</h2>
          <ol>
            {copy.sections.map((section) => <li key={section.id}><a href={`#${section.id}`}>{section.title.replace(/^\d+\.\s*/u, "")}</a></li>)}
          </ol>
        </nav>
        {copy.sections.map((section) => (
          <section key={section.id} id={section.id} aria-labelledby={`privacy-${section.id}`}>
            <h2 id={`privacy-${section.id}`}>{section.title}</h2>
            {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            {section.list ? <ul>{section.list.map((item) => <li key={item}>{item}</li>)}</ul> : null}
            {section.after?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </section>
        ))}
        <section aria-labelledby="privacy-storage-title">
          <h2 id="privacy-storage-title">{copy.storageTitle}</h2>
          <dl className="privacy-storage-list">
            {copy.storage.map((item) => <div key={item.keys}>
              <dt>{item.name}</dt><dd><code>{item.keys}</code><p>{item.detail}</p></dd>
            </div>)}
          </dl>
        </section>
        <div className="privacy-page__actions">
          <button className="button button--primary" onClick={openPrivacyPreferences} type="button">{copy.settings}</button>
          <Link className="inline-link" to="/contactus">{copy.contact}</Link>
        </div>
        <p><a className="inline-link" href="https://datepersonale.md/">{copy.authorityLabel}</a></p>
      </div>
    </section>
  );
}
