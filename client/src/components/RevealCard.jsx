import { useState } from 'react';

/**
 * Tap-to-reveal Secret Santa card.
 * Keeps the assigned recipient hidden by default to prevent accidental shoulder-surfing.
 */
export default function RevealCard({ matchData, loading, error, onRetry }) {
  const [revealed, setRevealed] = useState(false);

  if (loading) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-6 text-center text-stone-600">
        Loading your Secret Santa assignment...
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-800 space-y-3"
      >
        <p className="font-medium">{error}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="px-3 py-1.5 rounded-md bg-red-700 text-white text-sm font-medium hover:bg-red-800 cursor-pointer"
          >
            Retry
          </button>
        )}
      </div>
    );
  }

  if (!matchData) return null;

  const { event, recipient } = matchData;
  const wishlist = recipient.wishlist || [];

  return (
    <section aria-labelledby="reveal-heading" className="rounded-2xl border border-stone-200 bg-white shadow-sm overflow-hidden">
      <div className="bg-gradient-to-r from-red-700 to-emerald-800 px-6 py-4 text-white flex items-center justify-between gap-4">
        <div>
          <h2 id="reveal-heading" className="text-lg font-bold">
            Your Secret Santa Match
          </h2>
          <p className="text-xs text-red-100">
            Budget: {event.currency} {event.budget}
            {event.exchangeDate ? ` · Exchange: ${new Date(event.exchangeDate).toLocaleDateString()}` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRevealed((prev) => !prev)}
          aria-expanded={revealed}
          className="px-4 py-2 rounded-lg bg-white text-red-800 font-semibold text-sm shadow hover:bg-stone-100 transition cursor-pointer"
        >
          {revealed ? 'Hide Match' : 'Tap to Reveal'}
        </button>
      </div>

      {!revealed ? (
        <div className="p-8 text-center space-y-3 bg-stone-50">
          <div aria-hidden="true" className="text-4xl">
            🎄
          </div>
          <p className="font-semibold text-stone-800">Your match is sealed for privacy</p>
          <p className="text-sm text-stone-600 max-w-md mx-auto">
            Make sure nobody is looking over your shoulder, then select{' '}
            <span className="font-semibold">Tap to Reveal</span> to view who you are gifting and their wishlist.
          </p>
        </div>
      ) : (
        <div className="p-6 space-y-5 animate-santa-reveal">
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-wider font-semibold text-emerald-800">
                You are gifting
              </p>
              <p className="text-2xl font-bold text-stone-900 mt-0.5">{recipient.displayName}</p>
            </div>
            {recipient.city && (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-white border border-emerald-300 text-emerald-900">
                City: {recipient.city}
              </span>
            )}
          </div>

          <div>
            <h3 className="text-sm font-semibold text-stone-800 mb-2">
              {recipient.displayName}&apos;s Private Wishlist
            </h3>
            {wishlist.length === 0 ? (
              <p className="text-sm text-stone-500 italic bg-stone-50 rounded-lg p-4 border border-stone-200">
                No wishlist items added yet. Check back later or choose a thoughtful gift within {event.currency}{' '}
                {event.budget}.
              </p>
            ) : (
              <ul className="divide-y divide-stone-200 rounded-lg border border-stone-200">
                {wishlist.map((item, idx) => (
                  <li key={`${item.title}-${idx}`} className="p-4 flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <p className="font-medium text-stone-900">{item.title}</p>
                      {item.note && <p className="text-sm text-stone-600">{item.note}</p>}
                      {item.url && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block text-xs font-medium text-red-700 hover:underline"
                        >
                          View reference link →
                        </a>
                      )}
                    </div>
                    {item.priceHint !== undefined && (
                      <span className="shrink-0 text-xs font-semibold bg-stone-100 text-stone-700 px-2.5 py-1 rounded-md">
                        ~{event.currency} {item.priceHint}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
