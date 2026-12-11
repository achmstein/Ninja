namespace Ninja.Spaces.Domain.AggregatesModel.StayAggregate;

/// <summary>A stretch of a stay charged at one rate option. A new segment opens whenever the option changes.</summary>
public class StaySegment : Entity
{
    public int StayId { get; private set; }
    public string OptionCode { get; private set; } = string.Empty;
    public decimal HourlyRate { get; private set; }
    public DateTime StartTime { get; private set; }
    public DateTime? EndTime { get; private set; }

    protected StaySegment() { }

    internal StaySegment(int stayId, string optionCode, decimal hourlyRate, DateTime startTime)
    {
        StayId = stayId;
        OptionCode = optionCode;
        HourlyRate = hourlyRate;
        StartTime = startTime;
    }

    internal void End(DateTime endTime)
    {
        EndTime = endTime;
    }

    /// <summary>The clock was started late (or early) by mistake: this is when the party really sat down.</summary>
    internal void MoveStart(DateTime startTime) => StartTime = startTime;

    /// <summary>The stay was ended by mistake: the segment runs on as if it never stopped.</summary>
    internal void Reopen() => EndTime = null;

    public double Minutes => ((EndTime ?? DateTime.UtcNow) - StartTime).TotalMinutes;
}
