import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function LocaleNotFound() {
  const t = await getTranslations("NotFound");
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto max-w-3xl px-6 py-16"
    >
      <h1 className="text-3xl font-bold">{t("title")}</h1>
      <Link href="/" className="mt-6 inline-block underline">
        {t("home")}
      </Link>
    </main>
  );
}
