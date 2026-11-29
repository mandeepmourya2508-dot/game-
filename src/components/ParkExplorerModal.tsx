/// <reference types="google.maps" />
import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Compass, ExternalLink, Loader2, MapPin, Search, X } from 'lucide-react';

interface ParkExplorerModalProps {
  open: boolean;
  onClose: () => void;
}

interface DiscoveredPark {
  id: string;
  name: string;
  address: string;
  location: { lat: number; lng: number };
  rating?: number;
  userRatingCount?: number;
  googleMapsURI?: string;
}

const DEFAULT_CENTER = { lat: 37.7694, lng: -122.4862 }; // Golden Gate Park area

function isQuotaError(err: unknown): boolean {
  const msg = String(err instanceof Error ? err.message : err);
  return (
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('QuotaExceeded') ||
    msg.includes('429')
  );
}

function ParkMarkerItem({
  park,
  selected,
  onSelect,
  onCloseInfo,
}: {
  park: DiscoveredPark;
  selected: boolean;
  onSelect: () => void;
  onCloseInfo: () => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={park.location}
        title={park.name}
        onClick={onSelect}
      >
        <Pin
          background={selected ? '#f59e0b' : '#10b981'}
          borderColor={selected ? '#92400e' : '#065f46'}
          glyphColor="#ffffff"
        />
      </AdvancedMarker>

      {selected && marker && (
        <InfoWindow anchor={marker} onCloseClick={onCloseInfo} maxWidth={260}>
          <div className="p-1 text-slate-900">
            <h3 className="text-sm font-semibold leading-snug">{park.name}</h3>
            {park.address && (
              <p className="mt-1 text-xs text-slate-600">{park.address}</p>
            )}
            {typeof park.rating === 'number' && (
              <p className="mt-1 text-xs font-medium text-amber-700">
                Rating: {park.rating.toFixed(1)}
                {typeof park.userRatingCount === 'number'
                  ? ` (${park.userRatingCount})`
                  : ''}
              </p>
            )}
            {park.googleMapsURI && (
              <a
                href={park.googleMapsURI}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
              >
                <span>Open in Google Maps</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function ParkMapContent({
  onSelectCenter,
}: {
  onSelectCenter?: (name: string) => void;
}) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');

  const [center, setCenter] = useState(DEFAULT_CENTER);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<
    google.maps.places.AutocompleteSuggestion[]
  >([]);
  const sessionTokenRef =
    useRef<google.maps.places.AutocompleteSessionToken | null>(null);

  const [parks, setParks] = useState<DiscoveredPark[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loadingParks, setLoadingParks] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadNearbyParks = useCallback(
    async (target: { lat: number; lng: number }) => {
      if (!placesLib) return;
      setLoadingParks(true);
      setErrorMsg(null);

      try {
        const response = await placesLib.Place.searchNearby({
          fields: [
            'id',
            'displayName',
            'formattedAddress',
            'location',
            'rating',
            'userRatingCount',
            'googleMapsURI',
          ],
          locationRestriction: {
            center: target,
            radius: 3500,
          },
          includedPrimaryTypes: ['park', 'playground'],
          maxResultCount: 10,
          rankPreference: placesLib.SearchNearbyRankPreference.POPULARITY,
        });

        const found: DiscoveredPark[] = (response.places ?? [])
          .filter((p) => p.location)
          .map((p) => ({
            id: p.id,
            name: p.displayName || 'Neighborhood Park',
            address: p.formattedAddress || '',
            location: {
              lat: p.location!.lat(),
              lng: p.location!.lng(),
            },
            rating: p.rating ?? undefined,
            userRatingCount: p.userRatingCount ?? undefined,
            googleMapsURI: p.googleMapsURI ?? undefined,
          }));

        setParks(found);
        setSelectedId(found[0]?.id ?? null);
      } catch (err) {
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to fetch nearby parks.',
        );
      } finally {
        setLoadingParks(false);
      }
    },
    [placesLib],
  );

  useEffect(() => {
    if (placesLib) {
      void loadNearbyParks(DEFAULT_CENTER);
    }
  }, [placesLib, loadNearbyParks]);

  useEffect(() => {
    if (!placesLib || searchQuery.trim().length < 2) {
      setSuggestions([]);
      return;
    }

    const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
    if (!sessionTokenRef.current) {
      sessionTokenRef.current = new AutocompleteSessionToken();
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const res = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: searchQuery.trim(),
          sessionToken: sessionTokenRef.current ?? undefined,
        });
        if (!cancelled) {
          setSuggestions(res.suggestions ?? []);
        }
      } catch (err) {
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
      }
    }, 240);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [placesLib, searchQuery]);

  const handleSelectSuggestion = async (
    suggestion: google.maps.places.AutocompleteSuggestion,
  ) => {
    if (!placesLib || !suggestion.placePrediction) return;
    try {
      const place = suggestion.placePrediction.toPlace();
      await place.fetchFields({
        fields: ['displayName', 'location'],
      });
      sessionTokenRef.current = null;
      setSuggestions([]);
      if (place.location) {
        const nextCenter = {
          lat: place.location.lat(),
          lng: place.location.lng(),
        };
        setCenter(nextCenter);
        map?.panTo(nextCenter);
        map?.setZoom(13);
        onSelectCenter?.(place.displayName || '');
        setSearchQuery(place.displayName || '');
        await loadNearbyParks(nextCenter);
      }
    } catch (err) {
      if (isQuotaError(err)) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to select location.',
      );
    }
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setErrorMsg('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setCenter(next);
        map?.panTo(next);
        map?.setZoom(14);
        void loadNearbyParks(next);
      },
      () => {
        setErrorMsg('Location access was denied. Search a city or neighborhood above.');
      },
    );
  };

  const handleSearchSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (suggestions[0]) {
      await handleSelectSuggestion(suggestions[0]);
    }
  };

  const selectedPark = parks.find((p) => p.id === selectedId) ?? null;

  return (
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      {/* Left Sidebar: Search & Discovered Real Parks */}
      <div className="flex flex-col gap-3">
        <form onSubmit={handleSearchSubmit} className="relative">
          <div className="flex items-center gap-2 rounded-xl border border-white/12 bg-slate-950 px-3 py-2">
            <Search className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search city or neighborhood..."
              className="w-full bg-transparent text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          {suggestions.length > 0 && (
            <ul className="absolute z-20 mt-1 max-h-48 w-full overflow-y-auto rounded-xl border border-white/12 bg-slate-950 p-1 shadow-xl">
              {suggestions.map((s, idx) => (
                <li key={idx}>
                  <button
                    type="button"
                    onClick={() => void handleSelectSuggestion(s)}
                    className="w-full rounded-lg px-3 py-2 text-left text-xs text-slate-200 hover:bg-slate-800"
                  >
                    {s.placePrediction?.text.text}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </form>

        <button
          type="button"
          onClick={handleUseMyLocation}
          className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-100 hover:bg-slate-700"
        >
          <Compass className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
          <span>Find Parks Near Me</span>
        </button>

        {errorMsg && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}

        <div className="flex max-h-[340px] flex-col gap-1.5 overflow-y-auto pr-1">
          {loadingParks ? (
            <div className="flex items-center justify-center py-8 text-xs text-slate-400">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Searching nearby parks...</span>
            </div>
          ) : parks.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">
              No parks found in this area. Try searching another neighborhood.
            </p>
          ) : (
            parks.map((park) => {
              const active = park.id === selectedId;
              return (
                <button
                  key={park.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(park.id);
                    map?.panTo(park.location);
                    map?.setZoom(15);
                  }}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    active
                      ? 'border-amber-400/60 bg-slate-800'
                      : 'border-white/8 bg-slate-950/60 hover:bg-slate-800/70'
                  }`}
                >
                  <div className="text-xs font-semibold text-slate-100">
                    {park.name}
                  </div>
                  {park.address && (
                    <div className="mt-0.5 truncate text-[11px] text-slate-400">
                      {park.address}
                    </div>
                  )}
                  {typeof park.rating === 'number' && (
                    <div className="mt-1 text-[11px] text-amber-400 tabular-nums">
                      Rating {park.rating.toFixed(1)}
                      {typeof park.userRatingCount === 'number'
                        ? ` · ${park.userRatingCount} reviews`
                        : ''}
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right Column: Explicit-Height Interactive Google Map */}
      <div className="h-[420px] w-full overflow-hidden rounded-xl border border-white/12 bg-slate-950 sm:h-[460px]">
        <GoogleMap
          defaultCenter={center}
          defaultZoom={13}
          mapId="DEMO_MAP_ID"
          gestureHandling="greedy"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          style={{ width: '100%', height: '100%' }}
        >
          {parks.map((park) => (
            <ParkMarkerItem
              key={park.id}
              park={park}
              selected={selectedPark?.id === park.id}
              onSelect={() => setSelectedId(park.id)}
              onCloseInfo={() => setSelectedId(null)}
            />
          ))}
        </GoogleMap>
      </div>
    </div>
  );
}

export function ParkExplorerModal({ open, onClose }: ParkExplorerModalProps) {
  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/85 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Real Parks Explorer Map"
        className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/12 bg-slate-900 text-slate-100 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <MapPin className="h-5 w-5 text-emerald-400" aria-hidden="true" />
            <div>
              <h2 className="font-display text-lg font-semibold leading-tight">
                Real Parks &amp; Playgrounds Map
              </h2>
              <p className="text-xs text-slate-400">
                Explore real-world parks and playgrounds near any city
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Parks Map"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto p-5">
          {!apiKey ? (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-5 text-sm text-amber-200">
              Google Maps API key is not configured for this environment yet.
            </div>
          ) : (
            <APIProvider
              apiKey={apiKey}
              libraries={['places', 'marker']}
              language="en"
              region="US"
            >
              <ParkMapContent />
            </APIProvider>
          )}
        </div>
      </div>
    </div>
  );
}
