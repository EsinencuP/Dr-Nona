import { SealCheck } from "@phosphor-icons/react/SealCheck";
import { marketData } from "../market";
import { useLocale } from "../locales/LocaleProvider";
import { Link } from "../router";
import { PageBreadcrumbs } from "../components/PageNavigation";

export default function CertificatesPage() {
  const { locale } = useLocale();
  const copy = locale === "ro" ? {    title: "Certificate și documente",
    issuer: "Emitent", country: "Țara de valabilitate",
    products: "Produse", validity: "Perioada de valabilitate",
    requestDocuments: "Solicită documentele",
    internationalTitle: "Documentele internaționale ale producătorului",
    internationalText: "Pe site-ul Dr. Nona International sunt publicate certificatele produselor și ale unităților de producție pentru Israel, Rusia și Ucraina. Ele sunt emise pentru alte țări și nu confirmă înregistrarea produselor în Republica Moldova.",
    internationalLink: "Deschide arhiva drnona.com",
  } : {    title: "Сертификаты и документы",
    issuer: "Кем выдан", country: "Страна действия",
    products: "Продукты", validity: "Срок действия",
    requestDocuments: "Запросить документы",
    internationalTitle: "Международные документы производителя",
    internationalText: "На сайте Dr. Nona International опубликованы сертификаты продукции и производств для Израиля, России и Украины. Они выданы для других стран и не подтверждают регистрацию продукции в Республике Молдова.",
    internationalLink: "Открыть архив drnona.com",
  };
  const certificates = marketData.moldovaCertificates;
  return (
    <section className="official-page container">
      <PageBreadcrumbs current={copy.title} />
      <div className="official-page__header official-page__header--split">
        <div>
          <h1>{copy.title}</h1>
        </div>
      </div>
      {certificates.length > 0 ? (
        <div className="certificate-grid">
          {certificates.map((certificate) => (
            <article key={certificate.id}>
              <SealCheck aria-hidden="true" />
              <h2>{certificate.title}</h2>
              <dl>
                <div><dt>{copy.issuer}</dt><dd>{certificate.issuer}</dd></div>
                <div><dt>{copy.country}</dt><dd>{locale === "ro" ? "Moldova" : certificate.country}</dd></div>
                <div><dt>{copy.products}</dt><dd>{certificate.products.join(", ")}</dd></div>
                <div>
                  <dt>{copy.validity}</dt>
                  <dd>{certificate.validFrom} — {certificate.validUntil}</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      ) : (
        <Link className="button button--quiet" to="/contactus">{copy.requestDocuments}</Link>
      )}
      {/* Foreign documents stay on the manufacturer's site; they are never shown as Moldova evidence. */}
      <aside className="certificate-international" aria-labelledby="certificate-international-title">
        <h2 id="certificate-international-title">{copy.internationalTitle}</h2>
        <p>{copy.internationalText}</p>
        <a
          className="text-link"
          href={marketData.certificatePolicy.internationalArchiveUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          {copy.internationalLink}
        </a>
      </aside>
    </section>
  );
}
