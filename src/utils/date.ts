/**
 * Helper to convert static UTC/server-side dates or ISO strings to the user's localized browser time.
 */
export const formatUploadedAt = (uploadedAt: string): string => {
  if (!uploadedAt) return "";

  // 1. Check if it's a legacy static UTC format string like "24/5/2026, 8:32:54 am"
  const legacyMatch = uploadedAt.match(/^(\d+)\/(\d+)\/(\d+),\s+(\d+):(\d+):(\d+)\s+(am|pm)$/i);
  if (legacyMatch) {
    const [_, day, month, year, hoursStr, minStr, secStr, ampmStr] = legacyMatch;
    let h = parseInt(hoursStr, 10);
    const m = parseInt(minStr, 10);
    const s = parseInt(secStr, 10);
    if (ampmStr.toLowerCase() === "pm" && h < 12) h += 12;
    if (ampmStr.toLowerCase() === "am" && h === 12) h = 0;

    // Construct a UTC date using the parsed values (month is 0-indexed in JS Dates)
    const utcDate = new Date(Date.UTC(parseInt(year, 10), parseInt(month, 10) - 1, parseInt(day, 10), h, m, s));
    if (!isNaN(utcDate.getTime())) {
      let localHours = utcDate.getHours();
      const localMin = utcDate.getMinutes().toString().padStart(2, "0");
      const localSec = utcDate.getSeconds().toString().padStart(2, "0");
      const localAmpm = localHours >= 12 ? "pm" : "am";
      localHours = localHours % 12;
      localHours = localHours ? localHours : 12;
      return `${utcDate.getDate()}/${utcDate.getMonth() + 1}/${utcDate.getFullYear()}, ${localHours}:${localMin}:${localSec} ${localAmpm}`;
    }
  }

  // 2. If it's a standard ISO timestamp, or another parsable format
  const dateObj = new Date(uploadedAt);
  if (!isNaN(dateObj.getTime())) {
    let localHours = dateObj.getHours();
    const localMin = dateObj.getMinutes().toString().padStart(2, "0");
    const localSec = dateObj.getSeconds().toString().padStart(2, "0");
    const localAmpm = localHours >= 12 ? "pm" : "am";
    localHours = localHours % 12;
    localHours = localHours ? localHours : 12;
    return `${dateObj.getDate()}/${dateObj.getMonth() + 1}/${dateObj.getFullYear()}, ${localHours}:${localMin}:${localSec} ${localAmpm}`;
  }

  return uploadedAt;
};
