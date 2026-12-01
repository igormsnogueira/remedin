using Remedin.Application.Catalog.Ingestion;
using Remedin.Domain.Medicines;

namespace Remedin.IntegrationTests;

// Catálogo pequeno com os casos que importam: nome exato, mesmo princípio ativo em
// outra marca, embalagem institucional mais barata por unidade e outra finalidade.
internal static class SampleCatalog
{
    public const string Dipirona = "101000001";
    public const string Novalgina = "101000002";
    public const string Losartana = "101000003";
    public const string SemPreco = "101000004";

    public static readonly decimal SaoPaulo = IcmsRates.For("SP");

    public static IReadOnlyList<Medicine> Registry() =>
    [
        Registered(Dipirona, "DIPIRONA", "NATULAB LABORATORIO S.A", "DIPIRONA"),
        Registered(Novalgina, "NOVALGINA", "SANOFI MEDLEY FARMACEUTICA LTDA", "DIPIRONA"),
        Registered(Losartana, "LOSARTANA POTÁSSICA", "EMS S/A", "LOSARTANA POTÁSSICA"),
        Registered(SemPreco, "DIPIRONA GOTAS", "LABORATORIO TESTE", "DIPIRONA"),
    ];

    public static IReadOnlyList<PricedMedicine> Prices() =>
    [
        Priced(Dipirona, "DIPIRONA", "N2B2", "Tarja Sem Tarja",
            Package("1", "500 MG COM CT BL AL PLAS X 10", 10.00m),
            Package("2", "500 MG COM CT BL AL PLAS X 10 (EMB FRAC)", 8.00m),
            Package("3", "500 MG COM CT BL AL PLAS X 500", 100.00m)),
        Priced(Novalgina, "DIPIRONA", "N2B2", "Tarja Sem Tarja",
            Package("4", "500 MG COM CT BL AL PLAS X 10", 25.00m)),
        Priced(Losartana, "LOSARTANA POTÁSSICA", "C9A", "Tarja Vermelha",
            Package("5", "50 MG COM REV CT BL AL PLAS X 30", 30.00m)),
    ];

    public static Medicine Registered(string registration, string name, string manufacturer, string activeIngredient)
    {
        var medicine = Medicine.Register(RegistrationNumber.Parse(registration), name, RegistrationStatus.Active);
        medicine.Describe(activeIngredient: activeIngredient, manufacturer: manufacturer);
        return medicine;
    }

    public static PricedMedicine Priced(
        string registration,
        string activeIngredient,
        string classCode,
        string band,
        params Presentation[] presentations) =>
        new(
            RegistrationNumber.Parse(registration),
            new ClinicalInformation(activeIngredient, classCode, null, band),
            presentations);

    public static Presentation Package(string ggrem, string description, decimal consumerPrice) =>
        Presentation.Create(
            ggrem.PadLeft(15, '0'),
            description,
            soldRecently: true,
            prices:
            [
                Price.Create(PriceKind.Consumer, SaoPaulo, freeTradeZone: false, consumerPrice),
                Price.Create(PriceKind.Factory, SaoPaulo, freeTradeZone: false, consumerPrice * 0.7m),
            ]);
}
