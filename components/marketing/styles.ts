// Public-site button and link classes. Kept apart from MarketingShell, which reads the session on the server (WEB-9),
// so client components (EnquiryForm, TryAQuestion) can import them.
/** Same dark pill as the header's "Book a demo". */
export const pillPrimary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-ink px-5 text-[15px] font-medium text-white transition-colors duration-150 hover:bg-[#10161F] dark:bg-white dark:text-ink dark:hover:bg-gray-200";
export const pillSecondary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line-hover bg-white px-5 text-[15px] font-medium text-ink transition-colors duration-150 hover:border-ink-3 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:hover:border-gray-400";
export const textLink = "font-medium text-ink underline underline-offset-4 hover:no-underline dark:text-white";
