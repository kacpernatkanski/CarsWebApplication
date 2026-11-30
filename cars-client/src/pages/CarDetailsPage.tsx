import { Link, useParams } from 'react-router';
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  getCarById,
  deleteCarPhoto,
} from '../services/carService';
import { queryKeys } from '../queries/queryKeys';
import { useCarUiStore } from '../store/useCarUiStore';
import { useAuthStore } from '../store/useAuthStore';
import CarPhotoUpload from '../components/CarPhotoUpload';

const apiOrigin = new URL(import.meta.env.VITE_API_URL).origin;

export default function CarDetailsPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();

  const user = useAuthStore((state) => state.user);
  const isAdmin = user?.roles.includes('Admin') ?? false;

  const favoriteCarIdsByUser = useCarUiStore(
    (state) => state.favoriteCarIdsByUser
  );

  const toggleFavorite = useCarUiStore(
    (state) => state.toggleFavorite
  );

  const {
    data: car,
    isPending,
    isError,
    error,
  } = useQuery({
    queryKey: queryKeys.car(id ?? ''),
    queryFn: ({ signal }) => getCarById(id!, signal),
    enabled: Boolean(id),
  });

  const deletePhotoMutation = useMutation({
    mutationFn: (photoId: string) => {
      if (!id) {
        throw new Error('Nie podano identyfikatora samochodu.');
      }

      return deleteCarPhoto(id, photoId);
    },

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.car(id ?? ''),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.cars,
        }),
      ]);
    },
  });

  function handleDeletePhoto(photoId: string) {
    if (!isAdmin) {
      return;
    }

    const confirmed = window.confirm(
      'Czy na pewno chcesz usunąć to zdjęcie?'
    );

    if (!confirmed) {
      return;
    }

    deletePhotoMutation.mutate(photoId);
  }

  if (!id) {
    return <p>Nie podano identyfikatora samochodu.</p>;
  }

  if (isPending) {
    return <p>Ładowanie danych samochodu...</p>;
  }

  if (isError) {
    return (
      <p className="alert alert-danger">
        {error.message}
      </p>
    );
  }

  if (!car) {
    return <p>Nie znaleziono samochodu.</p>;
  }

  const favoriteCarIds = user
    ? favoriteCarIdsByUser[user.id] ?? []
    : [];

  const isFavorite = favoriteCarIds.includes(car.id);

  const photos = car.photos ?? [];
  const features = car.features ?? [];

  return (
    <section>
      <h1>
        {car.brand} {car.model}
      </h1>

      <p><strong>ID:</strong> {car.id}</p>
      <p><strong>Marka:</strong> {car.brand}</p>
      <p><strong>Model:</strong> {car.model}</p>
      <p><strong>Liczba drzwi:</strong> {car.doorsNumber}</p>
      <p><strong>Pojemność bagażnika:</strong> {car.luggageCapacity} l</p>
      <p><strong>Pojemność silnika:</strong> {car.engineCapacity} cm³</p>
      <p><strong>Rodzaj paliwa:</strong> {car.fuelType}</p>
      <p><strong>Data produkcji:</strong> {car.productionDate}</p>
      <p>
        <strong>Średnie spalanie:</strong>{' '}
        {car.averageFuelConsumption} l/100 km
      </p>
      <p><strong>Typ nadwozia:</strong> {car.bodyType}</p>

      <div className="mt-4 mb-4">
        <h2>Wyposażenie samochodu</h2>

        {features.length === 0 ? (
          <p>Brak przypisanego wyposażenia.</p>
        ) : (
          <div className="row g-2">
            {features.map((feature) => (
              <div className="col-md-6" key={feature.id}>
                <span>✓ {feature.name}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 mb-4">
        <h2>Galeria zdjęć</h2>

        {photos.length === 0 ? (
          <p>Ten samochód nie ma jeszcze zdjęć.</p>
        ) : (
          <div className="row g-3">
            {photos.map((photo) => (
              <div
                key={photo.id}
                className="col-md-6 col-lg-4"
              >
                <div className="card h-100">
                  <img
                    src={`${apiOrigin}${photo.url}`}
                    alt={`${car.brand} ${car.model}`}
                    className="card-img-top"
                    style={{
                      height: '220px',
                      objectFit: 'cover',
                    }}
                  />

                  <div className="card-body">
                    {photo.isMain && (
                      <p className="mb-2">
                        Zdjęcie główne
                      </p>
                    )}

                    {isAdmin && (
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        disabled={deletePhotoMutation.isPending}
                        onClick={() =>
                          handleDeletePhoto(photo.id)
                        }
                      >
                        Usuń zdjęcie
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {deletePhotoMutation.isError && (
          <p className="alert alert-danger mt-3">
            {deletePhotoMutation.error.message}
          </p>
        )}
      </div>

      {isAdmin && (
        <CarPhotoUpload carId={car.id} />
      )}

      <button
        type="button"
        className={
          isFavorite
            ? 'favorite-button active-favorite'
            : 'favorite-button'
        }
        onClick={() => {
          if (user) {
            toggleFavorite(user.id, car.id);
          }
        }}
      >
        {isFavorite ? 'Ulubiony' : 'Ulubione'}
      </button>

      <p>
        <Link to={`/cars/${car.id}/edit`}>Edytuj</Link>
        {' | '}
        <Link to="/cars">Powrót do listy samochodów</Link>
      </p>
    </section>
  );
}
