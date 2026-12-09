import { Link } from "react-router-dom";
import { useI18n } from "../i18n";
import { Container } from "../components/Layout";

export function NotFound() {
  const { t } = useI18n();
  return (
    <Container>
      <h1 className="font-display text-3xl">{t("common.notFound")}</h1>
      <Link to="/" className="btn btn-secondary mt-4">{t("common.backHome")}</Link>
    </Container>
  );
}
