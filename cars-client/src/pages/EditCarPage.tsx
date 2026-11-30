import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useForm } from 'react-hook-form';
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type { CarFormValues } from '../models/CarFormValues';
import {
  getCarById,
  getFeatures,
  updateCar,
} from '../services/carService';
import { queryKeys } from '../queries/queryKeys';

export default function EditCarPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CarFormValues>({
    defaultValues: {
      brand: '',
      model: '',
      doorsNumber: 5,
      luggageCapacity: 0,
      engineCapacity: 0,
      fuelType: 'Petrol',
      productionDate: '',
      averageFuelConsumption: 0,
      bodyType: 'Sedan',
      featureIds: [],
    },
  });

  const {
    data: car,
    isPending: carLoading,
    isError: carError,
    error: carQueryError,
  } = useQuery({
    queryKey: queryKeys.car(id ?? ''),
    queryFn: ({ signal }) => getCarById(id!, signal),
    enabled: Boolean(id),
  });

  const {
    data: features = [],
    isPending: featuresLoading,
    isError: featuresError,
  } = useQuery({
    queryKey: queryKeys.features,
    queryFn: ({ signal }) => getFeatures(signal),
  });

  useEffect(() => {
    if (!car) {
      return;
    }

    reset({
      brand: car.brand,
      model: car.model,
      doorsNumber: car.doorsNumber,
      luggageCapacity: car.luggageCapacity,
      engineCapacity: car.engineCapacity,
      fuelType: car.fuelType,
      productionDate: car.productionDate.split('T')[0],
      averageFuelConsumption: car.averageFuelConsumption,
      bodyType: car.bodyType,
      featureIds: car.features.map((feature) => feature.id),
    });
  }, [car, reset]);

  const updateMutation = useMutation({
    mutationFn: (values: CarFormValues) => {
      if (!id) {
        throw new Error('Nie podano identyfikatora samochodu.');
      }

      return updateCar(id, values);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.cars,
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.car(id ?? ''),
        }),
      ]);

      navigate(`/cars/${id}`);
    },
  });

  function onSubmit(values: CarFormValues) {
    updateMutation.mutate(values);
  }

  if (!id) {
    return <p>Nie podano identyfikatora samochodu.</p>;
  }

  if (carLoading || featuresLoading) {
    return <p>Ładowanie danych samochodu...</p>;
  }

  if (carError) {
    return (
      <p className="alert alert-danger">
        {carQueryError.message}
      </p>
    );
  }

  if (!car) {
    return <p>Nie znaleziono samochodu.</p>;
  }

  return (
    <section>
      <h1>Edytuj samochód</h1>

      {featuresError && (
        <p className="alert alert-danger">
          Nie udało się pobrać wyposażenia.
        </p>
      )}

      {updateMutation.isError && (
        <p className="alert alert-danger">
          {updateMutation.error.message}
        </p>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="mb-3">
          <label htmlFor="brand" className="form-label">
            Marka:
          </label>
          <input
            id="brand"
            className="form-control"
            {...register('brand', {
              required: 'Marka jest wymagana.',
              minLength: {
                value: 2,
                message: 'Marka musi mieć co najmniej 2 znaki.',
              },
            })}
          />
          {errors.brand && (
            <p className="text-danger">
              {errors.brand.message}
            </p>
          )}
        </div>

        <div className="mb-3">
          <label htmlFor="model" className="form-label">
            Model:
          </label>
          <input
            id="model"
            className="form-control"
            {...register('model', {
              required: 'Model jest wymagany.',
            })}
          />
          {errors.model && (
            <p className="text-danger">
              {errors.model.message}
            </p>
          )}
        </div>

        <div className="mb-3">
          <label htmlFor="doorsNumber" className="form-label">
            Liczba drzwi:
          </label>
          <input
            id="doorsNumber"
            type="number"
            className="form-control"
            {...register('doorsNumber', {
              valueAsNumber: true,
              required: 'Liczba drzwi jest wymagana.',
              min: {
                value: 1,
                message: 'Minimalna liczba drzwi to 1.',
              },
              max: {
                value: 10,
                message: 'Maksymalna liczba drzwi to 10.',
              },
            })}
          />
          {errors.doorsNumber && (
            <p className="text-danger">
              {errors.doorsNumber.message}
            </p>
          )}
        </div>

        <div className="mb-3">
          <label
            htmlFor="luggageCapacity"
            className="form-label"
          >
            Pojemność bagażnika:
          </label>
          <input
            id="luggageCapacity"
            type="number"
            className="form-control"
            {...register('luggageCapacity', {
              valueAsNumber: true,
              required: 'Pojemność bagażnika jest wymagana.',
              min: {
                value: 0,
                message: 'Wartość nie może być ujemna.',
              },
            })}
          />
          {errors.luggageCapacity && (
            <p className="text-danger">
              {errors.luggageCapacity.message}
            </p>
          )}
        </div>

        <div className="mb-3">
          <label
            htmlFor="engineCapacity"
            className="form-label"
          >
            Pojemność silnika:
          </label>
          <input
            id="engineCapacity"
            type="number"
            step="0.1"
            className="form-control"
            {...register('engineCapacity', {
              valueAsNumber: true,
              required: 'Pojemność silnika jest wymagana.',
              min: {
                value: 0,
                message: 'Wartość nie może być ujemna.',
              },
            })}
          />
          {errors.engineCapacity && (
            <p className="text-danger">
              {errors.engineCapacity.message}
            </p>
          )}
        </div>

        <div className="mb-3">
          <label htmlFor="fuelType" className="form-label">
            Rodzaj paliwa:
          </label>
          <input
            id="fuelType"
            type="text"
            className="form-control"
            {...register('fuelType', {
              required: 'Rodzaj paliwa jest wymagany.',
            })}
          />
          {errors.fuelType && (
            <p className="text-danger">
              {errors.fuelType.message}
            </p>
          )}
        </div>

        <div className="mb-3">
          <label htmlFor="productionDate" className="form-label">
            Data produkcji:
          </label>
          <input
            id="productionDate"
            type="date"
            className="form-control"
            {...register('productionDate', {
              required: 'Data produkcji jest wymagana.',
            })}
          />
          {errors.productionDate && (
            <p className="text-danger">
              {errors.productionDate.message}
            </p>
          )}
        </div>

        <div className="mb-3">
          <label
            htmlFor="averageFuelConsumption"
            className="form-label"
          >
            Średnie spalanie:
          </label>
          <input
            id="averageFuelConsumption"
            type="number"
            step="0.1"
            className="form-control"
            {...register('averageFuelConsumption', {
              valueAsNumber: true,
              required: 'Średnie spalanie jest wymagane.',
              min: {
                value: 0,
                message: 'Wartość nie może być ujemna.',
              },
            })}
          />
          {errors.averageFuelConsumption && (
            <p className="text-danger">
              {errors.averageFuelConsumption.message}
            </p>
          )}
        </div>

        <div className="mb-3">
          <label htmlFor="bodyType" className="form-label">
            Typ nadwozia:
          </label>
          <input
            id="bodyType"
            type="text"
            className="form-control"
            {...register('bodyType', {
              required: 'Typ nadwozia jest wymagany.',
            })}
          />
          {errors.bodyType && (
            <p className="text-danger">
              {errors.bodyType.message}
            </p>
          )}
        </div>

        <div className="mb-4">
          <h2>Wyposażenie samochodu</h2>

          <div className="row g-2">
            {features.map((feature) => (
              <div
                className="col-md-6"
                key={feature.id}
              >
                <label className="form-check">
                  <input
                    type="checkbox"
                    className="form-check-input"
                    value={feature.id}
                    {...register('featureIds')}
                  />
                  <span className="form-check-label">
                    {feature.name}
                  </span>
                </label>
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          disabled={
            updateMutation.isPending ||
            featuresError
          }
        >
          {updateMutation.isPending
            ? 'Zapisywanie...'
            : 'Zapisz zmiany'}
        </button>
      </form>
    </section>
  );
}
