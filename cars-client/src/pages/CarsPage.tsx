import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import {
  getCars,
  deleteCar,
  getFeatures,
} from '../services/carService';
import type { CarQuery } from '../models/CarQuery';
import { queryKeys } from '../queries/queryKeys';
import { useCarUiStore } from '../store/useCarUiStore';
import { useAuthStore } from '../store/useAuthStore';
import CarCard from '../components/CarCard';

function setOrDelete(
  params: URLSearchParams,
  key: string,
  value: string
) {
  if (value) {
    params.set(key, value);
  } else {
    params.delete(key);
  }
}

function readPositiveNumber(
  value: string | null,
  fallback: number
): number {
  if (!value) {
    return fallback;
  }

  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < 1) {
    return fallback;
  }

  return parsed;
}

export default function CarsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const query: CarQuery = {
    search: searchParams.get('search') ?? '',
    fuelType: searchParams.get('fuelType') ?? '',
    bodyType: searchParams.get('bodyType') ?? '',
    featureIds: searchParams.getAll('featureIds'),
    sortBy: searchParams.get('sortBy') ?? 'brand',
    sortDirection: searchParams.get('sortDirection') ?? 'asc',
    pageNumber: readPositiveNumber(
      searchParams.get('pageNumber'),
      1
    ),
    pageSize: Math.min(
      readPositiveNumber(searchParams.get('pageSize'), 10),
      50
    ),
  };

  const {
    data,
    isPending,
    isError,
    error,
    isFetching,
    isPlaceholderData,
  } = useQuery({
    queryKey: queryKeys.cars(query),
    queryFn: ({ signal }) => getCars(query, signal),
    placeholderData: keepPreviousData,
  });

  const {
    data: features = [],
    isError: isFeaturesError,
    error: featuresError,
  } = useQuery({
    queryKey: queryKeys.features,
    queryFn: ({ signal }) => getFeatures(signal),
  });

  const user = useAuthStore((state) => state.user);
  const isAdmin = user?.roles.includes('Admin') ?? false;

  const showFavoritesOnly = useCarUiStore(
    (state) => state.showFavoritesOnly
  );

  const setShowFavoritesOnly = useCarUiStore(
    (state) => state.setShowFavoritesOnly
  );

  const favoriteCarIdsByUser = useCarUiStore(
    (state) => state.favoriteCarIdsByUser
  );

  const removeFavorite = useCarUiStore(
    (state) => state.removeFavorite
  );

  const favoriteCarIds = user
    ? favoriteCarIdsByUser[user.id] ?? []
    : [];

  const cars = data?.items ?? [];
  const totalCount = data?.totalCount ?? 0;
  const totalPages = data?.totalPages ?? 0;

  const visibleCars = showFavoritesOnly
    ? cars.filter((car) => favoriteCarIds.includes(car.id))
    : cars;

  const deleteMutation = useMutation({
    mutationFn: deleteCar,

    onSuccess: async (_data, deletedCarId) => {
      if (user) {
        removeFavorite(user.id, deletedCarId);
      }

      await queryClient.invalidateQueries({
        queryKey: ['cars'],
      });
    },
  });

  function updateQueryParams(changes: Partial<CarQuery>) {
    const updated = {
      ...query,
      ...changes,
    };

    const next = new URLSearchParams(searchParams);

    setOrDelete(next, 'search', updated.search);
    setOrDelete(next, 'fuelType', updated.fuelType);
    setOrDelete(next, 'bodyType', updated.bodyType);
    setOrDelete(next, 'sortBy', updated.sortBy);
    setOrDelete(next, 'sortDirection', updated.sortDirection);

    next.set('pageNumber', String(updated.pageNumber));
    next.set('pageSize', String(updated.pageSize));

    next.delete('featureIds');

    for (const featureId of updated.featureIds) {
      next.append('featureIds', featureId);
    }

    setSearchParams(next, { replace: true });
  }

  function toggleFeatureFilter(featureId: string) {
    const selected = query.featureIds.includes(featureId);

    const nextFeatureIds = selected
      ? query.featureIds.filter((id) => id !== featureId)
      : [...query.featureIds, featureId];

    updateQueryParams({
      featureIds: nextFeatureIds,
      pageNumber: 1,
    });
  }

  function handleDelete(id: string) {
    if (!isAdmin) {
      return;
    }

    const confirmed = window.confirm(
      'Czy na pewno chcesz usunąć ten samochód?'
    );

    if (!confirmed) {
      return;
    }

    deleteMutation.mutate(id);
  }

  function resetFilters() {
    setSearchParams(new URLSearchParams(), {
      replace: true,
    });
  }

  if (isPending) {
    return <p>Ładowanie samochodów...</p>;
  }

  if (isError) {
    return (
      <section className="collection-page">
        <h1>Samochody</h1>
        <p className="error-message">{error.message}</p>
      </section>
    );
  }

  return (
    <section className="collection-page">
      <div className="collection-heading">
        <div>
          <span className="eyebrow">
            01 / TWOJA KOLEKCJA
          </span>

          <h1>
            Samochody<span className="heading-dot">.</span>
          </h1>

          <p className="collection-description">
            Wszystkie pojazdy. Jedna kolekcja.
          </p>
        </div>

        <div className="collection-stat">
          <strong>
            {String(totalCount).padStart(2, '0')}
          </strong>
          <span>
            POJAZDY W KOLEKCJI
          </span>
        </div>
      </div>

      <div className="card p-3 mb-4">
        <div className="row g-3">
          <div className="col-md-4">
            <label
              htmlFor="car-search"
              className="form-label"
            >
              Wyszukaj samochód
            </label>

            <input
              id="car-search"
              type="search"
              className="form-control"
              placeholder="Marka lub model..."
              value={query.search}
              onChange={(event) =>
                updateQueryParams({
                  search: event.target.value,
                  pageNumber: 1,
                })
              }
            />
          </div>

          <div className="col-md-4">
            <label
              htmlFor="fuel-type"
              className="form-label"
            >
              Rodzaj paliwa
            </label>

            <select
              id="fuel-type"
              className="form-select"
              value={query.fuelType}
              onChange={(event) =>
                updateQueryParams({
                  fuelType: event.target.value,
                  pageNumber: 1,
                })
              }
            >
              <option value="">Wszystkie</option>
              <option value="0">Petrol</option>
              <option value="1">Diesel</option>
              <option value="2">Hybrid</option>
              <option value="3">Electric</option>
              <option value="4">LPG</option>
            </select>
          </div>

          <div className="col-md-4">
            <label
              htmlFor="body-type"
              className="form-label"
            >
              Typ nadwozia
            </label>

            <select
              id="body-type"
              className="form-select"
              value={query.bodyType}
              onChange={(event) =>
                updateQueryParams({
                  bodyType: event.target.value,
                  pageNumber: 1,
                })
              }
            >
              <option value="">Wszystkie</option>
              <option value="0">Hatchback</option>
              <option value="1">Sedan</option>
              <option value="2">Kombi</option>
              <option value="3">SUV</option>
              <option value="4">Roadster</option>
            </select>
          </div>

          <div className="col-md-4">
            <label
              htmlFor="sort-by"
              className="form-label"
            >
              Sortuj według
            </label>

            <select
              id="sort-by"
              className="form-select"
              value={query.sortBy}
              onChange={(event) =>
                updateQueryParams({
                  sortBy: event.target.value,
                  pageNumber: 1,
                })
              }
            >
              <option value="brand">Marka</option>
              <option value="model">Model</option>
              <option value="productionDate">
                Data produkcji
              </option>
              <option value="averageFuelConsumption">
                Średnie spalanie
              </option>
            </select>
          </div>

          <div className="col-md-4">
            <label
              htmlFor="sort-direction"
              className="form-label"
            >
              Kierunek sortowania
            </label>

            <select
              id="sort-direction"
              className="form-select"
              value={query.sortDirection}
              onChange={(event) =>
                updateQueryParams({
                  sortDirection: event.target.value,
                  pageNumber: 1,
                })
              }
            >
              <option value="asc">Rosnąco</option>
              <option value="desc">Malejąco</option>
            </select>
          </div>

          <div className="col-md-4">
            <label
              htmlFor="page-size"
              className="form-label"
            >
              Samochodów na stronie
            </label>

            <select
              id="page-size"
              className="form-select"
              value={query.pageSize}
              onChange={(event) =>
                updateQueryParams({
                  pageSize: Number(event.target.value),
                  pageNumber: 1,
                })
              }
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>

        <div className="mt-4">
          <h2 className="h6 mb-3">
            Wyposażenie
          </h2>

          {isFeaturesError ? (
            <p className="error-message">
              {featuresError.message}
            </p>
          ) : features.length === 0 ? (
            <p className="text-secondary">
              Brak dostępnego wyposażenia.
            </p>
          ) : (
            <div className="row g-2">
              {features.map((feature) => (
                <div
                  className="col-md-4 col-lg-3"
                  key={feature.id}
                >
                  <label className="form-check">
                    <input
                      type="checkbox"
                      className="form-check-input"
                      checked={query.featureIds.includes(
                        feature.id
                      )}
                      onChange={() =>
                        toggleFeatureFilter(feature.id)
                      }
                    />

                    <span className="form-check-label">
                      {feature.name}
                    </span>
                  </label>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="d-flex flex-wrap align-items-center gap-3 mt-4">
          <label className="favorite-filter">
            <input
              type="checkbox"
              checked={showFavoritesOnly}
              onChange={(event) =>
                setShowFavoritesOnly(event.target.checked)
              }
            />
            Tylko ulubione
          </label>

          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={resetFilters}
          >
            Wyczyść filtry
          </button>

          {isFetching && (
            <span className="text-secondary">
              Aktualizowanie wyników...
            </span>
          )}
        </div>
      </div>

      {deleteMutation.isError && (
        <p className="error-message">
          {deleteMutation.error.message}
        </p>
      )}

      <div className="cars-toolbar">
        <span className="results-count">
          WYNIKI / {String(visibleCars.length).padStart(2, '0')}
        </span>

        <span className="results-count">
          ZNALEZIONO / {String(totalCount).padStart(2, '0')}
        </span>

        <span className="results-count">
          STRONA / {query.pageNumber} Z {Math.max(totalPages, 1)}
        </span>
      </div>

      {totalCount === 0 && !isPlaceholderData ? (
        <p>Nie znaleziono samochodów spełniających kryteria.</p>
      ) : visibleCars.length === 0 ? (
        <p>Brak samochodów do wyświetlenia na tej stronie.</p>
      ) : (
        <ul className="cars-grid">
          {visibleCars.map((car, index) => (
            <CarCard
              key={car.id}
              car={car}
              index={
                (data?.pageNumber ?? query.pageNumber) *
                  (data?.pageSize ?? query.pageSize) -
                (data?.pageSize ?? query.pageSize) +
                index +
                1
              }
              isAdmin={isAdmin}
              onDelete={handleDelete}
            />
          ))}
        </ul>
      )}

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mt-4">
        <span className="results-count">
          Łącznie: {totalCount} wyników
        </span>

        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className="btn btn-outline-secondary"
            disabled={
              query.pageNumber <= 1 ||
              isPlaceholderData ||
              isFetching
            }
            onClick={() =>
              updateQueryParams({
                pageNumber: query.pageNumber - 1,
              })
            }
          >
            Poprzednia
          </button>

          <span>
            {query.pageNumber} / {Math.max(totalPages, 1)}
          </span>

          <button
            type="button"
            className="btn btn-outline-secondary"
            disabled={
              query.pageNumber >= totalPages ||
              isPlaceholderData ||
              isFetching
            }
            onClick={() =>
              updateQueryParams({
                pageNumber: query.pageNumber + 1,
              })
            }
          >
            Następna
          </button>
        </div>
      </div>
    </section>
  );
}
