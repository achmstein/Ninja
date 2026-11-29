import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/config/app_config.dart';
import '../models/claim.dart';
export '../models/claim.dart';

/// Identity's claim endpoints; anonymous, the token is the credential
abstract class ClaimRepository {
  Future<ClaimPreview> preview(String token);

  /// The email the account now signs in with
  Future<String> claim(String token, String email, String password);

  /// The same for a customer who has just signed in with Google or Apple ([accessToken] is that
  /// sign-in's): the sign-in moves onto the counter account
  Future<String> claimWithSocial(String token, String accessToken);
}

class DioClaimRepository implements ClaimRepository {
  final Dio _dio;

  DioClaimRepository([Dio? dio])
      : _dio = dio ??
            Dio(BaseOptions(
              baseUrl: AppConfig.identityApiUrl,
              connectTimeout: const Duration(seconds: 10),
              receiveTimeout: const Duration(seconds: 10),
              contentType: Headers.jsonContentType,
            ));

  @override
  Future<ClaimPreview> preview(String token) async {
    try {
      final response = await _dio.post<Map<String, dynamic>>('claim/preview', data: {'token': token});
      return ClaimPreview.fromJson(response.data ?? const {});
    } on DioException catch (e) {
      throw ClaimException(failureOf(e.response?.statusCode, e.response?.data));
    }
  }

  @override
  Future<String> claim(String token, String email, String password) async {
    try {
      final response = await _dio.post<Map<String, dynamic>>(
        'claim',
        data: {'token': token, 'email': email, 'password': password},
      );
      return (response.data?['email'] as String?) ?? email;
    } on DioException catch (e) {
      throw ClaimException(failureOf(e.response?.statusCode, e.response?.data));
    }
  }

  @override
  Future<String> claimWithSocial(String token, String accessToken) async {
    try {
      final response = await _dio.post<Map<String, dynamic>>(
        'claim/social',
        data: {'token': token},
        options: Options(headers: {'Authorization': 'Bearer $accessToken'}),
      );
      return (response.data?['email'] as String?) ?? '';
    } on DioException catch (e) {
      throw ClaimException(failureOf(e.response?.statusCode, e.response?.data));
    }
  }
}

final claimRepositoryProvider = Provider<ClaimRepository>((ref) => DioClaimRepository());
