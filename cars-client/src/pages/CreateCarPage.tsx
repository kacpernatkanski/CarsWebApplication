import { useNavigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CarFormValues } from '../models/CarFormValues';
import { createCar, getFeatures } from '../services/carService';
import { queryKeys } from '../queries/queryKeys';

export default function CreateCarPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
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
    data: features = [],
    isPending: featuresLoading,
    isError: featuresError,
  } = useQuery({
    queryKey: queryKeys.features,
    queryFn: ({ signal }) => getFeatures(signal),
  });

  const createMutation = useMutation({
    mutationFn: createCar,
    onSuccess: async (createdCar) => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.cars,
      });

      navigate(`/cars/${createdCar.id}`);
    },
  });

  function onSubmit(values: CarFormValues) {
    createMutation.mutate(values);
  }

  return (
    <section>
      <h1>Dodaj samochód</h1>

      {createMutation.isError && (
        <p className="alert alert-danger">
          {createMutation.error.message}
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
              minLength: {
                value: 1,
                message: 'Podaj model samochodu.',
              },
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
                message: 'Liczba drzwi musi być większa od zera.',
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
          <label htmlFor="luggageCapacity" className="form-label">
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
          <label htmlFor="engineCapacity" className="form-label">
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

          {featuresLoading && (
            <p>Ładowanie wyposażenia...</p>
          )}

          {featuresError && (
            <p className="alert alert-danger">
              Nie udało się pobrać wyposażenia.
            </p>
          )}

          {!featuresLoading && !featuresError && (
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
          )}
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          disabled={
            createMutation.isPending ||
            featuresLoading ||
            featuresError
          }
        >
          {createMutation.isPending
            ? 'Zapisywanie...'
            : 'Dodaj samochód'}
        </button>
      </form>
    </section>
  );
}
