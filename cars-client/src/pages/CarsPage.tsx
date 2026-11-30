import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getCars, deleteCar } from '../services/carService';
import { queryKeys } from '../queries/queryKeys';
import { useCarUiStore } from '../store/useCarUiStore';
import { useAuthStore } from '../store/useAuthStore';
import CarCard from '../components/CarCard';

export default function CarsPage() {
  const queryClient = useQueryClient();

  const {
    data: cars = [],
    isPending,
    isError,
    error,
  } = useQuery({
    queryKey: queryKeys.cars,
    queryFn: ({ signal }) => getCars(signal),
  });

  const user = useAuthStore((state) => state.user);
  const isAdmin = user?.roles.includes('Admin') ?? false;

  const searchTerm = useCarUiStore(
    (state) => state.searchTerm
  );

  const setSearchTerm = useCarUiStore(
    (state) => state.setSearchTerm
  );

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

  const deleteMutation = useMutation({
    mutationFn: deleteCar,
    onSuccess: (_data, deletedCarId) => {
      if (user) {
        removeFavorite(user.id, deletedCarId);
      }

      queryClient.invalidateQueries({
        queryKey: queryKeys.cars,
      });
    },
  });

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

  const normalizedSearch = searchTerm.trim().toLowerCase();

  const visibleCars = cars.filter((car) => {
    const matchesSearch =
      car.brand.toLowerCase().includes(normalizedSearch) ||
      car.model.toLowerCase().includes(normalizedSearch);

    const matchesFavorite =
      !showFavoritesOnly ||
      favoriteCarIds.includes(car.id);

    return matchesSearch && matchesFavorite;
  });

  if (isPending) {
    return <p>Ładowanie samochodów...</p>;
  }

  if (isError) {
    return <p>Błąd: {error.message}</p>;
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
          <strong>{String(cars.length).padStart(2, '0')}</strong>
          <span>POJAZDY W KOLEKCJI</span>
        </div>
      </div>

      <div className="cars-toolbar">
        <input
          type="search"
          placeholder="Wyszukaj markę lub model..."
          value={searchTerm}
          onChange={(event) =>
            setSearchTerm(event.target.value)
          }
        />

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

        <span className="results-count">
          WYNIKI / {String(visibleCars.length).padStart(2, '0')}
        </span>
      </div>

      {deleteMutation.isError && (
        <p className="error-message">
          {deleteMutation.error.message}
        </p>
      )}

      {cars.length === 0 ? (
        <p>Brak samochodów w bazie danych.</p>
      ) : visibleCars.length === 0 ? (
        <p>Nie znaleziono samochodów.</p>
      ) : (
        <ul className="cars-grid">
          {visibleCars.map((car, index) => (
            <CarCard
              key={car.id}
              car={car}
              index={index + 1}
              isAdmin={isAdmin}
              onDelete={handleDelete}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
