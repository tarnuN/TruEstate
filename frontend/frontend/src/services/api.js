// frontend/src/services/salesService.js

export async function fetchSales({ q = "", page = 1 }) {
  try {
    const url = `http://localhost:6500/api/sales?page=${page}&q=${q}`;

    console.log("Fetching:", url);

    const res = await fetch(url);

    if (!res.ok) {
      console.error("API Error:", res.statusText);
      return [];
    }

    const json = await res.json();
    return json.data || [];
  } catch (err) {
    console.error("API ERROR:", err);
    return [];
  }
}
