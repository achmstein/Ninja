using System.ComponentModel.DataAnnotations;

namespace Ninja.Loyalty.API.Model;

/// <summary>
/// Represents a customer's loyalty account
/// </summary>
public class LoyaltyAccount
{
    public int Id { get; set; }

    /// <summary>
    /// Keycloak user ID
    /// </summary>
    [Required]
    public string UserId { get; set; } = "";

    /// <summary>
    /// User's display name (cached from identity)
    /// </summary>
    public string? UserDisplayName { get; set; }

    /// <summary>
    /// Current points balance
    /// </summary>
    public int PointsBalance { get; set; }

    /// <summary>
    /// Total lifetime points earned (never decreases)
    /// </summary>
    public int LifetimePoints { get; set; }

    /// <summary>
    /// Current loyalty tier
    /// </summary>
    public LoyaltyTier CurrentTier { get; set; } = LoyaltyTier.Bronze;

    /// <summary>
    /// When the account was created
    /// </summary>
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    /// <summary>
    /// When the account was last updated
    /// </summary>
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    /// <summary>
    /// All transactions for this account
    /// </summary>
    public ICollection<PointsTransaction> Transactions { get; set; } = new List<PointsTransaction>();

    /// <summary>
    /// Add points to the account
    /// </summary>
    public void AddPoints(int points, TransactionType type, string? referenceId = null, string? description = null)
    {
        if (points <= 0) throw new ArgumentException("Points must be positive", nameof(points));

        PointsBalance += points;
        LifetimePoints += points;
        UpdatedAt = DateTime.UtcNow;

        Transactions.Add(new PointsTransaction
        {
            AccountId = Id,
            Points = points,
            Type = type,
            ReferenceId = referenceId,
            Description = description
        });

        UpdateTier();
    }

    /// <summary>
    /// Redeem points from the account
    /// </summary>
    public void RedeemPoints(int points, string? referenceId = null)
    {
        if (points <= 0) throw new ArgumentException("Points must be positive", nameof(points));
        if (points > PointsBalance) throw new InvalidOperationException("Insufficient points balance");

        PointsBalance -= points;
        UpdatedAt = DateTime.UtcNow;

        Transactions.Add(new PointsTransaction
        {
            AccountId = Id,
            Points = -points,
            Type = TransactionType.Redemption,
            ReferenceId = referenceId
        });
    }

    /// <summary>
    /// Give back points redeemed on a sale that never happened (its bill
    /// voided): filed as a redemption the other way, so the balance has them
    /// again while lifetime points and the tier, which they never raised, stay
    /// as they are.
    /// </summary>
    public void RestoreRedeemedPoints(int points, string referenceId, string? description = null)
    {
        if (points <= 0) throw new ArgumentException("Points must be positive", nameof(points));

        PointsBalance += points;
        UpdatedAt = DateTime.UtcNow;

        Transactions.Add(new PointsTransaction
        {
            AccountId = Id,
            Points = points,
            Type = TransactionType.Redemption,
            ReferenceId = referenceId,
            Description = description
        });
    }

    /// <summary>
    /// Take back points a refunded purchase had earned. Never below zero:
    /// points already spent are not a debt, so the deduction is capped at
    /// the balance and the amount actually taken is returned.
    /// </summary>
    /// <summary>
    /// Points taken back by mistake are returned to spend. Lifetime points
    /// are left alone, as taking them back left them alone.
    /// </summary>
    public void ReturnDeductedPoints(int points, string referenceId, string? description = null)
    {
        if (points <= 0) return;

        PointsBalance += points;
        UpdatedAt = DateTime.UtcNow;

        Transactions.Add(new PointsTransaction
        {
            AccountId = Id,
            Points = points,
            Type = TransactionType.Adjustment,
            ReferenceId = referenceId,
            Description = description
        });
    }

    public int DeductPoints(int points, string? referenceId = null, string? description = null)
    {
        var deducted = Math.Max(0, Math.Min(points, PointsBalance));

        if (deducted == 0) return 0;

        PointsBalance -= deducted;
        UpdatedAt = DateTime.UtcNow;

        Transactions.Add(new PointsTransaction
        {
            AccountId = Id,
            Points = -deducted,
            Type = TransactionType.Adjustment,
            ReferenceId = referenceId,
            Description = description
        });

        return deducted;
    }

    /// <summary>
    /// Update tier based on lifetime points
    /// </summary>
    /// <summary>
    /// Take another membership's points into this one, when two accounts turn
    /// out to be one person: the balance to spend and the lifetime points
    /// the tier is read from. Its history is moved beside this by the caller.
    /// </summary>
    public void Absorb(int pointsBalance, int lifetimePoints)
    {
        PointsBalance += Math.Max(0, pointsBalance);
        LifetimePoints += Math.Max(0, lifetimePoints);
        UpdatedAt = DateTime.UtcNow;
        UpdateTier();
    }

    /// <summary>
    /// A manual adjustment by the back office, either way. Points given
    /// count towards the tier; points taken cannot exceed what the card holds.
    /// </summary>
    public PointsTransaction Adjust(int points, string reason, string by)
    {
        if (points == 0) throw new InvalidOperationException("Say how many points to add or take.");
        if (string.IsNullOrWhiteSpace(reason)) throw new InvalidOperationException("An adjustment needs a reason.");
        if (PointsBalance + points < 0)
            throw new InvalidOperationException($"The card holds {PointsBalance} points, so at most that many can be taken.");

        PointsBalance += points;
        if (points > 0) LifetimePoints += points;
        UpdatedAt = DateTime.UtcNow;
        UpdateTier();

        var transaction = new PointsTransaction
        {
            AccountId = Id,
            Points = points,
            Type = TransactionType.Adjustment,
            Description = reason.Trim(),
            CreatedBy = by
        };
        Transactions.Add(transaction);
        return transaction;
    }

    /// <summary>
    /// A manual adjustment keyed wrong is taken back: the balance, the
    /// lifetime points it added and the tier are as before. Points given by
    /// mistake and already spent cannot be taken back.
    /// </summary>
    public void VoidAdjustment(PointsTransaction transaction, string reason, string by)
    {
        if (transaction.AccountId != Id || transaction.Type != TransactionType.Adjustment || transaction.ReferenceId is not null)
            throw new InvalidOperationException("Only an adjustment keyed by hand can be voided here.");
        if (transaction.VoidedAt is not null) throw new InvalidOperationException("This adjustment is already voided.");
        if (string.IsNullOrWhiteSpace(reason)) throw new InvalidOperationException("Voiding an adjustment needs a reason.");
        if (PointsBalance - transaction.Points < 0)
            throw new InvalidOperationException($"The customer has spent some of these points: the card holds {PointsBalance}. Take back what is left with a new adjustment.");

        PointsBalance -= transaction.Points;
        if (transaction.Points > 0) LifetimePoints = Math.Max(0, LifetimePoints - transaction.Points);
        UpdatedAt = DateTime.UtcNow;
        UpdateTier();

        transaction.VoidedAt = DateTime.UtcNow;
        transaction.VoidedBy = by;
        transaction.VoidReason = reason.Trim();
    }

    private void UpdateTier()
    {
        CurrentTier = LifetimePoints switch
        {
            >= 10000 => LoyaltyTier.Platinum,
            >= 5000 => LoyaltyTier.Gold,
            >= 1000 => LoyaltyTier.Silver,
            _ => LoyaltyTier.Bronze
        };
    }
}

public enum LoyaltyTier
{
    Bronze = 1,
    Silver = 2,
    Gold = 3,
    Platinum = 4
}
