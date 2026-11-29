import { useEffect } from "react";

export function useDocumentTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} | ShopEase` : "ShopEase: Shop smarter";
  }, [title]);
}
