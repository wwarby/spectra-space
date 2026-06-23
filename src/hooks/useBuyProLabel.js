import useProStatus from "../providers/useProStatus";
import { t } from "../i18n";

export default function useBuyProLabel() {
  const { localizedPrice } = useProStatus();
  return localizedPrice
    ? t("buy_pro_price", { price: localizedPrice })
    : t("upgrade_button");
}
