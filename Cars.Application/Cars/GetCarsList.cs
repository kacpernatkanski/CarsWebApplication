
using Cars.Application.Cars.DTOs;
using Cars.Application.Cars.Mappers;
using Cars.Application.Common;
using Cars.Infrastructure.Data;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Cars.Application.Cars;

public class GetCarsList
{
    public class Query : IRequest<PagedResult<CarDto>>
    {
        public CarQueryParams Params { get; set; } = new();
    }

    public class Handler : IRequestHandler<Query, PagedResult<CarDto>>
    {
        private readonly DataContext _context;

        public Handler(DataContext context)
        {
            _context = context;
        }

        public async Task<PagedResult<CarDto>> Handle(
            Query request,
            CancellationToken cancellationToken)
        {
            var parameters = request.Params;

            var pageNumber = Math.Max(1, parameters.PageNumber);
            var pageSize = Math.Clamp(parameters.PageSize, 1, 50);

            var query = _context.Cars
                .AsNoTracking()
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(parameters.Search))
            {
                var search = parameters.Search.Trim().ToLower();

                query = query.Where(car =>
                    car.Brand.ToLower().Contains(search) ||
                    car.Model.ToLower().Contains(search));
            }

            string[] fuelTypes =
            [
                "Petrol",
                "Diesel",
                "Hybrid",
                "Electric",
                "LPG"
            ];

            if (parameters.FuelType.HasValue)
            {
                var index = parameters.FuelType.Value;

                if (index >= 0 && index < fuelTypes.Length)
                {
                    var fuelType = fuelTypes[index];

                    query = query.Where(car =>
                        car.FuelType == fuelType);
                }
                else
                {
                    query = query.Where(car => false);
                }
            }

            string[] bodyTypes =
            [
                "Hatchback",
                "Sedan",
                "Kombi",
                "SUV",
                "Roadster"
            ];

            if (parameters.BodyType.HasValue)
            {
                var index = parameters.BodyType.Value;

                if (index >= 0 && index < bodyTypes.Length)
                {
                    var bodyType = bodyTypes[index];

                    query = query.Where(car =>
                        car.BodyType == bodyType);
                }
                else
                {
                    query = query.Where(car => false);
                }
            }

            foreach (var featureId in parameters.FeatureIds)
            {
                query = query.Where(car =>
                    car.Features.Any(feature =>
                        feature.Id == featureId));
            }

            var totalCount = await query.CountAsync(cancellationToken);

            var descending = string.Equals(
                parameters.SortDirection,
                "desc",
                StringComparison.OrdinalIgnoreCase);

            var orderedQuery = (parameters.SortBy ?? "brand")
                .ToLowerInvariant() switch
            {
                "model" => descending
                    ? query.OrderByDescending(car => car.Model)
                    : query.OrderBy(car => car.Model),

                "productiondate" => descending
                    ? query.OrderByDescending(car => car.ProductionDate)
                    : query.OrderBy(car => car.ProductionDate),

                "averagefuelconsumption" => descending
                    ? query.OrderByDescending(car => car.AverageFuelConsumption)
                    : query.OrderBy(car => car.AverageFuelConsumption),

                _ => descending
                    ? query.OrderByDescending(car => car.Brand)
                    : query.OrderBy(car => car.Brand)
            };

            var skip = (pageNumber - 1) * pageSize;

            var cars = await orderedQuery
                .ThenBy(car => car.Id)
                .Skip(skip)
                .Take(pageSize)
                .Include(car => car.Photos)
                .Include(car => car.Features)
                .AsSplitQuery()
                .ToListAsync(cancellationToken);

            return new PagedResult<CarDto>
            {
                Items = cars.Select(CarMapper.ToDto).ToList(),
                PageNumber = pageNumber,
                PageSize = pageSize,
                TotalCount = totalCount
            };
        }
    }
}
