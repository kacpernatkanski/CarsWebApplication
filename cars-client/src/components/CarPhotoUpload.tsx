import { useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import {
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { uploadCarPhoto } from '../services/carService';
import { queryKeys } from '../queries/queryKeys';

interface Props {
  carId: string;
}

export default function CarPhotoUpload({ carId }: Props) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);

  const uploadMutation = useMutation({
    mutationFn: (selectedFile: File) =>
      uploadCarPhoto(carId, selectedFile),

    onSuccess: async () => {
      setFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.car(carId),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.cars,
        }),
      ]);
    },
  });

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    setFile(event.target.files?.[0] ?? null);
    uploadMutation.reset();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!file) {
      return;
    }

    uploadMutation.mutate(file);
  }

  return (
    <div className="mt-4 mb-4">
      <h2>Dodaj zdjęcie</h2>

      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label htmlFor="carPhoto" className="form-label">
            Wybierz zdjęcie samochodu
          </label>

          <input
            ref={fileInputRef}
            id="carPhoto"
            type="file"
            accept=".jpg,.jpeg,.png,.webp"
            className="form-control"
            onChange={handleFileChange}
          />
        </div>

        {uploadMutation.isError && (
          <p className="alert alert-danger">
            {uploadMutation.error.message}
          </p>
        )}

        {uploadMutation.isSuccess && (
          <p className="alert alert-success">
            Zdjęcie zostało przesłane.
          </p>
        )}

        <button
          type="submit"
          className="btn btn-primary"
          disabled={!file || uploadMutation.isPending}
        >
          {uploadMutation.isPending
            ? 'Przesyłanie...'
            : 'Dodaj zdjęcie'}
        </button>
      </form>
    </div>
  );
}
