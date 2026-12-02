import { BookmarkSimple } from "@phosphor-icons/react/BookmarkSimple";
import publishedSlugs from "../../data/published-product-slugs.json";
import { isLocaleRouteSupported } from "../../locale-routing.mjs";
import { useLocale } from "../../locales/LocaleProvider";
import { Link, safeDecodeRouteSegment, useLocation } from "../../router";
import { useSelection } from "../selection/SelectionContext";

/** Floating mobile shortcut to the order selection; shown only once the selection has products. */
export function MobileContactAction() {
  const { pathname } = useLocation();
  const { locale } = useLocale();
  const { selected } = useSelection();
  const productMatch = pathname.match(/^\/product\/([^/]+)$/);
  const slug = productMatch ? safeDecodeRouteSegment(productMatch[1]) : null;
  if (
    selected.length === 0 ||
    !isLocaleRouteSupported(pathname) ||
    pathname === "/contactus" || pathname === "/selection" || pathname === "/privacypolicy" || pathname === "/reviews" ||
    (productMatch && (!slug || !publishedSlugs.includes(slug)))
  ) return null;

  const label = locale === "ro" ? "Plasează comanda" : "Оформить заказ";

  return (
    <div className="mobile-contact-action">
      <div className="mobile-contact-action__bar">
        <Link className="button button--primary" to="/selection" aria-label={`${label}: ${selected.length}`}>
          <BookmarkSimple aria-hidden="true" weight="fill" />
          <span>{label}</span>
          <b className="mobile-contact-action__count">{selected.length}</b>
        </Link>
      </div>
    </div>
  );
}
