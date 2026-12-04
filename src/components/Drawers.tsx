import { ArrowRight, Heart, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { formatBDT, resolveMediaUrl } from '@/lib/store-api';
import { useStore } from '@/lib/store-context';

export function Drawers() {
  const {
    navigate,
    products,
    cart,
    cartSubtotal,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeFromCart,
    wishlist,
    wishlistOpen,
    setWishlistOpen,
    toggleWishlist,
    addToCart,
    toast,
  } = useStore();

  const wishlistedProducts = products.filter((p) => wishlist.includes(p.slug));

  return (
    <>
      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 border border-[#d3b46e] bg-[#031c17]/95 px-5 py-2.5 text-[11px] tracking-[.08em] text-[#f3eddf] shadow-2xl"
        >
          {toast}
        </div>
      )}

      {/* Shopping Bag Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-xs" role="dialog" aria-modal="true" aria-label="Shopping bag">
          <button type="button" className="flex-1 cursor-default" aria-label="Close bag" onClick={() => setCartOpen(false)} />
          <div className="flex h-full w-full max-w-md flex-col border-l border-[#315348] bg-[#05241d] text-[#f3eddf] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#24483d] px-6 py-5">
              <div className="flex items-center gap-2.5">
                <ShoppingBag size={18} className="text-[#d3b46e]" />
                <h2 className="serif text-2xl">Your Bag</h2>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Close bag"
                className="grid h-9 w-9 place-items-center rounded-full border border-[#315348] text-[#e3c88f] hover:border-[#d3b46e]"
              >
                <X size={17} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {cart.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <ShoppingBag size={36} strokeWidth={1.2} className="text-[#4a6f61]" />
                  <p className="serif mt-4 text-2xl text-[#e8e3d8]">Your bag is empty</p>
                  <p className="mt-2 max-w-xs text-xs text-[#b8b8ac]">
                    Explore our handcrafted handbags, jewelry, modest hijabs &amp; scarves, and accessories.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCartOpen(false);
                      navigate('/product/all');
                    }}
                    className="mt-6 border border-[#d3b46e] bg-[#d3b46e] px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[.16em] text-[#031c17]"
                  >
                    Explore Collection
                  </button>
                </div>
              ) : (
                <ul className="space-y-4">
                  {cart.map((item) => (
                    <li key={item.slug} className="flex gap-4 border-b border-[#1d3f35] pb-4">
                      <button
                        type="button"
                        onClick={() => {
                          setCartOpen(false);
                          navigate(`/product/${item.category_slug}/${item.slug}`);
                        }}
                        className="h-24 w-20 shrink-0 overflow-hidden bg-[#0c392f]"
                      >
                        <img
                          src={resolveMediaUrl(item.image)}
                          alt={item.image_alt}
                          className="h-full w-full object-cover"
                        />
                      </button>
                      <div className="flex flex-1 flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setCartOpen(false);
                                navigate(`/product/${item.category_slug}/${item.slug}`);
                              }}
                              className="text-left serif text-lg leading-snug hover:text-[#e3c88f]"
                            >
                              {item.name}
                            </button>
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.slug)}
                              aria-label={`Remove ${item.name}`}
                              className="text-[#96a49a] hover:text-[#f0a69b]"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                          <p className="mt-0.5 text-xs text-[#d0ae68]">{formatBDT(item.price)}</p>
                        </div>

                        <div className="mt-2 flex items-center justify-between">
                          <div className="inline-flex items-center border border-[#315348]">
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.slug, item.quantity - 1)}
                              aria-label="Decrease quantity"
                              className="grid h-7 w-7 place-items-center text-[#d0cbbb] hover:bg-[#0e3c31]"
                            >
                              <Minus size={12} />
                            </button>
                            <span className="min-w-8 text-center text-xs">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.slug, item.quantity + 1)}
                              aria-label="Increase quantity"
                              className="grid h-7 w-7 place-items-center text-[#d0cbbb] hover:bg-[#0e3c31]"
                            >
                              <Plus size={12} />
                            </button>
                          </div>
                          <span className="text-xs font-semibold">{formatBDT(item.price * item.quantity)}</span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {cart.length > 0 && (
              <div className="border-t border-[#24483d] bg-[#031c17] px-6 py-5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#c5c3b6]">Subtotal</span>
                  <span className="text-base font-semibold text-[#f3eddf]">{formatBDT(cartSubtotal)}</span>
                </div>
                <p className="mt-1 text-[11px] text-[#9ea79d]">
                  COD, bKash &amp; International Payment · Worldwide Delivery
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCartOpen(false);
                    navigate('/checkout');
                  }}
                  className="mt-4 flex w-full items-center justify-center gap-2 border border-[#d3b46e] bg-[#d3b46e] px-5 py-3.5 text-[10px] font-semibold uppercase tracking-[.16em] text-[#031c17] transition hover:bg-[#e2c47f]"
                >
                  Proceed to Checkout <ArrowRight size={14} />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Wishlist Drawer */}
      {wishlistOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-xs" role="dialog" aria-modal="true" aria-label="Wishlist">
          <button type="button" className="flex-1 cursor-default" aria-label="Close wishlist" onClick={() => setWishlistOpen(false)} />
          <div className="flex h-full w-full max-w-md flex-col border-l border-[#315348] bg-[#05241d] text-[#f3eddf] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#24483d] px-6 py-5">
              <div className="flex items-center gap-2.5">
                <Heart size={18} className="text-[#d3b46e]" />
                <h2 className="serif text-2xl">Saved Wishlist</h2>
              </div>
              <button
                type="button"
                onClick={() => setWishlistOpen(false)}
                aria-label="Close wishlist"
                className="grid h-9 w-9 place-items-center rounded-full border border-[#315348] text-[#e3c88f] hover:border-[#d3b46e]"
              >
                <X size={17} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {wishlistedProducts.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <Heart size={36} strokeWidth={1.2} className="text-[#4a6f61]" />
                  <p className="serif mt-4 text-2xl">No saved pieces yet</p>
                  <p className="mt-2 max-w-xs text-xs text-[#b8b8ac]">
                    Tap the heart icon on any creation to save it here for later.
                  </p>
                </div>
              ) : (
                <ul className="space-y-4">
                  {wishlistedProducts.map((product) => (
                    <li key={product.slug} className="flex gap-4 border-b border-[#1d3f35] pb-4">
                      <button
                        type="button"
                        onClick={() => {
                          setWishlistOpen(false);
                          navigate(`/product/${product.category_slug}/${product.slug}`);
                        }}
                        className="h-24 w-20 shrink-0 overflow-hidden bg-[#0c392f]"
                      >
                        <img
                          src={resolveMediaUrl(product.image)}
                          alt={product.image_alt}
                          className="h-full w-full object-cover"
                        />
                      </button>
                      <div className="flex flex-1 flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setWishlistOpen(false);
                                navigate(`/product/${product.category_slug}/${product.slug}`);
                              }}
                              className="text-left serif text-lg leading-snug hover:text-[#e3c88f]"
                            >
                              {product.name}
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleWishlist(product.slug)}
                              aria-label={`Remove ${product.name} from wishlist`}
                              className="text-[#96a49a] hover:text-[#f0a69b]"
                            >
                              <X size={14} />
                            </button>
                          </div>
                          <p className="mt-0.5 text-xs text-[#d0ae68]">{formatBDT(product.price)}</p>
                        </div>

                        <button
                          type="button"
                          disabled={product.stock <= 0}
                          onClick={() => {
                            addToCart(product, 1, true);
                            setWishlistOpen(false);
                          }}
                          className="mt-2 w-fit border border-[#d3b46e] px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[.14em] text-[#e3c88f] transition hover:bg-[#d3b46e] hover:text-[#031c17] disabled:opacity-40"
                        >
                          {product.stock > 0 ? 'Move to Bag' : 'Out of Stock'}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
