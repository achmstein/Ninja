#nullable enable
namespace Ninja.Payroll.Domain.AggregatesModel.PayslipAggregate;

public interface IPayslipRepository : IRepository<Payslip>
{
    Payslip Add(Payslip payslip);

    void Remove(Payslip payslip);

    Task<Payslip?> GetAsync(int id);

    /// <summary>Every payslip of one employee's.</summary>
    Task<List<Payslip>> GetForEmployeeAsync(int employeeId);

    /// <summary>The payslip already covering a period start for an employee, if any.</summary>
    Task<Payslip?> FindAsync(int employeeId, DateOnly periodStart);

    /// <summary>A payslip of the employee's, starting on another day, whose period shares a day with this one; null when none does.</summary>
    Task<Payslip?> FindOverlappingAsync(int employeeId, DateOnly periodStart, DateOnly periodEnd);

    /// <summary>The paid payslip whose period holds this day, if the day has been paid for.</summary>
    Task<Payslip?> FindPaidCoveringAsync(int employeeId, DateOnly date);

    /// <summary>The payslip whose period ends on a day, if any: the month before, for its carry-over.</summary>
    Task<Payslip?> FindEndingAsync(int employeeId, DateOnly periodEnd);
}
