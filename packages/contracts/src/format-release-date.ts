import { RELEASE_NOTES_DATE_LOCALE } from "./constants";

/** The calendar day of `now` in `timeZone` as `yyyymmdd`. */
export const formatReleaseDate = (now: Date, timeZone: string): string =>
  new Intl.DateTimeFormat(RELEASE_NOTES_DATE_LOCALE, {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(now)
    .replaceAll("-", "");
