// The rating itself is ninja_models', with the order
export 'package:ninja_models/orders.dart' show OrderRating;

/// Submit rating request model for API
class SubmitRatingRequest {
  final int ratingValue;
  final String? comment;

  SubmitRatingRequest({
    required this.ratingValue,
    this.comment,
  });

  Map<String, dynamic> toJson() {
    return {
      'ratingValue': ratingValue,
      if (comment != null && comment!.isNotEmpty) 'comment': comment,
    };
  }
}
