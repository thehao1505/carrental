/** Per-locale copy for one vehicle. Slug and image live in the shared registry. */
export type CarRentalCopy = {
  title: string;
  /**
   * Meta description, hand-written per vehicle so the six detail pages don't
   * share one templated sentence. Keep it to 150–160 characters, with the
   * lowest daily price from `dailyPriceVND`.
   */
  metaDescription: string;
  /** Plain-text summary; also the source of the price range in prices.ts. */
  tldr: string;
  /** Trusted, hand-written HTML rendered on the detail page. */
  content: string;
};
