import { useTranslation } from "react-i18next";
import { useLocation } from "react-router";
import { LANGS, LANG_NAME, setLang, type Lang } from "../i18n";
import { useStored } from "../lib/store";
import { LogoMark } from "./Logo";

/**
 * Shown once on the first visit (never on the SOS screen); remembered on this device only.
 * Part of the main bundle and drawn at once (only a slide-in, no fade), because it is the first
 * thing a new visitor reads.
 */
export default function Welcome() {
  const { t, i18n } = useTranslation();
  const [done, setDone] = useStored<boolean>("fs.welcomed", false);
  // Never stand between someone and the emergency numbers.
  const onSos = useLocation().pathname.endsWith("/sos");
  return (
    !done &&
    !onSos && (
      <div className="fixed inset-0 z-50 grid place-items-end bg-black/40 p-4 pb-[calc(16px+env(safe-area-inset-bottom))] sm:place-items-center">
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="welcome-title"
          className="slide-up w-full max-w-md rounded-sheet bg-bg p-6 shadow-2xl"
        >
          <div className="flex items-center justify-between gap-3">
            <LogoMark size={44} />
            <select
              aria-label={t("more.lang")}
              value={i18n.language}
              onChange={(ev) => void setLang(ev.target.value as Lang)}
              className="min-w-0 rounded-xl bg-panel px-3 py-2 text-[15px] font-semibold"
            >
              {LANGS.map((l) => (
                <option key={l} value={l} lang={l}>
                  {LANG_NAME[l]}
                </option>
              ))}
            </select>
          </div>
          <h2 id="welcome-title" className="mt-3 text-[28px] font-bold">
            {t("welcome.title")}
          </h2>
          <ul className="mt-4 space-y-3 text-[16px]">
            {(["map", "sos", "privacy"] as const).map((k) => (
              <li key={k} className="flex gap-3">
                <span
                  className={`mt-1.5 size-2 shrink-0 rounded-full ${k === "sos" ? "bg-red" : "bg-ink"}`}
                />
                <span>{t(`welcome.${k}`)}</span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            autoFocus
            onClick={() => setDone(true)}
            className="mt-6 w-full rounded-xl bg-ink py-3.5 text-[16px] font-semibold text-bg"
          >
            {t("welcome.go")}
          </button>
        </section>
      </div>
    )
  );
}
