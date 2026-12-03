using Microsoft.Extensions.DependencyInjection;
using Remedin.Application.Analytics;
using Remedin.Application.Catalog.Ingestion;
using Remedin.Application.Location;

namespace Remedin.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.TryAddTimeProvider();
        services.AddScoped<ImportRegistrySnapshot>();
        services.AddScoped<ImportPriceList>();
        services.AddScoped<ImportLeaflets>();
        services.AddScoped<ImportIpStateRanges>();
        services.AddScoped<RecordPageView>();

        return services;
    }

    private static void TryAddTimeProvider(this IServiceCollection services)
    {
        if (services.All(service => service.ServiceType != typeof(TimeProvider)))
        {
            services.AddSingleton(TimeProvider.System);
        }
    }
}
