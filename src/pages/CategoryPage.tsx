import { ChevronRight, Search } from 'lucide-react';
import { useEffect, useState, type MouseEvent } from 'react';
import { ProductCard } from '@/components/ProductCard';
import { getProducts, type Product } from '@/lib/store-api';
import { useStore } from '@/lib/store-context';

export function CategoryPage({ categorySlug }: { categorySlug: string }) {
  const { navigate, categories } = useStore();
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('featured');

  const normalized = categorySlug.toLowerCase();
  const activeCategory = categories.find((cat) => cat.slug === normalized);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getProducts({
      category: normalized === 'all' ? undefined : normalized,
      search: search.trim() || undefined,
      sort,
    })
      .then((res) => {
        if (active) setItems(res);
      })
      .catch(() => {
        if (active) setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [normalized, search, sort]);

  function go(event: MouseEvent<HTMLAnchorElement>, to: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(to);
  }

  return (
    <div className="mx-auto max-w-[1440px] px-5 py-10 sm:px-8 sm:py-14 lg:px-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-[10px] uppercase tracking-[.14em] text-[#9ea79d]">
        <a href="/" onClick={(e) => go(e, '/')} className="hover:text-[#e3c88f]">
          Home
        </a>
        <ChevronRight size={12} />
        <a href="/product/all" onClick={(e) => go(e, '/product/all')} className="hover:text-[#e3c88f]">
          Products
        </a>
        {normalized !== 'all' && (
          <>
            <ChevronRight size={12} />
            <span className="text-[#e3c88f]">{activeCategory?.name || normalized}</span>
          </>
        )}
      </nav>

      {/* Category Header */}
      <div className="border-b border-[#24483d] pb-8">
        <p className="mono text-[9px] uppercase tracking-[.2em] text-[#d0ae68]">
          {activeCategory ? `Collection ${activeCategory.number} · ${activeCategory.note}` : 'Complete MANZOOR House'}
        </p>
        <h1 className="serif mt-2 text-[42px] leading-none tracking-[-.03em] sm:text-[60px]">
          {activeCategory ? activeCategory.name : 'All Creations'}
        </h1>
        <p className="mt-3 max-w-2xl text-[13px] leading-relaxed text-[#c5c3b6]">
          {activeCategory?.description ||
            'Explore every piece in our curated Dhaka collection—from architectural calfskin handbags to heirloom Jamdani silk scarves and fine pearl jewelry.'}
        </p>

        {/* Clickable Category Filter Pills */}
        <div className="mt-6 flex flex-wrap gap-2">
          <a
            href="/product/all"
            onClick={(e) => go(e, '/product/all')}
            className={`border px-4 py-2 text-[10px] uppercase tracking-[.15em] transition ${
              normalized === 'all'
                ? 'border-[#d3b46e] bg-[#d3b46e] font-semibold text-[#031c17]'
                : 'border-[#315348] bg-[#082f26] text-[#d0cbbb] hover:border-[#d3b46e]'
            }`}
          >
            All
          </a>
          {categories.map((cat) => {
            const isCurrent = cat.slug === normalized;
            return (
              <a
                key={cat.slug}
                href={`/product/${cat.slug}`}
                onClick={(e) => go(e, `/product/${cat.slug}`)}
                className={`border px-4 py-2 text-[10px] uppercase tracking-[.15em] transition ${
                  isCurrent
                    ? 'border-[#d3b46e] bg-[#d3b46e] font-semibold text-[#031c17]'
                    : 'border-[#315348] bg-[#082f26] text-[#d0cbbb] hover:border-[#d3b46e]'
                }`}
              >
                {cat.name} ({cat.product_count})
              </a>
            );
          })}
        </div>
      </div>

      {/* Search & Sort Toolbar */}
      <div className="my-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9ea79d]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search pieces by name or material..."
            className="w-full border border-[#315348] bg-[#041f19] py-2 pl-9 pr-3 text-xs text-[#f3eddf] outline-none focus:border-[#d3b46e] placeholder:text-[#7a8f85]"
          />
        </div>

        <div className="flex items-center gap-3 text-xs text-[#c5c3b6]">
          <span className="text-[11px] text-[#9ea79d]">
            {loading ? 'Loading…' : `${items.length} ${items.length === 1 ? 'item' : 'items'}`}
          </span>
          <select
            aria-label="Sort products"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="border border-[#315348] bg-[#041f19] px-3 py-2 text-xs text-[#f3eddf] outline-none focus:border-[#d3b46e]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="newest">Sort: Newest</option>
          </select>
        </div>
      </div>

      {/* Products Grid */}
      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="aspect-[3/4] animate-pulse bg-[#0c392f]" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="border border-[#24483d] bg-[#082f26] p-12 text-center">
          <p className="serif text-3xl text-[#f3eddf]">No pieces found</p>
          <p className="mt-2 text-xs text-[#b8b8ac]">Try another category or clear your search filter.</p>
          <a
            href="/product/all"
            onClick={(e) => {
              setSearch('');
              go(e, '/product/all');
            }}
            className="mt-5 inline-block border border-[#d3b46e] bg-[#d3b46e] px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[.16em] text-[#031c17]"
          >
            View All Creations
          </a>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
