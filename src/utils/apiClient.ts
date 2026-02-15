import axios from "axios";

export const OPENLIB_URL =
  "https://openlibrary.org/api/books?bibkeys=ISBN:0201558025,LCCN:93005405,ISBN:1583762027&format=json";

export async function getOpenLibraryBooks() {
  const start = Date.now();
  const response = await axios.get(OPENLIB_URL, { timeout: 10_000 });
  const timeMs = Date.now() - start;
  return { status: response.status, timeMs, data: response.data };
}
