'use client';

import React, { useState, useEffect, useMemo, useCallback, Suspense } from 'react';
import { useSearchParams, usePathname } from 'next/navigation';
import { HeroSection } from '@/components/public/HeroSection';
import { SearchBar } from '@/components/public/SearchBar';
import { ProgramFilter } from '@/components/public/ProgramFilter';
import { JobCard } from '@/components/public/JobCard';
import { JobCardSkeleton } from '@/components/public/JobCardSkeleton';
import { EmptyState } from '@/components/public/EmptyState';
import { ToastContainer, ToastMessage, ToastType } from '@/components/ui/Toast';
import {
  getPublicVacancies,
  subscribeToVacancies,
} from '@/lib/data-service';
import { Vacancy } from '@/lib/types';
import { AlertCircle, RefreshCw } from 'lucide-react';
const BOOKMARK_STORAGE_KEY = 'damara_bookmarked_ids';

function DamaraApp() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // URL search params sync
  const initialSearch = searchParams.get('q') || '';
  const initialProdi = searchParams.get('prodi') || 'all';

  const [vacancies, setVacancies] = useState<Vacancy[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [selectedProdi, setSelectedProdi] = useState(initialProdi);

  // Student bookmarks state (initialized consistently for SSR)
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);

  // Toast notifications
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = (message: string, type: ToastType = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(3);

  useEffect(() => {
    const mobileQuery = window.matchMedia('(max-width: 767px)');
    const tabletQuery = window.matchMedia('(min-width: 768px) and (max-width: 1023px)');
    const updatePageSize = () => {
      setItemsPerPage(mobileQuery.matches ? 3 : tabletQuery.matches ? 6 : 9);
    };

    updatePageSize();
    mobileQuery.addEventListener('change', updatePageSize);
    tabletQuery.addEventListener('change', updatePageSize);
    return () => {
      mobileQuery.removeEventListener('change', updatePageSize);
      tabletQuery.removeEventListener('change', updatePageSize);
    };
  }, []);

  // Load client localStorage after hydration
  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      try {
        const saved = localStorage.getItem(BOOKMARK_STORAGE_KEY);
        if (saved) {
          setBookmarkedIds(JSON.parse(saved));
        }
      } catch (e) {
        console.error('Failed to parse bookmarks:', e);
      }
    });

    return () => window.cancelAnimationFrame(frameId);
  }, []);

  // Sync state to URL params (shallow routing without reload)
  useEffect(() => {
    const params = new URLSearchParams();
    if (searchQuery.trim()) {
      params.set('q', searchQuery.trim());
    }
    if (selectedProdi && selectedProdi !== 'all') {
      params.set('prodi', selectedProdi);
    }
    const queryString = params.toString();
    const newUrl = queryString ? `${pathname}?${queryString}` : pathname;
    window.history.replaceState(null, '', newUrl);
  }, [searchQuery, selectedProdi, pathname]);

  // Fetch public vacancies
  const fetchData = useCallback(() => {
    getPublicVacancies()
      .then((data) => {
        setVacancies(data);
        setIsLoading(false);
        setHasError(false);
      })
      .catch((err) => {
        console.error('Error fetching vacancies:', err);
        setHasError(true);
        setIsLoading(false);
      });
  }, []);

  // Initial fetch + real-time subscription to Supabase changes
  useEffect(() => {
    let isMounted = true;

    getPublicVacancies()
      .then((data) => {
        if (isMounted) {
          setVacancies(data);
          setIsLoading(false);
          setHasError(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          console.error('Error fetching vacancies:', err);
          setHasError(true);
          setIsLoading(false);
        }
      });

    // Subscribe to Postgres real-time changes
    const unsubscribe = subscribeToVacancies(() => {
      fetchData();
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [fetchData]);

  // Handle student bookmark toggle
  const handleToggleBookmark = (id: string) => {
    const isBookmarked = bookmarkedIds.includes(id);
    const updated = isBookmarked
      ? bookmarkedIds.filter((item) => item !== id)
      : [...bookmarkedIds, id];

    setBookmarkedIds(updated);
    addToast(
      isBookmarked
        ? 'Lowongan dihapus dari tersimpan.'
        : 'Lowongan disimpan ke daftar favorit!',
      isBookmarked ? 'info' : 'success',
    );

    try {
      localStorage.setItem(BOOKMARK_STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to save bookmark:', e);
    }
  };

  // Filter vacancies based on search query, selected prodi, and bookmarks
  const filteredVacancies = useMemo(() => {
    // Only verified active vacancies appear publicly; unknown rows stay hidden.
    let result = vacancies.filter(
      (v) => v.vacancy_status === 'active'
    );

    // Filter by bookmarks if 'saved' tab is active
    if (selectedProdi === 'saved') {
      result = result.filter((v) => bookmarkedIds.includes(v.id));
    } else if (selectedProdi && selectedProdi !== 'all' && selectedProdi !== 'Semua') {
      result = result.filter((v) =>
        v.prodi_tags.some((tag) => tag.toLowerCase() === selectedProdi.toLowerCase())
      );
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter((v) => {
        const matchTitle = v.title.toLowerCase().includes(q);
        const matchCompany = v.company.toLowerCase().includes(q);
        const matchLocation = v.location ? v.location.toLowerCase().includes(q) : false;
        return matchTitle || matchCompany || matchLocation;
      });
    }

    return result;
  }, [vacancies, searchQuery, selectedProdi, bookmarkedIds]);

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(filteredVacancies.length / itemsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedVacancies = useMemo(() => {
    const start = (safeCurrentPage - 1) * itemsPerPage;
    return filteredVacancies.slice(start, start + itemsPerPage);
  }, [filteredVacancies, safeCurrentPage, itemsPerPage]);

  const paginationPages = totalPages <= 3
    ? Array.from({ length: totalPages }, (_, index) => index + 1)
    : safeCurrentPage <= 3
      ? [1, 2, 3]
      : Array.from(
          { length: 3 },
          (_, index) => Math.min(totalPages - 2, safeCurrentPage - 1) + index,
        );

  return (
    <div className="relative min-h-screen">
      <main className="mx-auto w-full max-w-[1072px] px-6 sm:px-6 lg:px-4">
        {/* Hero Section */}
        <HeroSection />

        <div className="space-y-3 pb-12 sm:space-y-4 sm:pb-16">
          {/* Search Bar */}
          <div>
            <SearchBar
              value={searchQuery}
              onChange={(q) => {
                setSearchQuery(q);
                setCurrentPage(1);
              }}
              placeholder="Temukan Lowongan"
            />
          </div>

          {/* Prodi Filter Pills */}
          <ProgramFilter
            selectedTag={selectedProdi}
            onSelectTag={(tag) => {
              setSelectedProdi(tag);
              setCurrentPage(1);
            }}
            bookmarkCount={bookmarkedIds.length}
          />

          {/* Section Header */}
          <div className="flex items-center justify-between pt-2">
            <h2 className="font-heading font-bold text-base text-[#fffaf0] tracking-tight">
              {selectedProdi === 'saved' ? 'Lowongan Tersimpan' : 'Daftar Lowongan'}
            </h2>
          </div>

          {/* Content States */}
          {isLoading ? (
            <JobCardSkeleton />
          ) : hasError ? (
            <div className="glass-card rounded-3xl p-8 text-center max-w-md mx-auto">
              <AlertCircle className="w-10 h-10 text-rose-400 mx-auto mb-3" />
              <h3 className="font-heading font-bold text-base text-rose-200 mb-1">
                Gagal Memuat Data Lowongan
              </h3>
              <p className="text-xs text-stone-300 mb-4">
                Silakan periksa koneksi internet atau coba beberapa saat lagi.
              </p>
              <button
                type="button"
                onClick={fetchData}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl glass-btn-primary text-xs font-bold text-white"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Coba Lagi</span>
              </button>
            </div>
          ) : filteredVacancies.length === 0 ? (
            <EmptyState
              onReset={() => {
                setSearchQuery('');
                setSelectedProdi('all');
              }}
              message={
                selectedProdi === 'saved'
                  ? 'Belum ada lowongan yang Anda simpan. Tekan ikon bookmark pada kartu lowongan untuk menyimpannya.'
                  : 'Tidak ada lowongan yang sesuai. Coba ubah kata kunci atau filter prodi.'
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                {paginatedVacancies.map((job) => (
                  <JobCard
                    key={job.id}
                    job={job}
                    isBookmarked={bookmarkedIds.includes(job.id)}
                    onToggleBookmark={handleToggleBookmark}
                  />
                ))}
              </div>

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <nav aria-label="Navigasi halaman lowongan" className="flex items-center justify-center gap-1 pt-2">
                  {paginationPages.map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setCurrentPage(pageNum)}
                      aria-current={safeCurrentPage === pageNum ? 'page' : undefined}
                      className={`h-8 min-w-8 rounded-full px-2 text-xs font-bold transition-colors ${
                        safeCurrentPage === pageNum ? 'glass-pill-active' : 'glass-pill'
                      }`}
                    >
                      {pageNum}
                    </button>
                  ))}
                  {totalPages > 3 && (
                    <button
                      type="button"
                      onClick={() => setCurrentPage(Math.min(totalPages, safeCurrentPage + 1))}
                      className="glass-pill inline-flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-full px-2 text-xs text-[#DEBE7E]"
                      aria-label="Halaman berikutnya"
                    >
                      ...
                    </button>
                  )}
                </nav>
              )}
            </>
          )}
        </div>
      </main>

      {/* Toast Notification Container */}
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-[#FAFAFA]">Memuat DAMARA...</div>}>
      <DamaraApp />
    </Suspense>
  );
}
