// frontend/src/hooks/useSales.js
import { useEffect, useState, useRef, useCallback } from 'react';
import { getSales } from '../services/api';

// simple debounce
function useDebounce(value, delay = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

export function useSales(initialFilters = {}) {
  const [filters, setFilters] = useState({
    q: '',
    regions: [],
    genders: [],
    ageMin: null,
    ageMax: null,
    categories: [],
    tags: [],
    paymentMethods: [],
    dateFrom: null,
    dateTo: null,
    sortBy: 'date',
    sortOrder: 'desc',
    page: 1,
    ...initialFilters
  });

  const debouncedQ = useDebounce(filters.q, 350);

  const [data, setData] = useState([]);
  const [pageInfo, setPageInfo] = useState({ page: 1, pageSize: 10, totalItems: 0, totalPages: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  const fetch = useCallback(async (overrides = {}) => {
    setLoading(true);
    setError(null);
    // cancel previous
    if (abortRef.current) abortRef.current.cancel('new request');
    const controller = new AbortController();
    abortRef.current = controller;

    const params = {
      ...filters,
      ...overrides,
      q: debouncedQ, // use debounced q
    };

    // remove empty arrays to let api.normalize handle them
    try {
      const resp = await getSales(params);
      setData(resp.data || []);
      setPageInfo({
        page: resp.page || 1,
        pageSize: resp.pageSize || 10,
        totalItems: resp.totalItems || 0,
        totalPages: resp.totalPages || 0
      });
    } catch (err) {
      if (err.name !== 'CanceledError') {
        setError(err);
      }
    } finally {
      setLoading(false);
    }
  }, [filters, debouncedQ]);

  // fetch when filters (except q) or debouncedQ changes
  useEffect(() => {
    // reset to page 1 when filters change (except explicit page change)
    fetch({ page: filters.page || 1 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQ, filters.regions, filters.genders, filters.ageMin, filters.ageMax, filters.categories, filters.tags, filters.paymentMethods, filters.dateFrom, filters.dateTo, filters.sortBy, filters.sortOrder, filters.page]);

  function setFilter(updater) {
    setFilters(prev => {
      const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
      // whenever filters change (except only page), set page back to 1
      if (!('page' in updater)) next.page = 1;
      return next;
    });
  }

  function setPage(pageNum) {
    setFilters(prev => ({ ...prev, page: pageNum }));
  }

  return {
    filters,
    setFilter,
    setPage,
    data,
    pageInfo,
    loading,
    error,
    refresh: () => fetch({ page: filters.page })
  };
}
