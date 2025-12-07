import React, { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import TopBar from "../components/Topbar";
import FiltersRow from "../components/FiltersRow";
import StatCards from "../components/StatCards";
import TransactionsTable from "../components/TransactionsTable";
import Pagination from "../components/Pagination";
import { fetchSales } from "../services/api";

export default function Dashboard() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(6);

  useEffect(() => {
    async function load() {
      setLoading(true);

      const data = await fetchSales({ q, page });
      setRows(data);
      setLoading(false);

      // You can update total pages once backend supports pagination
      setTotalPages(6);
    }

    load();
  }, [q, page]);

  return (
    <div className="flex bg-gray-50 min-h-screen">
      <Sidebar />
      <div className="flex-1 p-6">
        <div className="flex flex-col gap-4">
          <TopBar value={q} onChange={setQ} />
          <div className="bg-white rounded-lg shadow-sm p-4">
            <FiltersRow />
            <div className="mt-4">
              <StatCards />
            </div>

            <div className="mt-4">
              <TransactionsTable rows={rows} loading={loading} />
            </div>

            <div className="mt-4">
              <Pagination page={page} totalPages={totalPages} setPage={setPage} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
