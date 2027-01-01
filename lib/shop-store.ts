import { brandKey } from "@/brands";
import { savedList } from "./saved-list";
import { readShopOrders } from "./shop-orders";

export const { useList: useShopOrders, watch: watchShopOrders } = savedList(`watch-platform:shop:${brandKey}`, readShopOrders);
