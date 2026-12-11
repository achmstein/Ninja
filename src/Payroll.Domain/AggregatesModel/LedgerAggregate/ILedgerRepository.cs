#nullable enable
namespace Ninja.Payroll.Domain.AggregatesModel.LedgerAggregate;

public interface ILedgerRepository : IRepository<LedgerEntry>
{
    LedgerEntry Add(LedgerEntry entry);

    Task<List<LedgerEntry>> GetForEmployeeAsync(int employeeId);

    Task<LedgerEntry?> FindByReferenceAsync(string reference);

    Task<LedgerEntry?> GetAsync(int id);

    void Remove(LedgerEntry entry);
}
